from django.conf import settings
from rest_framework import serializers

from .models import Acteur, DemandeMiseEnRelation, Jalon, Recommandation

LANGUES = [code for code, _ in settings.LANGUAGES]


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


class RecommandationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Recommandation
        fields = ("id", "partie", "intitule", "situation", "action", "statut", "precision_statut")


class SuiviSerializer(serializers.Serializer):
    """Réponse de « Où en est-on depuis 2012 ? » : la barre de progression et les cartes."""

    total = serializers.IntegerField()
    compte = serializers.DictField(child=serializers.IntegerField(), help_text="Nombre par statut : realise, en_cours, a_faire.")
    parties = serializers.DictField(child=serializers.CharField(), help_text="Titre de chaque partie, dans l'ordre d'affichage.")
    recommandations = RecommandationSerializer(many=True)


class ActeurSerializer(serializers.ModelSerializer):
    """Fiche publique : aucune personne, aucun numéro ni e-mail."""

    class Meta:
        model = Acteur
        fields = (
            "id",
            "nom",
            "sigle",
            "categorie",
            "zone",
            "pays",
            "site",
            "page_contact",
            "mise_en_relation",
            "a_confirmer",
            "source",
            "verifie_le",
            "reference_le",
        )


class DemandeMiseEnRelationSerializer(serializers.ModelSerializer):
    acteur = serializers.PrimaryKeyRelatedField(
        queryset=Acteur.objects.publies().filter(mise_en_relation=True),
        error_messages={"does_not_exist": "Cette organisation n'accepte pas de mise en relation par BOTF."},
    )
    langue = serializers.ChoiceField(choices=LANGUES, required=False)

    class Meta:
        model = DemandeMiseEnRelation
        fields = ("acteur", "nom", "organisation", "email", "qui", "motif", "langue")
