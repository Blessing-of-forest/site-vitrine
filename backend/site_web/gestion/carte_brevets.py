"""
Données de la carte des brevets : réservées à l'équipe connectée jusqu'à la validation du juriste.
Le fichier reste hors des dossiers static et media, et n'est servi que par cette route.
"""

from pathlib import Path

from django.http import HttpResponse
from drf_spectacular.utils import extend_schema
from rest_framework.decorators import api_view, permission_classes
from rest_framework.exceptions import NotFound

from .permissions import Gestionnaire

FICHIER = Path(__file__).resolve().parent.parent / "donnees_privees" / "carte-brevets-data.json"


@extend_schema(exclude=True)
@api_view(["GET"])
@permission_classes([Gestionnaire])
def carte_brevets(request):
    try:
        contenu = FICHIER.read_bytes()
    except FileNotFoundError as erreur:
        raise NotFound("Données de la carte indisponibles.") from erreur
    reponse = HttpResponse(contenu, content_type="application/json; charset=utf-8")
    reponse["Cache-Control"] = "private, no-store"
    reponse["X-Robots-Tag"] = "noindex, nofollow"
    return reponse
