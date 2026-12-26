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
    NODE_ENV=production PORT=8080
COPY --from=node /usr/local/bin/node /usr/local/bin/node
RUN useradd --create-home --uid 10001 botf
WORKDIR /app
COPY backend/requirements.txt backend/requirements.txt
RUN pip install -r backend/requirements.txt
COPY backend/ backend/
# Fichiers de l'admin et de la documentation de l'API ; la clé ne sert qu'à charger les réglages.
RUN cd backend && SECRET_KEY=construction-de-l-image python manage.py collectstatic --noinput

# Démo figée (DEMO_FIGEE=True, voir deploy/cloudrun/README.md) : base SQLite et médias de la démo,
# modifiables par le compte botf. La base est mise à jour avec les migrations du code, et les
# versions WebP des images sont recréées. Sans DEMO_FIGEE, ces fichiers ne servent pas.
# Démo figée par défaut, sans rien à saisir dans Cloud Run (réglages : deploy/cloudrun/demo.env).
# Pour la vraie production, définir DEMO_FIGEE=False dans le service.
ENV DEMO_BASE=/app/donnees/botf.sqlite3
COPY --chown=botf deploy/demo/botf.sqlite3 /app/donnees/botf.sqlite3
COPY --chown=botf deploy/demo/media backend/media
RUN chown botf /app/donnees /app/backend/media
USER botf
RUN cd backend && export DEMO_FIGEE=True DEBUG=True SECRET_KEY=construction-de-l-image \
    && python manage.py migrate --noinput && python manage.py generer_variantes
USER root

COPY --from=site /site/build site/build
COPY --from=site /site/node_modules site/node_modules
COPY frontend/package.json frontend/server.mjs site/
COPY deploy/cloudrun/demarrer.sh /app/demarrer.sh
COPY deploy/cloudrun/demo.env /app/demo.env
RUN chmod +x /app/demarrer.sh
USER botf
ENV DEMO_FIGEE=True
EXPOSE 8080
CMD ["/app/demarrer.sh"]
