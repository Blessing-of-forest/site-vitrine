import datetime

import pytest
from django.core.exceptions import ValidationError
from django.utils import timezone

from actualites.models import Actualite


def actualite(**champs):
    valeurs = {"titre": "Titre", "slug": champs.get("slug", "titre"), "date_publication": datetime.date(2026, 9, 1), "publie": True}
    valeurs.update(champs)
    return Actualite(**valeurs)


@pytest.mark.django_db
def test_article_de_presse_exige_media_lien_et_fiche():
    with pytest.raises(ValidationError) as erreur:
        actualite(type=Actualite.Type.PRESSE).full_clean()

    assert {"media_nom", "lien_externe", "resume", "acteurs", "enjeu"} <= set(erreur.value.message_dict)


@pytest.mark.django_db
def test_evenement_exige_date_et_lieu():
    with pytest.raises(ValidationError) as erreur:
        actualite(type=Actualite.Type.EVENEMENT).full_clean()

    assert {"date_debut", "lieu"} <= set(erreur.value.message_dict)


@pytest.mark.django_db
def test_production_exige_un_media_ou_un_pdf():
    with pytest.raises(ValidationError) as erreur:
        actualite(type=Actualite.Type.PRODUCTION, format=Actualite.Format.TRIBUNE).full_clean()

    assert "url_media" in erreur.value.message_dict


@pytest.mark.django_db
def test_filtre_a_venir_ne_garde_que_les_evenements_futurs_par_date(api):
    maintenant = timezone.now()
    actualite(type=Actualite.Type.EVENEMENT, slug="assises", lieu="Libreville", date_debut=maintenant + datetime.timedelta(days=60)).save()
    actualite(type=Actualite.Type.EVENEMENT, slug="denver", lieu="Denver", date_debut=maintenant - datetime.timedelta(days=400)).save()
    actualite(
        type=Actualite.Type.EVENEMENT,
        slug="en-cours",
        lieu="Genève",
        date_debut=maintenant - datetime.timedelta(days=1),
        date_fin=maintenant + datetime.timedelta(days=1),
    ).save()
    actualite(type=Actualite.Type.ACTUALITE, slug="nouvelle", contenu="Texte").save()

    slugs = [a["slug"] for a in api.get("/api/actualites/", {"a_venir": "true"}).json()["results"]]

    assert slugs == ["en-cours", "assises"]


@pytest.mark.django_db
def test_filtre_par_type(api):
    actualite(type=Actualite.Type.ACTUALITE, slug="nouvelle", contenu="Texte").save()
    actualite(type=Actualite.Type.PRESSE, slug="rfi", media_nom="RFI", lien_externe="https://rfi.fr", resume="Résumé").save()

    slugs = [a["slug"] for a in api.get("/api/actualites/", {"type": "presse"}).json()["results"]]

    assert slugs == ["rfi"]
