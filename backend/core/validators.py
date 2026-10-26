"""Contrôle des fichiers déposés dans l'admin : bon format et taille raisonnable."""

from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.validators import FileExtensionValidator
from django.utils.deconstruct import deconstructible


@deconstructible
class TailleMax:
    """Refuse un fichier plus lourd que le réglage `reglage` (en Mo), lu au moment du contrôle."""

    def __init__(self, reglage):
        self.reglage = reglage

    def __call__(self, fichier):
        limite = getattr(settings, self.reglage)
        if fichier.size > limite * 1024 * 1024:
            raise ValidationError(f"Fichier trop lourd ({fichier.size / 1024 / 1024:.0f} Mo) : {limite} Mo au maximum.")

    def __eq__(self, autre):
        return isinstance(autre, TailleMax) and autre.reglage == self.reglage


# Pas de SVG : une image SVG peut contenir du code exécuté par le navigateur.
IMAGE = [FileExtensionValidator(["jpg", "jpeg", "png", "webp"]), TailleMax("TAILLE_MAX_IMAGE")]
PDF = [FileExtensionValidator(["pdf"]), TailleMax("TAILLE_MAX_DOCUMENT")]
AUDIO = [FileExtensionValidator(["mp3", "m4a", "ogg"]), TailleMax("TAILLE_MAX_IMAGE")]
AUDIO_VIDEO = [FileExtensionValidator(["mp3", "m4a", "ogg", "wav", "mp4", "webm", "mov"]), TailleMax("TAILLE_MAX_MEDIA")]
SOUS_TITRES = [FileExtensionValidator(["vtt"]), TailleMax("TAILLE_MAX_IMAGE")]
MUSIQUE_VENDUE = [FileExtensionValidator(["zip", "mp3", "flac", "m4a"]), TailleMax("TAILLE_MAX_MEDIA")]
