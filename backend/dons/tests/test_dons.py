import hashlib
import hmac
import json
import time
from decimal import Decimal
from types import SimpleNamespace

import pytest
import stripe
from django.core.cache import cache

from dons import paiement
from dons.models import Don, Versement

SECRET = "whsec_test_botf"
FORMULAIRE = {"frequence": "ponctuel", "montant": "50", "nom": "Ada Donatrice", "email": "ada@exemple.org", "newsletter": True}


@pytest.fixture(autouse=True)
def reglages(db, settings):
    settings.STRIPE_WEBHOOK_SECRET = SECRET
    settings.STRIPE_PUBLISHABLE_KEY = "pk_test_botf"
    settings.FRONTEND_URL = "https://site.exemple"
    cache.clear()


@pytest.fixture
def sessions(monkeypatch):
    """Remplace l'appel à Stripe et garde les paramètres envoyés."""
    envoyes = []

    def creer(params):
        envoyes.append(params)
        return SimpleNamespace(id=f"cs_test_{len(envoyes)}", url=f"https://checkout.stripe.com/c/pay/cs_test_{len(envoyes)}")

    monkeypatch.setattr(paiement, "client", lambda: SimpleNamespace(v1=SimpleNamespace(checkout=SimpleNamespace(sessions=SimpleNamespace(create=creer)))))
    return envoyes


def envoyer_webhook(api, type_, objet, signature=None):
    contenu = json.dumps({"id": "evt_test", "type": type_, "created": int(time.time()), "data": {"object": objet}})
    horodatage = int(time.time())
    signature = signature or hmac.new(SECRET.encode(), f"{horodatage}.{contenu}".encode(), hashlib.sha256).hexdigest()
    return api.post("/api/stripe/webhook/", contenu, content_type="application/json", HTTP_STRIPE_SIGNATURE=f"t={horodatage},v1={signature}")


def don_en_attente(api, sessions, **champs):
    reponse = api.post("/api/dons/", {**FORMULAIRE, **champs}, format="json")
    assert reponse.status_code == 201, reponse.json()
    return Don.objects.get(stripe_session_id=f"cs_test_{len(sessions)}")


@pytest.mark.django_db
def test_configuration_donne_montants_suggeres_et_cle_publique(api):
    configuration = api.get("/api/dons/configuration/").json()

    assert configuration["montants"] == {"ponctuel": [20, 50, 100], "mensuel": [10, 25, 50]}
    assert configuration["minimum"] == 5
    assert configuration["cle_publique"] == "pk_test_botf"


@pytest.mark.django_db
def test_don_ponctuel_ouvre_un_paiement_stripe_dans_la_langue_du_donateur(api, sessions):
    reponse = api.post("/api/dons/", {**FORMULAIRE, "langue": "en"}, format="json")

    assert reponse.json() == {"url": "https://checkout.stripe.com/c/pay/cs_test_1"}
    don = Don.objects.get()
    assert (don.statut, don.montant, don.langue, don.newsletter) == (Don.Statut.EN_ATTENTE, Decimal("50"), "en", True)
    params = sessions[0]
    assert params["mode"] == "payment"
    assert params["managed_payments"] == {"enabled": False}
    assert params["line_items"][0]["price_data"]["unit_amount"] == 5000
    assert params["line_items"][0]["price_data"]["product_data"]["name"] == "Donation to Blessings of the Forest"
    assert params["metadata"] == {"don_id": str(don.pk)}
    assert params["success_url"] == "https://site.exemple/en/don/merci?session_id={CHECKOUT_SESSION_ID}"


@pytest.mark.django_db
def test_don_mensuel_cree_un_abonnement(api, sessions):
    don = don_en_attente(api, sessions, frequence="mensuel", montant="25")

    params = sessions[0]
    assert params["mode"] == "subscription"
    assert params["line_items"][0]["price_data"]["recurring"] == {"interval": "month"}
    assert params["subscription_data"]["metadata"] == {"don_id": str(don.pk)}


@pytest.mark.django_db
@pytest.mark.parametrize("montant", ["4.99", "10000.01"])
def test_montant_hors_limites_refuse(api, sessions, montant):
    reponse = api.post("/api/dons/", {**FORMULAIRE, "montant": montant}, format="json")

    assert reponse.status_code == 400
    assert not sessions and not Don.objects.exists()


