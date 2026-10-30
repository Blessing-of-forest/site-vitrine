import django_filters
from rest_framework import viewsets

from .models import Declaration, Temoignage
from .serializers import DeclarationSerializer, TemoignageSerializer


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


class DeclarationViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Declaration.objects.publies().prefetch_related("organisations")
    serializer_class = DeclarationSerializer
    lookup_field = "slug"
    filterset_fields = ("organisations__slug",)
    pagination_class = None
