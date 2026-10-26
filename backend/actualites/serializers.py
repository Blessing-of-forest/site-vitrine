from rest_framework import serializers

from core.images import VariantesImageField
from core.serializers import ThemeSerializer

from .models import Actualite


class ActualiteSerializer(serializers.ModelSerializer):
    themes = ThemeSerializer(many=True, read_only=True)
    associations = serializers.SlugRelatedField(many=True, read_only=True, slug_field="slug")
    image_variantes = VariantesImageField(source="image", help_text="Versions WebP légères de l'image (largeurs 480 et 1200).")

    class Meta:
        model = Actualite
        fields = (
            "id",
            "type",
            "titre",
            "slug",
            "resume",
            "contenu",
            "image",
            "image_variantes",
            "texte_alternatif",
            "date_publication",
            "langue_origine",
            "media_nom",
            "lien_externe",
            "acteurs",
            "enjeu",
            "implication_gabon",
            "date_debut",
            "date_fin",
            "lieu",
            "role_botf",
            "lien_inscription",
            "format",
            "auteur",
            "url_media",
            "fichier",
            "droits_utilisation",
            "themes",
            "associations",
        )


class ActualiteResumeSerializer(ActualiteSerializer):
    """Liste des actualités : sans le texte complet, chargé seulement sur la page de l'article."""

    class Meta(ActualiteSerializer.Meta):
        fields = tuple(f for f in ActualiteSerializer.Meta.fields if f != "contenu")
