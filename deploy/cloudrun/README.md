# Mise en ligne sur Cloud Run

Ce dossier met le site en ligne sur Google Cloud Run, en attendant la machine virtuelle prévue au départ (Nginx et Gunicorn, voir [backend/README.md](../../backend/README.md)). Rien dans le code du site ne dépend de Cloud Run : on peut revenir à la machine virtuelle sans rien réécrire.

## Ce qui est mis en place

```
visiteur ──> Cloud Run, service « botf-site »
              ├─ conteneur « web » (Node, port 8080) : rendu du site, relaie /api, /media, /static et l'admin
              └─ conteneur « api » (Django + Gunicorn, 127.0.0.1:8000), jamais exposé directement
                    ├──> Cloud SQL (PostgreSQL 16)
                    ├──> Cloud Storage : bucket public (images, PDF) et bucket privé (fichiers vendus, pièces)
                    └──> Stripe, serveur d'e-mails
```

- **Un seul service, deux conteneurs.** Le conteneur du site joue le rôle de Nginx : le site et l'API restent sous la même adresse, ce dont dépendent le cookie de session et le jeton CSRF de `/gestion` et de l'espace membre. Django n'est joignable que par le conteneur du site, ce qui empêche de contourner les limites anti-abus.
- **Secret Manager** garde la clé Django, le mot de passe de la base, les clés Stripe et le mot de passe d'envoi des e-mails.
- **Artifact Registry** garde les images, construites par **Cloud Build**.
- **Cloud Run Jobs** lance les migrations et les commandes ponctuelles ; **Cloud Scheduler** déclenche chaque jour la purge des données personnelles (3 h 30) et les rappels aux centres engagés (8 h), heure de Libreville.

| Fichier | Rôle |
| --- | --- |
| `frontend/Dockerfile`, `frontend/server.mjs` | Image du site et serveur qui relaie l'API |
| `backend/Dockerfile` | Image de l'API, aussi utilisée par les tâches |
| `deploy/cloudrun/config.exemple.sh` | Réglages à recopier dans `config.sh` (hors dépôt) |
| `deploy/cloudrun/deployer.sh` | Toutes les opérations : installation, secrets, construction, migrations, mise en ligne |
| `deploy/cloudrun/cloudbuild.yaml` | Construction des deux images |
| `.gcloudignore` | Fichiers non envoyés à Cloud Build |

