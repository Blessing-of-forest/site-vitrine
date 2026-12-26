"""
Réglages Django du backend Blessings of the Forest (BOTF).

Toutes les valeurs propres à un environnement viennent du fichier .env
(voir .env.example) via python-decouple ; rien de secret n'est écrit ici.
"""

from datetime import timedelta
from pathlib import Path

from decouple import Csv, config
from django.core.exceptions import ImproperlyConfigured

BASE_DIR = Path(__file__).resolve().parent.parent

SECRET_KEY = config("SECRET_KEY")
DEBUG = config("DEBUG", default=False, cast=bool)
ALLOWED_HOSTS = config("ALLOWED_HOSTS", default="localhost,127.0.0.1", cast=Csv())
CSRF_TRUSTED_ORIGINS = config("CSRF_TRUSTED_ORIGINS", default="", cast=Csv())

# URL publique du frontend (React Router en rendu serveur) : liens dans les e-mails,
# retours Stripe après paiement.
FRONTEND_URL = config("FRONTEND_URL", default="http://localhost:5173").rstrip("/")
# URL publique de cette API : liens de téléchargement envoyés par e-mail après un achat.
API_URL = config("API_URL", default="http://localhost:8000").rstrip("/")
# Adresse de l'admin : la changer en production rend les tentatives automatiques moins faciles.
ADMIN_URL = config("ADMIN_URL", default="admin/")
# Serveurs intermédiaires (Nginx…) devant Django : 1 en production. Sert à retrouver l'adresse IP
# réelle des visiteurs pour les limites anti-abus ; 0 en local.
NUM_PROXIES = config("NUM_PROXIES", default=0, cast=int)


INSTALLED_APPS = [
    # modeltranslation doit précéder django.contrib.admin pour traduire les champs dans l'admin.
    "modeltranslation",
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    # Double authentification de l'admin (application TOTP sur téléphone) et blocage après
    # plusieurs mots de passe erronés (cahier des charges §8).
    "django_otp",
    "django_otp.plugins.otp_totp",
    # Codes de secours à usage unique, si le téléphone est perdu ou indisponible.
    "django_otp.plugins.otp_static",
    "axes",
    "rest_framework",
    "django_filters",
    "drf_spectacular",
    "corsheaders",
    "core",
    "chiffres",
    "ressources",
    "projets",
    "actualites",
    "plaidoyer",
    "temoignages",
    "charte",
    "dons",
    "boutique",
    "contacts",
    "site_web",
    # Espace membre : comptes validés par BOTF, forum « Questions ouvertes », candidatures des centres engagés.
    "membres",
    "forum",
    "centres",
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    # Content-Security-Policy : aucun script étranger ou en ligne exécuté dans les pages servies.
    "core.middleware.PolitiqueContenu",
    # Réponses publiques de l'API : compressées et mises en cache par les navigateurs (mobile, faible débit).
    "core.middleware.CompressionAPI",
    "core.middleware.CachePublicAPI",
    "django.middleware.http.ConditionalGetMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "corsheaders.middleware.CorsMiddleware",
    # Langue de la réponse API : en-tête Accept-Language envoyé par le front (fr, en, es).
    "django.middleware.locale.LocaleMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django_otp.middleware.OTPMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
    "axes.middleware.AxesMiddleware",
]

AUTHENTICATION_BACKENDS = [
    "axes.backends.AxesStandaloneBackend",
    "django.contrib.auth.backends.ModelBackend",
]
# Admin : 5 essais par compte et par adresse IP, puis blocage d'une heure.
AXES_FAILURE_LIMIT = 5
AXES_COOLOFF_TIME = 1
AXES_LOCKOUT_PARAMETERS = [["username", "ip_address"]]
AXES_RESET_ON_SUCCESS = True
AXES_CLIENT_IP_CALLABLE = "core.securite.ip_client"
AXES_VERBOSE = False
# Double authentification exigée pour l'admin ; désactivable en local seulement.
ADMIN_DOUBLE_AUTH = config("ADMIN_DOUBLE_AUTH", default=not DEBUG, cast=bool)
OTP_TOTP_ISSUER = "BOTF administration"
# Une session d'administration expire au bout de 8 heures.
SESSION_COOKIE_AGE = 8 * 60 * 60

ROOT_URLCONF = "config.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

WSGI_APPLICATION = "config.wsgi.application"


DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.postgresql",
        "NAME": config("DB_NAME", default="botf"),
        "USER": config("DB_USER", default="botf"),
        "PASSWORD": config("DB_PASSWORD", default=""),
        "HOST": config("DB_HOST", default="localhost"),
        "PORT": config("DB_PORT", default="5434"),
    }
}


AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator", "OPTIONS": {"min_length": 12}},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]


# Langues du site à parité (cahier des charges §8). Le français est la langue de référence :
# un champ traduit vide en anglais ou en espagnol retombe sur le français.
LANGUAGE_CODE = "fr"
LANGUAGES = [
    ("fr", "Français"),
    ("en", "English"),
    ("es", "Español"),
]
MODELTRANSLATION_DEFAULT_LANGUAGE = "fr"
MODELTRANSLATION_FALLBACK_LANGUAGES = ("fr",)
LOCALE_PATHS = [BASE_DIR / "locale"]
TIME_ZONE = "Africa/Libreville"
USE_I18N = True
USE_TZ = True


STATIC_URL = "static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
MEDIA_URL = "media/"
MEDIA_ROOT = BASE_DIR / "media"

# Médias sur Google Cloud Storage en production (GS_BUCKET_NAME renseigné),
# sur le disque local sinon.
GS_BUCKET_NAME = config("GS_BUCKET_NAME", default="")
# Fichiers vendus (musique) : stockage séparé, jamais servi publiquement ; seul le lien de
# téléchargement d'un achat payé les délivre. En production, un bucket privé distinct.
GS_BUCKET_PRIVE = config("GS_BUCKET_PRIVE", default="")
STORAGES = {
    "default": {"BACKEND": "django.core.files.storage.FileSystemStorage"},
    "prive": {"BACKEND": "django.core.files.storage.FileSystemStorage", "OPTIONS": {"location": BASE_DIR / "prive", "base_url": None}},
    "staticfiles": {"BACKEND": "whitenoise.storage.CompressedManifestStaticFilesStorage"},
}
if GS_BUCKET_NAME:
    STORAGES["default"] = {
        "BACKEND": "storages.backends.gcloud.GoogleCloudStorage",
        "OPTIONS": {"bucket_name": GS_BUCKET_NAME, "querystring_auth": False},
    }
    if not GS_BUCKET_PRIVE:
        raise ImproperlyConfigured("GS_BUCKET_PRIVE est obligatoire avec GS_BUCKET_NAME : les fichiers vendus ne doivent pas être publics.")
    STORAGES["prive"] = {
        "BACKEND": "storages.backends.gcloud.GoogleCloudStorage",
        # Le lien de téléchargement redirige vers une adresse signée valable quelques minutes : le fichier
        # part directement du bucket, sans occuper le serveur pendant tout le téléchargement.
        "OPTIONS": {
            "bucket_name": GS_BUCKET_PRIVE, "querystring_auth": True, "default_acl": "projectPrivate", "expiration": timedelta(minutes=5),
            # Sur la VM, sans fichier de clé : la signature passe par l'API IAM avec le compte de service attaché.
            "iam_sign_blob": config("GS_IAM_SIGN_BLOB", default=True, cast=bool),
        },
    }

# Démo figée (Cloud Run sans base de données, deploy/cloudrun/README.md) : base SQLite et médias
# copiés dans l'image depuis deploy/demo/. Tout ce qui est modifié en ligne est perdu au prochain
# redémarrage du conteneur : la vraie mise en production passe par PostgreSQL et Cloud Storage.
DEMO_FIGEE = config("DEMO_FIGEE", default=False, cast=bool)
if DEMO_FIGEE:
    DATABASES = {"default": {"ENGINE": "django.db.backends.sqlite3", "NAME": config("DEMO_BASE", default=str(BASE_DIR / "demo.sqlite3"))}}
    if GS_BUCKET_NAME:
        raise ImproperlyConfigured("DEMO_FIGEE : les médias sont dans l'image, GS_BUCKET_NAME doit rester vide.")

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# Cache partagé entre les processus du serveur (limites anti-abus, notamment) : table en base,
# sans service supplémentaire. La table est créée par la migration core 0003.
CACHES = {
    "default": {"BACKEND": "django.core.cache.backends.db.DatabaseCache", "LOCATION": "cache_botf"},
}


