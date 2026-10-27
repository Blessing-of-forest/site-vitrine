import datetime
from decimal import Decimal

import pytest

from chiffres.models import ChiffreCle


def creer_chiffre(**champs):
    valeurs = {
        "libelle": "Pieds d'iboga domestiqués",
        "valeur": Decimal("87670"),
        "rubrique": ChiffreCle.Rubrique.PLANTE,
        "source_libelle": "Rapport 2025–2026",
        "date_source": datetime.date(2026, 6, 30),
        "publie": True,
    }
    valeurs.update(champs)
    return ChiffreCle.objects.create(**valeurs)


@pytest.mark.django_db
def test_seuls_les_chiffres_publies_sont_exposes(api):
    creer_chiffre()
    creer_chiffre(libelle="Chiffre non vérifié", publie=False)

    reponse = api.get("/api/chiffres/")

    assert [c["libelle"] for c in reponse.json()] == ["Pieds d'iboga domestiqués"]


@pytest.mark.django_db
def test_chaque_chiffre_porte_sa_source_et_sa_date(api):
    creer_chiffre()

    chiffre = api.get("/api/chiffres/").json()[0]

    assert chiffre["source_libelle"] == "Rapport 2025–2026"
    assert chiffre["date_source"] == "2026-06-30"


@pytest.mark.django_db
def test_filtre_par_rubrique(api):
    creer_chiffre()
    creer_chiffre(libelle="Brevets surveillés", valeur=Decimal("1382"), rubrique=ChiffreCle.Rubrique.SAVOIRS)

    reponse = api.get("/api/chiffres/", {"rubrique": "savoirs"})

    assert [c["libelle"] for c in reponse.json()] == ["Brevets surveillés"]


@pytest.mark.django_db
def test_libelle_renvoye_dans_la_langue_demandee_avec_repli_francais(api):
    creer_chiffre(libelle_en="Domesticated iboga plants")
    creer_chiffre(libelle="Ruches installées", valeur=Decimal("198"))

    reponse = api.get("/api/chiffres/", HTTP_ACCEPT_LANGUAGE="en")

    assert sorted(c["libelle"] for c in reponse.json()) == ["Domesticated iboga plants", "Ruches installées"]


@pytest.mark.django_db
def test_chaque_chiffre_donne_son_illustration(api):
    creer_chiffre(illustration=ChiffreCle.Illustration.PIEDS)

    assert api.get("/api/chiffres/").json()[0]["illustration"] == "pieds"
