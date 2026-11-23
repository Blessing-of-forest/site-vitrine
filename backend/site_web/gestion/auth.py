"""
Connexion à l'interface de gestion : identifiant, mot de passe et code de l'application
d'authentification sur un seul écran, comme pour l'admin Django. Blocage après 5 erreurs (django-axes).
"""

from axes.exceptions import AxesBackendPermissionDenied
from django.conf import settings
from django.contrib.auth import authenticate, login, logout, update_session_auth_hash
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.signals import user_login_failed
from django.core.exceptions import ValidationError
from django.views.decorators.csrf import ensure_csrf_cookie
from django_otp import devices_for_user, login as otp_login
from django_otp.plugins.otp_static.models import StaticDevice
from django_otp.plugins.otp_totp.models import TOTPDevice
from drf_spectacular.utils import extend_schema
from rest_framework import serializers, status
from rest_framework.authentication import CSRFCheck
from rest_framework.decorators import api_view, permission_classes, throttle_classes
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import SimpleRateThrottle

from .permissions import Gestionnaire, est_gestionnaire

ERREUR_CONNEXION = "Identifiant, mot de passe ou code incorrect."


class LimiteConnexion(SimpleRateThrottle):
    """Essais de connexion par adresse IP, en plus du blocage par compte de django-axes."""

    scope = "connexion"

    def get_cache_key(self, request, view):
        return self.cache_format % {"scope": self.scope, "ident": self.get_ident(request)}


def verifier_csrf(request):
    """La connexion se fait sans session ouverte : on vérifie quand même le jeton CSRF."""
    controle = CSRFCheck(lambda r: None)
    controle.process_request(request)
    raison = controle.process_view(request, None, (), {})
    if raison:
        raise PermissionDenied(f"Jeton de sécurité manquant ou invalide ({raison}). Rechargez la page.")


def appareil_du_code(utilisateur, code):
    """6 chiffres : l'application du téléphone ; sinon un code de secours (usage unique)."""
    modele = TOTPDevice if code.isdigit() and len(code) == 6 else StaticDevice
    for appareil in devices_for_user(utilisateur, confirmed=True, for_verify=True):
        if isinstance(appareil, modele) and appareil.verify_token(code):
            return appareil
    return None


def description(utilisateur):
    if not est_gestionnaire(utilisateur):
        return {"connecte": False, "double_auth": settings.ADMIN_DOUBLE_AUTH}
    return {
        "connecte": True,
        "double_auth": settings.ADMIN_DOUBLE_AUTH,
        "utilisateur": {
            "id": utilisateur.pk,
            "identifiant": utilisateur.get_username(),
            "nom": utilisateur.get_full_name() or utilisateur.get_username(),
            "email": utilisateur.email,
            "administrateur": utilisateur.is_superuser,
            "groupes": sorted(utilisateur.groups.values_list("name", flat=True)),
            "permissions": sorted(utilisateur.get_all_permissions()),
        },
    }


@extend_schema(exclude=True)
@api_view(["GET"])
@permission_classes([AllowAny])
@ensure_csrf_cookie
def session(request):
    reponse = Response(description(request.user))
    reponse["Cache-Control"] = "private, no-store"
    return reponse


class Identifiants(serializers.Serializer):
    identifiant = serializers.CharField(max_length=150)
    mot_de_passe = serializers.CharField(max_length=256, trim_whitespace=False)
    code = serializers.CharField(max_length=20, required=False, allow_blank=True)


@extend_schema(exclude=True)
@api_view(["POST"])
@permission_classes([AllowAny])
@throttle_classes([LimiteConnexion])
def connexion(request):
    verifier_csrf(request._request)
    donnees = Identifiants(data=request.data)
    donnees.is_valid(raise_exception=True)
    identifiant, code = donnees.validated_data["identifiant"], donnees.validated_data.get("code", "").strip().replace(" ", "")
    try:
        utilisateur = authenticate(request._request, username=identifiant, password=donnees.validated_data["mot_de_passe"])
    except AxesBackendPermissionDenied:
        return Response({"detail": "Trop d'essais : compte bloqué pendant une heure."}, status=status.HTTP_403_FORBIDDEN)
    if utilisateur is None or not (utilisateur.is_active and utilisateur.is_staff):
        return Response({"detail": ERREUR_CONNEXION}, status=status.HTTP_400_BAD_REQUEST)
    appareil = None
    if settings.ADMIN_DOUBLE_AUTH:
        if not any(True for _ in devices_for_user(utilisateur, confirmed=True)):
            return Response(
                {"detail": "La double authentification n'est pas encore activée pour ce compte : demandez-la à un administrateur."},
                status=status.HTTP_403_FORBIDDEN,
            )
        appareil = appareil_du_code(utilisateur, code) if code else None
        if appareil is None:
            # Un mauvais code compte comme un mauvais mot de passe pour le blocage.
            user_login_failed.send(sender=__name__, credentials={"username": identifiant}, request=request._request)
            return Response({"detail": ERREUR_CONNEXION, "code_requis": True}, status=status.HTTP_400_BAD_REQUEST)
    login(request._request, utilisateur)
    if appareil is not None:
        otp_login(request._request, appareil)
    return Response(description(utilisateur))


@extend_schema(exclude=True)
@api_view(["POST"])
@permission_classes([AllowAny])
def deconnexion(request):
    logout(request._request)
    return Response({"connecte": False})


class ChangementMotDePasse(serializers.Serializer):
    actuel = serializers.CharField(trim_whitespace=False)
    nouveau = serializers.CharField(trim_whitespace=False)

    def validate(self, attrs):
        utilisateur = self.context["request"].user
        if not utilisateur.check_password(attrs["actuel"]):
            raise serializers.ValidationError({"actuel": "Mot de passe actuel incorrect."})
        try:
            validate_password(attrs["nouveau"], utilisateur)
        except ValidationError as erreur:
            raise serializers.ValidationError({"nouveau": list(erreur.messages)})
        return attrs


@extend_schema(exclude=True)
@api_view(["POST"])
@permission_classes([Gestionnaire])
def mot_de_passe(request):
    donnees = ChangementMotDePasse(data=request.data, context={"request": request})
    donnees.is_valid(raise_exception=True)
    request.user.set_password(donnees.validated_data["nouveau"])
    request.user.save(update_fields=["password"])
    update_session_auth_hash(request._request, request.user)
    return Response({"detail": "Mot de passe modifié."})
