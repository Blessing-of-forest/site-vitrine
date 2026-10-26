"""Réglages des tests : ceux du projet, avec les protections de la production activées."""

from .settings import *  # noqa: F403

ADMIN_DOUBLE_AUTH = True
SPECTACULAR_SETTINGS = {**SPECTACULAR_SETTINGS, "SERVE_PERMISSIONS": ["rest_framework.permissions.IsAdminUser"]}  # noqa: F405
# Pas de collectstatic avant les tests : l'admin s'affiche avec le stockage simple.
STORAGES = {**STORAGES, "staticfiles": {"BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage"}}  # noqa: F405
