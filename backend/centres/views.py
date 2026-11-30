import logging

from django.db import transaction
from django.http import Http404
from django.shortcuts import get_object_or_404
from django.utils import timezone
from drf_spectacular.utils import extend_schema
from rest_framework import generics, status
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from contacts.views import langue_demande
from membres.fichiers import servir_fichier_prive
from membres.permissions import EstMembre, membre_de
from site_web.gestion.permissions import est_gestionnaire

from . import emails
from .models import Candidature, PieceJustificative
from .serializers import CandidatureSerializer, PieceSerializer

journal = logging.getLogger(__name__)


def plus_tard(fonction, *args):
    def envoyer():
        try:
            fonction(*args)
        except Exception:
            journal.exception("Notification d'une candidature impossible")

    transaction.on_commit(envoyer)


class CandidaturesView(generics.ListCreateAPIView):
    """Candidatures du membre connecté ; POST dépose une nouvelle candidature (charte signée)."""

    permission_classes = [EstMembre]
    serializer_class = CandidatureSerializer
    pagination_class = None
    throttle_scope = "candidature"

    def get_throttles(self):
        return [ScopedRateThrottle()] if self.request.method == "POST" else super().get_throttles()

    def get_queryset(self):
        return Candidature.objects.filter(membre=membre_de(self.request.user)).prefetch_related("pieces")

    def perform_create(self, serializer):
        serializer.validated_data.pop("charte")
        candidature = serializer.save(
            membre=membre_de(self.request.user),
            charte_signee_le=timezone.now(),
            langue=langue_demande(self.request, serializer.validated_data),
        )
        plus_tard(emails.notifier_equipe, candidature, "Nouvelle candidature de centre")


def candidature_du_membre(request, pk):
    return get_object_or_404(Candidature, pk=pk, membre=membre_de(request.user))


class PiecesView(APIView):
    """Ajoute une pièce justificative à sa candidature, tant qu'elle n'est pas tranchée."""

    permission_classes = [EstMembre]
    parser_classes = [MultiPartParser, FormParser]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "piece"

    @extend_schema(request={"multipart/form-data": PieceSerializer}, responses={201: PieceSerializer})
    def post(self, request, pk):
        candidature = candidature_du_membre(request, pk)
        if not candidature.ouverte:
            return Response({"detail": "Cette candidature est close : déposez-en une nouvelle."}, status=status.HTTP_409_CONFLICT)
        donnees = PieceSerializer(data=request.data, context={"request": request})
        donnees.is_valid(raise_exception=True)
        donnees.save(candidature=candidature)
        return Response(donnees.data, status=status.HTTP_201_CREATED)


class RetraitView(APIView):
    """Le centre retire sa candidature, ou son référencement s'il était accepté."""

    permission_classes = [EstMembre]

    @extend_schema(request=None, responses={200: CandidatureSerializer})
    def post(self, request, pk):
        candidature = candidature_du_membre(request, pk)
        if candidature.statut in (Candidature.Statut.REFUSEE, Candidature.Statut.RETIREE):
            return Response({"detail": "Cette candidature est déjà close."}, status=status.HTTP_409_CONFLICT)
        candidature.statut = Candidature.Statut.RETIREE
        candidature.save()
        plus_tard(emails.notifier_equipe, candidature, "Candidature retirée par le centre")
        return Response(CandidatureSerializer(candidature, context={"request": request}).data)


class PieceView(APIView):
    """Téléchargement d'une pièce : le centre candidat, ou l'équipe de BOTF autorisée à voir les candidatures."""

    permission_classes = [AllowAny]

    @extend_schema(responses={(200, "application/octet-stream"): bytes})
    def get(self, request, pk):
        piece = get_object_or_404(PieceJustificative.objects.select_related("candidature"), pk=pk)
        membre = membre_de(request.user)
        proprietaire = membre is not None and piece.candidature.membre_id == membre.pk
        equipe = est_gestionnaire(request.user) and request.user.has_perm("centres.view_candidature")
        if not (proprietaire or equipe):
            raise Http404
        return servir_fichier_prive(piece.fichier, f"{piece.candidature.nom_centre}-{piece.get_type_piece_display()}")
