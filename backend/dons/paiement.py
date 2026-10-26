"""Appels à l'API Stripe, regroupés ici pour pouvoir les simuler dans les tests."""

import stripe
from django.conf import settings

from .models import Don, Frequence

LIBELLES = {
    Frequence.PONCTUEL: {
        "fr": "Don à Blessings of the Forest",
        "en": "Donation to Blessings of the Forest",
        "es": "Donación a Blessings of the Forest",
    },
    Frequence.MENSUEL: {
        "fr": "Don mensuel à Blessings of the Forest",
        "en": "Monthly donation to Blessings of the Forest",
        "es": "Donación mensual a Blessings of the Forest",
    },
}


def client():
    return stripe.StripeClient(settings.STRIPE_SECRET_KEY)


def url_frontend(chemin, langue):
    return f"{settings.FRONTEND_URL}{chemin.format(langue=langue)}"


def creer_session_checkout(don: Don):
    """Ouvre une page de paiement Stripe pour ce don et renvoie la session (id, url)."""
    metadonnees = {"don_id": str(don.pk)}
    prix = {
        "currency": don.devise,
        "unit_amount": don.montant_centimes,
        "product_data": {"name": LIBELLES[don.frequence].get(don.langue, LIBELLES[don.frequence]["fr"])},
    }
    params = {
        "line_items": [{"price_data": prix, "quantity": 1}],
        "customer_email": don.email,
        "locale": don.langue,
        "metadata": metadonnees,
        # Managed Payments (Stripe vendeur, TVA comprise) est réservé aux ventes : un don n'y est pas éligible.
        "managed_payments": {"enabled": False},
        "success_url": url_frontend(settings.DON_URL_MERCI, don.langue) + "?session_id={CHECKOUT_SESSION_ID}",
        "cancel_url": url_frontend(settings.DON_URL_ANNULATION, don.langue),
    }
    if don.frequence == Frequence.MENSUEL:
        prix["recurring"] = {"interval": "month"}
        params["mode"] = "subscription"
        params["subscription_data"] = {"metadata": metadonnees}
    else:
        params["mode"] = "payment"
        params["submit_type"] = "donate"
        params["customer_creation"] = "always"
        params["payment_intent_data"] = {"metadata": metadonnees}
    return client().v1.checkout.sessions.create(params=params)
