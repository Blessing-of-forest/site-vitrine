from datetime import timedelta
from io import StringIO

import pytest
from django.core.files.storage import FileSystemStorage
from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from django.utils import timezone
from rest_framework.test import APIClient

from centres.models import Candidature, PieceJustificative
from membres.models import Membre
from membres.tests.test_membres import connecter, creer_membre
from plaidoyer.models import Acteur

CANDIDATURE = {
    "nom_centre": "Centre exemple",
    "pays": "Portugal",
    "responsables": "Direction médicale et coordination",
    "site": "https://centre.example",
    "cadre_legal": "Autorisation sanitaire n° 12.",
    "origine": "Fournisseur gabonais autorisé, certificats joints.",
    "partage_avantages": "5 % du prix des séjours versés à une association partenaire.",
    "encadrement_medical": "ECG et bilan sanguin avant chaque soin, médecin présent.",
    "charte": True,
}


@pytest.fixture(autouse=True)
def stockage_temporaire(monkeypatch, tmp_path):
    # Le stockage privé est fixé au chargement du modèle : on le remplace pour ne rien écrire dans le projet.
    monkeypatch.setattr(PieceJustificative._meta.get_field("fichier"), "storage", FileSystemStorage(location=tmp_path))


@pytest.fixture
def centre(db):
    creer_membre(Membre.Statut.EN_ATTENTE, email="centre@exemple.org", profil="centre")
    client, _ = connecter("centre@exemple.org")
    return client


@pytest.mark.django_db
def test_candidature_deposee_avec_pieces_et_charte_obligatoire(centre, settings, mailoutbox, django_capture_on_commit_callbacks):
    settings.CONTACT_EMAIL = "equipe@botf.example"
    sans_charte = centre.post("/api/centres/candidatures/", {**CANDIDATURE, "charte": False}, format="json")
    with django_capture_on_commit_callbacks(execute=True):
        reponse = centre.post("/api/centres/candidatures/", CANDIDATURE, format="json")
    candidature = reponse.json()
    piece = centre.post(
        f"/api/centres/candidatures/{candidature['id']}/pieces/",
        {"type_piece": "tracabilite", "fichier": SimpleUploadedFile("certificat.pdf", b"%PDF-1.4", content_type="application/pdf")},
        format="multipart",
    )
    mauvais_format = centre.post(
        f"/api/centres/candidatures/{candidature['id']}/pieces/",
        {"type_piece": "autre", "fichier": SimpleUploadedFile("script.html", b"<script>", content_type="text/html")},
        format="multipart",
    )

    assert sans_charte.status_code == 400
    assert reponse.status_code == 201 and candidature["statut"] == "recue" and candidature["charte_signee_le"]
    assert "notes" not in candidature
    assert mailoutbox[0].to == ["equipe@botf.example"]
    assert piece.status_code == 201
    assert mauvais_format.status_code == 400
    assert centre.get(piece.json()["telechargement"].split("testserver")[1]).status_code == 200
    assert APIClient().get(piece.json()["telechargement"].split("testserver")[1]).status_code == 404


@pytest.mark.django_db
def test_centre_accepte_publie_dans_l_annuaire_puis_retire(centre, mailoutbox, django_capture_on_commit_callbacks):
    centre.post("/api/centres/candidatures/", CANDIDATURE, format="json")
    candidature = Candidature.objects.get()

    with django_capture_on_commit_callbacks(execute=True):
        candidature.statut = Candidature.Statut.ACCEPTEE
        candidature.save()

    acteur = Acteur.objects.get(categorie=Acteur.Categorie.CENTRE, nom="Centre exemple")
    assert (acteur.nom, acteur.zone, acteur.publie, acteur.reference_le) == ("Centre exemple", "international", True, timezone.localdate())
    assert candidature.renouvellement_le == timezone.localdate().replace(year=timezone.localdate().year + 1)
    assert "référencé" in mailoutbox[-1].subject
    centres = APIClient().get("/api/acteurs/", {"categorie": "centre"}).json()
    assert next(c for c in centres if c["nom"] == "Centre exemple")["reference_le"]

    retrait = centre.post(f"/api/centres/candidatures/{candidature.pk}/retirer/")
    acteur.refresh_from_db()
    assert retrait.json()["statut"] == "retiree"
    assert acteur.publie is False


@pytest.mark.django_db
def test_candidatures_d_un_autre_membre_invisibles(centre):
    centre.post("/api/centres/candidatures/", CANDIDATURE, format="json")
    candidature = Candidature.objects.get()
    creer_membre(email="autre@exemple.org")
    autre, _ = connecter("autre@exemple.org")

    assert autre.get("/api/centres/candidatures/").json() == []
    assert autre.post(f"/api/centres/candidatures/{candidature.pk}/retirer/").status_code == 404


@pytest.mark.django_db
def test_rappel_annuel_envoye_une_seule_fois(settings, mailoutbox):
    settings.CONTACT_EMAIL = "equipe@botf.example"
    membre = creer_membre(email="centre@exemple.org")
    candidature = Candidature.objects.create(
        membre=membre, charte_signee_le=timezone.now(), statut=Candidature.Statut.ACCEPTEE,
        **{c: v for c, v in CANDIDATURE.items() if c != "charte"},
    )
    Candidature.objects.filter(pk=candidature.pk).update(renouvellement_le=timezone.localdate() + timedelta(days=20))
    mailoutbox.clear()

    call_command("rappeler_revues_centres", stdout=StringIO())
    call_command("rappeler_revues_centres", stdout=StringIO())

    assert sorted(m.to[0] for m in mailoutbox) == ["centre@exemple.org", "equipe@botf.example"]


@pytest.mark.django_db
def test_candidature_close_effacee_avec_ses_pieces(settings):
    membre = creer_membre(email="centre@exemple.org")
    candidature = Candidature.objects.create(
        membre=membre, charte_signee_le=timezone.now(), statut=Candidature.Statut.REFUSEE,
        **{c: v for c, v in CANDIDATURE.items() if c != "charte"},
    )
    piece = PieceJustificative.objects.create(candidature=candidature, fichier=SimpleUploadedFile("a.pdf", b"%PDF"))
    stockage, nom = piece.fichier.storage, piece.fichier.name
    Candidature.objects.filter(pk=candidature.pk).update(close_le=timezone.now() - timedelta(days=settings.CANDIDATURES_CLOSES_JOURS + 1))

    call_command("purger_donnees_personnelles", stdout=StringIO())

    assert not Candidature.objects.exists()
    assert not stockage.exists(nom)


@pytest.mark.django_db
def test_equipe_telecharge_les_pieces(settings):
    settings.ADMIN_DOUBLE_AUTH = False
    membre = creer_membre(email="centre@exemple.org")
    candidature = Candidature.objects.create(
        membre=membre, charte_signee_le=timezone.now(), **{c: v for c, v in CANDIDATURE.items() if c != "charte"}
    )
    piece = PieceJustificative.objects.create(candidature=candidature, fichier=SimpleUploadedFile("a.pdf", b"%PDF"))
    equipe = get_user_model().objects.create_superuser("admin", "admin@botf.example", "Mot-De-Passe-2026!")
    client = APIClient()
    client.force_authenticate(equipe)

    assert client.get(f"/api/centres/pieces/{piece.pk}/").status_code == 200
