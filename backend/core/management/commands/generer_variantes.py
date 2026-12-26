from django.apps import apps
from django.core.management.base import BaseCommand

from core.images import CHAMPS, generer_variantes


class Command(BaseCommand):
    help = "Crée les versions WebP manquantes de toutes les images (à lancer après une reprise ou un déploiement)."

    def add_arguments(self, parser):
        parser.add_argument("--forcer", action="store_true", help="Recrée aussi les versions existantes.")

    def handle(self, *args, forcer=False, **options):
        total = 0
        for etiquette, champ in CHAMPS:
            for objet in apps.get_model(etiquette).objects.exclude(**{champ: ""}).iterator():
                total += generer_variantes(getattr(objet, champ), forcer=forcer)
        # Images de la médiathèque, citées dans les contenus des pages (pas les PDF).
        Media = apps.get_model("site_web.Media")
        for media in Media.objects.filter(type=Media.Type.IMAGE).exclude(fichier="").iterator():
            total += generer_variantes(media.fichier, forcer=forcer)
        self.stdout.write(self.style.SUCCESS(f"{total} version(s) WebP créée(s)."))
