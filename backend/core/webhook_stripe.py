"""
Point d'entrée unique des notifications Stripe : dons et boutique partagent le même webhook.
Chaque application ne traite que les événements qui la concernent (métadonnées don_id ou achat_id).
"""

import json

import stripe
from django.conf import settings
from django.http import HttpResponse, HttpResponseBadRequest
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_POST

import boutique.webhook
import dons.webhook

APPLICATIONS = (dons.webhook, boutique.webhook)


@csrf_exempt
@require_POST
def webhook_stripe(request):
    """Notifications de Stripe (paiement réussi, prélèvement mensuel, résiliation, remboursement…)."""
    try:
        stripe.Webhook.construct_event(request.body, request.headers.get("Stripe-Signature", ""), settings.STRIPE_WEBHOOK_SECRET)
    except (ValueError, stripe.SignatureVerificationError):
        return HttpResponseBadRequest("Signature invalide")
    evenement = json.loads(request.body)
    for application in APPLICATIONS:
        application.traiter(evenement)
    return HttpResponse(status=200)
