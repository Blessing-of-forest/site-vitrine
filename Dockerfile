# Image unique du site BOTF pour Cloud Run, construite depuis la racine du dépôt
# (« Déployer en continu à partir d'un dépôt » dans la console Cloud Run, ou docker build -t botf .).
#
# Un seul conteneur, deux processus (deploy/cloudrun/demarrer.sh) :
#   - Django (Gunicorn), sur 127.0.0.1:8000, jamais exposé ;
#   - le serveur du site (Node, frontend/server.mjs), sur PORT (8080) : rendu des pages, relais de /api vers Django.

FROM node:22-slim AS site
WORKDIR /site
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npm run build && npm prune --omit=dev

FROM node:22-slim AS node

FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1 PIP_DISABLE_PIP_VERSION_CHECK=1 \
    NODE_ENV=production PORT=8080 API_URL=http://127.0.0.1:8000
COPY --from=node /usr/local/bin/node /usr/local/bin/node
WORKDIR /app
COPY backend/requirements.txt backend/requirements.txt
RUN pip install -r backend/requirements.txt
COPY backend/ backend/
# Fichiers de l'admin et de la documentation de l'API ; la clé ne sert qu'à charger les réglages.
RUN cd backend && SECRET_KEY=construction-de-l-image python manage.py collectstatic --noinput
COPY --from=site /site/build site/build
COPY --from=site /site/node_modules site/node_modules
COPY frontend/package.json frontend/server.mjs site/
COPY deploy/cloudrun/demarrer.sh /app/demarrer.sh
RUN chmod +x /app/demarrer.sh && useradd --create-home --uid 10001 botf
USER botf
EXPOSE 8080
CMD ["/app/demarrer.sh"]
