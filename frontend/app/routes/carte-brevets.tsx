// Page de test interne : accessible à l'équipe connectée à /gestion, hors menus et non indexée.
// Après le feu vert du juriste : ouvrir la route, passer apercuInterne à false et ajouter les liens.

import { redirect } from "react-router";

import type { Route } from "./+types/carte-brevets";
import { CarteBrevets } from "~/components/carte-brevets/CarteBrevets";
import { sessionGestionValide } from "~/lib/api.server";

const CHEMIN = "/fr/interne/carte-brevets";
const ENTETES = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow" };

export const meta: Route.MetaFunction = () => [
  { title: "Aperçu non public · Dépôts de brevets mentionnant l'iboga" },
  { name: "robots", content: "noindex, nofollow" },
];

export const headers: Route.HeadersFunction = () => ENTETES;

export async function loader({ request, params }: Route.LoaderArgs) {
  if (!(await sessionGestionValide(request))) {
    throw redirect(`/gestion?suite=${encodeURIComponent(CHEMIN)}`, { headers: ENTETES });
  }
  // Le module et ses textes juridiques n'existent qu'en français pour l'instant.
  if (params.lang !== "fr") throw redirect(CHEMIN, { headers: ENTETES });
  return null;
}

export default function PageCarteBrevets() {
  return <CarteBrevets />;
}
