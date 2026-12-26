# Backend Blessings of the Forest

API Django du site blessingsoftheforest.org. Le frontend (React Router en rendu serveur, dossier `frontend/` du dépôt) consomme cette API ; l'équipe BOTF édite les contenus dans l'admin Django.

## Stack

- Django 5.2 LTS, Django REST Framework, drf-spectacular (documentation de l'API)
- PostgreSQL 16 (Docker en local)
- django-modeltranslation : contenus en français, anglais et espagnol, le français servant de repli
- Stripe : dons et vente de musique ; les goodies restent sur Spreadshop (lien externe)
- Production : Gunicorn derrière Nginx sur une VM GCP, médias sur Google Cloud Storage (guide de déploiement Durabilis)

## Démarrer en local

Prérequis : Python 3.12 ou plus (3.14 recommandé ; 3.10 n'a plus de correctifs de sécurité), Docker Desktop démarré.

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
| http://localhost:8000/api/docs/ | Documentation interactive de l'API (réservée à l'équipe en production) |
| http://localhost:8000/api/schema/ | Schéma OpenAPI (pour le dev front) |
| http://localhost:8000/api/sante/ | Sonde : API et base joignables |

Le port 5434 évite les bases PostgreSQL déjà installées sur le poste (5432, 5433).

## Sécurité

- **Admin** : en production, la connexion demande, en plus du mot de passe, le code à 6 chiffres d'une application d'authentification (Google Authenticator, Microsoft Authenticator, 2FAS…). Pour activer un compte : `python manage.py activer_double_auth <identifiant>`, puis scanner le QR code affiché. Après un changement de téléphone, ajouter `--remplacer`.
- **Codes de secours** : la même commande affiche 10 codes de 8 caractères, à imprimer ou à ranger dans un gestionnaire de mots de passe. Chacun remplace une fois le code du téléphone. Pour en refaire 10 (les anciens ne valent alors plus rien) : `python manage.py activer_double_auth <identifiant> --codes-secours`. En local (`DEBUG=True`), la double authentification est désactivée, sauf avec `ADMIN_DOUBLE_AUTH=True`.
- **Tentatives de connexion** : au bout de 5 mots de passe erronés pour un même compte et une même adresse IP, l'accès est bloqué une heure. Pour débloquer plus tôt : `python manage.py axes_reset`.
- **Adresse de l'admin** : `ADMIN_URL` (par défaut `admin/`). En production, choisir une adresse moins évidente.
- **Content-Security-Policy** (`core/middleware.py`) : les pages de l'admin n'exécutent que les scripts du site lui-même, jamais de code en ligne ni venu d'ailleurs ; les réponses JSON n'exécutent rien. Seule la documentation de l'API charge Swagger UI depuis jsDelivr, en version figée. En production, l'API ne répond qu'en JSON (pas de pages navigables).
- **API** : seule la session ouverte dans l'admin (mot de passe + code) est reconnue ; un identifiant et un mot de passe envoyés directement à l'API (« Basic ») sont ignorés.
- **Réglages de production vérifiés** (`core/checks.py`) : avec `DEBUG=False`, Gunicorn, `migrate` et `check` refusent de démarrer si l'adresse de l'admin est restée `admin/`, si `NUM_PROXIES` vaut 0, si une clé Stripe manque, si `FRONTEND_URL` ou `API_URL` ne sont pas en HTTPS, ou si `ADMINS`, `GS_BUCKET_NAME` (sauf en démo figée, `DEMO_FIGEE=True` : base SQLite et médias dans l'image, voir `deploy/cloudrun/README.md`) ou un vrai serveur d'e-mail manquent.
- **Droits** : deux groupes sont créés automatiquement.
  - « Rédaction » : contenus, signatures de la charte. Pas d'accès aux donateurs ni aux acheteurs.
  - « Trésorerie » : dons, ventes, relevés.
  - Ne donner le statut de superutilisateur qu'aux administrateurs techniques.
- **Fichiers déposés** : seuls les formats attendus sont acceptés. Images en JPG, PNG ou WebP (jamais SVG), documents en PDF, audio et vidéo dans les formats courants. Tailles maximales : `TAILLE_MAX_IMAGE`, `TAILLE_MAX_DOCUMENT` et `TAILLE_MAX_MEDIA`.
- **Derrière Nginx** : `NUM_PROXIES=1`, sinon tous les visiteurs partagent l'adresse IP du serveur pour les limites anti-abus. Prévoir aussi `client_max_body_size 500m;` pour les dépôts de médias dans l'admin.
- **Erreurs** : en production, elles sont envoyées par e-mail aux adresses de `ADMINS`.
- **Données personnelles** : `python manage.py purger_donnees_personnelles`, à planifier chaque jour :
  - efface les dons et achats jamais payés après 180 jours (`DONNEES_NON_PAYEES_JOURS`) ;
  - efface les signatures refusées de la charte 90 jours après le refus (`SIGNATURES_REFUSEES_JOURS`) ;
  - efface les inscriptions à la newsletter jamais confirmées après 30 jours (`NEWSLETTER_NON_CONFIRMEES_JOURS`) ;
  - efface les demandes de partenariat closes 2 ans après leur clôture (`PARTENARIATS_CLOS_JOURS`, à confirmer avec BOTF) ;
  - efface le nom et l'e-mail des dons et achats payés après 7 ans (`DONNEES_COMPTABLES_ANS`, durée comptable britannique) ; montants et dates restent. Un don mensuel encore actif n'est pas touché, et la durée court depuis son dernier versement.
- **Relevés CSV** : une valeur qui commencerait par `=`, `+`, `-` ou `@` est précédée d'une apostrophe, pour qu'Excel ne l'exécute pas comme une formule.
- **Dépendances** : vérifier les failles connues au moins une fois par mois avec `pip install pip-audit && pip-audit -r requirements.txt`.

## Fluidité (mobile, faible débit)

- **Images** : chaque image déposée est déclinée en WebP sur 480 px (environ 45 Ko) et 1 200 px (environ 150 Ko), dans `media/variantes/`. L'API les donne dans les champs `*_variantes`, à utiliser en `srcset` côté front ; l'original reste dans le champ d'origine. Après une reprise ou un déploiement : `python manage.py generer_variantes`.
- **Actualités** : la liste n'envoie pas le texte complet (`contenu`), seulement la page de l'article.
- **Réponses publiques de l'API** : compressées (gzip) et gardées 5 minutes par les navigateurs, puis revalidées sans retéléchargement si rien n'a changé (ETag). Les réponses liées aux achats ne sont jamais mises en cache.

## Déploiement : étapes à chaque mise en production

```bash
pip install -r requirements.txt
python manage.py migrate                    # crée aussi la table de cache et les groupes de droits
python manage.py collectstatic --noinput
python manage.py generer_variantes          # versions WebP manquantes
python manage.py check --deploy
```

Tâche planifiée quotidienne : `python manage.py purger_donnees_personnelles`.

## Points d'accès de l'API

Tous en lecture publique, sauf les formulaires (POST) : signature de la charte, don, achat de musique, demande de partenariat, signalement, newsletter. Seuls les contenus publiés sont renvoyés.

| Fonctionnalité | Adresse | Filtres |
| --- | --- | --- |
| F1 Chiffres clés | `GET /api/chiffres/` | `rubrique` |
| F2 Témoignages vérifiés | `GET /api/temoignages/`, `/api/temoignages/<slug>/` | `province`, `rite`, `association`, `langue` |
| F3 Frise du plaidoyer | `GET /api/jalons/` | `statut` |
| F4 Charte | `GET /api/charte/signataires/` (validés), `POST` (signature) | `categorie`, `pays` |
| F5 Annuaire | `GET /api/associations/`, `/api/associations/<slug>/` | `province`, `domaine`, `rite`, `type_marqueur` |
| F5 Carte | `GET /api/associations/carte/` (GeoJSON) | mêmes filtres que l'annuaire |
| F8 Bibliothèque | `GET /api/documents/`, `/api/documents/<slug>/` | `categorie`, `annee`, `langue`, `themes__slug` |
| F9 Dons | `GET /api/dons/configuration/` (montants suggérés, limites, clé publique), `POST /api/dons/` (renvoie l'`url` de paiement Stripe) | |
| F10 Actualités | `GET /api/actualites/`, `/api/actualites/<slug>/` | `type`, `theme`, `association`, `a_venir=true` |
| F11 Boutique et artistes | `GET /api/boutique/artistes/`, `/api/boutique/oeuvres/` (et `/<slug>/`), `POST /api/boutique/achats/`, `GET /api/boutique/achats/<session_id>/` | `genre` ; œuvres : `artiste`, `genre`, `type` |
| Partenariats | `POST /api/partenariats/` | |
| F7 Signalements | `POST /api/signalements/` (renvoie une `reference`) | |
| Newsletter | `POST /api/newsletter/`, `POST /api/newsletter/confirmer/`, `POST /api/newsletter/desinscrire/` | |
| Listes des filtres | `GET /api/provinces/`, `/api/rites/`, `/api/domaines/`, `/api/themes/` | |

Règles appliquées côté serveur :

- un chiffre clé exige sa source et sa date ;
- les positions de la carte et des fiches sont arrondies à environ 1 km ; le contact d'une association n'est affiché qu'avec son accord, et une photo seulement avec l'autorisation des personnes photographiées ;
- un témoignage ne peut être publié sans validation communautaire datée, sans relecture de la traduction, ni, pour un contenu sacré, sans l'accord des détenteurs du rite ; une demande de retrait bloque la publication ; la référence du consentement et les noms des collecteurs et traducteurs ne sortent jamais de l'admin ;
- une signature de la charte arrive « en attente » et n'apparaît qu'après validation dans l'admin ; l'e-mail du signataire n'est jamais exposé ; 5 signatures par heure et par adresse IP au plus ;
- un lien de la frise vers un document ou une actualité non publiés est masqué ;
- une association ne peut être publiée sans sa province ;
- un don n'est confirmé que par le webhook Stripe, jamais par le retour du navigateur ; 20 dons par heure et par adresse IP au plus ;
- un chiffre clé porte son pictogramme (`illustration`), choisi dans l'admin parmi ceux du site.

## Reprise des contenus de l'ancien site

Le dossier `reprise/` contient les contenus repris de l'ancien site WordPress, déjà nettoyés et complétés avec les réponses de BOTF des 21 et 22 octobre 2026 : doublons retirés, liens et dates corrigés, textes traduits en français, version anglaise conservée. On y trouve 12 associations (avec provinces, positions et rites), 75 actualités (chaque revue de presse avec sa fiche : ce qui s'est passé, acteurs clés, pourquoi c'est important, implication pour le Gabon), 19 chiffres clés, 5 jalons et 7 documents.

```bash
python manage.py importer_reprise --medias     # importe tout et télécharge logos, images, photos et PDF
python manage.py importer_reprise --rapport reprise/A_VALIDER.md
```

- Tout est importé **non publié**. L'équipe BOTF relit, complète et publie depuis l'admin. L'admin refuse de publier un contenu tant qu'un champ obligatoire manque : fiche d'une revue de presse (résumé, acteurs, enjeu), province d'une association, etc.
- Les photos des associations sont importées visibles : l'accord de droit à l'image signé entre BOTF et chaque association les couvre.
- La commande peut être relancée : elle ne crée que ce qui manque et ne touche pas aux contenus déjà corrigés dans l'admin. L'option `--maj` réécrit les contenus (et les légendes et autorisations des photos) à partir des fichiers de reprise ; les contenus retirés des fichiers sont à supprimer dans l'admin.
- Les fichiers transmis directement par BOTF (versions allégées des rapports, par exemple) sont rangés dans `reprise/fichiers/`. Avec `--maj --medias`, le PDF d'un document est remplacé lorsque sa source change.
- `reprise/A_VALIDER.md` liste, contenu par contenu, ce que BOTF doit confirmer ou fournir.
- Les textes des associations sont en Markdown (titres `###`, listes, gras), à rendre côté front.

## Interface de gestion (/gestion)

L'équipe gère tout le site depuis `/gestion` sur le site public, une interface sur le modèle de WordPress : tableau de bord, pages, apparence, médiathèque, actualités, projets, boutique, contacts, dons, comptes de l'équipe. L'admin Django reste disponible en secours à `ADMIN_URL`.

- **API** : `/api/gestion/` (application `site_web`), réservée aux membres de l'équipe (`is_staff`) connectés avec le mot de passe et, quand `ADMIN_DOUBLE_AUTH` est actif, le code de l'application d'authentification. Mêmes protections que l'admin : blocage après 5 erreurs, jeton CSRF, session de 8 heures.
- **Une seule configuration** : colonnes, recherche, filtres, sections des formulaires, champs en lecture seule, tableaux liés, actions groupées et droits de chaque modèle sont lus dans les `ModelAdmin` existants (`site_web/gestion/registre.py`). Pour ajouter un modèle à l'interface : l'enregistrer dans l'admin, puis l'ajouter à `MENU` (ou `ENFANTS` pour un tableau lié).
- **Contenus des pages et apparence** : modèle `Contenu`, un document JSON par page avec la version publiée, le brouillon et les 30 dernières versions (`Revision`). La structure des pages et les textes d'origine sont décrits côté front (`frontend/app/contenus/registre/`) : l'API ne garde que ce que l'équipe a modifié. Lecture publique : `GET /api/contenus/<page>/` (`?apercu=1` renvoie le brouillon à l'équipe connectée).
- **Médiathèque** : modèle `Media` (JPG, PNG, WebP, PDF ; jamais de SVG), avec versions WebP allégées pour les images.
- **Comptes** : les administrateurs principaux créent les comptes, choisissent les rôles (groupes « Rédaction », « Trésorerie ») et activent la double authentification (QR code et codes de secours affichés une seule fois). Le premier compte se crée en ligne de commande : `python manage.py createsuperuser`, puis `python manage.py activer_double_auth <identifiant>`.
- **Nginx** : le site et l'API doivent être servis sous la même adresse. `/api/` et `/media/` vont à Django, le reste au serveur Node du front. Si le domaine du site diffère de celui reçu par Django, l'ajouter à `CSRF_TRUSTED_ORIGINS`.

## Tests

```bash
python -m pytest
```

## Partenariats, signalements et newsletter

- **Demande de partenariat** (`organisation`, `type_partenariat`, `pays`, `nom`, `email`, `projet`, `langue`) : enregistrée dans l'admin (« Contacts > Demandes de partenariat »), où l'équipe suit son statut, et annoncée par e-mail à `CONTACT_EMAIL`, avec l'adresse de l'organisation en « Répondre à ». 5 demandes par heure et par adresse IP au plus.
- **Signalement d'une exploitation illégale** (F7 : `type`, `lieu`, `description`, `anonyme`, `email`) : jamais enregistré en base. Il part par e-mail à `SIGNALEMENT_EMAIL` avec une référence (`SIG-2026-…`) renvoyée au visiteur. Anonyme, l'e-mail saisi est ignoré ; aucune donnée de connexion n'est transmise. Si l'e-mail ne part pas, l'API répond 503 pour que rien ne se perde en silence. En production, `SIGNALEMENT_EMAIL` est obligatoire. 5 signalements par heure et par adresse IP au plus.
- **Newsletter**, en deux temps : `POST /api/newsletter/` (`email`, `langue`) envoie un lien de confirmation vers `FRONTEND_URL` + `NEWSLETTER_URL` (par défaut `/{langue}/newsletter?confirmer=…`) ; la page du front le transmet à `POST /api/newsletter/confirmer/` (`jeton`). Le même e-mail contient le lien de désinscription (`?desinscrire=…`), qui demande un clic avant `POST /api/newsletter/desinscrire/` : un logiciel qui ouvre les liens des e-mails ne désinscrit personne. La désinscription efface l'adresse. La réponse à l'inscription est la même que l'adresse soit déjà inscrite ou non. Dans l'admin, l'action « Exporter les adresses confirmées (CSV) » prépare la liste d'envoi.
- Le groupe « Rédaction » suit les demandes de partenariat et gère les abonnés.

## Langue des réponses

Le front envoie l'en-tête `Accept-Language: fr`, `en` ou `es` ; les champs traduits sont renvoyés dans cette langue, ou en français s'ils ne sont pas encore traduits.

## Dons (Stripe)

Le front envoie `frequence` (`ponctuel` ou `mensuel`), `montant` en euros (5 € à 10 000 €), `nom`, `email`, `anonyme`, `newsletter` et éventuellement `langue`. À défaut, c'est la langue de l'en-tête `Accept-Language` qui s'applique. L'API répond avec l'`url` de la page de paiement Stripe, vers laquelle le front redirige le donateur.

Après le paiement, Stripe ramène le donateur sur `FRONTEND_URL` + `DON_URL_MERCI` (par défaut `/{langue}/don/merci?session_id=…`). S'il abandonne, il revient sur `DON_URL_ANNULATION` (par défaut `/{langue}/don`).

Un don naît « en attente ». Le webhook `POST /api/stripe/webhook/` le passe ensuite à l'un de ces statuts :

- « payé » pour un don ponctuel ;
- « mensuel actif » pour un don mensuel ;
- « abandonné » si la session expire ;
- « résilié » quand l'abonnement prend fin.

Chaque somme réellement encaissée est enregistrée comme un **versement** : un seul pour un don ponctuel, un par mois pour un don mensuel. L'admin affiche le total versé par don. Les montants suggérés se modifient dans l'admin (« Montants suggérés »).

Le donateur gère ou résilie son don mensuel sur le portail client Stripe, dont le lien de connexion va dans `STRIPE_PORTAIL_URL` (Paramètres > Billing > Portail client). Les reçus envoyés par e-mail s'activent dans Paramètres > E-mails clients.

Les sessions de don désactivent Managed Payments (Stripe vendeur), qui est activé par défaut sur le compte et ne s'applique pas aux dons.

## Boutique musicale (Stripe)

On vend des albums complets, pas de titres isolés. Seul « Ibogaïne Roots » est un titre unique. Les recettes reviennent entièrement aux artistes.

- Le front envoie `oeuvre` (slug), `email`, `nom`, `newsletter`, `langue` et `renonce_retractation`. Cette case est obligatoire : le téléchargement étant immédiat, l'acheteur renonce à son droit de rétractation. Le prix est toujours celui de l'œuvre en base. L'API répond avec l'`url` de paiement Stripe.
- Retour après paiement : `FRONTEND_URL` + `BOUTIQUE_URL_MERCI` (par défaut `/{langue}/boutique/merci?session_id=…`). La page interroge `GET /api/boutique/achats/<session_id>/`, qui donne le `telechargement_url` une fois le paiement confirmé par Stripe.
- Le même lien part par e-mail. Il est valable 7 jours et permet 5 téléchargements. Il est construit à partir de `API_URL`. Un remboursement coupe l'accès, une contestation de paiement auprès de la banque aussi (statut « Paiement contesté ») : l'accès revient si BOTF gagne le litige, l'achat passe en « Remboursé » sinon. Dans l'admin, l'action « Renvoyer un nouveau lien » crée un nouveau lien pour 7 jours ; l'ancien ne fonctionne plus.
- En production, le lien de téléchargement redirige vers une adresse signée du bucket privé, valable 5 minutes : le fichier part de Google Cloud Storage sans occuper le serveur. 30 téléchargements par heure et par adresse IP au plus. Le compte de service attaché à la VM signe ces adresses par l'API IAM : lui donner le rôle « Créateur de jetons du compte de service » sur lui-même (`GS_IAM_SIGN_BLOB=False` seulement avec un fichier de clé).
- Les fichiers vendus sont rangés dans le stockage `prive` : le dossier `prive/` en local, le bucket `GS_BUCKET_PRIVE` en production. Ils ne sont jamais servis comme médias publics.
- Le lien GStore Media (paiement en FCFA depuis le Gabon) s'affiche quand il est renseigné.
- Une œuvre ne se publie qu'avec son prix, sa pochette et le fichier vendu. `en_vente` reste faux tant que l'un d'eux manque.
- Fichiers audio : un dossier avec une entrée par œuvre, nommée d'après son identifiant (`azi-pegna.zip`, `mikongo/`, `ibogaine-roots.mp3`…), les morceaux numérotés en tête du nom (`01 Mazimba.mp3`). Puis :

  ```bash
  python manage.py importer_musique ~/musique            # œuvres sans fichier vendu
  python manage.py importer_musique ~/musique --maj      # remplace aussi les fichiers déjà déposés
  ```

  La commande réécrit les infos des MP3 (titre, nom de scène, album, numéro, pochette réduite ; ni nom civil ni commentaire du studio), vend l'album en ZIP « 01 - Titre.mp3 », remplit la liste des morceaux et leurs durées, et coupe un extrait de 30 s du premier morceau quand il n'y en a pas (`--nouvel-extrait` pour le refaire, `--debut-extrait 60` pour le prendre plus loin). En production, elle écrit directement dans le bucket privé. ffmpeg est fourni par `imageio-ffmpeg` ; celui du système est utilisé s'il est installé. Les fichiers audio ne vont jamais dans git.
- Reversements tous les deux mois : dans l'admin « Achats », filtrer par bimestre, tout sélectionner, puis lancer l'action « Relevé des ventes par artiste (CSV) ». Les montants sont ceux payés par les acheteurs, avant frais Stripe.

## Stripe en local

Utiliser les clés de test (`sk_test_…`, `pk_test_…`) et relayer les webhooks avec la CLI Stripe :

```bash
stripe listen --forward-to localhost:8000/api/stripe/webhook/
```

Ce webhook unique sert aux dons et à la boutique (`core/webhook_stripe.py`).

Événements à cocher pour le webhook de production (Stripe > Développeurs > Webhooks) : `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`, `invoice.paid`, `customer.subscription.deleted`, `charge.refunded`, `charge.dispute.created`, `charge.dispute.closed`.

Le secret `whsec_…` affiché va dans `STRIPE_WEBHOOK_SECRET`.
