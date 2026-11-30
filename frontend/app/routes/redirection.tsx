// Adresses retirées : redirection permanente (301) vers la page qui reprend leur contenu.

import { redirect } from "react-router";

import type { Route } from "./+types/redirection";

const REDIRECTIONS: Record<string, string> = {
  "iboga/plante": "iboga/foret",
  "iboga/savoirs": "iboga/protection",
};

export function loader({ request, params }: Route.LoaderArgs) {
  const { pathname, search } = new URL(request.url);
  // « .data » : requête de données lors d'une navigation côté navigateur.
  const chemin = pathname.replace(/\.data$/, "").split("/").slice(2).join("/").replace(/\/$/, "");
  const cible = REDIRECTIONS[chemin];
  if (!cible) throw new Response("Introuvable", { status: 404 });
  return redirect(`/${params.lang}/${cible}${search}`, 301);
}
