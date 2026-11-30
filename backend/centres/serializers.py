from django.urls import reverse
from rest_framework import serializers

from membres.serializers import LANGUES

from .models import PIECE, Candidature, PieceJustificative


class PieceSerializer(serializers.ModelSerializer):
    fichier = serializers.FileField(write_only=True, validators=PIECE, help_text="PDF, JPG ou PNG.")
    telechargement = serializers.SerializerMethodField()

    class Meta:
        model = PieceJustificative
        fields = ("id", "type_piece", "nom", "fichier", "telechargement", "cree_le")
        read_only_fields = ("nom", "cree_le")

    def get_telechargement(self, piece) -> str:
        return self.context["request"].build_absolute_uri(reverse("centres-piece", args=[piece.pk]))

    def create(self, donnees):
        donnees["nom"] = donnees["fichier"].name[:200]
        return super().create(donnees)


class CandidatureSerializer(serializers.ModelSerializer):
    """Candidature vue et déposée par le centre ; les notes internes de BOTF n'y figurent pas."""

    charte = serializers.BooleanField(write_only=True, help_text="Signature de la charte : obligatoire.")
    langue = serializers.ChoiceField(choices=LANGUES, required=False)
    pieces = PieceSerializer(many=True, read_only=True)

    class Meta:
        model = Candidature
        fields = (
            "id",
            "nom_centre",
            "pays",
            "responsables",
            "site",
            "cadre_legal",
            "origine",
            "partage_avantages",
            "encadrement_medical",
            "charte",
            "charte_signee_le",
            "langue",
            "statut",
            "message",
            "acceptee_le",
            "renouvellement_le",
            "pieces",
            "cree_le",
        )
        read_only_fields = ("charte_signee_le", "statut", "message", "acceptee_le", "renouvellement_le", "cree_le")

    def validate_charte(self, valeur):
        if not valeur:
            raise serializers.ValidationError("La signature de la charte est nécessaire pour candidater.")
        return valeur
