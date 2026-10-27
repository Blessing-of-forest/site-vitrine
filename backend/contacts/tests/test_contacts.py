from datetime import timedelta
from io import StringIO

import pytest
from django.core.management import call_command
from django.utils import timezone

from contacts import emails
from contacts.models import DemandePartenariat, InscriptionNewsletter

DEMANDE = {
    "organisation": "Fondation exemple",
    "type_partenariat": "fondation",
    "pays": "Suisse",
    "email": "programmes@fondation.example",
    "projet": "Financer une pépinière.",
}
SIGNALEMENT = {"type": "trafic", "lieu": "Ngounié", "description": "Camion chargé de racines vu à la sortie du village.", "email": "temoin@exemple.org"}


@pytest.mark.django_db
def test_demande_de_partenariat_enregistree_et_equipe_prevenue(api, settings, mailoutbox, django_capture_on_commit_callbacks):
    settings.CONTACT_EMAIL = "partenariats@botf.example"

    with django_capture_on_commit_callbacks(execute=True):
        reponse = api.post("/api/partenariats/", DEMANDE, format="json", HTTP_ACCEPT_LANGUAGE="en")

    assert reponse.status_code == 201
    demande = DemandePartenariat.objects.get()
    assert (demande.statut, demande.langue) == (DemandePartenariat.Statut.NOUVELLE, "en")
    assert mailoutbox[0].to == ["partenariats@botf.example"]
    assert mailoutbox[0].reply_to == ["programmes@fondation.example"]
    assert "Fondation exemple" in mailoutbox[0].subject


@pytest.mark.django_db
def test_demande_de_partenariat_incomplete_refusee(api):
    reponse = api.post("/api/partenariats/", {**DEMANDE, "type_partenariat": "inconnu", "email": "pas-un-email"}, format="json")

    assert reponse.status_code == 400
    assert {"type_partenariat", "email"} <= set(reponse.json())
    assert not DemandePartenariat.objects.exists()


@pytest.mark.django_db
def test_demande_close_datee_puis_effacee_apres_le_delai(settings):
    demande = DemandePartenariat.objects.create(**DEMANDE, statut=DemandePartenariat.Statut.CLOSE)
    assert demande.close_le is not None
    DemandePartenariat.objects.filter(pk=demande.pk).update(close_le=timezone.now() - timedelta(days=settings.PARTENARIATS_CLOS_JOURS + 1))
    ouverte = DemandePartenariat.objects.create(**DEMANDE)

    call_command("purger_donnees_personnelles", stdout=StringIO())

    assert list(DemandePartenariat.objects.all()) == [ouverte]


@pytest.mark.django_db
def test_signalement_transmis_par_e_mail_avec_une_reference(api, settings, mailoutbox):
    settings.SIGNALEMENT_EMAIL = "veille@botf.example"

    reponse = api.post("/api/signalements/", SIGNALEMENT, format="json")

    assert reponse.status_code == 201
    reference = reponse.json()["reference"]
    assert reference.startswith("SIG-")
    assert mailoutbox[0].to == ["veille@botf.example"]
    assert reference in mailoutbox[0].subject
    assert mailoutbox[0].reply_to == ["temoin@exemple.org"]


@pytest.mark.django_db
def test_signalement_anonyme_ne_transmet_pas_l_e_mail(api, settings, mailoutbox):
    settings.SIGNALEMENT_EMAIL = "veille@botf.example"

    api.post("/api/signalements/", {**SIGNALEMENT, "anonyme": True}, format="json")

    assert "temoin@exemple.org" not in mailoutbox[0].body
    assert not mailoutbox[0].reply_to


@pytest.mark.django_db
def test_signalement_non_transmis_le_dit(api, monkeypatch):
    def panne(*args):
        raise OSError("serveur d'e-mail injoignable")

    monkeypatch.setattr(emails, "transmettre_signalement", panne)

    assert api.post("/api/signalements/", SIGNALEMENT, format="json").status_code == 503


@pytest.mark.django_db
def test_inscription_newsletter_confirmee_par_le_lien_recu(api, settings, mailoutbox):
    settings.FRONTEND_URL = "https://blessingsoftheforest.org"

    reponse = api.post("/api/newsletter/", {"email": "Lectrice@Exemple.org", "langue": "es"}, format="json")

    assert reponse.status_code == 202
    inscription = InscriptionNewsletter.objects.get()
    assert (inscription.email, inscription.confirmee_le) == ("lectrice@exemple.org", None)
    assert f"https://blessingsoftheforest.org/es/newsletter?confirmer={inscription.jeton}" in mailoutbox[0].body

    assert api.post("/api/newsletter/confirmer/", {"jeton": str(inscription.jeton)}, format="json").status_code == 200
    inscription.refresh_from_db()
    assert inscription.confirmee_le is not None


@pytest.mark.django_db
def test_inscription_newsletter_ne_revele_pas_les_abonnes(api, mailoutbox):
    InscriptionNewsletter.objects.create(email="abonne@exemple.org", confirmee_le=timezone.now())

    reponse = api.post("/api/newsletter/", {"email": "abonne@exemple.org"}, format="json")

    assert reponse.status_code == 202
    assert mailoutbox == []
    assert InscriptionNewsletter.objects.count() == 1


@pytest.mark.django_db
def test_desinscription_efface_l_adresse(api):
    inscription = InscriptionNewsletter.objects.create(email="abonne@exemple.org", confirmee_le=timezone.now())

    assert api.post("/api/newsletter/desinscrire/", {"jeton": str(inscription.jeton)}, format="json").status_code == 200
    assert not InscriptionNewsletter.objects.exists()
    assert api.post("/api/newsletter/confirmer/", {"jeton": str(inscription.jeton)}, format="json").status_code == 404


@pytest.mark.django_db
def test_inscriptions_jamais_confirmees_effacees(settings):
    oubliee = InscriptionNewsletter.objects.create(email="oubli@exemple.org")
    InscriptionNewsletter.objects.filter(pk=oubliee.pk).update(inscrite_le=timezone.now() - timedelta(days=settings.NEWSLETTER_NON_CONFIRMEES_JOURS + 1))
    abonnee = InscriptionNewsletter.objects.create(email="abonne@exemple.org", confirmee_le=timezone.now() - timedelta(days=400))

    call_command("purger_donnees_personnelles", stdout=StringIO())

    assert list(InscriptionNewsletter.objects.all()) == [abonnee]
