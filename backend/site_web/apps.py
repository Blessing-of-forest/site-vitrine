from django.apps import AppConfig


class SiteWebConfig(AppConfig):
    name = "site_web"
    verbose_name = "Site : médias, apparence et contenus des pages"

    def ready(self):
        from . import signaux  # noqa: F401
