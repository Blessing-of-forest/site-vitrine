import { Form, Link, useNavigation } from "react-router";

import type { Route } from "./+types/newsletter";
import { api, ApiError, erreursChamps } from "~/lib/api.server";
import { FormulaireNewsletter } from "~/components/Newsletter";
import { useLang } from "~/lib/i18n";
import { lien } from "~/lib/navigation";
import type { Lang } from "~/lib/types";

export const meta: Route.MetaFunction = () => [{ title: "Newsletter · Blessings of the Forest" }, { name: "robots", content: "noindex" }];

// Page d'arrivée des liens envoyés par e-mail (NEWSLETTER_URL côté backend) :
// ?confirmer=<jeton> valide l'inscription dès l'ouverture ; ?desinscrire=<jeton> demande un clic,
// pour qu'un logiciel qui ouvre les liens des e-mails ne désinscrive personne.
export async function loader({ request, params }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const confirmer = url.searchParams.get("confirmer");
  const desinscrire = url.searchParams.get("desinscrire");
  if (confirmer) {
    try {
      await api(request, params.lang as Lang, "newsletter/confirmer/", { method: "POST", body: { jeton: confirmer } });
      return { etape: "confirmee" as const, jeton: null };
    } catch (erreur) {
      return { etape: erreur instanceof ApiError && erreur.status !== 503 ? ("lien-perime" as const) : ("indisponible" as const), jeton: null };
    }
  }
  if (desinscrire) return { etape: "desinscription" as const, jeton: desinscrire };
  return { etape: "inscription" as const, jeton: null };
}

export async function action({ request, params }: Route.ActionArgs) {
  const lang = params.lang as Lang;
  const f = await request.formData();
  try {
    if (f.get("intention") === "desinscrire") {
      await api(request, lang, "newsletter/desinscrire/", { method: "POST", body: { jeton: f.get("jeton") } });
      return { intention: "desinscrire" as const, ok: true, erreurs: {} as Record<string, string> };
    }
    await api(request, lang, "newsletter/", { method: "POST", body: { email: String(f.get("email") ?? "").trim(), langue: lang } });
    return { intention: "inscrire" as const, ok: true, erreurs: {} as Record<string, string> };
  } catch (erreur) {
    return { intention: f.get("intention") === "desinscrire" ? ("desinscrire" as const) : ("inscrire" as const), ok: false, erreurs: erreursChamps(erreur) };
  }
}

export default function Newsletter({ loaderData: d, actionData }: Route.ComponentProps) {
  const lang = useLang();
  const envoi = useNavigation().state === "submitting";
  const desinscrit = actionData?.intention === "desinscrire" && actionData.ok;
  const titres = {
    confirmee: "Inscription confirmée. Merci !",
    "lien-perime": "Ce lien n'est plus valable.",
    indisponible: "Confirmation momentanément impossible.",
    desinscription: desinscrit ? "Vous êtes désinscrit." : "Se désinscrire de la newsletter",
    inscription: "La newsletter de BOTF",
  };
  return (
    <section className="sec sec--vert" style={{ minHeight: "60vh" }}>
      <div className="pile" style={{ maxWidth: 860, margin: "0 auto", gap: 22 }}>
        <p className="kicker">Newsletter</p>
        <h1 className="h1 h1--page">{titres[d.etape]}</h1>
        {d.etape === "confirmee" && <p className="lead">Vous recevrez les prochaines avancées du plaidoyer. Chaque lettre contient un lien pour vous désinscrire.</p>}
        {d.etape === "lien-perime" && <p className="lead">L'inscription a peut-être expiré ou été annulée. Vous pouvez vous inscrire à nouveau ci-dessous.</p>}
        {d.etape === "indisponible" && <p className="lead">Merci de rouvrir le lien reçu par e-mail dans quelques instants.</p>}
        {d.etape === "desinscription" &&
          (desinscrit ? (
            <p className="lead">Votre adresse a été effacée de la liste. Vous ne recevrez plus la newsletter.</p>
          ) : (
            <Form method="post" className="pile" style={{ gap: 14, alignItems: "flex-start" }}>
              <input type="hidden" name="intention" value="desinscrire" />
              <input type="hidden" name="jeton" value={d.jeton ?? ""} />
              <p className="lead">Votre adresse sera effacée de la liste des abonnés.</p>
              {actionData?.erreurs.detail && <p className="erreur-bloc">{actionData.erreurs.detail}</p>}
              <button type="submit" className="btn btn--orange btn--lg" disabled={envoi}>
                Confirmer la désinscription
              </button>
            </Form>
          ))}
        {(d.etape === "inscription" || d.etape === "lien-perime") && (
          <div className="sur-clair" style={{ background: "var(--papier-2)", color: "var(--encre)", borderRadius: 10, padding: 18, maxWidth: 560 }}>
            <FormulaireNewsletter resultat={actionData?.intention === "inscrire" ? actionData : undefined} envoi={envoi} />
          </div>
        )}
        <Link className="btn btn--contour-clair" style={{ alignSelf: "flex-start" }} to={lien(lang)}>
          Retour à l'accueil
        </Link>
      </div>
    </section>
  );
}
