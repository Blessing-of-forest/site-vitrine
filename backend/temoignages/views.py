import django_filters
from rest_framework import viewsets

from .models import Temoignage
from .serializers import TemoignageSerializer


class TemoignageFilter(django_filters.FilterSet):
    province = django_filters.CharFilter(field_name="province__slug")
    rite = django_filters.CharFilter(field_name="rite__slug")
    association = django_filters.CharFilter(field_name="association__slug")
    langue = django_filters.CharFilter(field_name="langue_origine", lookup_expr="iexact")

    class Meta:
        model = Temoignage
        fields = ("province", "rite", "association", "langue")


class TemoignageViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Temoignage.objects.publies().select_related("province", "rite", "association")
    serializer_class = TemoignageSerializer
    lookup_field = "slug"
    filterset_class = TemoignageFilter
