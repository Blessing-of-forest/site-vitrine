"""Comptes de l'équipe : création, rôles (groupes) et activation de la double authentification."""

import qrcode
import qrcode.image.svg
from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as ErreurDjango
from django.db import transaction
from django_otp.plugins.otp_static.models import StaticDevice, StaticToken
from django_otp.plugins.otp_totp.models import TOTPDevice
from drf_spectacular.utils import extend_schema
from rest_framework import serializers, viewsets
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from .permissions import Administrateur

Utilisateur = get_user_model()
NOMBRE_CODES_SECOURS = 10


class CompteSerialiseur(serializers.ModelSerializer):
    groupes = serializers.SlugRelatedField(source="groups", many=True, slug_field="name", queryset=Group.objects.all(), required=False)
    mot_de_passe = serializers.CharField(write_only=True, required=False, allow_blank=True, trim_whitespace=False)
    double_auth = serializers.SerializerMethodField()

    class Meta:
        model = Utilisateur
        fields = ("id", "username", "first_name", "last_name", "email", "is_active", "is_superuser", "groupes", "mot_de_passe", "double_auth", "last_login", "date_joined")
        read_only_fields = ("last_login", "date_joined")

    def get_double_auth(self, compte) -> bool:
        return TOTPDevice.objects.filter(user=compte, confirmed=True).exists()

    def validate(self, attrs):
        demandeur = self.context["request"].user
        if self.instance is not None and self.instance.pk == demandeur.pk:
            if attrs.get("is_active") is False or attrs.get("is_superuser") is False:
                raise ValidationError({"detail": "Vous ne pouvez pas retirer vos propres droits d'administrateur."})
        mot_de_passe = attrs.get("mot_de_passe")
        if self.instance is None and not mot_de_passe:
            raise ValidationError({"mot_de_passe": ["Choisissez un mot de passe provisoire."]})
        if mot_de_passe:
            try:
                validate_password(mot_de_passe, self.instance)
            except ErreurDjango as erreur:
                raise ValidationError({"mot_de_passe": list(erreur.messages)})
        return attrs

    def create(self, donnees):
        groupes = donnees.pop("groups", [])
        mot_de_passe = donnees.pop("mot_de_passe")
        compte = Utilisateur(**donnees, is_staff=True)
        compte.set_password(mot_de_passe)
        compte.save()
        compte.groups.set(groupes)
        return compte

    def update(self, compte, donnees):
        groupes = donnees.pop("groups", None)
        mot_de_passe = donnees.pop("mot_de_passe", "")
        for nom, valeur in donnees.items():
            setattr(compte, nom, valeur)
        compte.is_staff = True
        if mot_de_passe:
            compte.set_password(mot_de_passe)
        compte.save()
        if groupes is not None:
            compte.groups.set(groupes)
        return compte


@extend_schema(exclude=True)
class CompteVueEnsemble(viewsets.ModelViewSet):
    serializer_class = CompteSerialiseur
    permission_classes = [Administrateur]
    pagination_class = None

    def get_queryset(self):
        return Utilisateur.objects.filter(is_staff=True).prefetch_related("groups").order_by("username")

    def perform_destroy(self, compte):
        if compte.pk == self.request.user.pk:
            raise ValidationError({"detail": "Vous ne pouvez pas supprimer votre propre compte."})
        compte.delete()

    @action(detail=True, methods=["post"], url_path="double-auth")
    def double_auth(self, request, pk=None):
        """Nouveau QR code et nouveaux codes de secours ; l'ancien téléphone ne fonctionne plus."""
        compte = self.get_object()
        with transaction.atomic():
            TOTPDevice.objects.filter(user=compte).delete()
            appareil = TOTPDevice.objects.create(user=compte, name="Application d'authentification", confirmed=True)
            StaticDevice.objects.filter(user=compte).delete()
            secours = StaticDevice.objects.create(user=compte, name="Codes de secours", confirmed=True)
            codes = [StaticToken.random_token() for _ in range(NOMBRE_CODES_SECOURS)]
            StaticToken.objects.bulk_create(StaticToken(device=secours, token=c) for c in codes)
        image = qrcode.make(appareil.config_url, image_factory=qrcode.image.svg.SvgPathImage, border=2)
        return Response({"qr_svg": image.to_string(encoding="unicode"), "lien": appareil.config_url, "codes_secours": codes})


@extend_schema(exclude=True)
@api_view(["GET"])
@permission_classes([Administrateur])
def groupes(requete):
    return Response([{"nom": g.name, "membres": g.user_set.count()} for g in Group.objects.order_by("name")])
