from django.conf import settings
from rest_framework import serializers

from core.images import VariantesImageField
from core.serializers import RiteSerializer

from .emails import lien_telechargement
from .models import Achat, Artiste, Oeuvre, Piste, ProduitArtisanal


class PisteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Piste
        fields = ("numero", "titre", "duree")


class ArtisteResumeSerializer(serializers.ModelSerializer):
    class Meta:
        model = Artiste
        fields = ("nom", "slug", "genre")


class OeuvreSerializer(serializers.ModelSerializer):
    artiste = ArtisteResumeSerializer(read_only=True)
    pistes = PisteSerializer(many=True, read_only=True)
    pochette_variantes = VariantesImageField(source="pochette")
    en_vente = serializers.BooleanField(read_only=True, help_text="Faux tant que le prix ou le fichier manque : afficher « bientôt disponible ».")

    class Meta:
        model = Oeuvre
        fields = (
            "titre", "slug", "type", "artiste", "description", "pochette", "pochette_variantes", "prix", "en_vente", "extrait",
            "production", "annee", "lien_gstore", "lien_achat", "pistes",
        )


class OeuvreResumeSerializer(serializers.ModelSerializer):
    en_vente = serializers.BooleanField(read_only=True)
    pochette_variantes = VariantesImageField(source="pochette")

    class Meta:
        model = Oeuvre
        fields = ("titre", "slug", "type", "pochette", "pochette_variantes", "prix", "en_vente", "extrait", "annee", "lien_gstore", "lien_achat")


class ArtisteSerializer(serializers.ModelSerializer):
    rite = RiteSerializer(read_only=True)
    oeuvres = OeuvreResumeSerializer(many=True, read_only=True, source="oeuvres_publiees")
    photo_variantes = VariantesImageField(source="photo")

    class Meta:
        model = Artiste
        fields = ("nom", "slug", "genre", "instrument", "rite", "biographie", "photo", "photo_variantes", "oeuvres")


class ProduitArtisanalSerializer(serializers.ModelSerializer):
    photo_variantes = VariantesImageField(source="photo")

    class Meta:
        model = ProduitArtisanal
        fields = ("nom", "slug", "description", "photo", "photo_variantes", "texte_alternatif", "artisan", "prix", "disponible", "lien_achat")


class AchatSerializer(serializers.ModelSerializer):
    """Formulaire d'achat : crée l'achat « en attente » puis renvoie vers la page de paiement Stripe."""

    oeuvre = serializers.SlugRelatedField(slug_field="slug", queryset=Oeuvre.objects.publies())
    langue = serializers.ChoiceField(choices=[code for code, _ in settings.LANGUAGES], required=False)
    renonce_retractation = serializers.BooleanField(
        write_only=True,
        help_text="Case obligatoire : « J'accepte que le téléchargement commence immédiatement et je renonce à mon droit de rétractation. »",
    )

    class Meta:
        model = Achat
        fields = ("oeuvre", "nom", "email", "newsletter", "langue", "renonce_retractation")

    def validate_oeuvre(self, oeuvre):
        if not oeuvre.en_vente:
            raise serializers.ValidationError("Cette œuvre n'est pas encore en vente.")
        return oeuvre

    def validate_renonce_retractation(self, valeur):
        if not valeur:
            raise serializers.ValidationError("Pour un téléchargement immédiat, il faut renoncer au droit de rétractation.")
        return valeur


class SuiviAchatSerializer(serializers.ModelSerializer):
    """Page « merci » : le front interroge l'achat avec le session_id rendu par Stripe."""

    oeuvre = OeuvreResumeSerializer(read_only=True)
    telechargement_url = serializers.SerializerMethodField(help_text="Présent seulement une fois le paiement confirmé par Stripe.")
    expire_le = serializers.DateTimeField(read_only=True)
    telechargements_restants = serializers.IntegerField(read_only=True)

    class Meta:
        model = Achat
        fields = ("statut", "oeuvre", "montant", "telechargement_url", "expire_le", "telechargements_restants")

    def get_telechargement_url(self, achat) -> str | None:
        return lien_telechargement(achat) if achat.telechargeable() else None
