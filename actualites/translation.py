from modeltranslation.translator import TranslationOptions, register

from .models import Actualite


# Un article de presse garde sa langue d'origine dans `titre` ; le résumé est fourni dans les autres langues.
@register(Actualite)
class ActualiteTranslationOptions(TranslationOptions):
    fields = ("titre", "resume", "contenu", "texte_alternatif", "role_botf")
