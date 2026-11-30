import logging

from axes.exceptions import AxesBackendPermissionDenied
from django.contrib.auth import authenticate, get_user_model, login, logout, update_session_auth_hash
from django.contrib.auth.tokens import default_token_generator
from django.db import IntegrityError, transaction
from django.utils import timezone
from django.utils.decorators import method_decorator
from django.utils.encoding import force_str
from django.utils.http import urlsafe_base64_decode
from django.views.decorators.csrf import ensure_csrf_cookie
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from contacts.serializers import ReponseSimpleSerializer
from contacts.views import langue_demande
from site_web.gestion.auth import LimiteConnexion, verifier_csrf

from . import emails
from .models import Membre
from .permissions import EstMembre, membre_de
from .serializers import (
    ChangementMotDePasseSerializer,
    ConnexionSerializer,
    InscriptionSerializer,
    JetonSerializer,
    MembreSerializer,
    OubliSerializer,
    ReinitialisationSerializer,
    SessionMembreSerializer,
    SuppressionSerializer,
    controler_mot_de_passe,
)

journal = logging.getLogger(__name__)
Utilisateur = get_user_model()

ERREUR_CONNEXION = "Adresse ou mot de passe incorrect."
INSCRIPTION_RECUE = "Inscription reçue : un lien de confirmation vient de vous être envoyé par e-mail."


def apres_validation(fonction, *args, description=""):
    """Envoi d'un e-mail une fois l'enregistrement validé ; un échec est journalisé sans bloquer la réponse."""

    def envoyer():
        try:
            fonction(*args)
        except Exception:
            journal.exception("Envoi impossible : %s", description)

    transaction.on_commit(envoyer)


def session_membre(utilisateur):
    membre = membre_de(utilisateur)
    if membre is None:
        return {"connecte": False}
    return {"connecte": True, "membre": MembreSerializer(membre).data}


class InscriptionView(APIView):
    """Crée le compte (adresse à confirmer) et envoie le lien de confirmation. Même réponse si l'adresse a déjà un compte."""

    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "inscription"

    @extend_schema(request=InscriptionSerializer, responses={201: ReponseSimpleSerializer})
    def post(self, request):
        donnees = InscriptionSerializer(data=request.data)
        donnees.is_valid(raise_exception=True)
        reponse = Response({"detail": INSCRIPTION_RECUE}, status=status.HTTP_201_CREATED)
        if donnees.est_robot():
            return reponse
        v = donnees.validated_data
        langue = langue_demande(request, v)
        if Utilisateur.objects.filter(username__iexact=v["email"]).exists():
            # Ne pas révéler qu'une adresse a un compte : son titulaire est prévenu par e-mail.
            apres_validation(emails.prevenir_deja_inscrit, v["email"], langue, description="adresse déjà inscrite")
            return reponse
        try:
            with transaction.atomic():
                utilisateur = Utilisateur.objects.create_user(username=v["email"], email=v["email"], password=v["mot_de_passe"])
                membre = Membre.objects.create(
                    utilisateur=utilisateur,
                    nom=v["nom"],
                    organisation=v.get("organisation", ""),
                    pays=v["pays"],
                    profil=v["profil"],
                    langue=langue,
                    consentement_le=timezone.now(),
                )
        except IntegrityError:
            # Deux inscriptions simultanées avec la même adresse.
            return reponse
        apres_validation(emails.envoyer_confirmation, membre, description=f"confirmation du membre {membre.pk}")
        return reponse


class ConfirmationView(APIView):
    """Lien reçu par e-mail : l'adresse est confirmée et le compte passe en attente de validation par BOTF."""

    permission_classes = [AllowAny]

    @extend_schema(request=JetonSerializer, responses={200: MembreSerializer})
    def post(self, request):
        donnees = JetonSerializer(data=request.data)
        donnees.is_valid(raise_exception=True)
        contenu = emails.lire_jeton_confirmation(donnees.validated_data["jeton"])
        membre = Membre.objects.select_related("utilisateur").filter(pk=(contenu or {}).get("m")).first()
        if membre is None or membre.utilisateur.email != contenu.get("e"):
            return Response({"detail": "Lien invalide ou expiré. Reconnectez-vous pour en recevoir un nouveau."}, status=status.HTTP_400_BAD_REQUEST)
        if membre.statut == Membre.Statut.A_CONFIRMER:
            membre.statut = Membre.Statut.EN_ATTENTE
            membre.email_confirme_le = timezone.now()
            membre.save(update_fields=["statut", "email_confirme_le"])
            apres_validation(emails.notifier_equipe_nouveau_membre, membre, description=f"nouveau membre {membre.pk}")
        return Response(MembreSerializer(membre).data)


