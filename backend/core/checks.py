"""
Réglages de production vérifiés au démarrage : une erreur ici empêche `migrate`, `check` et le
lancement de Gunicorn (config/wsgi.py). Rien n'est vérifié en local (DEBUG=True).
"""

from django.conf import settings
from django.core.checks import Error, Tags, register

PRODUCTION = "production"


@register(Tags.security, PRODUCTION)
def reglages_de_production(app_configs, **kwargs):
    if settings.DEBUG:
        return []
    erreurs = []

    def exiger(condition, message, identifiant):
        if not condition:
            erreurs.append(Error(message, id=f"botf.{identifiant}"))

    exiger(settings.ADMIN_URL.strip("/") != "admin", "ADMIN_URL : choisir une adresse d'admin moins évidente que admin/.", "E001")
    exiger(
        settings.NUM_PROXIES >= 1,
        "NUM_PROXIES : 1 derrière Nginx, sinon tous les visiteurs partagent la même adresse IP pour les limites anti-abus.",
        "E002",
    )
    exiger(settings.ADMIN_DOUBLE_AUTH, "ADMIN_DOUBLE_AUTH : la double authentification de l'admin est obligatoire en production.", "E003")
    for reglage, debut in (("STRIPE_SECRET_KEY", ("sk_", "rk_")), ("STRIPE_PUBLISHABLE_KEY", ("pk_",)), ("STRIPE_WEBHOOK_SECRET", ("whsec_",))):
        exiger(getattr(settings, reglage).startswith(debut), f"{reglage} manquant ou mal formé.", "E004")
    for reglage in ("FRONTEND_URL", "API_URL"):
        exiger(getattr(settings, reglage).startswith("https://"), f"{reglage} doit commencer par https://.", "E005")
    exiger(bool(settings.ADMINS), "ADMINS : renseigner au moins une adresse pour recevoir les erreurs du serveur.", "E006")
    exiger(
        settings.DEMO_FIGEE or bool(settings.GS_BUCKET_NAME),
        "GS_BUCKET_NAME : les médias doivent être sur Google Cloud Storage, pas sur le disque du serveur.",
        "E007",
    )
    exiger(
        settings.DEMO_FIGEE or settings.EMAIL_BACKEND != "django.core.mail.backends.console.EmailBackend",
        "EMAIL_BACKEND : les e-mails (liens de téléchargement, erreurs) ne doivent pas partir dans la console.",
        "E008",
    )
    exiger(
        bool(settings.SIGNALEMENT_EMAIL),
        "SIGNALEMENT_EMAIL : renseigner l'adresse de l'équipe de veille ; les signalements ne sont pas enregistrés ailleurs.",
        "E009",
    )
    return erreurs
