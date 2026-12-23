#!/usr/bin/env bash
# Déploiement du site BOTF sur Cloud Run. Mode d'emploi : deploy/cloudrun/README.md
#
#   ./deployer.sh installer     une seule fois : API Google, compte de service, base, buckets, dépôt d'images
#   ./deployer.sh secrets       saisir ou remplacer les secrets (Stripe, e-mail) dans Secret Manager
#   ./deployer.sh tout          construire les images, appliquer les migrations, mettre en ligne
#   ./deployer.sh construire    construire et publier les images seulement
#   ./deployer.sh migrer        appliquer les migrations avec les dernières images
#   ./deployer.sh mettre-en-ligne   déployer le service avec les dernières images
#   ./deployer.sh taches        créer ou mettre à jour les tâches quotidiennes (purge, rappels)
#   ./deployer.sh commande ARG… lancer une commande Django une fois (ex. commande generer_variantes)
#   ./deployer.sh url           afficher l'adresse du site
#
# À lancer depuis Cloud Shell (gcloud y est déjà installé et connecté) ou un poste avec le SDK Google Cloud.

set -euo pipefail

ICI="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
RACINE="$(cd "$ICI/../.." && pwd)"
[ -f "$ICI/config.sh" ] || { echo "Copier config.exemple.sh en config.sh et le remplir." >&2; exit 1; }
# shellcheck source=config.exemple.sh
source "$ICI/config.sh"

GC=(gcloud --project "$PROJET" --quiet)
SA_EMAIL="${COMPTE}@${PROJET}.iam.gserviceaccount.com"
CONNEXION_SQL="${PROJET}:${REGION}:${INSTANCE_SQL}"
DEPOT_IMAGES="${REGION}-docker.pkg.dev/${PROJET}/${DEPOT}"
FICHIER_IMAGES="$ICI/.dernieres-images"

# Secrets lus par Django (nom de la variable = nom du secret dans Secret Manager).
SECRETS_API="SECRET_KEY=botf-secret-key:latest,DB_PASSWORD=botf-db-password:latest,STRIPE_SECRET_KEY=botf-stripe-secret:latest,STRIPE_PUBLISHABLE_KEY=botf-stripe-publishable:latest,STRIPE_WEBHOOK_SECRET=botf-stripe-webhook:latest,EMAIL_HOST_PASSWORD=botf-email-password:latest"

etape() { printf '\n\033[1m== %s\033[0m\n' "$*"; }
existe() { "$@" >/dev/null 2>&1; }

verifier_config() {
  local manque=0
  for v in PROJET ADMIN_URL SIGNALEMENT_EMAIL EMAIL_HOST; do
    if [[ "${!v}" == *a-renseigner* || -z "${!v}" ]]; then echo "config.sh : $v est à renseigner." >&2; manque=1; fi
  done
  [[ "$ADMIN_URL" == */ ]] || { echo "config.sh : ADMIN_URL doit se terminer par /." >&2; manque=1; }
  [ "$manque" = 0 ] || exit 1
  [ -n "$EMAIL_HOST_USER" ] || echo "Rappel : identifiant Brevo vide, aucun e-mail ne partira (config.sh, EMAIL_HOST_USER)." >&2
}

url_site() {
  if [ -n "$URL_SITE" ]; then echo "${URL_SITE%/}"; return; fi
  local numero
  numero="$("${GC[@]}" projects describe "$PROJET" --format='value(projectNumber)')"
  echo "https://${SERVICE}-${numero}.${REGION}.run.app"
}

# Valeur YAML entre guillemets.
yaml() { local v="${1//\\/\\\\}"; printf '"%s"' "${v//\"/\\\"}"; }

