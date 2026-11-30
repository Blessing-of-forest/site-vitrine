import logging

from django.conf import settings
from django.core.mail import EmailMessage

from membres.emails import SIGNATURE, lien_espace

journal = logging.getLogger(__name__)

DECISION = {
    "publiee": {
        "fr": ("Votre contribution est publiée", "Bonjour {nom},\n\nVotre contribution à « {rubrique} » est publiée. Merci !\n{lien}"),
        "en": ("Your contribution is published", "Hello {nom},\n\nYour contribution to “{rubrique}” is published. Thank you!\n{lien}"),
        "es": ("Su contribución está publicada", "Hola {nom}:\n\nSu contribución a «{rubrique}» está publicada. ¡Gracias!\n{lien}"),
    },
    "refusee": {
        "fr": ("Votre contribution n'est pas publiée",
               "Bonjour {nom},\n\nL'équipe de BOTF n'a pas publié votre contribution à « {rubrique} ».\n{message}\n"
               "Rappel de la charte : respect des personnes, des traditions et des savoirs sacrés ; aucune annonce de vente, d'achat ou de traitement."),
        "en": ("Your contribution is not published",
               "Hello {nom},\n\nThe BOTF team did not publish your contribution to “{rubrique}”.\n{message}\n"
               "Reminder of the charter: respect for people, traditions and sacred knowledge; no offer to sell, buy or treat."),
        "es": ("Su contribución no está publicada",
               "Hola {nom}:\n\nEl equipo de BOTF no publicó su contribución a «{rubrique}».\n{message}\n"
               "Recordatorio de la carta: respeto de las personas, las tradiciones y los saberes sagrados; ningún anuncio de venta, compra o tratamiento."),
    },
}


def notifier_equipe(contribution):
    membre = contribution.membre
    corps = (
        f"Nouvelle contribution à relire dans « {contribution.rubrique} ».\n\n"
        f"Auteur : {membre.nom} ({membre.organisation or 'sans organisation'}, {membre.pays})\n"
        f"Document joint : {'oui' if contribution.document else 'non'}\n\n{contribution.texte}\n\n"
        f"À publier ou refuser dans la gestion : Espace membre > Contributions."
    )
    EmailMessage(f"Contribution à relire : {contribution.rubrique}", corps, None, [settings.CONTACT_EMAIL]).send()


def prevenir_auteur(contribution):
    membre = contribution.membre
    try:
        sujet, corps = DECISION[contribution.statut].get(membre.langue, DECISION[contribution.statut]["fr"])
        message = f"\n{contribution.message.strip()}\n" if contribution.message.strip() else ""
        corps = corps.format(nom=membre.nom, rubrique=contribution.rubrique.titre, message=message, lien=lien_espace(membre.langue))
        EmailMessage(sujet, corps + SIGNATURE, None, [membre.email], reply_to=[settings.CONTACT_EMAIL]).send()
    except Exception:
        journal.exception("Message à l'auteur de la contribution %s impossible", contribution.pk)
