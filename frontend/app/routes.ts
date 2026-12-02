import { type RouteConfig, index, layout, prefix, route } from "@react-router/dev/routes";

// Toutes les pages existent en /fr, /en et /es. Les adresses /{langue}/don/merci et
// /{langue}/boutique/merci sont celles où Stripe renvoie après paiement (réglages du backend).
export default [
  index("routes/langue.tsx"),
  // Interface de gestion du site (équipe BOTF) : données lues dans le navigateur, depuis l'API de gestion.
  route("gestion", "routes/gestion/gabarit.tsx", [
    index("routes/gestion/tableau.tsx"),
    route("pages", "routes/gestion/pages.tsx"),
    route("pages/:cle", "routes/gestion/page.tsx"),
    route("apparence", "routes/gestion/apparence.tsx"),
    route("medias", "routes/gestion/medias.tsx"),
    route("m/:modele", "routes/gestion/liste.tsx"),
    route("m/:modele/:id", "routes/gestion/fiche.tsx", { id: "gestion-fiche" }),
    route("comptes", "routes/gestion/comptes.tsx"),
    route("compte", "routes/gestion/compte.tsx"),
  ]),
  // Ancienne adresse de l'étude (fichier autonome), remplacée par la page « Tendances de recherche ».
  route("assets/etude/iboga-tendances.html", "routes/redirection-etude.tsx"),
  route(":lang", "routes/gabarit.tsx", [
    index("routes/accueil.tsx"),
    route("iboga", "routes/iboga.tsx"),
    route("iboga/foret", "routes/onglet.tsx", { id: "onglet-foret" }),
    route("iboga/peuples", "routes/onglet.tsx", { id: "onglet-peuples" }),
    route("iboga/ibogaine", "routes/onglet.tsx", { id: "onglet-ibogaine" }),
    route("iboga/commerce", "routes/onglet.tsx", { id: "onglet-commerce" }),
    route("iboga/protection", "routes/onglet.tsx", { id: "onglet-protection" }),
    route("iboga/rites", "routes/rites.tsx"),
    // Anciens onglets retirés en novembre 2026 : redirection permanente vers l'onglet qui reprend leur sujet.
    route("iboga/plante", "routes/redirection.tsx", { id: "redirection-plante" }),
    route("iboga/savoirs", "routes/redirection.tsx", { id: "redirection-savoirs" }),
    route("plaidoyer", "routes/plaidoyer.tsx"),
    route("plaidoyer/vision", "routes/vision.tsx"),
    route("plaidoyer/brevets", "routes/carte-brevets.tsx"),
    route("plaidoyer/tendances", "routes/redirection.tsx", { id: "redirection-tendances" }),
    route("plaidoyer/depuis-2012", "routes/suivi.tsx"),
    route("plaidoyer/questions-ouvertes", "routes/questions-ouvertes.tsx"),
    route("plaidoyer/annuaire", "routes/annuaire.tsx"),
    route("plaidoyer/centres-engages", "routes/centres-engages.tsx"),
    // Les e-mails de l'espace membre renvoient ici (réglage MEMBRES_URL du back).
    route("espace-membre", "routes/espace-membre.tsx"),
    route("projets", "routes/projets.tsx"),
    route("projets/:slug", "routes/association.tsx"),
    route("temoignages", "routes/temoignages.tsx"),
    route("temoignages/:slug", "routes/temoignage.tsx"),
    route("actualites", "routes/actualites.tsx"),
    route("actualites/:slug", "routes/actualite.tsx"),
    route("agir", "routes/agir.tsx"),
    ...prefix("don", [index("routes/don.tsx"), route("merci", "routes/don-merci.tsx")]),
    ...prefix("boutique", [
      index("routes/boutique.tsx"),
      route("musique", "routes/boutique-musique.tsx"),
      route("artisanat", "routes/boutique-artisanat.tsx"),
      route("goodies", "routes/boutique-goodies.tsx"),
      route("merci", "routes/boutique-merci.tsx"),
      route(":slug", "routes/oeuvre.tsx"),
    ]),
    route("a-propos", "routes/a-propos.tsx"),
    route("ressources", "routes/ressources.tsx"),
    route("faq", "routes/faq.tsx"),
    route("newsletter", "routes/newsletter.tsx"),
    route("*", "routes/introuvable.tsx"),
  ]),
  route("*", "routes/introuvable.tsx", { id: "introuvable-racine" }),
] satisfies RouteConfig;
