from datetime import timedelta
from io import StringIO

import pytest
from django.core.management import call_command
from django.utils import timezone

from plaidoyer.models import Acteur, DemandeMiseEnRelation, Recommandation


@pytest.fixture
def association(db):
    return Acteur.objects.create(nom="Association exemple", categorie=Acteur.Categorie.ASSOCIATION, mise_en_relation=True, publie=True)


@pytest.fixture
def ministere(db):
    return Acteur.objects.create(
        nom="Ministère exemple", categorie=Acteur.Categorie.INSTITUTION, page_contact="https://ministere.example/contact", publie=True
    )


def demande(acteur, **autres):
    return {"acteur": acteur.pk, "nom": "Awa", "email": "awa@exemple.org", "qui": "Doctorante en ethnobotanique.", "motif": "Entretien.", **autres}


@pytest.mark.django_db
def test_suivi_des_15_recommandations_publie(api):
    # Publié dès le 30 novembre 2026, à la demande de BOTF, pour relecture sur le site.
    donnees = api.get("/api/plaidoyer/suivi/").json()

    assert donnees["total"] == 15
    assert donnees["compte"] == {"realise": 2, "en_cours": 8, "a_faire": 5}


@pytest.mark.django_db
def test_suivi_compte_les_seules_recommandations_publiees(api):
    Recommandation.objects.exclude(intitule__startswith="Faire appel").exclude(intitule__startswith="Fixer").update(publie=False)

    donnees = api.get("/api/plaidoyer/suivi/").json()

    assert donnees["total"] == 2
    assert donnees["compte"] == {"realise": 1, "en_cours": 0, "a_faire": 1}
    assert list(donnees["parties"]) == ["cadre", "filiere"]
    assert [r["partie"] for r in donnees["recommandations"]] == ["cadre", "filiere"]


@pytest.mark.django_db
def test_annuaire_sans_coordonnees_et_filtrable(api, association, ministere):
    Acteur.objects.create(nom="Fiche en préparation", categorie=Acteur.Categorie.RECHERCHE)
    publiees_avant = Acteur.objects.publies().count()

    toutes = api.get("/api/acteurs/").json()
    institutions = api.get("/api/acteurs/", {"categorie": "institution"}).json()

    assert len(toutes) == publiees_avant
    assert "Fiche en préparation" not in {a["nom"] for a in toutes}
    assert ministere.nom in {a["nom"] for a in institutions}
    assert {a["categorie"] for a in institutions} == {"institution"}
    assert not {"email", "telephone", "notes"} & set(toutes[0])


@pytest.mark.django_db
def test_mise_en_relation_enregistree_et_transmise_a_botf(api, settings, mailoutbox, association, django_capture_on_commit_callbacks):
    settings.CONTACT_EMAIL = "contact@botf.example"

    with django_capture_on_commit_callbacks(execute=True):
        reponse = api.post("/api/plaidoyer/mises-en-relation/", demande(association), format="json", HTTP_ACCEPT_LANGUAGE="es")

    assert reponse.status_code == 201
    enregistree = DemandeMiseEnRelation.objects.get()
    assert (enregistree.statut, enregistree.acteur_nom, enregistree.langue) == ("recue", "Association exemple", "es")
    assert mailoutbox[0].to == ["contact@botf.example"]
    assert mailoutbox[0].reply_to == ["awa@exemple.org"]


@pytest.mark.django_db
def test_pas_de_mise_en_relation_avec_une_institution(api, ministere):
    reponse = api.post("/api/plaidoyer/mises-en-relation/", demande(ministere), format="json")

    assert reponse.status_code == 400
    assert "acteur" in reponse.json()
    assert not DemandeMiseEnRelation.objects.exists()


@pytest.mark.django_db
def test_demande_traitee_effacee_apres_le_delai(settings, association):
    traitee = DemandeMiseEnRelation.objects.create(acteur=association, nom="A", email="a@exemple.org", qui="x", motif="y", statut="transmise")
    assert traitee.close_le is not None and traitee.acteur_nom == "Association exemple"
    DemandeMiseEnRelation.objects.filter(pk=traitee.pk).update(close_le=timezone.now() - timedelta(days=settings.MISES_EN_RELATION_CLOSES_JOURS + 1))
    recue = DemandeMiseEnRelation.objects.create(acteur=association, nom="B", email="b@exemple.org", qui="x", motif="y")

    call_command("purger_donnees_personnelles", stdout=StringIO())

    assert list(DemandeMiseEnRelation.objects.all()) == [recue]


@pytest.mark.django_db
def test_annuaire_sans_acteur_lie_a_la_france_et_avec_ambio(api):
    fiches = api.get("/api/acteurs/").json()
    noms = {a["nom"] for a in fiches}

    assert not {a for a in fiches if a["pays"] == "France"}
    assert "Americans for Ibogaine" not in noms and "Ambassade de France" not in noms
    centres = api.get("/api/acteurs/", {"categorie": "centre"}).json()
    assert [(c["nom"], c["pays"], c["mise_en_relation"]) for c in centres] == [("Ambio Life Sciences", "Mexique et Malte", True)]


@pytest.mark.django_db
def test_durabilis_au_benin(api):
    fiche = next(a for a in api.get("/api/acteurs/").json() if a["nom"] == "Durabilis & Co Africa")
    assert fiche["pays"] == "Bénin"


@pytest.mark.django_db
def test_rapport_de_2012_cite_avec_son_auteur():
    assert not Acteur.objects.filter(source__contains="État des lieux 2012").exists()
    assert Acteur.objects.publies().filter(source__contains="Yann Guignon, Traits d'Union").exists()


@pytest.mark.django_db
def test_site_officiel_d_ambio(api):
    centres = api.get("/api/acteurs/", {"categorie": "centre"}).json()
    assert [c["site"] for c in centres] == ["https://ambio.life/"]
