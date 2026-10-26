from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from core.images import VariantesImageField
from core.serializers import DomaineSerializer, ProvinceSerializer, RiteSerializer

from .models import Association, PhotoAssociation


class PhotoAssociationSerializer(serializers.ModelSerializer):
    image_variantes = VariantesImageField(source="image")

    class Meta:
        model = PhotoAssociation
        fields = ("image", "image_variantes", "legende", "texte_alternatif", "credit")


class ContactSerializer(serializers.Serializer):
    referent = serializers.CharField()
    email = serializers.EmailField()
    telephone = serializers.CharField()


class PositionSerializer(serializers.Serializer):
    longitude = serializers.FloatField()
    latitude = serializers.FloatField()


class AssociationResumeSerializer(serializers.ModelSerializer):
    """Vue liste de l'annuaire, synchronisée avec la carte."""

    logo_variantes = VariantesImageField(source="logo")
    province = ProvinceSerializer(read_only=True, allow_null=True)
    domaines = DomaineSerializer(many=True, read_only=True)
    rites = RiteSerializer(many=True, read_only=True)

    class Meta:
        model = Association
        fields = ("id", "nom", "slug", "logo", "logo_variantes", "type_marqueur", "province", "village", "domaines", "rites")


class AssociationSerializer(AssociationResumeSerializer):
    photos = serializers.SerializerMethodField()
    contact = serializers.SerializerMethodField()
    position = serializers.SerializerMethodField()

    class Meta(AssociationResumeSerializer.Meta):
        fields = AssociationResumeSerializer.Meta.fields + (
            "presentation",
            "statut_juridique",
            "date_partenariat",
            "departement",
            "position",
            "pieds_plantes",
            "ruches",
            "beneficiaires",
            "activites_generatrices",
            "site_web",
            "photos",
            "contact",
        )

    @extend_schema_field(PhotoAssociationSerializer(many=True))
    def get_photos(self, obj):
        photos = [p for p in obj.photos.all() if p.autorisation_obtenue]
        return PhotoAssociationSerializer(photos, many=True, context=self.context).data

    @extend_schema_field(ContactSerializer(allow_null=True))
    def get_contact(self, obj):
        if not obj.contact_public:
            return None
        return {"referent": obj.referent, "email": obj.contact_email, "telephone": obj.contact_telephone}

    @extend_schema_field(PositionSerializer(allow_null=True))
    def get_position(self, obj):
        position = obj.position_publique()
        return {"longitude": position[0], "latitude": position[1]} if position else None