# API publique en lecture seule par défaut : le site est consulté sans compte ;
# l'écriture passe par l'admin Django ou des points d'accès dédiés (charte, dons, achats).
REST_FRAMEWORK = {
    # Seule la session ouverte par l'admin (mot de passe + code de l'application) compte. Pas de
    # connexion « Basic » : elle accepterait le mot de passe seul, sans double authentification.
    "DEFAULT_AUTHENTICATION_CLASSES": ["rest_framework.authentication.SessionAuthentication"],
    "DEFAULT_PERMISSION_CLASSES": ["rest_framework.permissions.IsAuthenticatedOrReadOnly"],
    "DEFAULT_FILTER_BACKENDS": ["django_filters.rest_framework.DjangoFilterBackend"],
    "DEFAULT_PAGINATION_CLASS": "rest_framework.pagination.PageNumberPagination",
    "PAGE_SIZE": 20,
    "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
    "DEFAULT_THROTTLE_CLASSES": ["rest_framework.throttling.AnonRateThrottle"],
    "DEFAULT_THROTTLE_RATES": {
        "anon": "120/min", "signature_charte": "5/hour", "don": "20/hour", "achat": "20/hour", "telechargement": "30/hour",
        "partenariat": "5/hour", "signalement": "5/hour", "newsletter": "10/hour",
        "mise_en_relation": "5/hour",
        "inscription": "5/hour", "oubli": "5/hour", "contribution": "10/hour", "candidature": "5/hour", "piece": "40/hour",
        "connexion": "30/hour",
    },
    "NUM_PROXIES": NUM_PROXIES,
}
if not DEBUG:
    # En production, l'API ne répond qu'en JSON : pas de pages navigables.
    REST_FRAMEWORK["DEFAULT_RENDERER_CLASSES"] = ["rest_framework.renderers.JSONRenderer"]

SPECTACULAR_SETTINGS = {
    "TITLE": "API Blessings of the Forest",
    "DESCRIPTION": "Contenus publics du site BOTF (chiffres clés, associations, actualités…), charte, dons et boutique musicale.",
    "VERSION": "0.1.0",
    "SERVE_INCLUDE_SCHEMA": False,
    # Version figée de Swagger UI (jamais « latest » : un script tiers ne doit pas changer à notre insu).
    "SWAGGER_UI_DIST": "https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.17.14",
    "SWAGGER_UI_FAVICON_HREF": "https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.17.14/favicon-32x32.png",
    # Documentation de l'API publique en local ; réservée à l'équipe en production.
    "SERVE_PERMISSIONS": ["rest_framework.permissions.AllowAny" if DEBUG else "rest_framework.permissions.IsAdminUser"],
    "ENUM_NAME_OVERRIDES": {
        "CategorieDocumentEnum": "ressources.models.Document.Categorie",
        "CategorieSignataireEnum": "charte.models.Signataire.Categorie",
        "LangueDocumentEnum": "ressources.models.Document.Langue",
        "LangueActualiteEnum": "actualites.models.Actualite.Langue",
        "LangueSiteEnum": ["fr", "en", "es"],
        "TypeActualiteEnum": "actualites.models.Actualite.Type",
        "TypeOeuvreEnum": "boutique.models.Oeuvre.Type",
    },
}

CORS_ALLOWED_ORIGINS = config("CORS_ALLOWED_ORIGINS", default="http://localhost:5173", cast=Csv())


# Stripe : dons (ponctuels et mensuels) et vente de musique. Les goodies restent sur Spreadshop.
STRIPE_SECRET_KEY = config("STRIPE_SECRET_KEY", default="")
STRIPE_PUBLISHABLE_KEY = config("STRIPE_PUBLISHABLE_KEY", default="")
STRIPE_WEBHOOK_SECRET = config("STRIPE_WEBHOOK_SECRET", default="")
# Page Stripe où le donateur gère ou résilie son don mensuel (Paramètres > Portail client > lien de connexion).
STRIPE_PORTAIL_URL = config("STRIPE_PORTAIL_URL", default="")
DON_MONTANT_MINIMUM = 5
DON_MONTANT_MAXIMUM = 10000
# Pages du frontend où Stripe renvoie le donateur ; {langue} = fr, en ou es.
DON_URL_MERCI = config("DON_URL_MERCI", default="/{langue}/don/merci")
DON_URL_ANNULATION = config("DON_URL_ANNULATION", default="/{langue}/don")
# Boutique musicale : retours Stripe, puis lien de téléchargement envoyé par e-mail.
BOUTIQUE_URL_MERCI = config("BOUTIQUE_URL_MERCI", default="/{langue}/boutique/merci")
BOUTIQUE_URL_ANNULATION = config("BOUTIQUE_URL_ANNULATION", default="/{langue}/boutique")
BOUTIQUE_LIEN_JOURS = 7
BOUTIQUE_TELECHARGEMENTS_MAX = 5
SPREADSHOP_URL = config("SPREADSHOP_URL", default="")


