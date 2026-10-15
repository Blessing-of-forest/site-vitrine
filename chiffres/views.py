from rest_framework import viewsets

from .models import ChiffreCle
from .serializers import ChiffreCleSerializer


class ChiffreCleViewSet(viewsets.ReadOnlyModelViewSet):
    """Chiffres clés publiés ; filtrer par `rubrique` pour une page donnée."""

    queryset = ChiffreCle.objects.publies()
    serializer_class = ChiffreCleSerializer
    filterset_fields = ("rubrique",)
    pagination_class = None
