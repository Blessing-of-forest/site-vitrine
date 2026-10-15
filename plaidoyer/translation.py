from modeltranslation.translator import TranslationOptions, register

from .models import Jalon


@register(Jalon)
class JalonTranslationOptions(TranslationOptions):
    fields = ("titre", "description", "libelle_date")
