import { type RouteConfig, index, layout, prefix, route } from "@react-router/dev/routes";

// Toutes les pages existent en /fr, /en et /es. Les adresses /{langue}/don/merci et
// /{langue}/boutique/merci sont celles où Stripe renvoie après paiement (réglages du backend).
export default [
  index("routes/langue.tsx"),
  route(":lang", "routes/gabarit.tsx", [
    index("routes/accueil.tsx"),
    route("iboga", "routes/iboga.tsx"),
    route("iboga/plante", "routes/plante.tsx"),
    route("iboga/savoirs", "routes/savoirs.tsx"),
    route("plaidoyer", "routes/plaidoyer.tsx"),
    route("plaidoyer/vision", "routes/vision.tsx"),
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
    route("faq", "routes/faq.tsx"),
    route("newsletter", "routes/newsletter.tsx"),
    route("*", "routes/introuvable.tsx"),
  ]),
  route("*", "routes/introuvable.tsx", { id: "introuvable-racine" }),
] satisfies RouteConfig;
