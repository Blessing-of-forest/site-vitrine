import logging

from django.conf import settings
from django.core.mail import EmailMessage

from membres.emails import SIGNATURE, lien_espace

journal = logging.getLogger(__name__)

STATUTS = {
    "en_examen": {
        "fr": ("Votre candidature est en examen", "Bonjour {nom},\n\nL'équipe de BOTF examine la candidature de « {centre} ».\n{message}{lien}"),
        "en": ("Your application is under review", "Hello {nom},\n\nThe BOTF team is reviewing the application of “{centre}”.\n{message}{lien}"),
        "es": ("Su candidatura está en examen", "Hola {nom}:\n\nEl equipo de BOTF examina la candidatura de «{centre}».\n{message}{lien}"),
    },
    "acceptee": {
        "fr": ("Votre centre est référencé",
               "Bonjour {nom},\n\n« {centre} » est désormais référencé parmi les centres engagés. Le référencement est revu chaque année "
               "(prochaine revue le {revue}) et peut être retiré si un engagement n'est pas tenu.\n{message}{lien}"),
        "en": ("Your centre is listed",
               "Hello {nom},\n\n“{centre}” is now listed among the committed centres. The listing is reviewed every year "
               "(next review on {revue}) and may be withdrawn if a commitment is not kept.\n{message}{lien}"),
        "es": ("Su centro está referenciado",
               "Hola {nom}:\n\n«{centre}» figura ahora entre los centros comprometidos. La referencia se revisa cada año "
               "(próxima revisión el {revue}) y puede retirarse si no se cumple un compromiso.\n{message}{lien}"),
    },
    "refusee": {
        "fr": ("Votre candidature n'est pas retenue", "Bonjour {nom},\n\nLa candidature de « {centre} » n'est pas retenue.\n{message}{lien}"),
        "en": ("Your application was not accepted", "Hello {nom},\n\nThe application of “{centre}” was not accepted.\n{message}{lien}"),
        "es": ("Su candidatura no fue aceptada", "Hola {nom}:\n\nLa candidatura de «{centre}» no fue aceptada.\n{message}{lien}"),
    },
    "rappel": {
        "fr": ("Revue annuelle de votre référencement",
               "Bonjour {nom},\n\nLe référencement de « {centre} » arrive à sa revue annuelle le {revue}. Merci de rendre compte à BOTF "
               "de vos engagements (approvisionnement, partage des avantages, encadrement médical) en répondant à ce message.\n{lien}"),
        "en": ("Annual review of your listing",
               "Hello {nom},\n\nThe listing of “{centre}” is due for its annual review on {revue}. Please report to BOTF on your "
               "commitments (sourcing, benefit-sharing, medical supervision) by replying to this message.\n{lien}"),
        "es": ("Revisión anual de su referencia",
               "Hola {nom}:\n\nLa referencia de «{centre}» llega a su revisión anual el {revue}. Le rogamos informar a BOTF sobre sus "
               "compromisos (abastecimiento, reparto de beneficios, supervisión médica) respondiendo a este mensaje.\n{lien}"),
    },
}


def ecrire(cle, candidature):
    membre = candidature.membre
    sujet, corps = STATUTS[cle].get(membre.langue, STATUTS[cle]["fr"])
    message = f"\n{candidature.message.strip()}\n\n" if candidature.message.strip() else ""
    revue = f"{candidature.renouvellement_le:%d/%m/%Y}" if candidature.renouvellement_le else ""
    corps = corps.format(nom=membre.nom, centre=candidature.nom_centre, message=message, revue=revue, lien=lien_espace(membre.langue))
    EmailMessage(sujet, corps + SIGNATURE, None, [membre.email], reply_to=[settings.CONTACT_EMAIL]).send()


def prevenir_centre(candidature):
    if candidature.statut not in STATUTS:
        return
    try:
        ecrire(candidature.statut, candidature)
    except Exception:
        journal.exception("Message au centre candidat %s impossible", candidature.pk)


def rappeler_revue(candidature):
    ecrire("rappel", candidature)
    EmailMessage(
        f"Revue annuelle : {candidature.nom_centre}",
        f"Le référencement de « {candidature.nom_centre} » ({candidature.pays}) arrive à sa revue annuelle le "
        f"{candidature.renouvellement_le:%d/%m/%Y}. Le centre a reçu un rappel.\n\n"
        f"Une fois la revue faite : action « Renouveler pour un an » dans la gestion (Espace membre > Candidatures des centres).",
        None,
        [settings.CONTACT_EMAIL],
    ).send()


def notifier_equipe(candidature, evenement):
    corps = (
        f"{evenement} : « {candidature.nom_centre} » ({candidature.pays}).\n\n"
        f"Responsables : {candidature.responsables}\nSite : {candidature.site or 'non précisé'}\n"
        f"Compte : {candidature.membre.nom if candidature.membre else 'supprimé'}\n\n"
        f"À examiner dans la gestion : Espace membre > Candidatures des centres."
    )
    EmailMessage(f"{evenement} : {candidature.nom_centre}", corps, None, [settings.CONTACT_EMAIL]).send()