**Coût indicatif**, à faible trafic : la base Cloud SQL (`db-f1-micro`) représente l'essentiel, de l'ordre de 10 € par mois. Cloud Run, le stockage et les tâches restent de quelques centimes à quelques euros. Avec `INSTANCES_MIN="1"` (pas d'attente au premier visiteur), compter environ 15 € de plus par mois. À vérifier sur le simulateur de prix de Google pour le trafic attendu.

## Prérequis

- Un projet Google Cloud avec la facturation activée, et un compte « Propriétaire » du projet pour l'installation.
- **Cloud Shell** (bouton `>_` en haut de la console Google Cloud) : `gcloud`, `git`, `python3` et `cloud-sql-proxy` y sont installés. Sur un poste, installer le SDK Google Cloud et lancer le script dans Git Bash.
- Les clés Stripe (test ou production). Le compte Brevo (envoi des e-mails) peut venir plus tard.

## Première mise en ligne

1. **Récupérer le dépôt** dans Cloud Shell :

   ```bash
   git clone https://github.com/Blessing-of-forest/site-vitrine.git && cd site-vitrine/deploy/cloudrun
   ```

2. **Remplir la configuration** : `cp config.exemple.sh config.sh`, puis compléter tout ce qui vaut `a-renseigner` (identifiant du projet, adresse de l'admin de secours, destinataire des erreurs).

3. **Installer les ressources**, une seule fois (environ 15 minutes, surtout pour la base) :

   ```bash
   ./deployer.sh installer
   ```

   Cette étape active les API, crée le compte de service et ses droits, les deux buckets, le dépôt d'images, l'instance Cloud SQL, la base, son utilisateur, et génère la clé Django et le mot de passe de la base.

4. **Saisir les secrets** : clés Stripe, secret du webhook et mot de passe SMTP.

   ```bash
   ./deployer.sh secrets
   ```

   Le webhook Stripe ne peut être créé qu'une fois l'adresse du site connue : saisir pour l'instant `whsec_a_remplacer` (étape 7).

   La clé SMTP de Brevo peut attendre : laisser vide. Le site fonctionne, mais **aucun e-mail ne part** tant qu'elle n'est pas saisie (avec l'identifiant `EMAIL_HOST_USER` dans `config.sh`) : confirmation des inscriptions à l'espace membre, mots de passe oubliés, liens de téléchargement de la musique, signalements, newsletter.

5. **Construire, migrer et mettre en ligne** :

   ```bash
   ./deployer.sh tout
   ```

   L'adresse du site s'affiche à la fin (`https://botf-site-….europe-west1.run.app`).

6. **Créer le premier compte de l'équipe**, depuis Cloud Shell, par une connexion sécurisée à la base. Le QR code de la double authentification s'affiche ainsi dans le terminal et non dans les journaux de Google Cloud.

   ```bash
   source config.sh
   cloud-sql-proxy "$PROJET:$REGION:$INSTANCE_SQL" --port 5435 &
   cd ../../backend && python3 -m venv venv && . venv/bin/activate && pip install -r requirements.txt
   export SECRET_KEY=local DEBUG=True DB_HOST=127.0.0.1 DB_PORT=5435 DB_NAME=botf DB_USER=botf
   export DB_PASSWORD="$(gcloud secrets versions access latest --secret botf-db-password)"
   python manage.py createsuperuser
   python manage.py activer_double_auth <identifiant>
   ```

   `DEBUG=True` ne vaut que pour ces commandes, sur Cloud Shell ; le site en ligne garde ses réglages de production.

7. **Créer le webhook Stripe** (Stripe > Développeurs > Webhooks) vers `https://<adresse du site>/api/stripe/webhook/`, avec les événements listés dans [backend/README.md](../../backend/README.md#stripe-en-local). Puis :

   ```bash
   ./deployer.sh secrets          # remplacer whsec_a_remplacer par le vrai secret
   ./deployer.sh mettre-en-ligne
   ```

8. **Programmer les tâches quotidiennes** :

   ```bash
   ./deployer.sh taches
   ```

9. **Vérifier** : la page d'accueil dans les trois langues, `/api/sante/`, la connexion à `/gestion`, un dépôt d'image dans la médiathèque, un don en mode test.

## Variante : dépôt connecté dans la console Cloud Run

La console Cloud Run peut construire le site directement depuis GitHub (« Déployer en continu à partir d'un dépôt »), à chaque envoi sur `main`. Elle construit **un seul conteneur**, depuis le `Dockerfile` à la racine du dépôt : celui-ci réunit le site et Django dans la même image (`deploy/cloudrun/demarrer.sh` lance les deux). Django reste joignable seulement en local, comme dans le service à deux conteneurs.

Les ressources de l'étape 3 (base, buckets, compte de service, secrets) doivent exister avant : `./deployer.sh installer` puis `./deployer.sh secrets`. Dans l'écran du service :

- **Source** : dépôt `Blessing-of-forest/site-vitrine`, branche `^main$`, type de build « Dockerfile », emplacement `/Dockerfile`.
- **Authentification** : « Autoriser l'accès public ». **Port du conteneur** : 8080.
- **Sécurité > Compte de service** : `botf-run@<projet>.iam.gserviceaccount.com`.
- **Connexions Cloud SQL** : ajouter l'instance `botf-db`.
- **Variables d'environnement** (remplacer `<URL>` par l'adresse du site, `<projet>` et `<ADMIN_URL>`) :

| Variable | Valeur |
| --- | --- |
| `DEBUG` | `False` |
| `ALLOWED_HOSTS` | `127.0.0.1,localhost` |
| `CSRF_TRUSTED_ORIGINS`, `CORS_ALLOWED_ORIGINS`, `FRONTEND_URL`, `API_URL` | `<URL>` (ex. `https://botf-site-123456789.europe-west1.run.app`) |
| `NUM_PROXIES` | `1` |
| `ADMIN_URL` | `<ADMIN_URL>` (terminé par `/`) |
| `ADMIN_DOUBLE_AUTH` | `True` |
| `DB_NAME`, `DB_USER` | `botf` |
| `DB_HOST` | `/cloudsql/<projet>:europe-west1:botf-db` |
| `DB_PORT` | `5432` |
| `GS_BUCKET_NAME`, `GS_BUCKET_PRIVE` | `<projet>-botf-medias`, `<projet>-botf-prive` |
| `EMAIL_BACKEND` | `django.core.mail.backends.smtp.EmailBackend` |
| `EMAIL_HOST`, `EMAIL_PORT` | `smtp-relay.brevo.com`, `587` |
| `EMAIL_HOST_USER` | identifiant SMTP Brevo (vide en attendant) |
| `DEFAULT_FROM_EMAIL` | `Blessings of the Forest <info@blessingsoftheforest.org>` |
| `CONTACT_EMAIL`, `SIGNALEMENT_EMAIL` | `info@blessingsoftheforest.org` |
| `ADMINS` | `Nom <adresse@exemple.org>` |
| `SPREADSHOP_URL` | `https://blessingsoftheforest.org/spreadshop/` |

- **Secrets exposés comme variables** (Secret Manager, version `latest`) : `SECRET_KEY` ← `botf-secret-key`, `DB_PASSWORD` ← `botf-db-password`, `STRIPE_SECRET_KEY` ← `botf-stripe-secret`, `STRIPE_PUBLISHABLE_KEY` ← `botf-stripe-publishable`, `STRIPE_WEBHOOK_SECRET` ← `botf-stripe-webhook`, `EMAIL_HOST_PASSWORD` ← `botf-email-password`.

Les migrations se lancent avec une tâche Cloud Run (Jobs) sur la même image, commande `python`, arguments `backend/manage.py migrate --noinput`, avec les mêmes variables, secrets et connexion Cloud SQL ; ou depuis Cloud Shell avec `./deployer.sh migrer`.

Si le déploiement échoue avec « failed to start and listen on the port … PORT=8080 », lire les journaux de la révision : une ligne `botf.E00…` désigne le réglage de production manquant.

## Démo figée : sans base de données ni Cloud Storage

Pour montrer le site en ligne avant de créer Cloud SQL et les buckets. L'image contient une copie de la démo : la base SQLite `deploy/demo/botf.sqlite3` et les médias `deploy/demo/media/`. Tous les contenus sont visibles sur le site, et la gestion comme l'admin Django fonctionnent.

**Ce qui est modifié en ligne n'est pas conservé.** La base et les médias vivent dans le conteneur : un redémarrage, une nouvelle révision (chaque envoi sur `main`) ou l'arrêt de l'instance après une période sans visite remettent la démo dans l'état du dépôt. Pour garder une modification, la faire dans la démo locale puis actualiser la copie (plus bas).

Dans l'écran du service, comme pour la variante ci-dessus, sauf :

- **Pas de connexion Cloud SQL**, compte de service par défaut.
- **Scaling** : nombre maximal d'instances **1** (avec deux instances, chacune aurait sa propre base et les sessions de la gestion se perdraient). Nombre minimal 0, ou 1 pour éviter que la démo revienne à son état initial après une période sans visite (l'instance reste alors facturée en continu).
- **Mémoire** : 1 Gio.
- **Variables d'environnement** :

| Variable | Valeur |
| --- | --- |
| `DEMO_FIGEE` | `True` |
| `DEBUG` | `False` |
| `ALLOWED_HOSTS` | `127.0.0.1,localhost` |
| `CSRF_TRUSTED_ORIGINS`, `CORS_ALLOWED_ORIGINS`, `FRONTEND_URL`, `API_URL` | `<URL>` |
| `NUM_PROXIES` | `1` |
| `ADMIN_URL` | `<ADMIN_URL>` (terminé par `/`, autre chose que `admin/`) |
| `ADMIN_DOUBLE_AUTH` | `True` |
| `EMAIL_BACKEND` | `django.core.mail.backends.smtp.EmailBackend` |
| `EMAIL_HOST`, `EMAIL_PORT` | `smtp-relay.brevo.com`, `587` |
| `CONTACT_EMAIL`, `SIGNALEMENT_EMAIL` | `info@blessingsoftheforest.org` |
| `ADMINS` | `Nom <adresse@exemple.org>` |
| `STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET` | clés de test Stripe (`sk_test_…`, `pk_test_…`, `whsec_…`) |
| `DEMO_ADMIN_IDENTIFIANT` | identifiant du compte d'administration |

- **Secrets** (Secret Manager, ou à défaut variables) : `SECRET_KEY`, `DEMO_ADMIN_MOT_DE_PASSE` (12 caractères au moins), `DEMO_ADMIN_CLE_TOTP` (clé hexadécimale de l'application d'authentification, la même à chaque déploiement pour ne pas avoir à rescanner), et `EMAIL_HOST_PASSWORD` quand la clé Brevo existe.

Au démarrage, `python manage.py preparer_demo` crée le compte d'administration à partir de ces variables (la copie de la base n'en contient aucun), avec la double authentification. Le serveur du site sert lui-même les médias sous `/media`.

Les extraits audio et les morceaux vendus ne sont pas dans la copie (les fichiers audio ne vont pas dans le dépôt) : les lecteurs d'extraits de la boutique restent vides.

**Actualiser la copie** après des changements dans la démo locale, depuis `backend/` :

```bash
python ../deploy/cloudrun/copier_demo.py <chemin de la base SQLite> <dossier des médias>
```

Le script retire les comptes, la double authentification, les sessions et les journaux de connexion ; les contenus restent. Les versions WebP sont recréées à la construction de l'image, qui applique aussi les migrations du code à la copie.

**Passer à la vraie production** : retirer `DEMO_FIGEE` et les variables `DEMO_ADMIN_…`, puis suivre la variante ci-dessus (Cloud SQL, buckets, reprise des contenus).

## Mises à jour

```bash
cd site-vitrine && git pull && cd deploy/cloudrun
./deployer.sh tout
```

Le script prévient si des modifications ne sont pas commitées. Chaque mise en ligne crée une nouvelle révision ; l'ancienne reste disponible.

Autres opérations :

```bash
./deployer.sh commande generer_variantes          # versions WebP manquantes des images
./deployer.sh commande importer_reprise --medias  # contenus de l'ancien site (importés non publiés)
./deployer.sh url                                  # adresse du site
```

## Domaine personnalisé

1. Relier le domaine au service : console Cloud Run > « Gérer les domaines personnalisés », ou `gcloud beta run domain-mappings create --service botf-site --domain blessingsoftheforest.org --region europe-west1`, puis créer chez le registraire les enregistrements DNS indiqués.
2. Dans `config.sh`, renseigner `URL_SITE="https://blessingsoftheforest.org"`, puis `./deployer.sh mettre-en-ligne` : les liens des e-mails, les retours Stripe et la protection CSRF passent à la nouvelle adresse.
3. Mettre à jour l'adresse du webhook Stripe.

## Reprendre les contenus de la démo

Décision de BOTF : la mise en ligne repart des contenus de la démo (textes modifiés dans la gestion et leurs versions, actualités, annuaire, suivi 2012, associations et leurs photos, boutique, médiathèque, compte administrateur). Cette reprise a été essayée sur une base PostgreSQL neuve, sans erreur.

L'export a été fait le 23/12/2026 : `C:\Users\Lenovo\botf-demo\export\reprise-demo.json` (577 enregistrements, 1,3 Mo), avec les médias dans `C:\Users\Lenovo\botf-demo\django\media` (274 Mo). **Ces fichiers restent hors du dépôt** : ils contiennent des données personnelles (compte de l'équipe, quelques inscriptions d'essai). Pour un export plus récent, sur le poste de la démo, depuis `backend/` :

```bash
python manage.py dumpdata --natural-foreign --natural-primary \
  --exclude contenttypes --exclude auth.permission --exclude sessions --exclude axes \
  --exclude admin.logentry --exclude otp_totp --exclude otp_static -o reprise-demo.json
```

La double authentification n'est pas reprise (`otp_totp`, `otp_static`) : chaque compte la refait.

À faire entre les étapes 5 et 6 de la première mise en ligne :

1. **Envoyer les fichiers dans Cloud Shell** : menu « ⋮ > Importer » de Cloud Shell pour `reprise-demo.json` et une archive zip du dossier `media` (ou, depuis un poste équipé du SDK Google Cloud, `gcloud storage rsync` directement vers le bucket).
2. **Copier les médias dans le bucket public, avant les données** (les versions allégées des images sont lues au chargement) :

   ```bash
   unzip media.zip -d media
   source config.sh && gcloud storage rsync --recursive media "gs://$BUCKET_PUBLIC"
   ```

3. **Charger les données**, connecté à la base par `cloud-sql-proxy` comme à l'étape 6 :

   ```bash
   python manage.py loaddata ~/reprise-demo.json
   ```

   Des lignes « Variantes impossibles » peuvent s'afficher : sans gravité, l'étape suivante les régénère.

4. **Compléter les versions allégées des images** et **réactiver la double authentification** du compte repris :

   ```bash
   cd ~/site-vitrine/deploy/cloudrun && ./deployer.sh commande generer_variantes
   python manage.py activer_double_auth <identifiant> --remplacer    # depuis backend/, connecté par cloud-sql-proxy
   ```

L'étape 6 (création du premier compte) devient alors inutile : le compte administrateur de la démo est repris avec son mot de passe.

## Limites connues

- **Taille des envois : 32 Mo par requête.** C'est la limite de Cloud Run. Les dépôts plus lourds (vidéos, albums) passent par une commande lancée avec `./deployer.sh commande` ou par la console Cloud Storage.
- **Premier visiteur** : avec `INSTANCES_MIN="0"`, le premier visiteur après une période calme attend 5 à 10 secondes, le temps que le service démarre.
- **Le site et l'API grandissent ensemble** : chaque instance contient les deux conteneurs. C'est suffisant pour le trafic actuel.
- **Admin Django de secours** : joignable à `https://<site>/<ADMIN_URL>`, avec double authentification.

## Dépannage

| Situation | Que faire |
| --- | --- |
| Le service ne démarre pas | `gcloud run services logs read botf-site --region europe-west1 --limit 100`. Une ligne `botf.E00…` désigne le réglage de production manquant (liste dans `backend/core/checks.py`). |
| Une migration échoue | `gcloud run jobs executions list --job botf-migrate --region europe-west1`, puis les journaux de l'exécution dans la console. |
| Revenir à la version précédente | Console Cloud Run > botf-site > Révisions > « Gérer le trafic », ou `gcloud run services update-traffic botf-site --to-revisions <révision>=100 --region europe-west1`. Une migration déjà appliquée n'est pas annulée. |
| Images ou PDF illisibles | Vérifier la lecture publique du bucket public. Une règle de l'organisation Google Cloud (« Prévention de l'accès public ») peut l'interdire : la lever pour ce bucket. |
| Erreur 403 « CSRF » à la connexion | `URL_SITE` ne correspond pas à l'adresse affichée dans le navigateur : corriger `config.sh` puis `./deployer.sh mettre-en-ligne`. |
