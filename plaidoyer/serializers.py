from rest_framework import serializers

from .models import Jalon


class LienSerializer(serializers.Serializer):
    titre = serializers.CharField()
    slug = serializers.SlugField()


class JalonSerializer(serializers.ModelSerializer):
    document = LienSerializer(read_only=True)
    actualite = LienSerializer(read_only=True)
    themes = serializers.SlugRelatedField(many=True, read_only=True, slug_field="slug")

    class Meta:
        model = Jalon
        fields = (
            "id",
            "titre",
            "description",
            "date_jalon",
            "precision_date",
            "libelle_date",
            "statut",
            "document",
            "actualite",
            "themes",
        )

    def to_representation(self, instance):
        # Un lien vers un document ou une actualité non publiés ne doit pas apparaître sur la frise.
        donnees = super().to_representation(instance)
        if instance.document and not instance.document.publie:
            donnees["document"] = None
        if instance.actualite and not instance.actualite.publie:
            donnees["actualite"] = None
        return donnees
