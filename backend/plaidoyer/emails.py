from django.conf import settings
from django.core.mail import EmailMessage

from .models import DemandeMiseEnRelation


def notifier_mise_en_relation(demande: DemandeMiseEnRelation):
    """Prévient l'équipe ; les coordonnées du demandeur ne sont transmises à l'organisation qu'avec son accord."""
    corps = (
        f"Nouvelle demande de mise en relation reçue depuis l'annuaire des acteurs.\n\n"
        f"Organisation visée : {demande.acteur_nom}\n"
        f"Demandeur : {demande.nom} <{demande.email}>\nOrganisation du demandeur : {demande.organisation or 'non précisée'}\n"
        f"Langue : {demande.langue}\n\nQui est-ce ?\n{demande.qui}\n\nMotif :\n{demande.motif}\n\n"
        f"À suivre dans la gestion : Contacts > Demandes de mise en relation (reçue, transmise, refusée)."
    )
    EmailMessage(
        f"Mise en relation : {demande.nom} → {demande.acteur_nom}", corps, None, [settings.CONTACT_EMAIL], reply_to=[demande.email]
    ).send()
