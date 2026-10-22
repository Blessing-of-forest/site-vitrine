from modeltranslation.translator import TranslationOptions, register

from .models import Actualite


# Un article de presse garde sa langue d'origine dans `titre` ; la fiche (résumé, acteurs, enjeu, implication) est fournie dans les autres langues.
@register(Actualite)
class ActualiteTranslationOptions(TranslationOptions):
    fields = ("titre", "resume", "acteurs", "enjeu", "implication_gabon", "contenu", "texte_alternatif", "role_botf")