ecrire_env() {
  local url; url="$(url_site)"
  ENV_API="$(mktemp)"; ENV_WEB="$(mktemp)"
  cat >"$ENV_API" <<EOF
DEBUG: "False"
ALLOWED_HOSTS: "127.0.0.1,localhost"
CSRF_TRUSTED_ORIGINS: $(yaml "$url")
CORS_ALLOWED_ORIGINS: $(yaml "$url")
NUM_PROXIES: "1"
ADMIN_URL: $(yaml "$ADMIN_URL")
ADMIN_DOUBLE_AUTH: "True"
FRONTEND_URL: $(yaml "$url")
API_URL: $(yaml "$url")
DB_NAME: $(yaml "$BASE")
DB_USER: $(yaml "$UTILISATEUR_BASE")
DB_HOST: $(yaml "/cloudsql/$CONNEXION_SQL")
DB_PORT: "5432"
GS_BUCKET_NAME: $(yaml "$BUCKET_PUBLIC")
GS_BUCKET_PRIVE: $(yaml "$BUCKET_PRIVE")
STRIPE_PORTAIL_URL: $(yaml "$STRIPE_PORTAIL_URL")
SPREADSHOP_URL: $(yaml "$SPREADSHOP_URL")
EMAIL_BACKEND: "django.core.mail.backends.smtp.EmailBackend"
EMAIL_HOST: $(yaml "$EMAIL_HOST")
EMAIL_PORT: $(yaml "$EMAIL_PORT")
EMAIL_USE_TLS: "True"
EMAIL_HOST_USER: $(yaml "$EMAIL_HOST_USER")
DEFAULT_FROM_EMAIL: $(yaml "$DEFAULT_FROM_EMAIL")
CONTACT_EMAIL: $(yaml "$CONTACT_EMAIL")
SIGNALEMENT_EMAIL: $(yaml "$SIGNALEMENT_EMAIL")
ADMINS: $(yaml "$ADMINS")
EOF
  cat >"$ENV_WEB" <<EOF
API_URL: "http://127.0.0.1:8000"
API_PUBLIC_URL: $(yaml "$url")
ADMIN_URL: $(yaml "$ADMIN_URL")
PROXY_HOPS: "1"
SPREADSHOP_URL: $(yaml "$SPREADSHOP_URL")
CONTACT_EMAIL: $(yaml "$CONTACT_EMAIL")
EOF
}

lire_images() {
  [ -f "$FICHIER_IMAGES" ] || { echo "Aucune image construite : lancer d'abord ./deployer.sh construire." >&2; exit 1; }
  # shellcheck disable=SC1090
  source "$FICHIER_IMAGES"
}

# ---------------------------------------------------------------------------

installer() {
  verifier_config
  etape "API Google"
  "${GC[@]}" services enable run.googleapis.com sqladmin.googleapis.com secretmanager.googleapis.com \
    artifactregistry.googleapis.com cloudbuild.googleapis.com cloudscheduler.googleapis.com iamcredentials.googleapis.com storage.googleapis.com

  etape "Dépôt d'images"
  existe "${GC[@]}" artifacts repositories describe "$DEPOT" --location "$REGION" ||
    "${GC[@]}" artifacts repositories create "$DEPOT" --location "$REGION" --repository-format docker --description "Images du site BOTF"

  etape "Compte de service $SA_EMAIL"
  existe "${GC[@]}" iam service-accounts describe "$SA_EMAIL" ||
    "${GC[@]}" iam service-accounts create "$COMPTE" --display-name "Site BOTF (Cloud Run)"
  for role in roles/cloudsql.client roles/secretmanager.secretAccessor roles/run.invoker; do
    "${GC[@]}" projects add-iam-policy-binding "$PROJET" --member "serviceAccount:$SA_EMAIL" --role "$role" --condition None >/dev/null
  done
  # Adresses signées des fichiers vendus : le compte signe pour lui-même.
  "${GC[@]}" iam service-accounts add-iam-policy-binding "$SA_EMAIL" --member "serviceAccount:$SA_EMAIL" --role roles/iam.serviceAccountTokenCreator >/dev/null

  etape "Buckets"
  if ! existe "${GC[@]}" storage buckets describe "gs://$BUCKET_PUBLIC"; then
    "${GC[@]}" storage buckets create "gs://$BUCKET_PUBLIC" --location "$REGION" --uniform-bucket-level-access
  fi
  "${GC[@]}" storage buckets add-iam-policy-binding "gs://$BUCKET_PUBLIC" --member allUsers --role roles/storage.objectViewer >/dev/null ||
    echo "Lecture publique refusée : une règle de l'organisation bloque l'accès public (voir README, « Buckets »)." >&2
  if ! existe "${GC[@]}" storage buckets describe "gs://$BUCKET_PRIVE"; then
    # Contrôle fin des accès (pas d'accès uniforme) : Django dépose ces fichiers avec une ACL privée.
    "${GC[@]}" storage buckets create "gs://$BUCKET_PRIVE" --location "$REGION" --no-uniform-bucket-level-access --public-access-prevention
  fi
  for b in "$BUCKET_PUBLIC" "$BUCKET_PRIVE"; do
    "${GC[@]}" storage buckets add-iam-policy-binding "gs://$b" --member "serviceAccount:$SA_EMAIL" --role roles/storage.objectAdmin >/dev/null
  done

  etape "Secrets générés (clé Django, mot de passe de la base)"
  existe "${GC[@]}" secrets describe botf-secret-key ||
    python3 -c "import secrets; print(secrets.token_urlsafe(50), end='')" | "${GC[@]}" secrets create botf-secret-key --data-file=- --replication-policy automatic
  existe "${GC[@]}" secrets describe botf-db-password ||
    python3 -c "import secrets; print(secrets.token_urlsafe(32), end='')" | "${GC[@]}" secrets create botf-db-password --data-file=- --replication-policy automatic

  etape "Cloud SQL ($TIER_SQL), quelques minutes"
  if ! existe "${GC[@]}" sql instances describe "$INSTANCE_SQL"; then
    "${GC[@]}" sql instances create "$INSTANCE_SQL" --database-version POSTGRES_16 --edition enterprise --tier "$TIER_SQL" \
      --region "$REGION" --storage-size 10 --storage-auto-increase --backup-start-time 02:00 --enable-point-in-time-recovery
  fi
  existe "${GC[@]}" sql databases describe "$BASE" --instance "$INSTANCE_SQL" ||
    "${GC[@]}" sql databases create "$BASE" --instance "$INSTANCE_SQL"
  local mdp; mdp="$("${GC[@]}" secrets versions access latest --secret botf-db-password)"
  if existe "${GC[@]}" sql users describe "$UTILISATEUR_BASE" --instance "$INSTANCE_SQL"; then
    "${GC[@]}" sql users set-password "$UTILISATEUR_BASE" --instance "$INSTANCE_SQL" --password "$mdp"
  else
    "${GC[@]}" sql users create "$UTILISATEUR_BASE" --instance "$INSTANCE_SQL" --password "$mdp"
  fi

  echo; echo "Installation terminée. Suite : ./deployer.sh secrets"
}

