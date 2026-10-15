from modeltranslation.translator import TranslationOptions, register

from .models import ChiffreCle


@register(ChiffreCle)
class ChiffreCleTranslationOptions(TranslationOptions):
    fields = ("libelle", "complement")
