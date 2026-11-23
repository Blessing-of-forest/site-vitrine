"""Données publiques de la carte des dépôts de brevets mentionnant l'iboga."""

from pathlib import Path

from django.http import HttpResponse
from drf_spectacular.utils import extend_schema
from rest_framework.decorators import api_view, permission_classes
from rest_framework.exceptions import NotFound
from rest_framework.permissions import AllowAny

FICHIER = Path(__file__).resolve().parent / "donnees" / "carte-brevets-data.json"


@extend_schema(summary="Données de la carte des brevets", responses={200: dict})
@api_view(["GET"])
@permission_classes([AllowAny])
def carte_brevets(request):
    try:
        contenu = FICHIER.read_bytes()
    except FileNotFoundError as erreur:
        raise NotFound("Données de la carte indisponibles.") from erreur
    reponse = HttpResponse(contenu, content_type="application/json; charset=utf-8")
    reponse["Cache-Control"] = "public, max-age=3600"
    return reponse