secrets() {
  etape "Secrets à saisir (rien ne s'affiche pendant la saisie ; Entrée vide : inchangé)"
  local nom libelle valeur
  while IFS='|' read -r nom libelle; do
    read -r -s -p "$libelle : " valeur </dev/tty; echo
    if [ -z "$valeur" ]; then
      existe "${GC[@]}" secrets describe "$nom" && continue
      # Clé Brevo pas encore disponible : valeur provisoire, le site démarre sans envoyer d'e-mail.
      [ "$nom" = botf-email-password ] || { echo "  $nom est obligatoire." >&2; exit 1; }
      valeur="a-remplacer"
    fi
    if existe "${GC[@]}" secrets describe "$nom"; then
      printf '%s' "$valeur" | "${GC[@]}" secrets versions add "$nom" --data-file=- >/dev/null
    else
      printf '%s' "$valeur" | "${GC[@]}" secrets create "$nom" --data-file=- --replication-policy automatic >/dev/null
    fi
    echo "  $nom enregistré."
  done <<'EOF'
botf-stripe-secret|Clé secrète Stripe (sk_live_… ou sk_test_…)
botf-stripe-publishable|Clé publique Stripe (pk_live_… ou pk_test_…)
botf-stripe-webhook|Secret du webhook Stripe (whsec_… ; provisoire « whsec_a_remplacer » avant de créer le webhook)
botf-email-password|Clé SMTP de Brevo (Entrée vide : plus tard, aucun e-mail ne partira d'ici là)
EOF
  echo "Les secrets sont pris en compte au prochain déploiement : ./deployer.sh mettre-en-ligne"
}

construire() {
  etape "Construction des images (Cloud Build)"
  local tag; tag="$(git -C "$RACINE" rev-parse --short HEAD)-$(date +%Y%m%d%H%M%S)"
  local api="$DEPOT_IMAGES/api:$tag" web="$DEPOT_IMAGES/web:$tag"
  if [ -n "$(git -C "$RACINE" status --porcelain)" ]; then
    echo "Attention : des modifications ne sont pas commitées ; elles partent quand même dans l'image." >&2
  fi
  "${GC[@]}" builds submit "$RACINE" --region "$REGION" --config "$ICI/cloudbuild.yaml" \
    --substitutions "_IMAGE_API=$api,_IMAGE_WEB=$web"
  printf 'IMAGE_API=%q\nIMAGE_WEB=%q\n' "$api" "$web" >"$FICHIER_IMAGES"
  echo "Images : $api et $web"
}

# Tâche Cloud Run (même image que l'API) : nom, puis arguments de manage.py.
job() {
  local nom="$1"; shift
  local args; args="manage.py$(printf ',%s' "$@")"
  "${GC[@]}" run jobs deploy "$nom" --region "$REGION" --image "$IMAGE_API" --service-account "$SA_EMAIL" \
    --set-cloudsql-instances "$CONNEXION_SQL" --env-vars-file "$ENV_API" --set-secrets "$SECRETS_API" \
    --command python --args "$args" --max-retries 0 --task-timeout 30m --cpu 1 --memory 1Gi
}

migrer() {
  verifier_config; lire_images; ecrire_env
  etape "Migrations de la base"
  job botf-migrate migrate --noinput
  "${GC[@]}" run jobs execute botf-migrate --region "$REGION" --wait
}

mettre_en_ligne() {
  verifier_config; lire_images; ecrire_env
  etape "Déploiement du service $SERVICE"
  # Deux conteneurs dans le même service : « web » reçoit les visiteurs et relaie /api vers « api »
  # (Django), joignable seulement en local (127.0.0.1:8000).
  "${GC[@]}" run deploy "$SERVICE" --region "$REGION" --service-account "$SA_EMAIL" \
    --execution-environment gen2 --allow-unauthenticated --cpu-boost \
    --min-instances "$INSTANCES_MIN" --max-instances "$INSTANCES_MAX" --concurrency 40 --timeout 300 \
    --add-volume "name=cloudsql,type=cloud-sql,instances=$CONNEXION_SQL" \
    --container web --image "$IMAGE_WEB" --port 8080 --cpu 1 --memory 512Mi --depends-on api --env-vars-file "$ENV_WEB" \
    --container api --image "$IMAGE_API" --cpu 1 --memory 1Gi --env-vars-file "$ENV_API" --set-secrets "$SECRETS_API" \
    --add-volume-mount "volume=cloudsql,mount-path=/cloudsql" \
    --startup-probe "tcpSocket.port=8000,periodSeconds=2,failureThreshold=60,timeoutSeconds=1"
  echo; echo "Site en ligne : $(url_site)"
}

taches() {
  verifier_config; lire_images; ecrire_env
  etape "Tâches quotidiennes"
  job botf-purge purger_donnees_personnelles
  job botf-rappels rappeler_revues_centres
  local nom heure tache uri
  for ligne in "botf-purge|30 3 * * *" "botf-rappels|0 8 * * *"; do
    tache="${ligne%%|*}"; heure="${ligne#*|}"; nom="${tache}-quotidien"
    uri="https://run.googleapis.com/v2/projects/${PROJET}/locations/${REGION}/jobs/${tache}:run"
    local action=create; existe "${GC[@]}" scheduler jobs describe "$nom" --location "$REGION" && action=update
    "${GC[@]}" scheduler jobs "$action" http "$nom" --location "$REGION" --schedule "$heure" --time-zone "$FUSEAU" \
      --http-method POST --uri "$uri" --oauth-service-account-email "$SA_EMAIL"
  done
}

commande() {
  [ $# -gt 0 ] || { echo "Usage : ./deployer.sh commande <commande Django> [arguments]" >&2; exit 1; }
  verifier_config; lire_images; ecrire_env
  etape "manage.py $*"
  job botf-commande "$@"
  "${GC[@]}" run jobs execute botf-commande --region "$REGION" --wait
}

case "${1:-}" in
  installer) installer ;;
  secrets) secrets ;;
  construire) construire ;;
  migrer) migrer ;;
  mettre-en-ligne) mettre_en_ligne ;;
  taches) taches ;;
  commande) shift; commande "$@" ;;
  tout) construire; migrer; mettre_en_ligne ;;
  url) url_site ;;
  *) sed -n '2,15p' "$0" | sed 's/^# \{0,1\}//'; exit 1 ;;
esac
