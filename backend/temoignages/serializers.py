from rest_framework import serializers

from core.serializers import ProvinceSerializer, RiteSerializer

from projets.models import Association

from .models import Declaration, Temoignage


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


class OrganisationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Association
        fields = ("nom", "slug")


class DeclarationSerializer(serializers.ModelSerializer):
    organisations = serializers.SerializerMethodField()

    class Meta:
        model = Declaration
        fields = ("titre", "slug", "intervenant", "organisations", "resume", "lieu", "evenement", "date", "langues", "url_video", "url_video_fr")

    def get_organisations(self, obj) -> list[dict]:
        # Une organisation dont la fiche n'est pas publiée garde son nom, sans lien.
        return [{"nom": a.nom, "slug": a.slug if a.publie else None} for a in obj.organisations.all()]
