import gzip
from io import BytesIO

import pytest
from django.core.files.base import ContentFile
from django.core.management import call_command
from PIL import Image

from actualites.models import Actualite
from core.images import chemin_variante


@pytest.fixture(autouse=True)
def medias(settings, tmp_path):
    settings.MEDIA_ROOT = tmp_path
    settings.STORAGES = {**settings.STORAGES, "default": {"BACKEND": "django.core.files.storage.FileSystemStorage", "OPTIONS": {"location": tmp_path}}}


def image_jpeg(largeur=2000, hauteur=1500):
    tampon = BytesIO()
    Image.new("RGB", (largeur, hauteur), "darkgreen").save(tampon, "JPEG")
    return ContentFile(tampon.getvalue(), name="plantation.jpg")


def actualite(**champs):
    return Actualite.objects.create(
        type="actualite", titre="Campagne de plantation", slug="campagne", contenu="Texte complet " * 200,
        date_publication="2026-10-01", publie=True, **champs,
    )


@pytest.mark.django_db(transaction=True)
def test_image_declinee_en_webp_leger_a_l_enregistrement(api, settings, tmp_path):
    objet = actualite()
    objet.image.save("plantation.jpg", image_jpeg())

    for largeur in (480, 1200):
        variante = tmp_path / chemin_variante(objet.image.name, largeur)
        assert variante.exists()
        with Image.open(variante) as image:
            assert image.format == "WEBP" and image.width == largeur
    detail = api.get("/api/actualites/campagne/").json()
    assert detail["image_variantes"]["480"].endswith(f"{chemin_variante(objet.image.name, 480)}")


@pytest.mark.django_db
def test_commande_cree_les_variantes_manquantes(tmp_path):
    objet = actualite()
    objet.image.save("plantation.jpg", image_jpeg(), save=False)
    Actualite.objects.filter(pk=objet.pk).update(image=objet.image.name)

    call_command("generer_variantes")

    assert (tmp_path / chemin_variante(objet.image.name, 1200)).exists()


@pytest.mark.django_db
def test_liste_des_actualites_sans_le_texte_complet(api):
    actualite()

    liste = api.get("/api/actualites/").json()["results"]
    detail = api.get("/api/actualites/campagne/").json()

    assert "contenu" not in liste[0]
    assert detail["contenu"].startswith("Texte complet")


@pytest.mark.django_db
def test_api_publique_compressee_et_mise_en_cache(api):
    actualite()

    reponse = api.get("/api/actualites/campagne/", HTTP_ACCEPT_ENCODING="gzip")

    assert reponse["Content-Encoding"] == "gzip"
    assert gzip.decompress(reponse.content).startswith(b"{")
    assert "public" in reponse["Cache-Control"] and "max-age=300" in reponse["Cache-Control"]
    assert reponse.has_header("ETag")
    assert api.get("/api/actualites/campagne/", HTTP_IF_NONE_MATCH=reponse["ETag"]).status_code == 304


@pytest.mark.django_db
def test_reponses_privees_ni_compressees_ni_mises_en_cache(api):
    reponse = api.get("/api/boutique/achats/cs_inconnu/", HTTP_ACCEPT_ENCODING="gzip")

    assert not reponse.has_header("Content-Encoding")
    assert "no-store" in reponse["Cache-Control"]
