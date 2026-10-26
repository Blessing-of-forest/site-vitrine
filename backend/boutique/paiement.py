"""Appels à l'API Stripe pour la boutique, regroupés ici pour pouvoir les simuler dans les tests."""

import stripe
from django.conf import settings

from .models import Achat


def client():
    return stripe.StripeClient(settings.STRIPE_SECRET_KEY)


def url_frontend(chemin, langue):
    return f"{settings.FRONTEND_URL}{chemin.format(langue=langue)}"


def creer_session_checkout(achat: Achat):
    """Ouvre une page de paiement Stripe pour cet achat et renvoie la session (id, url)."""
    oeuvre = achat.oeuvre
    metadonnees = {"achat_id": str(achat.pk)}
    params = {
        "mode": "payment",
        "line_items": [{
            "price_data": {
                "currency": achat.devise,
                "unit_amount": achat.montant_centimes,
                "product_data": {"name": f"{oeuvre.titre} – {oeuvre.artiste.nom}", "metadata": {"oeuvre": oeuvre.slug}},
            },
            "quantity": 1,
        }],
        "customer_email": achat.email,
        "locale": achat.langue,
        "metadata": metadonnees,
        "payment_intent_data": {"metadata": metadonnees},
        # Managed Payments (Stripe vendeur, TVA comprise) reste désactivé tant que BOTF n'a pas
        # tranché la question de la TVA sur la musique vendue.
        "managed_payments": {"enabled": False},
        "success_url": url_frontend(settings.BOUTIQUE_URL_MERCI, achat.langue) + "?session_id={CHECKOUT_SESSION_ID}",
        "cancel_url": url_frontend(settings.BOUTIQUE_URL_ANNULATION, achat.langue),
    }
    return client().v1.checkout.sessions.create(params=params)
