from decimal import Decimal

import pytest

from projets.models import Association, PhotoAssociation


@pytest.fixture
def ebando(ngounie):
    return Association.objects.create(
        nom="Ebando",
        slug="ebando",
        province=ngounie,
        village="Mimongo",
        latitude=Decimal("-1.627384"),
        longitude=Decimal("11.604912"),
        referent="Référent Ebando",
        contact_email="contact@ebando.example",
        publie=True,
    )


@pytest.mark.django_db
def test_carte_arrondit_les_positions_a_l_echelle_du_village(api, ebando):
    carte = api.get("/api/associations/carte/").json()

    assert carte["type"] == "FeatureCollection"
    assert carte["features"][0]["geometry"]["coordinates"] == [11.6, -1.63]


@pytest.mark.django_db
def test_carte_ignore_les_associations_sans_position_ou_non_publiees(api, ngounie, ebando):
    Association.objects.create(nom="Sans position", slug="sans-position", province=ngounie, publie=True)
    Association.objects.create(nom="Brouillon", slug="brouillon", province=ngounie, latitude=1, longitude=11, publie=False)

    carte = api.get("/api/associations/carte/").json()

    assert [f["properties"]["slug"] for f in carte["features"]] == ["ebando"]


@pytest.mark.django_db
def test_carte_et_liste_acceptent_les_memes_filtres(api, ebando):
    assert api.get("/api/associations/carte/", {"province": "estuaire"}).json()["features"] == []
    assert len(api.get("/api/associations/", {"province": "ngounie"}).json()) == 1


@pytest.mark.django_db
def test_contact_masque_sans_accord_de_l_association(api, ebando):
    assert api.get("/api/associations/ebando/").json()["contact"] is None

    ebando.contact_public = True
    ebando.save()

    assert api.get("/api/associations/ebando/").json()["contact"]["email"] == "contact@ebando.example"


@pytest.mark.django_db
def test_photo_sans_autorisation_jamais_affichee(api, ebando):
    PhotoAssociation.objects.create(association=ebando, image="a.webp", texte_alternatif="Plantation", autorisation_obtenue=True)
    PhotoAssociation.objects.create(association=ebando, image="b.webp", texte_alternatif="Cérémonie", autorisation_obtenue=False)

    photos = api.get("/api/associations/ebando/").json()["photos"]

    assert [p["texte_alternatif"] for p in photos] == ["Plantation"]


@pytest.mark.django_db
def test_fiche_expose_la_position_arrondie_et_jamais_la_position_exacte(api, ebando):
    fiche = api.get("/api/associations/ebando/").json()

    assert fiche["position"] == {"longitude": 11.6, "latitude": -1.63}
    assert "latitude" not in fiche and "longitude" not in fiche
