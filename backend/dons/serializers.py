from decimal import Decimal

from django.conf import settings
from rest_framework import serializers

from .models import Don


class DonSerializer(serializers.ModelSerializer):
    """Formulaire de don : crée le don « en attente » puis renvoie vers la page de paiement Stripe."""

    montant = serializers.DecimalField(max_digits=8, decimal_places=2, help_text="En euros, montant libre ou suggéré.")
    langue = serializers.ChoiceField(choices=[code for code, _ in settings.LANGUAGES], required=False)

    class Meta:
        model = Don
        fields = ("frequence", "montant", "nom", "email", "anonyme", "newsletter", "langue")

    def validate_montant(self, montant):
        minimum, maximum = Decimal(settings.DON_MONTANT_MINIMUM), Decimal(settings.DON_MONTANT_MAXIMUM)
        if montant < minimum:
            raise serializers.ValidationError(f"Le don minimum est de {minimum} €.")
        if montant > maximum:
            raise serializers.ValidationError(f"Au-delà de {maximum} €, merci de nous contacter directement.")
        return montant


class ConfigurationDonsSerializer(serializers.Serializer):
    devise = serializers.CharField()
    minimum = serializers.IntegerField()
    maximum = serializers.IntegerField()
    montants = serializers.DictField(child=serializers.ListField(child=serializers.IntegerField()), help_text="Montants suggérés par fréquence.")
    cle_publique = serializers.CharField(help_text="Clé publique Stripe (pk_…).")
    portail_url = serializers.CharField(help_text="Page Stripe où le donateur gère ou résilie son don mensuel.")
