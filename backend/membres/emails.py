"""E-mails de l'espace membre, dans la langue du membre (français à défaut)."""

import logging

from django.conf import settings
from django.contrib.auth.tokens import default_token_generator
from django.core import signing
from django.core.mail import EmailMessage
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode

journal = logging.getLogger(__name__)

SEL_CONFIRMATION = "membres.confirmation"
SIGNATURE = "\n\nBlessings of the Forest"

MESSAGES = {
    "confirmation": {
        "fr": ("Confirmez votre adresse : espace membre de BOTF",
               "Bonjour {nom},\n\nPour terminer votre inscription à l'espace membre de Blessings of the Forest, confirmez votre adresse "
               "(lien valable {jours} jours) :\n{lien}\n\nL'équipe de BOTF validera ensuite votre compte.\n"
               "Si vous n'êtes pas à l'origine de cette demande, ignorez ce message."),
        "en": ("Confirm your address: BOTF member area",
               "Hello {nom},\n\nTo complete your registration to the Blessings of the Forest member area, confirm your address "
               "(link valid for {jours} days):\n{lien}\n\nThe BOTF team will then validate your account.\n"
               "If you did not request this, ignore this message."),
        "es": ("Confirme su dirección: espacio de miembros de BOTF",
               "Hola {nom}:\n\nPara terminar su inscripción en el espacio de miembros de Blessings of the Forest, confirme su dirección "
               "(enlace válido {jours} días):\n{lien}\n\nEl equipo de BOTF validará después su cuenta.\n"
               "Si usted no hizo esta solicitud, ignore este mensaje."),
    },
    "deja_inscrit": {
        "fr": ("Votre compte de l'espace membre de BOTF",
               "Bonjour,\n\nUne inscription vient d'être demandée avec votre adresse, qui a déjà un compte.\n"
               "Mot de passe oublié ? Vous pouvez le réinitialiser depuis la page de connexion :\n{lien}\n\n"
               "Si vous n'êtes pas à l'origine de cette demande, ignorez ce message."),
        "en": ("Your BOTF member area account",
               "Hello,\n\nSomeone just tried to register with your address, which already has an account.\n"
               "Forgot your password? You can reset it from the sign-in page:\n{lien}\n\n"
               "If you did not request this, ignore this message."),
        "es": ("Su cuenta del espacio de miembros de BOTF",
               "Hola:\n\nAcaban de solicitar una inscripción con su dirección, que ya tiene una cuenta.\n"
               "¿Olvidó su contraseña? Puede restablecerla desde la página de conexión:\n{lien}\n\n"
               "Si usted no hizo esta solicitud, ignore este mensaje."),
    },
    "valide": {
        "fr": ("Votre compte BOTF est validé",
               "Bonjour {nom},\n\nL'équipe de BOTF a validé votre compte : vous pouvez contribuer aux Questions ouvertes.\n{lien}\n{message}"),
        "en": ("Your BOTF account is approved",
               "Hello {nom},\n\nThe BOTF team has approved your account: you can now contribute to the Open questions.\n{lien}\n{message}"),
        "es": ("Su cuenta de BOTF está validada",
               "Hola {nom}:\n\nEl equipo de BOTF validó su cuenta: ya puede contribuir a las Preguntas abiertas.\n{lien}\n{message}"),
    },
    "refuse": {
        "fr": ("Votre demande de compte BOTF",
               "Bonjour {nom},\n\nL'équipe de BOTF n'a pas validé votre compte.\n{message}\nPour toute question, répondez à ce message."),
        "en": ("Your BOTF account request",
               "Hello {nom},\n\nThe BOTF team did not approve your account.\n{message}\nFor any question, reply to this message."),
        "es": ("Su solicitud de cuenta en BOTF",
               "Hola {nom}:\n\nEl equipo de BOTF no validó su cuenta.\n{message}\nPara cualquier pregunta, responda a este mensaje."),
    },
    "suspendu": {
        "fr": ("Votre compte BOTF est suspendu",
               "Bonjour {nom},\n\nL'équipe de BOTF a suspendu votre compte de l'espace membre.\n{message}\n"
               "Pour toute question, répondez à ce message."),
        "en": ("Your BOTF account is suspended",
               "Hello {nom},\n\nThe BOTF team has suspended your member area account.\n{message}\nFor any question, reply to this message."),
        "es": ("Su cuenta de BOTF está suspendida",
               "Hola {nom}:\n\nEl equipo de BOTF suspendió su cuenta del espacio de miembros.\n{message}\n"
               "Para cualquier pregunta, responda a este mensaje."),
    },
    "reinitialisation": {
        "fr": ("Nouveau mot de passe : espace membre de BOTF",
               "Bonjour,\n\nPour choisir un nouveau mot de passe, ouvrez ce lien :\n{lien}\n\n"
               "Si vous n'êtes pas à l'origine de cette demande, ignorez ce message : votre mot de passe ne change pas."),
        "en": ("New password: BOTF member area",
               "Hello,\n\nTo choose a new password, open this link:\n{lien}\n\n"
               "If you did not request this, ignore this message: your password stays the same."),
        "es": ("Nueva contraseña: espacio de miembros de BOTF",
               "Hola:\n\nPara elegir una nueva contraseña, abra este enlace:\n{lien}\n\n"
               "Si usted no hizo esta solicitud, ignore este mensaje: su contraseña no cambia."),
    },
}


