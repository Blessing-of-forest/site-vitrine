from rest_framework import viewsets

from .models import Document
from .serializers import DocumentSerializer


class DocumentViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Document.objects.publies().prefetch_related("themes")
    serializer_class = DocumentSerializer
    lookup_field = "slug"
    filterset_fields = {"categorie": ["exact"], "annee": ["exact"], "langue": ["exact"], "themes__slug": ["exact"]}
