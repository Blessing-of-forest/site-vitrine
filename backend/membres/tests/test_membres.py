import re
from datetime import timedelta
from io import StringIO

import pytest
from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.utils import timezone
from rest_framework.test import APIClient

from membres.models import Membre

MOT_DE_PASSE = "Iboga-Foret-2026!"
INSCRIPTION = {
    "nom": "Awa Ndong",
    "organisation": "Association des tradipraticiens",
    "pays": "Gabon",
    "profil": "traditionniste",
    "email": "Awa@Exemple.org",
    "mot_de_passe": MOT_DE_PASSE,
    "consentement": True,
}


def lien(mail, parametre):
    return re.search(rf"[?&]{parametre}=([^\s&]+)", mail.body).group(1)


def connecter(email="awa@exemple.org", mot_de_passe=MOT_DE_PASSE):
    client = APIClient(enforce_csrf_checks=True)
    client.get("/api/membres/moi/")
    jeton = client.cookies["csrftoken"].value
    reponse = client.post("/api/membres/connexion/", {"email": email, "mot_de_passe": mot_de_passe}, format="json", HTTP_X_CSRFTOKEN=jeton)
    client.credentials(HTTP_X_CSRFTOKEN=client.cookies["csrftoken"].value)
    return client, reponse


def creer_membre(statut=Membre.Statut.VALIDE, email="awa@exemple.org", **autres):
    utilisateur = get_user_model().objects.create_user(username=email, email=email, password=MOT_DE_PASSE)
    valeurs = {"nom": "Awa Ndong", "pays": "Gabon", "profil": "traditionniste", "consentement_le": timezone.now(), "statut": statut, **autres}
    return Membre.objects.create(utilisateur=utilisateur, **valeurs)


@pytest.mark.django_db
def test_inscription_confirmation_puis_validation_par_botf(api, settings, mailoutbox, django_capture_on_commit_callbacks):
    settings.CONTACT_EMAIL = "equipe@botf.example"
    with django_capture_on_commit_callbacks(execute=True):
        reponse = api.post("/api/membres/inscription/", {**INSCRIPTION, "langue": "en"}, format="json")
    assert reponse.status_code == 201
    membre = Membre.objects.get()
    assert (membre.statut, membre.utilisateur.username, membre.utilisateur.is_staff, membre.langue) == ("a_confirmer", "awa@exemple.org", False, "en")
    assert "/en/espace-membre?confirmer=" in mailoutbox[0].body

    # Adresse non confirmée : pas de connexion, un nouveau lien part.
    with django_capture_on_commit_callbacks(execute=True):
        _, refus = connecter()
    assert refus.status_code == 403 and len(mailoutbox) == 2

    with django_capture_on_commit_callbacks(execute=True):
        confirme = api.post("/api/membres/confirmer/", {"jeton": lien(mailoutbox[0], "confirmer")}, format="json")
    assert confirme.json()["statut"] == "en_attente"
    assert mailoutbox[-1].to == ["equipe@botf.example"]

    with django_capture_on_commit_callbacks(execute=True):
        membre.refresh_from_db()
        membre.statut = Membre.Statut.VALIDE
        membre.save()
    assert mailoutbox[-1].to == ["awa@exemple.org"] and "approved" in mailoutbox[-1].subject

    client, connexion = connecter()
    assert connexion.status_code == 200 and connexion.json()["membre"]["statut"] == "valide"
    assert client.get("/api/membres/moi/").json()["connecte"] is True


@pytest.mark.django_db
def test_inscription_refusee_sans_consentement_et_robot_ignore(api):
    sans_accord = api.post("/api/membres/inscription/", {**INSCRIPTION, "consentement": False}, format="json")
    robot = api.post("/api/membres/inscription/", {**INSCRIPTION, "site_web": "http://spam.example"}, format="json")

    assert sans_accord.status_code == 400 and "consentement" in sans_accord.json()
    assert robot.status_code == 201
    assert not Membre.objects.exists()


