# Backend Blessings of the Forest

API Django du site blessingsoftheforest.org. Le frontend (React Router en rendu serveur, dépôt séparé) consomme cette API ; l'équipe BOTF édite les contenus dans l'admin Django.

## Stack

- Django 5.2 LTS, Django REST Framework, drf-spectacular (documentation de l'API)
- PostgreSQL 16 (Docker en local)
- django-modeltranslation : contenus en français, anglais et espagnol, le français servant de repli
- Stripe : dons et vente de musique ; les goodies restent sur Spreadshop (lien externe)
- Production : Gunicorn derrière Nginx sur une VM GCP, médias sur Google Cloud Storage (guide de déploiement Durabilis)

## Démarrer en local

Prérequis : Python 3.10 ou plus, Docker Desktop démarré.

```bash
cp .env.example .env            # puis renseigner SECRET_KEY (commande dans le fichier)
docker compose up -d            # base PostgreSQL sur le port 5434
python -m venv venv
venv\Scripts\activate           # Windows ; source venv/bin/activate ailleurs
pip install -r requirements.txt
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver      # http://localhost:8000
```

| Adresse | Contenu |
| --- | --- |
| http://localhost:8000/admin/ | Administration des contenus |
| http://localhost:8000/api/docs/ | Documentation interactive de l'API |
| http://localhost:8000/api/schema/ | Schéma OpenAPI (pour le dev front) |
| http://localhost:8000/api/sante/ | Sonde : API et base joignables |

Le port 5434 évite les bases PostgreSQL déjà installées sur le poste (5432, 5433).

## Points d'accès de l'API

Tous en lecture publique, sauf la signature de la charte (POST). Seuls les contenus publiés sont renvoyés.

| Fonctionnalité | Adresse | Filtres |
| --- | --- | --- |
| F1 Chiffres clés | `GET /api/chiffres/` | `rubrique` |
| F2 Témoignages vérifiés | `GET /api/temoignages/`, `/api/temoignages/<slug>/` | `province`, `rite`, `association`, `langue` |
| F3 Frise du plaidoyer | `GET /api/jalons/` | `statut` |
| F4 Charte | `GET /api/charte/signataires/` (validés), `POST` (signature) | `categorie`, `pays` |
| F5 Annuaire | `GET /api/associations/`, `/api/associations/<slug>/` | `province`, `domaine`, `rite`, `type_marqueur` |
| F5 Carte | `GET /api/associations/carte/` (GeoJSON) | mêmes filtres que l'annuaire |
| F8 Bibliothèque | `GET /api/documents/`, `/api/documents/<slug>/` | `categorie`, `annee`, `langue`, `themes__slug` |
| F10 Actualités | `GET /api/actualites/`, `/api/actualites/<slug>/` | `type`, `theme`, `association`, `a_venir=true` |
| Listes des filtres | `GET /api/provinces/`, `/api/rites/`, `/api/domaines/`, `/api/themes/` | |

Règles appliquées côté serveur :

- un chiffre clé exige sa source et sa date ;
- les positions de la carte et des fiches sont arrondies à environ 1 km ; le contact d'une association n'est affiché qu'avec son accord, et une photo seulement avec l'autorisation des personnes photographiées ;
- un témoignage ne peut être publié sans validation communautaire datée, sans relecture de la traduction, ni, pour un contenu sacré, sans l'accord des détenteurs du rite ; une demande de retrait bloque la publication ; la référence du consentement et les noms des collecteurs et traducteurs ne sortent jamais de l'admin ;
- une signature de la charte arrive « en attente » et n'apparaît qu'après validation dans l'admin ; l'e-mail du signataire n'est jamais exposé ; 5 signatures par heure et par adresse IP au plus ;
- un lien de la frise vers un document ou une actualité non publiés est masqué.

## Tests

```bash
python -m pytest
```

## Langue des réponses

Le front envoie l'en-tête `Accept-Language: fr`, `en` ou `es` ; les champs traduits sont renvoyés dans cette langue, ou en français s'ils ne sont pas encore traduits.

## Stripe en local

Utiliser les clés de test (`sk_test_…`, `pk_test_…`) et relayer les webhooks avec la CLI Stripe :

```bash
stripe listen --forward-to localhost:8000/api/stripe/webhook/
```

Le secret `whsec_…` affiché va dans `STRIPE_WEBHOOK_SECRET`.
