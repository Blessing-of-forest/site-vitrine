#!/usr/bin/env bash
# Démarrage de l'image unique (Dockerfile à la racine) : Django puis le serveur du site.
# Si l'un des deux s'arrête, le conteneur s'arrête aussi, et Cloud Run le relance.
set -uo pipefail

trap 'kill -TERM $(jobs -p) 2>/dev/null' TERM INT

cd /app/backend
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

cd /app/site
node server.mjs &

wait -n
exit $?
