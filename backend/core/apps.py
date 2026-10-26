from django.apps import AppConfig
from django.db.models.signals import post_migrate


class CoreConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "core"

    def ready(self):
        from .groupes import creer_groupes

        from . import checks, signaux  # noqa: F401  (réglages de production, variantes WebP des images)

        # Après toutes les migrations : les permissions de chaque application existent alors.
        post_migrate.connect(creer_groupes, dispatch_uid="botf_groupes")
