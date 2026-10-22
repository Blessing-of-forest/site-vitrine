from modeltranslation.translator import TranslationOptions, register

from .models import Domaine, Theme


# Provinces et rites gardent leur nom propre dans toutes les langues.
@register(Domaine)
class DomaineTranslationOptions(TranslationOptions):
    fields = ("nom",)


@register(Theme)
class ThemeTranslationOptions(TranslationOptions):
    fields = ("nom",)
