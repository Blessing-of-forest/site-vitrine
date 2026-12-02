// Adresses retirées : redirection permanente (301) vers la page qui reprend leur contenu.

import { redirect } from "react-router";

import type { Route } from "./+types/redirection";

const REDIRECTIONS: Record<string, string> = {
  "iboga/plante": "iboga/foret",
  "iboga/savoirs": "iboga/protection",
  // Étude des tendances : intégrée à l'onglet « De l'iboga à l'ibogaïne » (BOTF, 02/12/2026).
  "plaidoyer/tendances": "iboga/ibogaine#etude",
};

export function loader({ request, params }: Route.LoaderArgs) {
  const { pathname, search } = new URL(request.url);
  // « .data » : requête de données lors d'une navigation côté navigateur.
  const chemin = pathname.replace(/\.data$/, "").split("/").slice(2).join("/").replace(/\/$/, "");
  const cible = REDIRECTIONS[chemin];
  if (!cible) throw new Response("Introuvable", { status: 404 });
  const [page, ancre] = cible.split("#");
  return redirect(`/${params.lang}/${page}${search}${ancre ? `#${ancre}` : ""}`, 301);
}
