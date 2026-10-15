import pytest
from rest_framework.test import APIClient

from core.models import Province, Rite


@pytest.fixture
def api():
    return APIClient()


@pytest.fixture
def ngounie(db):
    # Créée par la migration des référentiels.
    return Province.objects.get(slug="ngounie")


@pytest.fixture
def missoko(db):
    return Rite.objects.create(nom="Bwete Missoko")
