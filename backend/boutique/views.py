import logging
from pathlib import Path

import django_filters
import stripe
from django.db import transaction
from django.db.models import F, Prefetch
from django.http import FileResponse, Http404, HttpResponse, HttpResponseRedirect
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.utils.text import slugify
from drf_spectacular.utils import extend_schema, inline_serializer
from rest_framework import serializers, status, viewsets
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle, SimpleRateThrottle
from rest_framework.views import APIView

from . import paiement
from .models import Achat, Artiste, Oeuvre, ProduitArtisanal
from .serializers import AchatSerializer, ArtisteSerializer, OeuvreSerializer, ProduitArtisanalSerializer, SuiviAchatSerializer

journal = logging.getLogger(__name__)


class ArtisteViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Artiste.objects.publies().select_related("rite").prefetch_related(
        Prefetch("oeuvres", queryset=Oeuvre.objects.publies(), to_attr="oeuvres_publiees")
    )
    serializer_class = ArtisteSerializer
    lookup_field = "slug"
    filterset_fields = ("genre",)
    pagination_class = None


class OeuvreFilter(django_filters.FilterSet):
    artiste = django_filters.CharFilter(field_name="artiste__slug")
    genre = django_filters.CharFilter(field_name="artiste__genre")

    class Meta:
        model = Oeuvre
        fields = ("artiste", "genre", "type")


class OeuvreViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Oeuvre.objects.publies().filter(artiste__publie=True).select_related("artiste").prefetch_related("pistes")
    serializer_class = OeuvreSerializer
    lookup_field = "slug"
    filterset_class = OeuvreFilter
    pagination_class = None


class ProduitArtisanalViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = ProduitArtisanal.objects.publies()
    serializer_class = ProduitArtisanalSerializer
    lookup_field = "slug"
    pagination_class = None


class CreerAchatView(APIView):
    """Enregistre l'achat puis renvoie l'adresse de la page de paiement Stripe vers laquelle rediriger l'acheteur."""

    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "achat"

    @extend_schema(request=AchatSerializer, responses={201: inline_serializer("SessionAchat", {"url": serializers.URLField()})})
    def post(self, request):
        serializer = AchatSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        donnees = serializer.validated_data
        donnees.pop("renonce_retractation")
        langue = donnees.pop("langue", None) or request.LANGUAGE_CODE[:2]
        achat = serializer.save(langue=langue, montant=donnees["oeuvre"].prix, renonciation_retractation_le=timezone.now())
        try:
            session = paiement.creer_session_checkout(achat)
        except stripe.StripeError:
            journal.exception("Création de la session Stripe impossible pour l'achat %s", achat.pk)
            achat.delete()
            return Response({"detail": "Le paiement est momentanément indisponible. Merci de réessayer."}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
        achat.stripe_session_id = session.id
        achat.save(update_fields=["stripe_session_id", "modifie_le"])
        return Response({"url": session.url}, status=status.HTTP_201_CREATED)


class SuiviAchatView(APIView):
    """État d'un achat d'après le session_id que Stripe ajoute à l'adresse de la page « merci »."""

    permission_classes = [AllowAny]

    @extend_schema(responses=SuiviAchatSerializer)
    def get(self, request, session_id):
        achat = get_object_or_404(Achat.objects.select_related("oeuvre"), stripe_session_id=session_id)
        return Response(SuiviAchatSerializer(achat).data)


class LimiteTelechargement(SimpleRateThrottle):
    """30 téléchargements par heure et par adresse IP : freine qui essaierait de deviner des jetons ou d'épuiser le serveur."""

    scope = "telechargement"

    def get_cache_key(self, request, view):
        return self.cache_format % {"scope": self.scope, "ident": self.get_ident(request)}


def telecharger(request, jeton):
    """Délivre le fichier acheté : achat payé, lien non expiré, nombre de téléchargements non dépassé."""
    if not LimiteTelechargement().allow_request(request, None):
        return HttpResponse("Trop de téléchargements. Réessayez dans une heure.", status=429, content_type="text/plain; charset=utf-8")
    with transaction.atomic():
        achat = Achat.objects.select_for_update().filter(jeton=jeton).first()
        if achat is None or achat.statut != Achat.Statut.PAYE:
            raise Http404
        if not achat.telechargeable():
            return HttpResponse(
                "Ce lien de téléchargement a expiré. Écrivez-nous pour en recevoir un nouveau.",
                status=410, content_type="text/plain; charset=utf-8",
            )
        Achat.objects.filter(pk=achat.pk).update(telechargements=F("telechargements") + 1)
    oeuvre = Oeuvre.objects.select_related("artiste").get(pk=achat.oeuvre_id)
    nom = f"{slugify(oeuvre.artiste.nom)}-{slugify(oeuvre.titre)}{Path(oeuvre.fichier.name).suffix}"
    if getattr(oeuvre.fichier.storage, "querystring_auth", False):
        # Bucket privé : adresse signée valable quelques minutes. Le fichier part directement de
        # Google Cloud Storage au lieu d'occuper un processus du serveur pendant tout le téléchargement.
        url = oeuvre.fichier.storage.url(oeuvre.fichier.name, parameters={"response_disposition": f'attachment; filename="{nom}"'})
        return HttpResponseRedirect(url)
    return FileResponse(oeuvre.fichier.open("rb"), as_attachment=True, filename=nom)
