from django.conf import settings
from django.core.mail import send_mail
from django.urls import reverse
from django.utils import timezone

from .models import Achat

MESSAGES = {
    "fr": (
        "Votre achat : {titre}",
        "Bonjour{nom},\n\nMerci pour votre achat de « {titre} » de {artiste}. L'intégralité de la recette revient à l'artiste.\n\n"
        "Téléchargez votre musique ici :\n{lien}\n\nCe lien est valable jusqu'au {expire} et permet {max} téléchargements.\n\n"
        "Blessings of the Forest",
    ),
    "en": (
        "Your purchase: {titre}",
        "Hello{nom},\n\nThank you for buying “{titre}” by {artiste}. All proceeds go to the artist.\n\n"
        "Download your music here:\n{lien}\n\nThis link is valid until {expire} and allows {max} downloads.\n\n"
        "Blessings of the Forest",
    ),
    "es": (
        "Su compra: {titre}",
        "Hola{nom},\n\nGracias por comprar «{titre}» de {artiste}. La totalidad de los ingresos es para el artista.\n\n"
        "Descargue su música aquí:\n{lien}\n\nEste enlace es válido hasta el {expire} y permite {max} descargas.\n\n"
        "Blessings of the Forest",
    ),
}


def lien_telechargement(achat: Achat):
    return settings.API_URL + reverse("telechargement", kwargs={"jeton": achat.jeton})


def envoyer_lien(achat: Achat):
    sujet, corps = MESSAGES.get(achat.langue, MESSAGES["fr"])
    valeurs = {
        "titre": achat.oeuvre.titre,
        "artiste": achat.oeuvre.artiste.nom,
        "nom": f" {achat.nom}" if achat.nom else "",
        "lien": lien_telechargement(achat),
        "expire": timezone.localtime(achat.expire_le).strftime("%d/%m/%Y"),
        "max": settings.BOUTIQUE_TELECHARGEMENTS_MAX,
    }
    send_mail(sujet.format(**valeurs), corps.format(**valeurs), None, [achat.email])
    Achat.objects.filter(pk=achat.pk).update(lien_envoye_le=timezone.now())
