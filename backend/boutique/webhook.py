"""
Événements Stripe de la boutique (achats repérés par la métadonnée achat_id). Comme pour les
dons, chaque traitement est idempotent : Stripe peut renvoyer un même événement.
"""

import logging
from datetime import datetime, timezone

from django.db import transaction

from .emails import envoyer_lien
from .models import Achat

journal = logging.getLogger(__name__)


def achat_id(objet):
    return (objet.get("metadata") or {}).get("achat_id")


def session_payee(session, quand):
    if not achat_id(session):
        return  # don
    achat = Achat.objects.select_for_update().filter(pk=achat_id(session)).first()
    if achat is None:
        journal.warning("Session Stripe %s sans achat correspondant", session["id"])
        return
    if achat.statut == Achat.Statut.PAYE:
        return
    achat.statut = Achat.Statut.PAYE
    achat.paye_le = quand
    achat.stripe_payment_intent = session.get("payment_intent") or ""
    achat.save()
    transaction.on_commit(lambda: envoyer_lien(achat))


def session_terminee(session, quand):
    if session.get("payment_status") in ("paid", "no_payment_required"):
        session_payee(session, quand)


def session_abandonnee(session, quand):
    if achat_id(session):
        Achat.objects.filter(pk=achat_id(session), statut=Achat.Statut.EN_ATTENTE).update(statut=Achat.Statut.ABANDONNE)


def paiement_rembourse(charge, quand):
    # Un remboursement, même partiel, coupe l'accès au téléchargement.
    if achat_id(charge):
        achats = Achat.objects.filter(pk=achat_id(charge))
    elif charge.get("payment_intent"):
        achats = Achat.objects.filter(stripe_payment_intent=charge["payment_intent"])
    else:
        return
    achats.update(statut=Achat.Statut.REMBOURSE)


def litige_ouvert(litige, quand):
    # Le litige (« dispute ») ne porte pas les métadonnées de l'achat : on le retrouve par le paiement.
    if litige.get("payment_intent"):
        Achat.objects.filter(stripe_payment_intent=litige["payment_intent"], statut=Achat.Statut.PAYE).update(statut=Achat.Statut.LITIGE)


def litige_clos(litige, quand):
    # Gagné : le paiement reste acquis, l'accès revient. Perdu : l'argent est rendu à l'acheteur.
    if not litige.get("payment_intent"):
        return
    statut = Achat.Statut.PAYE if litige.get("status") in ("won", "warning_closed") else Achat.Statut.REMBOURSE
    Achat.objects.filter(stripe_payment_intent=litige["payment_intent"], statut=Achat.Statut.LITIGE).update(statut=statut)


TRAITEMENTS = {
    "checkout.session.completed": session_terminee,
    "checkout.session.async_payment_succeeded": session_payee,
    "checkout.session.async_payment_failed": session_abandonnee,
    "checkout.session.expired": session_abandonnee,
    "charge.refunded": paiement_rembourse,
    "charge.dispute.created": litige_ouvert,
    "charge.dispute.closed": litige_clos,
}


def traiter(evenement: dict):
    traitement = TRAITEMENTS.get(evenement["type"])
    if traitement is None:
        return
    with transaction.atomic():
        traitement(evenement["data"]["object"], datetime.fromtimestamp(evenement["created"], tz=timezone.utc))
