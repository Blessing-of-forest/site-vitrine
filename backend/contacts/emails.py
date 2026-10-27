import logging
import secrets

from django.conf import settings
from django.core.mail import EmailMessage, send_mail
from django.utils import timezone

from .models import DemandePartenariat, InscriptionNewsletter

journal = logging.getLogger(__name__)

CONFIRMATION = {
    "fr": (
        "Confirmez votre inscription à la newsletter de BOTF",
        "Bonjour,\n\nPour recevoir la newsletter de Blessings of the Forest, confirmez votre adresse :\n{confirmer}\n\n"
        "Si vous n'êtes pas à l'origine de cette demande, ignorez ce message : vous ne recevrez rien.\n"
        "Pour vous désinscrire à tout moment :\n{desinscrire}\n\nBlessings of the Forest",
    ),
    "en": (
        "Confirm your subscription to the BOTF newsletter",
        "Hello,\n\nTo receive the Blessings of the Forest newsletter, please confirm your address:\n{confirmer}\n\n"
        "If you did not request this, ignore this message: you will receive nothing.\n"
        "To unsubscribe at any time:\n{desinscrire}\n\nBlessings of the Forest",
    ),
    "es": (
        "Confirme su suscripción al boletín de BOTF",
        "Hola,\n\nPara recibir el boletín de Blessings of the Forest, confirme su dirección:\n{confirmer}\n\n"
        "Si usted no hizo esta solicitud, ignore este mensaje: no recibirá nada.\n"
        "Para darse de baja en cualquier momento:\n{desinscrire}\n\nBlessings of the Forest",
    ),
}


def lien_newsletter(inscription: InscriptionNewsletter, action: str):
    chemin = settings.NEWSLETTER_URL.format(langue=inscription.langue)
    return f"{settings.FRONTEND_URL}{chemin}?{action}={inscription.jeton}"


def envoyer_confirmation(inscription: InscriptionNewsletter):
    sujet, corps = CONFIRMATION.get(inscription.langue, CONFIRMATION["fr"])
    corps = corps.format(confirmer=lien_newsletter(inscription, "confirmer"), desinscrire=lien_newsletter(inscription, "desinscrire"))
    send_mail(sujet, corps, None, [inscription.email])


def notifier_partenariat(demande: DemandePartenariat):
    """Prévient l'équipe ; la réponse part directement vers l'organisation (Reply-To)."""
    corps = (
        f"Nouvelle demande de partenariat reçue sur le site.\n\n"
        f"Organisation : {demande.organisation}\nType : {demande.get_type_partenariat_display()}\n"
        f"Pays : {demande.pays or 'non précisé'}\nContact : {demande.nom or 'non précisé'} <{demande.email}>\n"
        f"Langue : {demande.langue}\n\n{demande.projet or '(pas de description)'}\n\n"
        f"À suivre dans l'admin : Contacts > Demandes de partenariat."
    )
    EmailMessage(f"Demande de partenariat : {demande.organisation}", corps, None, [settings.CONTACT_EMAIL], reply_to=[demande.email]).send()


def reference_signalement():
    return f"SIG-{timezone.localdate().year}-{secrets.token_hex(3).upper()}"


def transmettre_signalement(donnees: dict, reference: str):
    """
    Le signalement part par e-mail à l'équipe de veille et n'est jamais enregistré en base.
    Aucune donnée de connexion (adresse IP…) n'y figure : un signalement anonyme le reste.
    """
    contact = donnees.get("email") or "anonyme (aucune adresse)"
    corps = (
        f"Signalement {reference} reçu sur le site.\n\n"
        f"Type : {donnees['type_display']}\nLieu, lien ou référence : {donnees.get('lieu') or 'non précisé'}\n"
        f"Contact : {contact}\nLangue : {donnees['langue']}\n\n{donnees['description']}\n"
    )
    destinataire = settings.SIGNALEMENT_EMAIL or settings.CONTACT_EMAIL
    reponse = [donnees["email"]] if donnees.get("email") else None
    EmailMessage(f"Signalement {reference} : {donnees['type_display']}", corps, None, [destinataire], reply_to=reponse).send()
