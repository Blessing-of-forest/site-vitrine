"""
WSGI config for config project.

It exposes the WSGI callable as a module-level variable named ``application``.

For more information on this file, see
https://docs.djangoproject.com/en/5.2/howto/deployment/wsgi/
"""

import os

from django.core.checks import ERROR, run_checks
from django.core.management.base import SystemCheckError
from django.core.wsgi import get_wsgi_application

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')

application = get_wsgi_application()

# Gunicorn refuse de démarrer si un réglage de production manque (core/checks.py).
erreurs = [e for e in run_checks(tags=["production"]) if e.level >= ERROR]
if erreurs:
    raise SystemCheckError("\n".join(str(e) for e in erreurs))
