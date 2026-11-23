import pytest
from django.contrib.auth import get_user_model
from django.core.cache import cache
from rest_framework.test import APIClient

from site_web.tests.test_gestion import client_connecte

URL = "/api/gestion/carte-brevets/"


@pytest.fixture(autouse=True)
def reglages(settings):
    settings.ADMIN_DOUBLE_AUTH = True
    cache.clear()


@pytest.mark.django_db
def test_carte_refusee_sans_session():
    reponse = APIClient().get(URL)
    assert reponse.status_code in (401, 403)
    assert b"US20240084344A1" not in reponse.content


@pytest.mark.django_db
def test_carte_refusee_sans_double_authentification():
    utilisateur = get_user_model().objects.create_user("sans2fa", "sans2fa@exemple.org", "mot-de-passe-solide-2026", is_staff=True)
    client = APIClient()
    client.force_login(utilisateur)
    assert client.get(URL).status_code == 403


@pytest.mark.django_db
def test_carte_refusee_a_un_compte_hors_equipe():
    utilisateur = get_user_model().objects.create_user("visiteur", "visiteur@exemple.org", "mot-de-passe-solide-2026")
    client = APIClient()
    client.force_login(utilisateur)
    assert client.get(URL).status_code == 403


@pytest.mark.django_db
def test_carte_servie_a_l_equipe_sans_cache_ni_indexation():
    reponse = client_connecte("redactrice", "Rédaction").get(URL)
    assert reponse.status_code == 200
    assert reponse["Cache-Control"] == "private, no-store"
    assert reponse["X-Robots-Tag"] == "noindex, nofollow"
    donnees = reponse.json()
    assert len(donnees["rows"]) == 1382
    assert donnees["meta"]["asof"] == "21 mai 2026"
