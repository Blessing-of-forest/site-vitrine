import re

from django.conf import settings
from django.urls import reverse
from rest_framework import serializers

from membres.serializers import LANGUES, PiegeAntiSpam

from .models import Contribution, Rubrique

LIEN = re.compile(r"https?://|www\.", re.IGNORECASE)


class RubriqueSerializer(serializers.ModelSerializer):
    contributions = serializers.IntegerField(source="nb_publiees", read_only=True, help_text="Contributions publiées.")

    class Meta:
        model = Rubrique
        fields = ("id", "slug", "titre", "question", "ouverte", "contributions")


class AuteurSerializer(serializers.Serializer):
    nom = serializers.CharField()
    organisation = serializers.CharField()
    pays = serializers.CharField()
    profil = serializers.CharField()


class ContributionSerializer(serializers.ModelSerializer):
    """Contribution publiée, telle que la voient les lecteurs du forum."""

    rubrique = serializers.SlugRelatedField(slug_field="slug", read_only=True)
    auteur = serializers.SerializerMethodField()
    document = serializers.SerializerMethodField()

    class Meta:
        model = Contribution
        fields = ("id", "rubrique", "auteur", "texte", "document", "publiee_le")

    def get_auteur(self, contribution) -> AuteurSerializer:
        membre = contribution.membre
        if membre is None:
            return None
        return {"nom": membre.nom, "organisation": membre.organisation, "pays": membre.pays, "profil": membre.get_profil_display()}

    def get_document(self, contribution) -> str | None:
        if not contribution.document:
            return None
        return self.context["request"].build_absolute_uri(reverse("forum-document", args=[contribution.pk]))


class MaContributionSerializer(ContributionSerializer):
    """Contribution vue par son auteur, avec son statut de relecture."""

    class Meta(ContributionSerializer.Meta):
        fields = (*ContributionSerializer.Meta.fields, "statut", "message", "cree_le")


class NouvelleContributionSerializer(PiegeAntiSpam, serializers.ModelSerializer):
    rubrique = serializers.SlugRelatedField(
        slug_field="slug",
        queryset=Rubrique.objects.filter(ouverte=True),
        error_messages={"does_not_exist": "Cette discussion n'est pas ouverte aux contributions."},
    )
    langue = serializers.ChoiceField(choices=LANGUES, required=False)

    class Meta:
        model = Contribution
        fields = ("rubrique", "texte", "document", "langue", "site_web")

    def validate_texte(self, valeur):
        valeur = valeur.strip()
        if len(valeur) < 20:
            raise serializers.ValidationError("Contribution trop courte (20 caractères au moins).")
        if len(LIEN.findall(valeur)) > settings.FORUM_LIENS_MAX:
            raise serializers.ValidationError(f"Trop de liens : {settings.FORUM_LIENS_MAX} au maximum. Joignez plutôt un document.")
        return valeur

    def create(self, donnees):
        donnees.pop("site_web", None)
        return super().create(donnees)
