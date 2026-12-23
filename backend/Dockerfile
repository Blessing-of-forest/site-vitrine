# Image de production de l'API Django (Cloud Run). Construction : docker build -t botf-api backend
# Gunicorn écoute sur API_PORT (8000 par défaut), jamais sur PORT : dans le service Cloud Run, PORT est
# celui du conteneur du site, qui partage le même réseau local. Le même image sert aux tâches ponctuelles
# (migrate, purge des données, rappels) lancées comme Cloud Run Jobs.

FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1 PIP_DISABLE_PIP_VERSION_CHECK=1
WORKDIR /app
COPY requirements.txt .
RUN pip install -r requirements.txt
COPY . .
# Fichiers de l'admin et de la documentation de l'API, servis par WhiteNoise.
# La clé ne sert qu'à charger les réglages pendant la construction.
RUN SECRET_KEY=construction-de-l-image python manage.py collectstatic --noinput
RUN useradd --create-home --uid 10001 botf
USER botf
ENV API_PORT=8000
EXPOSE 8000
# 2 processus de 4 fils : adapté à 1 vCPU. Délai de 120 s pour les dépôts de médias dans la gestion.
CMD exec gunicorn config.wsgi:application --bind 0.0.0.0:${API_PORT} --workers 2 --threads 4 --timeout 120 \
    --access-logfile - --error-logfile - --forwarded-allow-ips="127.0.0.1"
