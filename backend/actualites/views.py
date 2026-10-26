import django_filters
from rest_framework import viewsets

from .models import Actualite
from .serializers import ActualiteResumeSerializer, ActualiteSerializer


class ActualiteFilter(django_filters.FilterSet):
    theme = django_filters.CharFilter(field_name="themes__slug")
    association = django_filters.CharFilter(field_name="associations__slug")
    a_venir = django_filters.BooleanFilter(method="filtrer_a_venir", label="Événements à venir uniquement")

    class Meta:
        model = Actualite
        fields = ("type", "theme", "association", "a_venir")

    def filtrer_a_venir(self, queryset, name, value):
        if value:
            return queryset.a_venir().order_by("date_debut")
        return queryset


class ActualiteViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Actualite.objects.publies().prefetch_related("themes", "associations").distinct()
    serializer_class = ActualiteSerializer
    lookup_field = "slug"
    filterset_class = ActualiteFilter

    def get_serializer_class(self):
        return ActualiteResumeSerializer if self.action == "list" else ActualiteSerializer
