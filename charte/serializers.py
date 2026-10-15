from rest_framework import serializers

from .models import Signataire


class SignataireAffichageSerializer(serializers.ModelSerializer):
    """Liste publique des signataires validés : aucune donnée personnelle."""

    class Meta:
        model = Signataire
        fields = ("organisation", "pays", "categorie", "site_web", "date_validation")


class SignatureSerializer(serializers.ModelSerializer):
    """Formulaire de signature : la demande part en validation manuelle."""

    accepte_charte = serializers.BooleanField(write_only=True)

    class Meta:
        model = Signataire
        fields = ("organisation", "pays", "categorie", "site_web", "nom_contact", "fonction_contact", "email", "message", "accepte_charte")
        extra_kwargs = {"email": {"write_only": True}, "message": {"write_only": True}}

    def validate_accepte_charte(self, valeur):
        if not valeur:
            raise serializers.ValidationError("Il faut accepter la charte pour la signer.")
        return valeur

    def create(self, donnees):
        donnees.pop("accepte_charte")
        return super().create(donnees)
