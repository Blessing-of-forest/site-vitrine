from modeltranslation.translator import TranslationOptions, register

from .models import Temoignage


# `transcription` reste dans la langue d'origine ; `traduction` existe en FR, EN et ES.
@register(Temoignage)
class TemoignageTranslationOptions(TranslationOptions):
    fields = ("titre", "citation", "traduction")
