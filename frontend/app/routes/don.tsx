import { redirect } from "react-router";

import type { Route } from "./+types/don";

// /{langue}/don est l'adresse de retour de Stripe quand le donateur abandonne le paiement
// (DON_URL_ANNULATION côté backend) : on le ramène sur le formulaire avec un message.
export function loader({ request, params }: Route.LoaderArgs) {
  const depuisStripe = /stripe\.com/.test(request.headers.get("referer") ?? "");
  return redirect(`/${params.lang}/agir${depuisStripe ? "?annule=1" : ""}`);
}
