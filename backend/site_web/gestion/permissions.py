from django.conf import settings
from rest_framework.permissions import BasePermission, DjangoModelPermissions


def est_gestionnaire(utilisateur):
    """Membre actif de l'équipe, connecté avec la double authentification quand elle est exigée."""
    if not (utilisateur and utilisateur.is_authenticated and utilisateur.is_active and utilisateur.is_staff):
        return False
    if not settings.ADMIN_DOUBLE_AUTH:
        return True
    # is_verified() est ajouté par le middleware d'OTP ; juste après la connexion, l'appareil suffit.
    verifie = getattr(utilisateur, "is_verified", None)
    return verifie() if callable(verifie) else getattr(utilisateur, "otp_device", None) is not None


class Gestionnaire(BasePermission):
    message = "Connexion à l'interface de gestion requise."

    def has_permission(self, request, view):
        return est_gestionnaire(request.user)


class DroitsDuModele(DjangoModelPermissions):
    """Droits Django du modèle, y compris la consultation (« view ») pour lire."""

    perms_map = {
        **DjangoModelPermissions.perms_map,
        "GET": ["%(app_label)s.view_%(model_name)s"],
        "HEAD": ["%(app_label)s.view_%(model_name)s"],
        "OPTIONS": ["%(app_label)s.view_%(model_name)s"],
    }


class Administrateur(BasePermission):
    """Gestion des comptes de l'équipe : administrateurs principaux seulement."""

    message = "Réservé aux administrateurs principaux."

    def has_permission(self, request, view):
        return est_gestionnaire(request.user) and request.user.is_superuser
