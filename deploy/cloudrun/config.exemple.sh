# Configuration du déploiement sur Cloud Run.
# Copier ce fichier en config.sh (hors dépôt : voir .gitignore) et le remplir.
# Aucun secret ici : mots de passe et clés vont dans Secret Manager (./deployer.sh secrets).

# --- Projet Google Cloud ---
PROJET="a-renseigner"                 # identifiant du projet (pas son nom affiché)
REGION="europe-west1"                 # Belgique : proche du Gabon par les câbles sous-marins, domaines personnalisés possibles
FUSEAU="Africa/Libreville"            # fuseau des tâches quotidiennes

# --- Noms des ressources (à garder tels quels, sauf raison particulière) ---
SERVICE="botf-site"                   # service Cloud Run (site + API)
DEPOT="botf"                          # dépôt Artifact Registry des images
INSTANCE_SQL="botf-db"                # instance Cloud SQL (PostgreSQL 16)
TIER_SQL="db-f1-micro"                # plus petite machine ; db-g1-small si la base ralentit
BASE="botf"
UTILISATEUR_BASE="botf"
COMPTE="botf-run"                     # compte de service du site et des tâches
BUCKET_PUBLIC="${PROJET}-botf-medias"   # images, PDF : lecture publique
BUCKET_PRIVE="${PROJET}-botf-prive"     # fichiers vendus, pièces justificatives : jamais publics

# --- Adresse publique du site ---
# Vide : l'adresse attribuée par Cloud Run (https://botf-site-<numéro>.europe-west1.run.app).
# Avec un domaine (ex. https://blessingsoftheforest.org), redéployer après l'avoir relié au service.
URL_SITE=""

# --- Réglages du site ---
ADMIN_URL="a-renseigner/"             # admin Django de secours : une adresse difficile à deviner, terminée par /
ADMINS="Nom Prénom <adresse@exemple.org>"   # reçoit les erreurs du serveur ; plusieurs : séparées par des virgules
CONTACT_EMAIL="info@blessingsoftheforest.org"
SIGNALEMENT_EMAIL="info@blessingsoftheforest.org"  # équipe de veille : reçoit les signalements
DEFAULT_FROM_EMAIL="Blessings of the Forest <info@blessingsoftheforest.org>"
SPREADSHOP_URL="https://blessingsoftheforest.org/spreadshop/"
STRIPE_PORTAIL_URL=""                 # lien du portail client Stripe (dons mensuels)

# --- Envoi des e-mails : Brevo (SMTP, port 587 ; Cloud Run bloque le port 25) ---
# Tant que l'identifiant et la clé SMTP de Brevo ne sont pas saisis, le site fonctionne mais AUCUN e-mail
# ne part : confirmations d'inscription, mots de passe oubliés, liens de téléchargement, signalements.
# Identifiant : Brevo > SMTP et API > SMTP ; clé : ./deployer.sh secrets.
EMAIL_HOST="smtp-relay.brevo.com"
EMAIL_PORT="587"
EMAIL_HOST_USER=""

# --- Capacité ---
INSTANCES_MIN="0"                     # 0 : rien à payer sans visite, mais 5 à 10 s d'attente au premier visiteur ; 1 pour l'éviter
INSTANCES_MAX="4"
