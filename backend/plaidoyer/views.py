import logging

from django.db import transaction
from drf_spectacular.utils import extend_schema
from rest_framework import status, viewsets
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from contacts.serializers import ReponseSimpleSerializer
from contacts.views import langue_demande

from . import emails
from .models import Acteur, Jalon, Recommandation
from .serializers import ActeurSerializer, DemandeMiseEnRelationSerializer, JalonSerializer, RecommandationSerializer, SuiviSerializer

journal = logging.getLogger(__name__)


class JalonViewSet(viewsets.ReadOnlyModelViewSet):
    """Frise du plaidoyer, du plus ancien au plus récent."""

    queryset = Jalon.objects.publies().select_related("document", "actualite").prefetch_related("themes")
    serializer_class = JalonSerializer
    filterset_fields = ("statut",)
    pagination_class = None


class SuiviView(APIView):
    """« Où en est-on depuis 2012 ? » : recommandations publiées et décompte par statut (barre de progression)."""

    permission_classes = [AllowAny]

    @extend_schema(responses={200: SuiviSerializer})
    def get(self, request):
        recommandations = list(Recommandation.objects.publies())
        compte = {statut: 0 for statut in Recommandation.Statut.values}
        for recommandation in recommandations:
            compte[recommandation.statut] += 1
        return Response(
            {
                "total": len(recommandations),
                "compte": compte,
                "parties": {valeur: str(libelle) for valeur, libelle in Recommandation.Partie.choices},
                "recommandations": RecommandationSerializer(recommandations, many=True).data,
            }
        )


class ActeurViewSet(viewsets.ReadOnlyModelViewSet):
    """Annuaire public des acteurs de l'iboga, filtrable par zone, catégorie et pays."""

    queryset = Acteur.objects.publies()
    serializer_class = ActeurSerializer
    filterset_fields = ("zone", "categorie", "pays")
    pagination_class = None


class MiseEnRelationView(APIView):
    """Demande de mise en relation : enregistrée pour suivi et transmise à BOTF, qui la relaie si l'organisation est d'accord."""

    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "mise_en_relation"

    @extend_schema(request=DemandeMiseEnRelationSerializer, responses={201: ReponseSimpleSerializer})
    def post(self, request):
        serializer = DemandeMiseEnRelationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        demande = serializer.save(langue=langue_demande(request, serializer.validated_data))

        def notifier():
            try:
                emails.notifier_mise_en_relation(demande)
            except Exception:
                # La demande est enregistrée : l'équipe la retrouve dans la gestion même sans l'e-mail.
                journal.exception("Notification de la demande de mise en relation %s impossible", demande.pk)

        transaction.on_commit(notifier)
        return Response(
            {"detail": "Demande envoyée. BOTF la transmet à l'organisation si celle-ci est d'accord."}, status=status.HTTP_201_CREATED
        )