class ConnexionView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [LimiteConnexion]

    @extend_schema(request=ConnexionSerializer, responses={200: SessionMembreSerializer})
    def post(self, request):
        verifier_csrf(request._request)
        donnees = ConnexionSerializer(data=request.data)
        donnees.is_valid(raise_exception=True)
        email = donnees.validated_data["email"].strip().lower()
        try:
            utilisateur = authenticate(request._request, username=email, password=donnees.validated_data["mot_de_passe"])
        except AxesBackendPermissionDenied:
            return Response({"detail": "Trop d'essais : compte bloqué pendant une heure."}, status=status.HTTP_403_FORBIDDEN)
        membre = membre_de(utilisateur)
        # Un compte de l'équipe ne se connecte pas par ici : l'administration exige la double authentification.
        if membre is None or utilisateur.is_staff:
            return Response({"detail": ERREUR_CONNEXION}, status=status.HTTP_400_BAD_REQUEST)
        if membre.statut == Membre.Statut.A_CONFIRMER:
            apres_validation(emails.envoyer_confirmation, membre, description=f"nouvel envoi de confirmation {membre.pk}")
            return Response(
                {"detail": "Adresse pas encore confirmée : un nouveau lien vient de vous être envoyé.", "statut": membre.statut},
                status=status.HTTP_403_FORBIDDEN,
            )
        if membre.statut in (Membre.Statut.REFUSE, Membre.Statut.SUSPENDU):
            return Response({"detail": "Ce compte n'a pas accès à l'espace membre.", "statut": membre.statut}, status=status.HTTP_403_FORBIDDEN)
        login(request._request, utilisateur)
        return Response(session_membre(utilisateur))


class DeconnexionView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(request=None, responses={200: SessionMembreSerializer})
    def post(self, request):
        if membre_de(request.user) is not None:
            logout(request._request)
        return Response({"connecte": False})


class MoiView(APIView):
    """Session et profil du membre connecté ; dépose aussi le cookie CSRF pour les formulaires."""

    def get_permissions(self):
        return [AllowAny()] if self.request.method == "GET" else [EstMembre()]

    @extend_schema(responses={200: SessionMembreSerializer})
    @method_decorator(ensure_csrf_cookie)
    def get(self, request):
        reponse = Response(session_membre(request.user))
        reponse["Cache-Control"] = "private, no-store"
        return reponse

    @extend_schema(request=MembreSerializer, responses={200: MembreSerializer})
    def patch(self, request):
        membre = membre_de(request.user)
        donnees = MembreSerializer(membre, data=request.data, partial=True)
        donnees.is_valid(raise_exception=True)
        donnees.save()
        return Response(donnees.data)

    @extend_schema(request=SuppressionSerializer, responses={204: None})
    def delete(self, request):
        """Suppression du compte et des données personnelles ; les contributions publiées restent, sans nom."""
        donnees = SuppressionSerializer(data=request.data)
        donnees.is_valid(raise_exception=True)
        utilisateur = request.user
        if not utilisateur.check_password(donnees.validated_data["mot_de_passe"]):
            return Response({"mot_de_passe": ["Mot de passe incorrect."]}, status=status.HTTP_400_BAD_REQUEST)
        logout(request._request)
        utilisateur.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)



class ChangementMotDePasseView(APIView):
    permission_classes = [EstMembre]

    @extend_schema(request=ChangementMotDePasseSerializer, responses={200: ReponseSimpleSerializer})
    def post(self, request):
        donnees = ChangementMotDePasseSerializer(data=request.data, context={"request": request})
        donnees.is_valid(raise_exception=True)
        request.user.set_password(donnees.validated_data["nouveau"])
        request.user.save(update_fields=["password"])
        update_session_auth_hash(request._request, request.user)
        return Response({"detail": "Mot de passe modifié."})


class OubliView(APIView):
    """Envoie un lien de réinitialisation si l'adresse correspond à un membre ; même réponse dans tous les cas."""

    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "oubli"

    @extend_schema(request=OubliSerializer, responses={200: ReponseSimpleSerializer})
    def post(self, request):
        donnees = OubliSerializer(data=request.data)
        donnees.is_valid(raise_exception=True)
        email = donnees.validated_data["email"].strip().lower()
        utilisateur = Utilisateur.objects.filter(username__iexact=email, is_active=True, is_staff=False, membre__isnull=False).first()
        if utilisateur is not None:
            langue = utilisateur.membre.langue
            apres_validation(emails.envoyer_reinitialisation, utilisateur, langue, description=f"réinitialisation {utilisateur.pk}")
        return Response({"detail": "Si cette adresse a un compte, un lien pour choisir un nouveau mot de passe vient d'être envoyé."})


class ReinitialisationView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "oubli"

    @extend_schema(request=ReinitialisationSerializer, responses={200: ReponseSimpleSerializer})
    def post(self, request):
        donnees = ReinitialisationSerializer(data=request.data)
        donnees.is_valid(raise_exception=True)
        uid, _, jeton = donnees.validated_data["jeton"].partition(".")
        try:
            utilisateur = Utilisateur.objects.get(pk=force_str(urlsafe_base64_decode(uid)), is_staff=False, membre__isnull=False)
        except (Utilisateur.DoesNotExist, ValueError, TypeError, OverflowError):
            utilisateur = None
        if utilisateur is None or not default_token_generator.check_token(utilisateur, jeton):
            return Response({"detail": "Lien invalide ou expiré : refaites une demande."}, status=status.HTTP_400_BAD_REQUEST)
        try:
            controler_mot_de_passe(donnees.validated_data["nouveau"], utilisateur)
        except ValidationError as erreur:
            return Response({"nouveau": erreur.detail}, status=status.HTTP_400_BAD_REQUEST)
        utilisateur.set_password(donnees.validated_data["nouveau"])
        utilisateur.save(update_fields=["password"])
        return Response({"detail": "Mot de passe modifié : vous pouvez vous connecter."})
