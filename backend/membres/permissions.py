from rest_framework.permissions import BasePermission

from .models import Membre


def membre_de(utilisateur):
    """Profil de membre de l'utilisateur connecté, ou None (visiteur, membre de l'équipe sans profil)."""
    if not (utilisateur and utilisateur.is_authenticated and utilisateur.is_active):
        return None
    return getattr(utilisateur, "membre", None)


class EstMembre(BasePermission):
    """Membre connecté dont l'adresse est confirmée (validé ou en attente de validation)."""

    message = "Connectez-vous à l'espace membre."

    def has_permission(self, request, view):
        membre = membre_de(request.user)
        return membre is not None and membre.statut in (Membre.Statut.EN_ATTENTE, Membre.Statut.VALIDE)


class MembreValide(BasePermission):
    """Membre dont le compte a été validé par BOTF."""

    message = "Votre compte doit d'abord être validé par l'équipe de BOTF."

    def has_permission(self, request, view):
        membre = membre_de(request.user)
        return membre is not None and membre.valide
