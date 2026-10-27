import { redirect } from "react-router";

import type { Route } from "./+types/langue";
import { langueDepuisEntete } from "~/lib/i18n";

// « / » renvoie vers la langue du navigateur (fr, en ou es ; français sinon).
export function loader({ request }: Route.LoaderArgs) {
  return redirect(`/${langueDepuisEntete(request.headers.get("accept-language"))}`);
}
