import pytest
from django.core.files.storage import FileSystemStorage
from django.core.files.uploadedfile import SimpleUploadedFile

from forum.models import Contribution, Rubrique
from membres.models import Membre
from membres.tests.test_membres import connecter, creer_membre

TEXTE = "Les ayants droit doivent être désignés par les communautés elles-mêmes, village par village."


@pytest.fixture(autouse=True)
def stockage_temporaire(monkeypatch, tmp_path):
    # Le stockage privé est fixé au chargement du modèle : on le remplace pour ne rien écrire dans le projet.
    monkeypatch.setattr(Contribution._meta.get_field("document"), "storage", FileSystemStorage(location=tmp_path))


@pytest.mark.django_db
def test_quatre_discussions_publiques(api):
    rubriques = api.get("/api/forum/rubriques/").json()

    assert [r["slug"] for r in rubriques] == ["ayants-droit", "quantites", "statut-culture", "partage-avantages"]
    assert rubriques[0]["contributions"] == 0


@pytest.mark.django_db
def test_contribution_relue_avant_publication(settings, mailoutbox, django_capture_on_commit_callbacks):
    settings.CONTACT_EMAIL = "equipe@botf.example"
    creer_membre()
    client, _ = connecter()
    document = SimpleUploadedFile("note.pdf", b"%PDF-1.4 note", content_type="application/pdf")

    with django_capture_on_commit_callbacks(execute=True):
        reponse = client.post("/api/forum/contributions/", {"rubrique": "ayants-droit", "texte": TEXTE, "document": document}, format="multipart")

    assert reponse.status_code == 201 and reponse.json()["statut"] == "en_attente"
    assert mailoutbox[0].to == ["equipe@botf.example"]
    assert client.get("/api/forum/contributions/").json()["count"] == 0
    assert client.get("/api/forum/contributions/miennes/").json()["results"][0]["statut"] == "en_attente"

    contribution = Contribution.objects.get()
    with django_capture_on_commit_callbacks(execute=True):
        contribution.statut = Contribution.Statut.PUBLIEE
        contribution.save()
    assert mailoutbox[-1].to == ["awa@exemple.org"]

    publiees = client.get("/api/forum/contributions/", {"rubrique": "ayants-droit"}).json()
    assert publiees["count"] == 1 and publiees["results"][0]["auteur"]["nom"] == "Awa Ndong"
    assert client.get(f"/api/forum/contributions/{contribution.pk}/document/").status_code == 200


@pytest.mark.django_db
def test_lecture_reservee_aux_membres_par_defaut(api, settings):
    rubrique = Rubrique.objects.get(slug="quantites")
    Contribution.objects.create(rubrique=rubrique, membre=creer_membre(), texte=TEXTE, statut="publiee")

    assert api.get("/api/forum/contributions/").status_code == 403
    settings.FORUM_LECTURE_PUBLIQUE = True
    assert api.get("/api/forum/contributions/").json()["count"] == 1


@pytest.mark.django_db
def test_seuls_les_membres_valides_contribuent_sans_spam():
    creer_membre(Membre.Statut.EN_ATTENTE)
    en_attente, _ = connecter()
    refus = en_attente.post("/api/forum/contributions/", {"rubrique": "quantites", "texte": TEXTE}, format="json")
    assert refus.status_code == 403

    Membre.objects.update(statut=Membre.Statut.VALIDE)
    liens = " ".join(f"https://site{i}.example" for i in range(5))
    trop_de_liens = en_attente.post("/api/forum/contributions/", {"rubrique": "quantites", "texte": f"{TEXTE} {liens}"}, format="json")
    robot = en_attente.post("/api/forum/contributions/", {"rubrique": "quantites", "texte": TEXTE, "site_web": "x"}, format="json")
    Rubrique.objects.filter(slug="quantites").update(ouverte=False)
    fermee = en_attente.post("/api/forum/contributions/", {"rubrique": "quantites", "texte": TEXTE}, format="json")

    assert trop_de_liens.status_code == 400
    assert robot.status_code == 201
    assert fermee.status_code == 400
    assert not Contribution.objects.exists()


@pytest.mark.django_db
def test_contribution_reste_sans_nom_apres_suppression_du_compte(api, settings):
    settings.FORUM_LECTURE_PUBLIQUE = True
    membre = creer_membre()
    Contribution.objects.create(rubrique=Rubrique.objects.first(), membre=membre, texte=TEXTE, statut="publiee")

    membre.utilisateur.delete()

    assert api.get("/api/forum/contributions/").json()["results"][0]["auteur"] is None
