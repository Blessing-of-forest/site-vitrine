import datetime

import pytest
from django.core.exceptions import ValidationError

from projets.models import Association
from temoignages.models import Declaration, Temoignage


@pytest.fixture
def temoignage(ngounie, missoko):
    return Temoignage(
        titre="Ce que l'iboga transmet",
        slug="ce-que-l-iboga-transmet",
        nom_affiche="Maître de rite, Ngounié",
        type_media=Temoignage.TypeMedia.VIDEO,
        media_url="https://youtu.be/exemple",
        transcription="Texte en langue d'origine",
        traduction="Traduction française",
        langue_origine="punu",
        date_recueil=datetime.date(2026, 5, 2),
        lieu="Mimongo",
        province=ngounie,
        rite=missoko,
        collecteur="Chargée de collecte",
        traducteur="Traducteur 1",
        reference_consentement="REG-2026-014",
    )


@pytest.mark.django_db
def test_publication_impossible_sans_validation_communautaire(temoignage):
    temoignage.statut = Temoignage.Statut.PUBLIE

    with pytest.raises(ValidationError) as erreur:
        temoignage.full_clean()

    assert {"autorite_validation", "date_validation", "relecteur_traduction"} <= set(erreur.value.message_dict)


@pytest.mark.django_db
def test_contenu_sacre_exige_l_accord_des_detenteurs_du_rite(temoignage):
    temoignage.statut = Temoignage.Statut.PUBLIE
    temoignage.autorite_validation = "Siège Maghanga Ma Nzambe"
    temoignage.date_validation = datetime.date(2026, 6, 1)
    temoignage.relecteur_traduction = "Traducteur 2"
    temoignage.contenu_sacre = True

    with pytest.raises(ValidationError) as erreur:
        temoignage.full_clean()

    assert "accord_detenteurs_rite" in erreur.value.message_dict


@pytest.mark.django_db
def test_demande_de_retrait_bloque_la_publication(temoignage):
    temoignage.statut = Temoignage.Statut.PUBLIE
    temoignage.autorite_validation = "Bureau élu"
    temoignage.date_validation = datetime.date(2026, 6, 1)
    temoignage.relecteur_traduction = "Traducteur 2"
    temoignage.date_demande_retrait = datetime.date(2026, 7, 1)

    with pytest.raises(ValidationError) as erreur:
        temoignage.full_clean()

    assert "statut" in erreur.value.message_dict


@pytest.mark.django_db
def test_api_n_expose_que_les_temoignages_publies_sans_donnees_internes(api, temoignage):
    temoignage.save()
    Temoignage.objects.filter(pk=temoignage.pk).update(
        statut=Temoignage.Statut.PUBLIE, autorite_validation="Bureau élu", date_validation=datetime.date(2026, 6, 1)
    )
    brouillon = Temoignage.objects.get(pk=temoignage.pk)
    brouillon.pk = None
    brouillon.slug = "brouillon"
    brouillon.statut = Temoignage.Statut.EN_VALIDATION
    brouillon.save()

    resultats = api.get("/api/temoignages/").json()["results"]

    assert [t["slug"] for t in resultats] == ["ce-que-l-iboga-transmet"]
    assert resultats[0]["verifie"] is True
    assert not {"reference_consentement", "collecteur", "traducteur"} & set(resultats[0])


@pytest.mark.django_db
def test_declarations_publiees_avec_lien_vers_les_seules_fiches_publiees(api):
    maghanga = Association.objects.create(nom="Maghanga Ma Nzambé", slug="maghanga-ma-nzambe", publie=True)
    yazo = Association.objects.create(nom="Y'Azo Communauté", slug="yazo-communaute", publie=False)
    declaration = Declaration.objects.create(
        titre="Iboga Voices from Gabon", slug="iboga-voices", intervenant="", resume="Résumé",
        url_video="https://youtu.be/WkXfGX4Wcn8", publie=True,
    )
    declaration.organisations.set([maghanga, yazo])
    Declaration.objects.create(titre="Brouillon", slug="brouillon", resume="x", url_video="https://youtu.be/x")

    resultats = api.get("/api/declarations/").json()

    assert [d["slug"] for d in resultats] == ["iboga-voices"]
    assert sorted(resultats[0]["organisations"], key=lambda o: o["nom"]) == [
        {"nom": "Maghanga Ma Nzambé", "slug": "maghanga-ma-nzambe"},
        {"nom": "Y'Azo Communauté", "slug": None},
    ]
