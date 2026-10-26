import pytest
from django.urls import reverse


@pytest.mark.django_db
def test_sante_repond_ok(client):
    reponse = client.get(reverse("sante"))

    assert reponse.status_code == 200
    assert reponse.json() == {"statut": "ok", "base": "ok"}


def test_schema_openapi_disponible_pour_l_equipe(client, admin_user):
    client.force_login(admin_user)
    reponse = client.get(reverse("schema"))

    assert reponse.status_code == 200
