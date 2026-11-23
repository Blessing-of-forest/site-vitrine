import pytest
from django.core.cache import cache
from rest_framework.test import APIClient

URL = "/api/carte-brevets/"


@pytest.fixture(autouse=True)
def cache_vide():
    cache.clear()


@pytest.mark.django_db
def test_carte_publique_sans_connexion():
    reponse = APIClient().get(URL)
    assert reponse.status_code == 200
    assert reponse["Cache-Control"] == "public, max-age=3600"
    assert "X-Robots-Tag" not in reponse
    donnees = reponse.json()
    assert len(donnees["rows"]) == 1382
    assert donnees["meta"]["asof"] == "21 mai 2026"


@pytest.mark.django_db
def test_ancienne_route_de_gestion_retiree():
    assert APIClient().get("/api/gestion/carte-brevets/").status_code == 404
