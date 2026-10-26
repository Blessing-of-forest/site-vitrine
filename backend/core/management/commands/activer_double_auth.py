import qrcode
from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django_otp.plugins.otp_static.models import StaticDevice, StaticToken
from django_otp.plugins.otp_totp.models import TOTPDevice

NOMBRE_CODES_SECOURS = 10


class Command(BaseCommand):
    help = (
        "Active la double authentification d'un compte de l'admin : affiche un QR code à scanner "
        "avec une application (Google Authenticator, Microsoft Authenticator, 2FAS…), puis 10 codes "
        "de secours à usage unique pour se connecter sans le téléphone."
    )

    def add_arguments(self, parser):
        parser.add_argument("identifiant")
        parser.add_argument("--remplacer", action="store_true", help="Téléphone perdu ou changé : remplace l'ancien appareil et les codes de secours.")
        parser.add_argument("--codes-secours", action="store_true", help="Codes de secours épuisés ou perdus : en crée 10 nouveaux, sans toucher au téléphone.")

    @transaction.atomic
    def handle(self, identifiant, remplacer=False, codes_secours=False, **options):
        utilisateur = get_user_model().objects.filter(username=identifiant).first()
        if utilisateur is None:
            raise CommandError(f"Aucun compte « {identifiant} ».")
        if codes_secours:
            if not TOTPDevice.objects.filter(user=utilisateur).exists():
                raise CommandError("Ce compte n'a pas encore la double authentification : lancer la commande sans --codes-secours.")
            self.creer_codes_secours(utilisateur, identifiant)
            return
        appareils = TOTPDevice.objects.filter(user=utilisateur)
        if appareils.exists() and not remplacer:
            raise CommandError("Ce compte a déjà la double authentification. Ajouter --remplacer pour changer de téléphone.")
        appareils.delete()
        appareil = TOTPDevice.objects.create(user=utilisateur, name="Application d'authentification", confirmed=True)
        code = qrcode.QRCode(border=1)
        code.add_data(appareil.config_url)
        self.stdout.write("Scanner ce QR code avec l'application d'authentification du téléphone :\n")
        code.print_ascii(out=self.stdout, invert=True)
        self.stdout.write(f"\nOu saisir ce lien dans l'application : {appareil.config_url}\n")
        self.creer_codes_secours(utilisateur, identifiant)
        self.stdout.write(self.style.SUCCESS(f"Double authentification activée pour {identifiant}. Ne pas partager ce QR code."))

    def creer_codes_secours(self, utilisateur, identifiant):
        # Les anciens codes ne valent plus rien : un seul jeu en circulation.
        StaticDevice.objects.filter(user=utilisateur).delete()
        appareil = StaticDevice.objects.create(user=utilisateur, name="Codes de secours", confirmed=True)
        codes = [StaticToken.random_token() for _ in range(NOMBRE_CODES_SECOURS)]
        StaticToken.objects.bulk_create(StaticToken(device=appareil, token=c) for c in codes)
        self.stdout.write(
            f"\nCodes de secours de {identifiant}, à imprimer ou à ranger dans un gestionnaire de mots de passe. "
            "Chacun ne sert qu'une fois, à la place du code du téléphone :\n"
        )
        for c in codes:
            self.stdout.write(f"  {c}")
        self.stdout.write("")
