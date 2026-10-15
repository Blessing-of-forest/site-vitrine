from rest_framework import serializers

from .models import Document


class DocumentSerializer(serializers.ModelSerializer):
    themes = serializers.SlugRelatedField(many=True, read_only=True, slug_field="slug")

    class Meta:
        model = Document
        fields = ("id", "titre", "slug", "resume", "fichier", "categorie", "annee", "langue", "themes")
