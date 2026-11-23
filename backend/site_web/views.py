from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from .gestion.permissions import est_gestionnaire
from .models import Contenu


@extend_schema(
    summary="Personnalisation d'une page ou de l'apparence",
    description=(
        "Document JSON des modifications faites par l'équipe (textes, images, sections masquées ou déplacées). "
        "Vide tant que rien n'a été modifié : le site affiche alors ses contenus par défaut. Avec `apercu=1`, "
        "un membre de l'équipe connecté reçoit le brouillon en cours."
    ),
    parameters=[OpenApiParameter("apercu", bool, description="Brouillon (équipe connectée seulement).")],
    responses={200: dict},
)
@api_view(["GET"])
@permission_classes([AllowAny])
def contenu(request, cle):
    objet = Contenu.objects.filter(cle=cle).first()
    if objet is None:
        return Response({})
    if request.query_params.get("apercu") and est_gestionnaire(request.user) and objet.brouillon is not None:
        return Response(objet.brouillon, headers={"Cache-Control": "private, no-store"})
    return Response(objet.publie)
