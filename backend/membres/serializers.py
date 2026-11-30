from django.conf import settings
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from rest_framework import serializers

from .models import Membre

LANGUES = [code for code, _ in settings.LANGUAGES]


def controler_mot_de_passe(valeur, utilisateur=None):
    try:
        validate_password(valeur, utilisateur)
    except ValidationError as erreur:
        raise serializers.ValidationError(list(erreur.messages)) from erreur
    return valeur


class PiegeAntiSpam(serializers.Serializer):
    """Champ invisible pour un humain : un robot qui le remplit est ignoré sans le savoir."""

    site_web = serializers.CharField(required=False, allow_blank=True, write_only=True, help_text="Laisser vide (anti-spam).")

    def est_robot(self):
        return bool(self.validated_data.get("site_web"))


class InscriptionSerializer(PiegeAntiSpam):
    nom = serializers.CharField(max_length=150)
    organisation = serializers.CharField(max_length=200, required=False, allow_blank=True)
    pays = serializers.CharField(max_length=100)
    profil = serializers.ChoiceField(choices=Membre.Profil.choices)
    email = serializers.EmailField(max_length=150)
    mot_de_passe = serializers.CharField(max_length=256, trim_whitespace=False, write_only=True)
    consentement = serializers.BooleanField(help_text="Accord sur l'usage des données personnelles : obligatoire.")
    langue = serializers.ChoiceField(choices=LANGUES, required=False)

    def validate_email(self, valeur):
        return valeur.strip().lower()

    def validate_consentement(self, valeur):
        if not valeur:
            raise serializers.ValidationError("Votre accord est nécessaire pour créer un compte.")
        return valeur

    def validate_mot_de_passe(self, valeur):
        return controler_mot_de_passe(valeur)


class ConnexionSerializer(serializers.Serializer):
    email = serializers.EmailField()
    mot_de_passe = serializers.CharField(max_length=256, trim_whitespace=False)


class JetonSerializer(serializers.Serializer):
    jeton = serializers.CharField(max_length=500)


class OubliSerializer(serializers.Serializer):
    email = serializers.EmailField()
    langue = serializers.ChoiceField(choices=LANGUES, required=False)


class ReinitialisationSerializer(serializers.Serializer):
    jeton = serializers.CharField(max_length=500)
    nouveau = serializers.CharField(max_length=256, trim_whitespace=False)


class ChangementMotDePasseSerializer(serializers.Serializer):
    actuel = serializers.CharField(trim_whitespace=False)
    nouveau = serializers.CharField(max_length=256, trim_whitespace=False)

    def validate(self, attrs):
        utilisateur = self.context["request"].user
        if not utilisateur.check_password(attrs["actuel"]):
            raise serializers.ValidationError({"actuel": "Mot de passe actuel incorrect."})
        controler_mot_de_passe(attrs["nouveau"], utilisateur)
        return attrs


class SuppressionSerializer(serializers.Serializer):
    mot_de_passe = serializers.CharField(trim_whitespace=False)


class MembreSerializer(serializers.ModelSerializer):
    """Profil du membre connecté (lui seul le voit)."""

    email = serializers.EmailField(source="utilisateur.email", read_only=True)
    langue = serializers.ChoiceField(choices=LANGUES, required=False)

    class Meta:
        model = Membre
        fields = ("nom", "organisation", "pays", "profil", "langue", "email", "statut", "cree_le")
        read_only_fields = ("email", "statut", "cree_le")


class SessionMembreSerializer(serializers.Serializer):
    connecte = serializers.BooleanField()
    membre = MembreSerializer(required=False)
