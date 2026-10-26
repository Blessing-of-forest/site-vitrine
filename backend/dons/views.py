import logging

import stripe
from django.conf import settings
from drf_spectacular.utils import extend_schema, inline_serializer
from rest_framework import serializers, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from . import paiement
from .models import Frequence, MontantSuggere
from .serializers import ConfigurationDonsSerializer, DonSerializer

journal = logging.getLogger(__name__)


@extend_schema(responses=ConfigurationDonsSerializer)
@api_view(["GET"])
@permission_classes([AllowAny])
def configuration(request):
    """Ce dont la page de don a besoin : montants suggérés, limites, clé publique Stripe."""
    montants = {frequence: [] for frequence in Frequence.values}
    for suggestion in MontantSuggere.objects.filter(actif=True):
        montants[suggestion.frequence].append(suggestion.montant)
    return Response(
        {
            "devise": "eur",
            "minimum": settings.DON_MONTANT_MINIMUM,
            "maximum": settings.DON_MONTANT_MAXIMUM,
            "montants": montants,
            "cle_publique": settings.STRIPE_PUBLISHABLE_KEY,
            "portail_url": settings.STRIPE_PORTAIL_URL,
        }
    )


class CreerDonView(APIView):
    """Enregistre le don puis renvoie l'adresse de la page de paiement Stripe vers laquelle rediriger le donateur."""

    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "don"

    @extend_schema(request=DonSerializer, responses={201: inline_serializer("SessionPaiement", {"url": serializers.URLField()})})
    def post(self, request):
        serializer = DonSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        langue = serializer.validated_data.pop("langue", None) or request.LANGUAGE_CODE[:2]
        don = serializer.save(langue=langue)
        try:
            session = paiement.creer_session_checkout(don)
        except stripe.StripeError:
            journal.exception("Création de la session Stripe impossible pour le don %s", don.pk)
            don.delete()
            return Response({"detail": "Le paiement est momentanément indisponible. Merci de réessayer."}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
        don.stripe_session_id = session.id
        don.save(update_fields=["stripe_session_id", "modifie_le"])
        return Response({"url": session.url}, status=status.HTTP_201_CREATED)