def lien_espace(langue, **parametres):
    adresse = f"{settings.FRONTEND_URL}{settings.MEMBRES_URL.format(langue=langue)}"
    if parametres:
        adresse += "?" + "&".join(f"{cle}={valeur}" for cle, valeur in parametres.items())
    return adresse


def envoyer(cle, langue, destinataire, reponse_a=None, **valeurs):
    sujet, corps = MESSAGES[cle].get(langue, MESSAGES[cle]["fr"])
    EmailMessage(sujet, corps.format(**valeurs) + SIGNATURE, None, [destinataire], reply_to=reponse_a).send()


def jeton_confirmation(membre):
    return signing.dumps({"m": membre.pk, "e": membre.utilisateur.email}, salt=SEL_CONFIRMATION)


def lire_jeton_confirmation(jeton):
    """Identifiant du membre si le jeton est valide, à jour (adresse inchangée) et récent ; sinon None."""
    try:
        donnees = signing.loads(jeton, salt=SEL_CONFIRMATION, max_age=settings.MEMBRES_CONFIRMATION_JOURS * 86400)
    except signing.BadSignature:
        return None
    return donnees


def envoyer_confirmation(membre):
    envoyer(
        "confirmation", membre.langue, membre.email,
        nom=membre.nom, jours=settings.MEMBRES_CONFIRMATION_JOURS, lien=lien_espace(membre.langue, confirmer=jeton_confirmation(membre)),
    )


def prevenir_deja_inscrit(email, langue):
    envoyer("deja_inscrit", langue, email, lien=lien_espace(langue))


def envoyer_reinitialisation(utilisateur, langue):
    jeton = f"{urlsafe_base64_encode(force_bytes(utilisateur.pk))}.{default_token_generator.make_token(utilisateur)}"
    envoyer("reinitialisation", langue, utilisateur.email, lien=lien_espace(langue, reinitialiser=jeton))


def notifier_equipe_nouveau_membre(membre):
    corps = (
        f"Nouveau compte à valider dans l'espace membre.\n\nNom : {membre.nom}\nOrganisation ou communauté : {membre.organisation or 'non précisée'}\n"
        f"Pays : {membre.pays}\nProfil : {membre.get_profil_display()}\nE-mail : {membre.email}\n\n"
        f"À valider dans la gestion : Espace membre > Membres."
    )
    EmailMessage(f"Compte à valider : {membre.nom}", corps, None, [settings.CONTACT_EMAIL], reply_to=[membre.email]).send()


def prevenir_decision(membre, ancien_statut):
    try:
        message = f"\n{membre.message.strip()}\n" if membre.message.strip() else ""
        envoyer(membre.statut, membre.langue, membre.email, reponse_a=[settings.CONTACT_EMAIL], nom=membre.nom, message=message,
                lien=lien_espace(membre.langue))
    except Exception:
        journal.exception("Message au membre %s (statut %s) impossible", membre.pk, membre.statut)

