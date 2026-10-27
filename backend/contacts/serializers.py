from django.conf import settings
from rest_framework import serializers

from .models import DemandePartenariat

LANGUES = [code for code, _ in settings.LANGUAGES]


class DemandePartenariatSerializer(serializers.ModelSerializer):
    langue = serializers.ChoiceField(choices=LANGUES, required=False)

    class Meta:
        model = DemandePartenariat
        fields = ("organisation", "type_partenariat", "pays", "nom", "email", "projet", "langue")


class SignalementSerializer(serializers.Serializer):
    """Signalement d'une exploitation illégale (F7) : transmis par e-mail, jamais enregistré."""

    TYPES = {
        "trafic": "Trafic ou exportation de racines",
        "brevet": "Brevet ou publication sans consentement",
        "recherche": "Recherche sans accord des communautés",
        "vente": "Vente en ligne",
        "autre": "Autre",
    }

    type = serializers.ChoiceField(choices=list(TYPES.items()))
    lieu = serializers.CharField(max_length=300, required=False, allow_blank=True, help_text="Province, site web, numéro de brevet…")
    description = serializers.CharField(max_length=5000)
    anonyme = serializers.BooleanField(default=False, help_text="Vrai : l'e-mail éventuellement saisi n'est pas transmis.")
    email = serializers.EmailField(required=False, allow_blank=True, help_text="Pour être recontacté ; ignoré si anonyme.")
    langue = serializers.ChoiceField(choices=LANGUES, required=False)

    def validate(self, donnees):
        if donnees.get("anonyme"):
            donnees["email"] = ""
        donnees["type_display"] = self.TYPES[donnees["type"]]
        return donnees


class InscriptionNewsletterSerializer(serializers.Serializer):
    email = serializers.EmailField()
    langue = serializers.ChoiceField(choices=LANGUES, required=False)

    def validate_email(self, valeur):
        return valeur.strip().lower()


class JetonNewsletterSerializer(serializers.Serializer):
    jeton = serializers.UUIDField()


class ReponseSimpleSerializer(serializers.Serializer):
    detail = serializers.CharField()


class ReponseSignalementSerializer(serializers.Serializer):
    reference = serializers.CharField()
    detail = serializers.CharField()
