import logging

from django.db import transaction
from django.utils import timezone
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from . import emails
from .models import InscriptionNewsletter
from .serializers import (
    DemandePartenariatSerializer,
    InscriptionNewsletterSerializer,
    JetonNewsletterSerializer,
    ReponseSignalementSerializer,
    ReponseSimpleSerializer,
    SignalementSerializer,
)

journal = logging.getLogger(__name__)


def langue_demande(request, donnees):
    return donnees.get("langue") or request.LANGUAGE_CODE[:2]


class EnvoiPublic(APIView):
    """Formulaire public du site : sans compte, avec une limite d'envois par adresse IP."""

    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]


class CreerDemandePartenariatView(EnvoiPublic):
    """Enregistre la demande (suivie dans l'admin) et prévient l'équipe par e-mail."""

    throttle_scope = "partenariat"

    @extend_schema(request=DemandePartenariatSerializer, responses={201: ReponseSimpleSerializer})
    def post(self, request):
        serializer = DemandePartenariatSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        demande = serializer.save(langue=langue_demande(request, serializer.validated_data))

        def notifier():
            try:
                emails.notifier_partenariat(demande)
            except Exception:
                # La demande est enregistrée : l'équipe la retrouve dans l'admin même sans l'e-mail.
                journal.exception("Notification de la demande de partenariat %s impossible", demande.pk)

        transaction.on_commit(notifier)
        return Response({"detail": "Demande envoyée. L'équipe de BOTF revient vers vous."}, status=status.HTTP_201_CREATED)


class SignalementView(EnvoiPublic):
    """Transmet le signalement à l'équipe de veille par e-mail, sans rien enregistrer."""

    throttle_scope = "signalement"

    @extend_schema(request=SignalementSerializer, responses={201: ReponseSignalementSerializer})
    def post(self, request):
        serializer = SignalementSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        donnees = {**serializer.validated_data, "langue": langue_demande(request, serializer.validated_data)}
        reference = emails.reference_signalement()
        try:
            emails.transmettre_signalement(donnees, reference)
        except Exception:
            # Rien n'est conservé : si l'e-mail ne part pas, le signalement serait perdu sans prévenir.
            journal.exception("Transmission du signalement %s impossible", reference)
            return Response(
                {"detail": "Le signalement n'a pas pu être transmis. Merci de réessayer un peu plus tard."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        return Response({"reference": reference, "detail": "Signalement transmis à l'équipe de veille."}, status=status.HTTP_201_CREATED)


MESSAGE_INSCRIPTION = "Un e-mail de confirmation vient de partir. Cliquez sur le lien qu'il contient pour valider l'inscription."


class InscriptionNewsletterView(EnvoiPublic):
    """
    Première étape de l'inscription : envoie le lien de confirmation. La réponse est la même que
    l'adresse soit déjà inscrite ou non, pour ne rien révéler de la liste des abonnés.
    """

    throttle_scope = "newsletter"

    @extend_schema(request=InscriptionNewsletterSerializer, responses={202: ReponseSimpleSerializer})
    def post(self, request):
        serializer = InscriptionNewsletterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        donnees = serializer.validated_data
        inscription, _ = InscriptionNewsletter.objects.get_or_create(email=donnees["email"], defaults={"langue": langue_demande(request, donnees)})
        if inscription.confirmee_le is None:
            try:
                emails.envoyer_confirmation(inscription)
            except Exception:
                journal.exception("E-mail de confirmation de la newsletter impossible pour l'inscription %s", inscription.pk)
                return Response(
                    {"detail": "L'inscription est momentanément indisponible. Merci de réessayer."}, status=status.HTTP_503_SERVICE_UNAVAILABLE
                )
        return Response({"detail": MESSAGE_INSCRIPTION}, status=status.HTTP_202_ACCEPTED)


class ConfirmerNewsletterView(EnvoiPublic):
    """Seconde étape : le lien reçu par e-mail confirme l'adresse."""

    throttle_scope = "newsletter"

    @extend_schema(request=JetonNewsletterSerializer, responses={200: ReponseSimpleSerializer, 404: ReponseSimpleSerializer})
    def post(self, request):
        serializer = JetonNewsletterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        inscriptions = InscriptionNewsletter.objects.filter(jeton=serializer.validated_data["jeton"])
        if not inscriptions.exists():
            return Response({"detail": "Ce lien n'est plus valable. Inscrivez-vous à nouveau."}, status=status.HTTP_404_NOT_FOUND)
        inscriptions.filter(confirmee_le__isnull=True).update(confirmee_le=timezone.now())
        return Response({"detail": "Inscription confirmée. Merci !"})


class DesinscrireNewsletterView(EnvoiPublic):
    """Désinscription : l'adresse est effacée. Même réponse si elle l'était déjà."""

    throttle_scope = "newsletter"

    @extend_schema(request=JetonNewsletterSerializer, responses={200: ReponseSimpleSerializer})
    def post(self, request):
        serializer = JetonNewsletterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        InscriptionNewsletter.objects.filter(jeton=serializer.validated_data["jeton"]).delete()
        return Response({"detail": "Vous êtes désinscrit de la newsletter. Votre adresse a été effacée."})
