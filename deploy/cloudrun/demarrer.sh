#!/usr/bin/env bash
# Démarrage de l'image unique (Dockerfile à la racine) : Django puis le serveur du site.
# Si l'un des deux s'arrête, le conteneur s'arrête aussi, et Cloud Run le relance.
set -uo pipefail

trap 'kill -TERM $(jobs -p) 2>/dev/null' TERM INT

cd /app/backend

# Démo figée : aucun réglage à saisir dans Cloud Run. Les réglages viennent de /app/demo.env
# (deploy/cloudrun/demo.env), sauf ceux déjà définis dans le service, qui l'emportent.
# La base de l'image ne contient aucun compte ; celui de l'administration est créé à partir des
# variables DEMO_ADMIN_… (backend/core/management/commands/preparer_demo.py).
# Les médias sont servis directement par le serveur du site.
DEMO=""
case "${DEMO_FIGEE:-}" in [Tt]rue|TRUE|1|[Yy]es|[Oo]n) DEMO=1 ;; esac
if [ -n "$DEMO" ]; then
  # Lecture ligne à ligne, sans interprétation par le shell (les empreintes contiennent des « $ »).
  while IFS= read -r ligne || [ -n "$ligne" ]; do
    [[ "$ligne" =~ ^[A-Za-z_][A-Za-z0-9_]*= ]] || continue
    nom="${ligne%%=*}"
    [ -z "${!nom+x}" ] && export "$nom=${ligne#*=}"
  done < /app/demo.env

  # Adresse du service, si elle n'est pas fixée : https://<service>-<numéro du projet>.<région>.run.app,
  # d'après le serveur de métadonnées de Cloud Run. Hors Cloud Run : https://localhost:<PORT>.
  if [ -z "${FRONTEND_URL:-}" ]; then
    FRONTEND_URL=$(python - <<'PY'
import os, urllib.request
def lire(chemin):
    requete = urllib.request.Request("http://metadata.google.internal/computeMetadata/v1/" + chemin, headers={"Metadata-Flavor": "Google"})
    return urllib.request.urlopen(requete, timeout=2).read().decode()
try:
    region = lire("instance/region").rsplit("/", 1)[-1]
    print(f"https://{os.environ['K_SERVICE']}-{lire('project/numeric-project-id')}.{region}.run.app")
except Exception:
    print(f"https://localhost:{os.environ.get('PORT', '8080')}")
PY
)
    export FRONTEND_URL
  fi
  export API_URL="${API_URL:-$FRONTEND_URL}" CSRF_TRUSTED_ORIGINS="${CSRF_TRUSTED_ORIGINS:-$FRONTEND_URL}" CORS_ALLOWED_ORIGINS="${CORS_ALLOWED_ORIGINS:-$FRONTEND_URL}"
  # Clé tirée au hasard : sessions et jetons ne survivent pas à un redémarrage, pas plus que la base.
  [ -z "${SECRET_KEY:-}" ] && export SECRET_KEY="$(python -c 'import secrets; print(secrets.token_urlsafe(50))')"
  echo "Démo figée : adresse du site $FRONTEND_URL, admin Django sous /${ADMIN_URL:-admin/}"

  python manage.py preparer_demo || { echo "Démo figée : préparation impossible, voir les messages ci-dessus." >&2; exit 1; }
fi

gunicorn config.wsgi:application --bind 127.0.0.1:8000 --workers "${GUNICORN_WORKERS:-2}" --threads 4 --timeout 120 \
  --access-logfile - --error-logfile - &
django=$!

# Attendre que Django écoute (60 s au plus). S'il s'arrête avant, un réglage manque : les lignes
# « botf.E00… » ci-dessus disent lequel (liste dans backend/core/checks.py).
for _ in $(seq 1 120); do
  if ! kill -0 "$django" 2>/dev/null; then echo "Django ne démarre pas : voir les messages ci-dessus." >&2; exit 1; fi
  (echo >/dev/tcp/127.0.0.1/8000) 2>/dev/null && break
  sleep 0.5
done

# Pour Django, API_URL est l'adresse publique (liens des e-mails) ; pour le serveur du site, c'est
# l'adresse interne de Django. Ici, le serveur du site reçoit la sienne.
cd /app/site
API_URL=http://127.0.0.1:8000 API_PUBLIC_URL="${FRONTEND_URL:-}" MEDIA_DIR="${DEMO:+/app/backend/media}" node server.mjs &

wait -n
exit $?
