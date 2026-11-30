import logging

from django.conf import settings
from django.db import transaction
from django.db.models import Count, Q
from django.http import Http404
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import generics, status
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny, BasePermission
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from contacts.views import langue_demande
from membres.fichiers import servir_fichier_prive
from membres.permissions import EstMembre, MembreValide, membre_de
from site_web.gestion.permissions import est_gestionnaire

from . import emails
from .models import Contribution, Rubrique
from .serializers import ContributionSerializer, MaContributionSerializer, NouvelleContributionSerializer, RubriqueSerializer

journal = logging.getLogger(__name__)


class LectureForum(BasePermission):
    """Contributions publiées : lisibles par tous si FORUM_LECTURE_PUBLIQUE, sinon par les membres connectés."""

    message = "Connectez-vous à l'espace membre pour lire les contributions."

    def has_permission(self, request, view):
        return settings.FORUM_LECTURE_PUBLIQUE or EstMembre().has_permission(request, view)


class RubriquesView(generics.ListAPIView):
    """Les discussions des « Questions ouvertes », avec le nombre de contributions publiées."""

    permission_classes = [AllowAny]
    serializer_class = RubriqueSerializer
    pagination_class = None

    def get_queryset(self):
        return Rubrique.objects.annotate(nb_publiees=Count("contributions", filter=Q(contributions__statut=Contribution.Statut.PUBLIEE)))


@extend_schema(parameters=[OpenApiParameter("rubrique", str, description="Identifiant (slug) de la discussion.")])
class ContributionsView(generics.ListCreateAPIView):
    """
    GET : contributions publiées, les plus récentes d'abord (filtre ?rubrique=).
    POST : nouvelle contribution d'un membre validé, relue par BOTF avant publication.
    """

    parser_classes = [MultiPartParser, FormParser, JSONParser]
    throttle_scope = "contribution"

    def get_permissions(self):
        return [MembreValide()] if self.request.method == "POST" else [LectureForum()]

    def get_throttles(self):
        return [ScopedRateThrottle()] if self.request.method == "POST" else super().get_throttles()

    def get_serializer_class(self):
        return NouvelleContributionSerializer if self.request.method == "POST" else ContributionSerializer

    def get_queryset(self):
        contributions = Contribution.objects.filter(statut=Contribution.Statut.PUBLIEE).select_related("rubrique", "membre")
        rubrique = self.request.query_params.get("rubrique")
        if rubrique:
            contributions = contributions.filter(rubrique__slug=rubrique)
        return contributions.order_by("-publiee_le")

    @extend_schema(request=NouvelleContributionSerializer, responses={201: MaContributionSerializer})
    def post(self, request, *args, **kwargs):
        donnees = NouvelleContributionSerializer(data=request.data)
        donnees.is_valid(raise_exception=True)
        if donnees.est_robot():
            return Response({"detail": "Contribution reçue."}, status=status.HTTP_201_CREATED)
        contribution = donnees.save(membre=membre_de(request.user), langue=langue_demande(request, donnees.validated_data))

        def notifier():
            try:
                emails.notifier_equipe(contribution)
            except Exception:
                journal.exception("Notification de la contribution %s impossible", contribution.pk)

        transaction.on_commit(notifier)
        return Response(MaContributionSerializer(contribution, context={"request": request}).data, status=status.HTTP_201_CREATED)


class MesContributionsView(generics.ListAPIView):
    """Contributions du membre connecté, avec leur statut (à relire, publiée, refusée)."""

    permission_classes = [EstMembre]
    serializer_class = MaContributionSerializer

    def get_queryset(self):
        return Contribution.objects.filter(membre=membre_de(self.request.user)).select_related("rubrique", "membre")


class DocumentView(APIView):
    """Document joint : celui d'une contribution publiée (selon les règles de lecture), le sien, ou tous pour l'équipe."""

    permission_classes = [AllowAny]

    @extend_schema(responses={(200, "application/pdf"): bytes})
    def get(self, request, pk):
        contribution = Contribution.objects.select_related("rubrique", "membre").filter(pk=pk).exclude(document="").first()
        if contribution is None:
            raise Http404
        auteur = contribution.membre_id is not None and contribution.membre == membre_de(request.user)
        lisible = contribution.statut == Contribution.Statut.PUBLIEE and LectureForum().has_permission(request, self)
        # L'équipe relit aussi les documents des contributions en attente.
        equipe = est_gestionnaire(request.user) and request.user.has_perm("forum.view_contribution")
        if not (auteur or lisible or equipe):
            raise Http404
        return servir_fichier_prive(contribution.document, f"contribution-{contribution.pk}-{contribution.rubrique.slug}")
