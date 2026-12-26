#!/usr/bin/env bash
# Démarrage de l'image unique (Dockerfile à la racine) : Django puis le serveur du site.
# Si l'un des deux s'arrête, le conteneur s'arrête aussi, et Cloud Run le relance.
set -uo pipefail

trap 'kill -TERM $(jobs -p) 2>/dev/null' TERM INT

cd /app/backend

# Démo figée : la base de l'image ne contient aucun compte ; celui de l'administration est créé
# à partir des variables DEMO_ADMIN_… (backend/core/management/commands/preparer_demo.py).
# Les médias sont servis directement par le serveur du site.
DEMO=""
case "${DEMO_FIGEE:-}" in [Tt]rue|TRUE|1|[Yy]es|[Oo]n) DEMO=1 ;; esac
if [ -n "$DEMO" ]; then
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
