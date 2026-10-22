from django.db import connection
from drf_spectacular.utils import extend_schema
from rest_framework import viewsets
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from .models import Domaine, Province, Rite, Theme
from .serializers import DomaineSerializer, ProvinceSerializer, RiteSerializer, ThemeSerializer


@extend_schema(summary="État du service", responses={200: dict, 503: dict})
@api_view(["GET"])
@permission_classes([AllowAny])
def sante(request):
    """Vérifie que l'API répond et que la base de données est joignable (sonde de déploiement)."""
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
    except Exception:
        return Response({"statut": "erreur", "base": "injoignable"}, status=503)
    return Response({"statut": "ok", "base": "ok"})


class ReferentielViewSet(viewsets.ReadOnlyModelViewSet):
    """Listes fermées servant aux filtres du site ; courtes, donc non paginées."""

    lookup_field = "slug"
    pagination_class = None


class ProvinceViewSet(ReferentielViewSet):
    queryset = Province.objects.all()
    serializer_class = ProvinceSerializer


class RiteViewSet(ReferentielViewSet):
    queryset = Rite.objects.all()
    serializer_class = RiteSerializer


class DomaineViewSet(ReferentielViewSet):
    queryset = Domaine.objects.all()
    serializer_class = DomaineSerializer


class ThemeViewSet(ReferentielViewSet):
    queryset = Theme.objects.all()
    serializer_class = ThemeSerializer
