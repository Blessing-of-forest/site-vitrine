from modeltranslation.translator import TranslationOptions, register

from .models import Declaration, Temoignage


# `transcription` reste dans la langue d'origine ; `traduction` existe en FR, EN et ES.
@register(Temoignage)
class TemoignageTranslationOptions(TranslationOptions):
    fields = ("titre", "citation", "traduction")


# Le titre reste celui de la vidéo publiée.
@register(Declaration)
class DeclarationTranslationOptions(TranslationOptions):
    fields = ("resume", "lieu", "langues")
