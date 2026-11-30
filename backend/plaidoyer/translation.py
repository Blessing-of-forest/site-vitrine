from modeltranslation.translator import TranslationOptions, register

from .models import Acteur, Jalon, Recommandation


@register(Jalon)
class JalonTranslationOptions(TranslationOptions):
    fields = ("titre", "description", "libelle_date")


@register(Recommandation)
class RecommandationTranslationOptions(TranslationOptions):
    fields = ("intitule", "situation", "action", "precision_statut")


@register(Acteur)
class ActeurTranslationOptions(TranslationOptions):
    # Le nom officiel reste dans sa langue ; seul le pays se traduit.
    fields = ("pays",)
