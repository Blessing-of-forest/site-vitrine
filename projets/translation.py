from modeltranslation.translator import TranslationOptions, register

from .models import Association, PhotoAssociation


@register(Association)
class AssociationTranslationOptions(TranslationOptions):
    fields = ("presentation",)


@register(PhotoAssociation)
class PhotoAssociationTranslationOptions(TranslationOptions):
    fields = ("legende", "texte_alternatif")
