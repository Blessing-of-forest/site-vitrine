import django_filters
from drf_spectacular.utils import extend_schema
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from .models import Association
from .serializers import AssociationResumeSerializer, AssociationSerializer


class AssociationFilter(django_filters.FilterSet):
    province = django_filters.CharFilter(field_name="province__slug")
    domaine = django_filters.CharFilter(field_name="domaines__slug")
    rite = django_filters.CharFilter(field_name="rites__slug")

    class Meta:
        model = Association
        fields = ("province", "domaine", "rite", "type_marqueur")


class AssociationViewSet(viewsets.ReadOnlyModelViewSet):
    """Annuaire des associations accompagnées ; mêmes filtres pour la liste et la carte."""

    queryset = (
        Association.objects.publies()
        .select_related("province")
        .prefetch_related("domaines", "rites", "photos")
        .distinct()
    )
    lookup_field = "slug"
    filterset_class = AssociationFilter
    pagination_class = None

    def get_serializer_class(self):
        return AssociationSerializer if self.action == "retrieve" else AssociationResumeSerializer

    @extend_schema(summary="Points de la carte (GeoJSON)", responses={200: dict})
    @action(detail=False)
    def carte(self, request):
        """FeatureCollection GeoJSON des associations ayant une position, arrondie à l'échelle du village."""
        associations = self.filter_queryset(self.get_queryset())
        features = []
        for association in associations:
            position = association.position_publique()
            if position is None:
                continue
            features.append({
                "type": "Feature",
                "geometry": {"type": "Point", "coordinates": list(position)},
                "properties": {
                    "slug": association.slug,
                    "nom": association.nom,
                    "type_marqueur": association.type_marqueur,
                    "province": association.province.nom if association.province else None,
                    "domaines": [d.nom for d in association.domaines.all()],
                    "logo": request.build_absolute_uri(association.logo.url) if association.logo else None,
                },
            })
        return Response({"type": "FeatureCollection", "features": features})
