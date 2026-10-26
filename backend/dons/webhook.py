"""
Traitement des événements Stripe. Stripe peut renvoyer un même événement ou les envoyer dans
le désordre : chaque traitement est donc idempotent et retrouve le don par ses métadonnées.
"""

import logging
from datetime import datetime, timezone
from decimal import Decimal

from django.db import transaction

from .models import Don, Versement

journal = logging.getLogger(__name__)


def date_stripe(horodatage):
    return datetime.fromtimestamp(horodatage, tz=timezone.utc)


def euros(centimes):
    return Decimal(centimes) / 100


def trouver_don(don_id=None, abonnement=None):
    if don_id:
        don = Don.objects.select_for_update().filter(pk=don_id).first()
        if don:
            return don
    if abonnement:
        return Don.objects.select_for_update().filter(stripe_subscription_id=abonnement).first()
    return None


def don_id(session):
    return (session.get("metadata") or {}).get("don_id")


def session_payee(session, quand):
    if not don_id(session):
        return  # achat de la boutique
    don = trouver_don(don_id(session))
    if don is None:
        journal.warning("Session Stripe %s sans don correspondant", session["id"])
        return
    don.stripe_customer_id = session.get("customer") or don.stripe_customer_id
    if session["mode"] == "subscription":
        # Les prélèvements eux-mêmes arrivent par invoice.paid.
        don.stripe_subscription_id = session.get("subscription") or don.stripe_subscription_id
        if don.statut in (Don.Statut.EN_ATTENTE, Don.Statut.ABANDONNE):
            don.statut = Don.Statut.ACTIF
    else:
        Versement.objects.get_or_create(
            stripe_reference=session.get("payment_intent") or session["id"],
            defaults={"don": don, "montant": euros(session["amount_total"]), "paye_le": quand},
        )
        don.statut = Don.Statut.PAYE
    don.paye_le = don.paye_le or quand
    don.save()


def session_terminee(session, quand):
    # Un virement SEPA, par exemple, n'est pas encore encaissé : on attend async_payment_succeeded.
    if session.get("payment_status") in ("paid", "no_payment_required"):
        session_payee(session, quand)


def session_abandonnee(session, quand):
    if not don_id(session):
        return
    don = trouver_don(don_id(session))
    if don and don.statut == Don.Statut.EN_ATTENTE:
        don.statut = Don.Statut.ABANDONNE
        don.save(update_fields=["statut", "modifie_le"])


def abonnement_de_la_facture(facture):
    # Depuis 2025, Stripe range l'abonnement sous parent.subscription_details.
    details = (facture.get("parent") or {}).get("subscription_details") or {}
    return details.get("subscription") or facture.get("subscription"), (details.get("metadata") or {}).get("don_id")


def facture_payee(facture, quand):
    abonnement, don_id = abonnement_de_la_facture(facture)
    if not abonnement:
        return
    don = trouver_don(don_id, abonnement)
    if don is None:
        journal.warning("Facture Stripe %s sans don correspondant", facture["id"])
        return
    paye_a = (facture.get("status_transitions") or {}).get("paid_at")
    paye_le = date_stripe(paye_a) if paye_a else quand
    Versement.objects.get_or_create(
        stripe_reference=facture["id"],
        defaults={"don": don, "montant": euros(facture["amount_paid"]), "paye_le": paye_le},
    )
    don.stripe_subscription_id = abonnement
    don.stripe_customer_id = facture.get("customer") or don.stripe_customer_id
    if don.statut in (Don.Statut.EN_ATTENTE, Don.Statut.ABANDONNE):
        don.statut = Don.Statut.ACTIF
    don.paye_le = don.paye_le or paye_le
    don.save()


def abonnement_resilie(abonnement, quand):
    don = trouver_don((abonnement.get("metadata") or {}).get("don_id"), abonnement["id"])
    if don:
        don.statut = Don.Statut.RESILIE
        don.resilie_le = date_stripe(abonnement["ended_at"]) if abonnement.get("ended_at") else quand
        don.save(update_fields=["statut", "resilie_le", "modifie_le"])


TRAITEMENTS = {
    "checkout.session.completed": session_terminee,
    "checkout.session.async_payment_succeeded": session_payee,
    "checkout.session.async_payment_failed": session_abandonnee,
    "checkout.session.expired": session_abandonnee,
    "invoice.paid": facture_payee,
    "customer.subscription.deleted": abonnement_resilie,
}


def traiter(evenement: dict):
    traitement = TRAITEMENTS.get(evenement["type"])
    if traitement is None:
        return
    with transaction.atomic():
        traitement(evenement["data"]["object"], date_stripe(evenement["created"]))
