from modeltranslation.translator import TranslationOptions, register

from .models import Rubrique


@register(Rubrique)
class RubriqueTranslationOptions(TranslationOptions):
    fields = ("titre", "question")
