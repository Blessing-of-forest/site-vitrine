from rest_framework import serializers

from core.serializers import ProvinceSerializer, RiteSerializer

from .models import Temoignage


class TemoignageSerializer(serializers.ModelSerializer):
    province = ProvinceSerializer(read_only=True)
    rite = RiteSerializer(read_only=True)
    association = serializers.SlugRelatedField(read_only=True, slug_field="slug")
    verifie = serializers.SerializerMethodField(help_text="Mention « Témoignage vérifié », toujours vraie pour un témoignage publié.")

    class Meta:
        model = Temoignage
        # Les noms du collecteur et des traducteurs ainsi que la référence du consentement restent internes.
        fields = (
            "id",
            "titre",
            "slug",
            "nom_affiche",
            "citation",
            "type_media",
            "media_fichier",
            "media_url",
            "sous_titres",
            "langue_origine",
            "transcription",
            "traduction",
            "date_recueil",
            "lieu",
            "province",
            "rite",
            "association",
            "autorite_validation",
            "date_validation",
            "verifie",
        )

    def get_verifie(self, obj) -> bool:
        return obj.statut == Temoignage.Statut.PUBLIE and obj.date_validation is not None
