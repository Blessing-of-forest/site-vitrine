import { useEffect, useRef } from "react";
import { Link, useRevalidator } from "react-router";

import type { Route } from "./+types/boutique-merci";
import { api, ApiError } from "~/lib/api.server";
import { date } from "~/lib/format";
import { useLang } from "~/lib/i18n";
import { lien } from "~/lib/navigation";
import type { Lang, SuiviAchat } from "~/lib/types";

export const meta: Route.MetaFunction = () => [{ title: "Merci pour votre achat · Boutique BOTF" }, { name: "robots", content: "noindex" }];

// Retour de Stripe après un achat : l'API donne le lien de téléchargement dès que le webhook
// a confirmé le paiement. Jusque-là, la page réinterroge l'API toutes les 3 secondes.
export async function loader({ request, params }: Route.LoaderArgs) {
  const session = new URL(request.url).searchParams.get("session_id");
  if (!session) return { achat: null };
  try {
    return { achat: await api<SuiviAchat>(request, params.lang as Lang, `boutique/achats/${encodeURIComponent(session)}/`) };
  } catch (erreur) {
    if (erreur instanceof ApiError && erreur.status === 404) return { achat: null };
    throw erreur;
  }
}

export function headers() {
  return { "Cache-Control": "no-store" };
}

const ESSAIS_MAX = 40;

export default function BoutiqueMerci({ loaderData: { achat } }: Route.ComponentProps) {
  const lang = useLang();
  const { revalidate } = useRevalidator();
  const essais = useRef(0);
  const attente = achat?.statut === "en_attente";
  useEffect(() => {
    if (!attente || essais.current >= ESSAIS_MAX) return;
    const minuteur = setTimeout(() => {
      essais.current += 1;
      revalidate();
    }, 3000);
    return () => clearTimeout(minuteur);
  }, [attente, achat, revalidate]);

  return (
    <section className="sec sec--vert" style={{ minHeight: "60vh" }}>
      <div className="pile" style={{ maxWidth: 860, margin: "0 auto", gap: 22 }}>
        <p className="kicker">Boutique</p>
        {!achat && (
          <>
            <h1 className="h1 h1--page">Achat introuvable</h1>
            <p className="lead">Ce lien ne correspond à aucun achat. Si vous avez payé, le lien de téléchargement vous a été envoyé par e-mail.</p>
          </>
        )}
        {achat && achat.telechargement_url && (
          <>
            <h1 className="h1 h1--page">Merci, votre musique est prête.</h1>
            <p className="lead">
              {achat.oeuvre.titre}. Le même lien vous a été envoyé par e-mail
              {achat.expire_le && `. Il reste valable jusqu'au ${date(achat.expire_le, lang, "long")}`}
              {achat.telechargements_restants !== null && `, pour ${achat.telechargements_restants} téléchargement${achat.telechargements_restants > 1 ? "s" : ""}`}.
            </p>
            <a className="btn btn--orange btn--lg" style={{ alignSelf: "flex-start" }} href={achat.telechargement_url}>
              Télécharger
            </a>
          </>
        )}
        {achat && !achat.telechargement_url && attente && (
          <>
            <h1 className="h1 h1--page">Paiement en cours de confirmation…</h1>
            <p className="lead" role="status">
              {essais.current < ESSAIS_MAX
                ? "Stripe nous confirme votre paiement. Le lien de téléchargement apparaîtra ici dans quelques secondes, et vous sera aussi envoyé par e-mail."
                : "La confirmation prend plus de temps que prévu. Le lien de téléchargement vous sera envoyé par e-mail dès réception."}
            </p>
          </>
        )}
        {achat && !achat.telechargement_url && !attente && (
          <>
            <h1 className="h1 h1--page">{achat.statut === "abandonne" ? "Paiement non abouti" : "Téléchargement indisponible"}</h1>
            <p className="lead">
              {achat.statut === "abandonne"
                ? "Aucun montant n'a été prélevé. Vous pouvez reprendre l'achat depuis la boutique."
                : "Ce lien a expiré ou n'est plus actif. Écrivez-nous pour en recevoir un nouveau."}
            </p>
          </>
        )}
        <Link className="btn btn--contour-clair" style={{ alignSelf: "flex-start" }} to={lien(lang, "boutique")}>
          Retour à la boutique
        </Link>
      </div>
    </section>
  );
}
