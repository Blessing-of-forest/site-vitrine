# Frontend Blessings of the Forest

Site public de blessingsoftheforest.org, d'après le prototype de design (`BOTF Prototype (standalone) (1).html`). Les contenus viennent de l'API Django du dossier `backend/`.

## Stack

- React Router 8 en rendu serveur (mode « framework »), TypeScript, Vite
- CSS sans framework : `app/app.css` reprend les couleurs, typographies et composants de la planche de style du prototype
- Polices du prototype servies par le site (`public/fonts`), illustrations des chiffres clés dans `public/illustrations`

## Démarrer en local

Prérequis : Node 22 ou plus, l'API Django lancée sur http://localhost:8000 (voir `backend/README.md`).

```bash
cp .env.example .env
npm install
npm run dev          # http://localhost:5173
```

| Commande | Rôle |
| --- | --- |
| `npm run dev` | Serveur de développement |
| `npm run typecheck` | Vérification des types (routes comprises) |
| `npm run build` puis `npm start` | Build et serveur de production (port 3000 par défaut, `PORT` pour le changer) |

## Données en temps réel

- Chaque page lit l'API au moment de la requête, côté serveur (loaders) : un contenu publié dans l'admin apparaît au chargement suivant, sans rebuild.
- Un onglet resté ouvert recharge ses données quand on y revient (au plus une fois par minute).
- La langue de l'adresse (`/fr`, `/en`, `/es`) est transmise à l'API par `Accept-Language` : les contenus traduits arrivent dans cette langue, en français sinon.
- Si une partie secondaire de la page ne répond pas (chiffres, carte…), la page s'affiche sans elle. Si le contenu principal manque, la page affiche « Page introuvable » (404) ou « Contenu momentanément indisponible » (503).

## Formulaires

| Formulaire | Envoi |
| --- | --- |
| Signature de la charte | `POST /api/charte/signataires/` (en attente jusqu'à validation dans l'admin) |
| Don | `POST /api/dons/`, puis redirection vers la page de paiement Stripe |
| Achat d'un album | `POST /api/boutique/achats/`, puis Stripe ; `/{langue}/boutique/merci` attend la confirmation et affiche le lien de téléchargement |
| Demande de partenariat | `POST /api/partenariats/` (suivie dans l'admin, l'équipe est prévenue par e-mail) |
| Signalement | `POST /api/signalements/` (transmis par e-mail, jamais enregistré ; référence affichée au visiteur) |
| Newsletter | `POST /api/newsletter/` depuis le panneau « Agir » ; `/{langue}/newsletter` reçoit les liens de confirmation et de désinscription envoyés par e-mail |

Les envois passent par le serveur du front (actions React Router), qui relaie l'en-tête `X-Forwarded-For` reçu de Nginx : Django applique ainsi ses limites anti-abus à l'adresse IP de chaque visiteur.

## Production

- `API_URL` : adresse interne de Django (ex. `http://127.0.0.1:8000`). Le serveur Node doit appeler Django directement, sans repasser par Nginx, sinon Django verrait l'adresse du serveur au lieu de celle du visiteur.
- `API_PUBLIC_URL` : à renseigner si elle diffère de `API_URL` ; les liens de médias renvoyés par l'API sont réécrits vers cette adresse.
- Côté backend, `FRONTEND_URL` doit pointer vers ce site (retours Stripe) et `NUM_PROXIES=1`.
- Sous-titres des vidéos de témoignages : si les médias sont sur Google Cloud Storage, autoriser l'origine du site dans la configuration CORS du bucket.

## Arborescence

```
app/
  root.tsx            document HTML, polices, page d'erreur générale
  routes.ts           toutes les adresses, préfixées par la langue
  routes/gabarit.tsx  en-tête, pied de page, panneau « Agir », animations
  routes/*.tsx        une page par fichier (loader + affichage)
  components/         carte du Gabon, chiffres clés, lecteurs audio et vidéo, Markdown
  lib/api.server.ts   accès à l'API (serveur uniquement)
  lib/types.ts        formes des réponses de l'API
  lib/contenus.ts     valeurs d'origine reprises par le registre des contenus (équipe, histoire…)
  contenus/           contenus personnalisables : registre des pages, fusion avec les modifications, rendu
  gestion/            interface de gestion (/gestion) : appels à l'API, formulaires, médiathèque, éditeur
  routes/gestion/     écrans de l'interface de gestion
```

## Interface de gestion et contenus personnalisables

- **`/gestion`** : interface de l'équipe (tableau de bord, pages, apparence, médiathèque, tous les contenus de l'API, comptes). Elle appelle `/api/gestion/` depuis le navigateur, sous la même adresse que le site : en développement, Vite relaie `/api` et `/media` vers `API_URL` ; en production, Nginx s'en charge.
- **Registre** (`app/contenus/registre/`) : pour chaque page, ses sections (masquables, déplaçables sauf les sections « fixes ») et leurs champs (texte, Markdown, image, lien, liste…), avec les textes actuels du site comme valeurs par défaut. Une page lit sa personnalisation avec `chargerContenu` dans son loader, puis `useContenu` ; l'apparence (logo, couleurs, polices, menus, pied de page) est lue par le gabarit.
- **Langues** : un texte non traduit reprend la traduction d'origine s'il y en a une, sinon le texte français. Dans une liste, la structure est en français et chaque langue traduit les éléments.
- **Aperçu** : `?apercu=1` sur une page publique affiche le brouillon à un membre de l'équipe connecté (le cookie de session est transmis à l'API).
- **Ajouter un champ ou une section** : le déclarer dans le registre avec sa valeur par défaut, puis l'afficher dans la page. Rien à migrer côté back.

## Reste à faire

- Traduire en anglais et en espagnol les textes éditoriaux fixes des pages ; l'en-tête, le pied de page et le panneau « Agir » le sont déjà, et les contenus de l'API arrivent traduits.
- Photos autorisées (accueil, récit, équipe) : les cadres réservés du prototype restent en place tant qu'elles manquent. La vidéo de l'accueil affiche la vignette YouTube jusqu'au clic.
- Textes marqués « à valider » ou « à compléter » avec BOTF : rôle des Nzimbets, mentions légales.

## Blocs interactifs fournis par BOTF

- `public/blocs/` : carte de répartition, types d'iboga selon les traditionnistes et frise « De la plante à la molécule », servis tels quels et affichés dans une iframe du même site (`app/components/BlocHtml.tsx`). Leurs styles restent isolés et leur hauteur s'ajuste automatiquement. Dans la gestion, chaque chapitre des onglets de « L'iboga » a un champ « Bloc interactif ».
- Sous-pages du Plaidoyer : `plaidoyer/depuis-2012` (suivi, visible dès que les recommandations sont publiées), `plaidoyer/questions-ouvertes` (forum), `plaidoyer/annuaire`, `plaidoyer/centres-engages`. `espace-membre` reçoit les liens des e-mails (`?confirmer=`, `?reinitialiser=`). Textes d'interface FR, EN, ES dans `app/lib/textes-membres.ts`, contenus dans `app/contenus/registre/plaidoyer-pages.ts`.
- `app/components/tendances-iboga/` : étude « Tendances de recherche » livrée par l'équipe Data (module, styles et données à ne pas modifier). Pour une mise à jour, remplacer `tendances-data.json` (et le module s'il est livré). Affichée dans l'onglet « De l'iboga à l'ibogaïne » et sur `plaidoyer/tendances`, au menu et indexée en français seulement, tant que la traduction n'est pas validée (`langues` dans `lib/navigation.ts`).
