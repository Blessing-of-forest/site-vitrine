from modeltranslation.translator import TranslationOptions, register

from .models import Artiste, Oeuvre, ProduitArtisanal


@register(Artiste)
class ArtisteTranslationOptions(TranslationOptions):
    fields = ("instrument", "biographie")


# Les titres d'œuvres et de morceaux restent dans leur langue d'origine.
@register(Oeuvre)
class OeuvreTranslationOptions(TranslationOptions):
    fields = ("description",)


@register(ProduitArtisanal)
class ProduitArtisanalTranslationOptions(TranslationOptions):
    fields = ("nom", "description", "texte_alternatif")
