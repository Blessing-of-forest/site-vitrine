"""
Démo figée : copie une base SQLite et un dossier de médias vers deploy/demo/, sans données de connexion.

Retire les comptes, la double authentification, les sessions, les journaux de l'admin et des
connexions, et le cache. Les contenus restent. Les versions WebP (variantes/) et les fichiers audio
ne sont pas copiés : les premières sont recréées à la construction de l'image, les seconds ne vont
jamais dans le dépôt.

Depuis backend/, avec l'environnement Python du projet :
    python ../deploy/cloudrun/copier_demo.py <base.sqlite3> <dossier des médias>
"""

import os
import shutil
import sqlite3
import sys
from pathlib import Path

if len(sys.argv) != 3:
    sys.exit(__doc__)
SOURCE, MEDIAS = Path(sys.argv[1]), Path(sys.argv[2])
DEMO = Path(__file__).resolve().parent.parent / "demo"
BASE = DEMO / "botf.sqlite3"
AUDIO = {".mp3", ".wav", ".flac", ".ogg", ".m4a", ".aac"}

DEMO.mkdir(exist_ok=True)
BASE.unlink(missing_ok=True)
with sqlite3.connect(SOURCE) as source, sqlite3.connect(BASE) as cible:
    source.backup(cible)

os.environ.update(DEMO_FIGEE="True", DEMO_BASE=str(BASE), DEBUG="True", SECRET_KEY="copie-de-la-demo", GS_BUCKET_NAME="")
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
sys.path.insert(0, os.getcwd())
import django  # noqa: E402

django.setup()
from axes.models import AccessAttempt, AccessFailureLog, AccessLog  # noqa: E402
from django.contrib.admin.models import LogEntry  # noqa: E402
from django.contrib.auth import get_user_model  # noqa: E402
from django.contrib.sessions.models import Session  # noqa: E402
from django.core.management import call_command  # noqa: E402
from django.db import connection  # noqa: E402
from django_otp.plugins.otp_static.models import StaticDevice  # noqa: E402
from django_otp.plugins.otp_totp.models import TOTPDevice  # noqa: E402

call_command("migrate", "--noinput", verbosity=0)
for modele in (StaticDevice, TOTPDevice, Session, LogEntry, AccessLog, AccessAttempt, AccessFailureLog, get_user_model()):
    modele.objects.all().delete()
if "cache_botf" in connection.introspection.table_names():
    with connection.cursor() as curseur:
        curseur.execute("DELETE FROM cache_botf")
connection.close()
with sqlite3.connect(BASE) as base:
    base.execute("VACUUM")

shutil.rmtree(DEMO / "media", ignore_errors=True)
copies = 0
for fichier in MEDIAS.rglob("*"):
    relatif = fichier.relative_to(MEDIAS)
    if fichier.is_dir() or relatif.parts[0] == "variantes" or fichier.suffix.lower() in AUDIO:
        continue
    destination = DEMO / "media" / relatif
    destination.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(fichier, destination)
    copies += 1
print(f"Base : {BASE.stat().st_size // 1024} Ko. Médias : {copies} fichiers copiés.")
