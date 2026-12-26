import binascii
import os

from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django_otp.plugins.otp_totp.models import TOTPDevice


class Command(BaseCommand):
    help = (
        "Démo figée : crée ou met à jour le compte d'administration à partir des variables "
        "DEMO_ADMIN_IDENTIFIANT, DEMO_ADMIN_MOT_DE_PASSE et DEMO_ADMIN_CLE_TOTP (clé hexadécimale de "
        "l'application d'authentification). Lancée à chaque démarrage du conteneur : la base de la démo "
        "ne contient aucun compte, et rien de ce qui est modifié en ligne ne survit à un redémarrage."
    )

    @transaction.atomic
    def handle(self, *args, **options):
        if not settings.DEMO_FIGEE:
            raise CommandError("Réservée à la démo figée (DEMO_FIGEE=True).")
        identifiant = os.environ.get("DEMO_ADMIN_IDENTIFIANT", "").strip()
        mot_de_passe = os.environ.get("DEMO_ADMIN_MOT_DE_PASSE", "")
        cle = os.environ.get("DEMO_ADMIN_CLE_TOTP", "").strip().lower()
        if not identifiant or not mot_de_passe:
            self.stderr.write("Démo figée : DEMO_ADMIN_IDENTIFIANT ou DEMO_ADMIN_MOT_DE_PASSE manquant, aucun compte d'administration.")
            return
        if len(mot_de_passe) < 12:
            raise CommandError("DEMO_ADMIN_MOT_DE_PASSE : 12 caractères au moins.")
        if cle:
            try:
                if len(binascii.unhexlify(cle)) < 10:
                    raise ValueError
            except (binascii.Error, ValueError):
                raise CommandError("DEMO_ADMIN_CLE_TOTP : clé hexadécimale de 20 caractères au moins attendue.") from None
        elif settings.ADMIN_DOUBLE_AUTH:
            self.stderr.write("Démo figée : DEMO_ADMIN_CLE_TOTP manquant, la connexion sera refusée (double authentification obligatoire).")

        compte, _ = get_user_model().objects.get_or_create(username=identifiant, defaults={"first_name": "Administration", "last_name": "BOTF"})
        compte.is_staff = compte.is_superuser = compte.is_active = True
        compte.set_password(mot_de_passe)
        compte.save()
        if cle:
            TOTPDevice.objects.filter(user=compte).delete()
            TOTPDevice.objects.create(user=compte, name="Application d'authentification", key=cle, confirmed=True)
        self.stdout.write(self.style.SUCCESS(f"Démo figée : compte d'administration « {identifiant} » prêt."))
