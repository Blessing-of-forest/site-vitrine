import pytest
from django.contrib.auth import get_user_model

from charte.models import Signataire

SIGNATURE = {
    "organisation": "Université exemple",
    "pays": "Canada",
    "categorie": "chercheurs",
    "nom_contact": "Responsable recherche",
    "email": "recherche@universite.example",
    "accepte_charte": True,
}


@pytest.mark.django_db
def test_signature_enregistree_en_attente_de_validation(api):
    reponse = api.post("/api/charte/signataires/", SIGNATURE, format="json")

    assert reponse.status_code == 201
    assert Signataire.objects.get().statut == Signataire.Statut.EN_ATTENTE
    assert "email" not in reponse.json()


@pytest.mark.django_db
def test_signature_refusee_sans_acceptation_de_la_charte(api):
    reponse = api.post("/api/charte/signataires/", {**SIGNATURE, "accepte_charte": False}, format="json")

    assert reponse.status_code == 400
    assert not Signataire.objects.exists()


@pytest.mark.django_db
def test_liste_publique_ne_montre_que_les_valides_sans_donnees_personnelles(api):
    api.post("/api/charte/signataires/", SIGNATURE, format="json")
    api.post("/api/charte/signataires/", {**SIGNATURE, "organisation": "Clinique exemple"}, format="json")
    validateur = get_user_model().objects.create_user("equipe-botf")
    Signataire.objects.get(organisation="Université exemple").valider(validateur)

    liste = api.get("/api/charte/signataires/").json()

    assert [s["organisation"] for s in liste] == ["Université exemple"]
    assert not {"email", "nom_contact", "message"} & set(liste[0])
