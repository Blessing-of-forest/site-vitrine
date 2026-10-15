from rest_framework import viewsets

from .models import Jalon
from .serializers import JalonSerializer


class JalonViewSet(viewsets.ReadOnlyModelViewSet):
    """Frise du plaidoyer, du plus ancien au plus récent."""

    queryset = Jalon.objects.publies().select_related("document", "actualite").prefetch_related("themes")
    serializer_class = JalonSerializer
    filterset_fields = ("statut",)
    pagination_class = None
