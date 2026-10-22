from rest_framework import serializers

from core.serializers import ThemeSerializer

from .models import Actualite


class ActualiteSerializer(serializers.ModelSerializer):
    themes = ThemeSerializer(many=True, read_only=True)
    associations = serializers.SlugRelatedField(many=True, read_only=True, slug_field="slug")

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