@pytest.mark.django_db
def test_stripe_indisponible_ne_laisse_pas_de_don_orphelin(api, monkeypatch):
    def panne():
        raise stripe.APIConnectionError("réseau")

    monkeypatch.setattr(paiement, "creer_session_checkout", lambda don: panne())

    reponse = api.post("/api/dons/", FORMULAIRE, format="json")

    assert reponse.status_code == 503
    assert not Don.objects.exists()


@pytest.mark.django_db
def test_webhook_refuse_une_signature_invalide(api, sessions):
    don = don_en_attente(api, sessions)

    reponse = envoyer_webhook(api, "checkout.session.completed", {"id": "cs_test_1", "metadata": {"don_id": str(don.pk)}}, signature="faux")

    assert reponse.status_code == 400
    don.refresh_from_db()
    assert don.statut == Don.Statut.EN_ATTENTE


@pytest.mark.django_db
def test_paiement_ponctuel_confirme_une_seule_fois_meme_si_stripe_repete(api, sessions):
    don = don_en_attente(api, sessions)
    session = {
        "id": "cs_test_1", "mode": "payment", "payment_status": "paid", "amount_total": 5000,
        "payment_intent": "pi_1", "customer": "cus_1", "metadata": {"don_id": str(don.pk)},
    }

    assert envoyer_webhook(api, "checkout.session.completed", session).status_code == 200
    envoyer_webhook(api, "checkout.session.completed", session)

    don.refresh_from_db()
    assert (don.statut, don.stripe_customer_id) == (Don.Statut.PAYE, "cus_1")
    assert don.paye_le is not None
    assert list(Versement.objects.values_list("montant", flat=True)) == [Decimal("50")]


@pytest.mark.django_db
def test_paiement_differe_attend_la_confirmation(api, sessions):
    don = don_en_attente(api, sessions)
    session = {"id": "cs_test_1", "mode": "payment", "payment_status": "unpaid", "amount_total": 5000, "payment_intent": "pi_1", "metadata": {"don_id": str(don.pk)}}

    envoyer_webhook(api, "checkout.session.completed", session)
    don.refresh_from_db()
    assert don.statut == Don.Statut.EN_ATTENTE

    envoyer_webhook(api, "checkout.session.async_payment_succeeded", {**session, "payment_status": "paid"})
    don.refresh_from_db()
    assert don.statut == Don.Statut.PAYE


@pytest.mark.django_db
def test_session_expiree_marque_le_don_abandonne(api, sessions):
    don = don_en_attente(api, sessions)

    envoyer_webhook(api, "checkout.session.expired", {"id": "cs_test_1", "metadata": {"don_id": str(don.pk)}})

    don.refresh_from_db()
    assert don.statut == Don.Statut.ABANDONNE


def facture(numero, don, abonnement="sub_1", montant=2500):
    return {
        "id": f"in_{numero}", "customer": "cus_1", "amount_paid": montant,
        "status_transitions": {"paid_at": int(time.time())},
        "parent": {"subscription_details": {"subscription": abonnement, "metadata": {"don_id": str(don.pk)}}},
    }


@pytest.mark.django_db
def test_don_mensuel_chaque_prelevement_est_un_versement(api, sessions):
    don = don_en_attente(api, sessions, frequence="mensuel", montant="25")

    # Stripe peut envoyer la facture avant la fin de la session : le don est retrouvé par ses métadonnées.
    envoyer_webhook(api, "invoice.paid", facture(1, don))
    envoyer_webhook(api, "checkout.session.completed", {
        "id": "cs_test_1", "mode": "subscription", "payment_status": "paid", "subscription": "sub_1",
        "customer": "cus_1", "metadata": {"don_id": str(don.pk)},
    })
    envoyer_webhook(api, "invoice.paid", facture(2, don))
    envoyer_webhook(api, "invoice.paid", facture(2, don))

    don.refresh_from_db()
    assert (don.statut, don.stripe_subscription_id) == (Don.Statut.ACTIF, "sub_1")
    assert don.versements.count() == 2


@pytest.mark.django_db
def test_resiliation_du_don_mensuel(api, sessions):
    don = don_en_attente(api, sessions, frequence="mensuel", montant="25")
    envoyer_webhook(api, "invoice.paid", facture(1, don))

    envoyer_webhook(api, "customer.subscription.deleted", {"id": "sub_1", "metadata": {"don_id": str(don.pk)}, "ended_at": int(time.time())})

    don.refresh_from_db()
    assert don.statut == Don.Statut.RESILIE
    assert don.resilie_le is not None


@pytest.mark.django_db
def test_evenement_inconnu_accepte_sans_effet(api):
    assert envoyer_webhook(api, "customer.created", {"id": "cus_1"}).status_code == 200