@pytest.mark.django_db
def test_adresse_deja_inscrite_meme_reponse_et_titulaire_prevenu(api, mailoutbox, django_capture_on_commit_callbacks):
    creer_membre()
    with django_capture_on_commit_callbacks(execute=True):
        reponse = api.post("/api/membres/inscription/", INSCRIPTION, format="json")

    assert reponse.status_code == 201
    assert Membre.objects.count() == 1
    assert "déjà un compte" in mailoutbox[0].body


@pytest.mark.django_db
def test_equipe_et_comptes_refuses_n_utilisent_pas_la_connexion_membre():
    get_user_model().objects.create_user(username="redactrice", email="r@botf.example", password=MOT_DE_PASSE, is_staff=True)
    creer_membre(Membre.Statut.REFUSE, email="refuse@exemple.org")

    _, equipe = connecter("r@botf.example")
    _, refuse = connecter("refuse@exemple.org")

    assert equipe.status_code == 400
    assert refuse.status_code == 403


@pytest.mark.django_db
def test_mot_de_passe_oublie_puis_reinitialise(api, mailoutbox, django_capture_on_commit_callbacks):
    creer_membre()
    with django_capture_on_commit_callbacks(execute=True):
        api.post("/api/membres/mot-de-passe/oubli/", {"email": "awa@exemple.org"}, format="json")
        inconnu = api.post("/api/membres/mot-de-passe/oubli/", {"email": "personne@exemple.org"}, format="json")
    assert inconnu.status_code == 200 and len(mailoutbox) == 1

    jeton = lien(mailoutbox[0], "reinitialiser")
    reponse = api.post("/api/membres/mot-de-passe/reinitialiser/", {"jeton": jeton, "nouveau": "Nouveau-Mot-2026!"}, format="json")
    reutilise = api.post("/api/membres/mot-de-passe/reinitialiser/", {"jeton": jeton, "nouveau": "Autre-Mot-2026!"}, format="json")

    assert reponse.status_code == 200
    assert reutilise.status_code == 400
    assert connecter(mot_de_passe="Nouveau-Mot-2026!")[1].status_code == 200


@pytest.mark.django_db
def test_profil_modifiable_et_compte_supprimable():
    membre = creer_membre()
    client, _ = connecter()

    modifie = client.patch("/api/membres/moi/", {"organisation": "Ebando", "statut": "valide"}, format="json")
    mauvais = client.delete("/api/membres/moi/", {"mot_de_passe": "faux"}, format="json")
    supprime = client.delete("/api/membres/moi/", {"mot_de_passe": MOT_DE_PASSE}, format="json")

    assert modifie.json()["organisation"] == "Ebando"
    assert mauvais.status_code == 400
    assert supprime.status_code == 204
    assert not Membre.objects.filter(pk=membre.pk).exists()
    assert not get_user_model().objects.filter(username="awa@exemple.org").exists()


@pytest.mark.django_db
def test_comptes_jamais_confirmes_ou_refuses_effaces(settings):
    ancien = creer_membre(Membre.Statut.A_CONFIRMER, email="ancien@exemple.org")
    Membre.objects.filter(pk=ancien.pk).update(cree_le=timezone.now() - timedelta(days=settings.MEMBRES_NON_CONFIRMES_JOURS + 1))
    refuse = creer_membre(Membre.Statut.REFUSE, email="refuse@exemple.org")
    Membre.objects.filter(pk=refuse.pk).update(statut_change_le=timezone.now() - timedelta(days=settings.MEMBRES_REFUSES_JOURS + 1))
    recent = creer_membre(Membre.Statut.A_CONFIRMER, email="recent@exemple.org")

    call_command("purger_donnees_personnelles", stdout=StringIO())

    assert list(Membre.objects.all()) == [recent]
    assert get_user_model().objects.count() == 1