EMAIL_BACKEND = config("EMAIL_BACKEND", default="django.core.mail.backends.console.EmailBackend")
EMAIL_HOST = config("EMAIL_HOST", default="localhost")
EMAIL_PORT = config("EMAIL_PORT", default=587, cast=int)
EMAIL_USE_TLS = config("EMAIL_USE_TLS", default=True, cast=bool)
EMAIL_HOST_USER = config("EMAIL_HOST_USER", default="")
EMAIL_HOST_PASSWORD = config("EMAIL_HOST_PASSWORD", default="")
DEFAULT_FROM_EMAIL = config("DEFAULT_FROM_EMAIL", default="Blessings of the Forest <info@blessingsoftheforest.org>")
# Adresse dédiée aux signalements d'exploitation illégale (F7) : jamais stockés en base.
SIGNALEMENT_EMAIL = config("SIGNALEMENT_EMAIL", default="")
# Adresse de l'équipe qui reçoit les demandes de partenariat (et les signalements à défaut de SIGNALEMENT_EMAIL).
CONTACT_EMAIL = config("CONTACT_EMAIL", default="info@blessingsoftheforest.org")
# Page du frontend où mènent les liens de confirmation et de désinscription de la newsletter.
NEWSLETTER_URL = config("NEWSLETTER_URL", default="/{langue}/newsletter")

# Erreurs du serveur envoyées par e-mail à l'équipe technique (hors mode DEBUG).
# ADMINS=Nom <adresse>,Nom <adresse>
ADMINS = [tuple(a.strip().rstrip(">").split(" <")) for a in config("ADMINS", default="", cast=Csv()) if "<" in a]
SERVER_EMAIL = config("SERVER_EMAIL", default="") or DEFAULT_FROM_EMAIL
LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "handlers": {"console": {"class": "logging.StreamHandler"}},
    "root": {"handlers": ["console"], "level": "INFO"},
}

# Données personnelles : un don ou un achat jamais payé est effacé au bout de ce délai
# (commande purger_donnees_personnelles, à lancer chaque jour).
DONNEES_NON_PAYEES_JOURS = 180
# Une signature de la charte refusée est effacée au bout de ce délai après le refus.
SIGNATURES_REFUSEES_JOURS = 90
# Une inscription à la newsletter jamais confirmée est effacée au bout de ce délai.
NEWSLETTER_NON_CONFIRMEES_JOURS = 30
# Une demande de partenariat close (traitée ou sans suite) est effacée au bout de ce délai.
PARTENARIATS_CLOS_JOURS = 730
# Une demande de mise en relation (annuaire des acteurs) transmise ou refusée est effacée au bout de ce délai.
MISES_EN_RELATION_CLOSES_JOURS = 365

# Espace membre. Page du site qui reçoit les liens des e-mails (?confirmer=… et ?reinitialiser=…).
MEMBRES_URL = config("MEMBRES_URL", default="/{langue}/espace-membre")
# Durée de validité du lien de confirmation de l'adresse.
MEMBRES_CONFIRMATION_JOURS = 7
# Un compte dont l'adresse n'a jamais été confirmée est effacé au bout de ce délai ; un compte refusé aussi.
MEMBRES_NON_CONFIRMES_JOURS = 30
MEMBRES_REFUSES_JOURS = 90
# Forum « Questions ouvertes » : contributions publiées lisibles par tous (True) ou par les seuls membres connectés.
FORUM_LECTURE_PUBLIQUE = config("FORUM_LECTURE_PUBLIQUE", default=False, cast=bool)
# Anti-spam : nombre de liens au plus dans une contribution.
FORUM_LIENS_MAX = 3
# Candidature de centre refusée ou retirée : effacée avec ses pièces au bout de ce délai.
CANDIDATURES_CLOSES_JOURS = 730
# Dons et achats payés : nom et e-mail effacés une fois passée la durée de conservation des pièces
# comptables (6 ans après la fin de l'exercice au Royaume-Uni, où est domicilié le compte Stripe de BOTF).
# Les montants et dates restent pour les statistiques.
DONNEES_COMPTABLES_ANS = 7

# Fichiers déposés dans l'admin (Mo).
TAILLE_MAX_IMAGE = 15
TAILLE_MAX_DOCUMENT = 60
TAILLE_MAX_MEDIA = 500


if not DEBUG:
    SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
    SECURE_SSL_REDIRECT = True
    SESSION_COOKIE_SECURE = True
    CSRF_COOKIE_SECURE = True
    SECURE_HSTS_SECONDS = 31536000
    SECURE_HSTS_INCLUDE_SUBDOMAINS = True
    SECURE_CONTENT_TYPE_NOSNIFF = True
    # À activer seulement quand tous les sous-domaines de blessingsoftheforest.org sont en HTTPS.
    SECURE_HSTS_PRELOAD = config("SECURE_HSTS_PRELOAD", default=False, cast=bool)
    SESSION_COOKIE_HTTPONLY = True
SECURE_REFERRER_POLICY = "strict-origin-when-cross-origin"
X_FRAME_OPTIONS = "DENY"
