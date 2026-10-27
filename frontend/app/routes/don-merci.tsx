import { Link } from "react-router";

import type { Route } from "./+types/don-merci";
import { useLang } from "~/lib/i18n";
import { lien } from "~/lib/navigation";

export const meta: Route.MetaFunction = () => [{ title: "Merci pour votre don · Blessings of the Forest" }, { name: "robots", content: "noindex" }];

// Page de retour de Stripe après un don. La confirmation définitive vient du webhook Stripe,
// jamais de ce retour : la page remercie sans affirmer que le paiement est encaissé.
export default function DonMerci() {
  const lang = useLang();
  return (
    <section className="sec sec--vert" style={{ minHeight: "60vh" }}>
      <div className="pile" style={{ maxWidth: 860, margin: "0 auto", gap: 22 }}>
        <p className="kicker">Don</p>
        <h1 className="h1 h1--page">Merci pour votre soutien.</h1>
        <p className="lead">
          Votre paiement est en cours de confirmation par Stripe. Vous recevrez un reçu par e-mail. Pour un don mensuel, le reçu de chaque versement suivra chaque mois.
        </p>
        <div className="rangee">
          <Link className="btn btn--orange" to={lien(lang, "plaidoyer")}>
            Suivre le plaidoyer
          </Link>
          <Link className="btn btn--contour-clair" to={lien(lang, "plaidoyer/vision#charte")}>
            Faire signer la charte à votre organisation
          </Link>
        </div>
      </div>
    </section>
  );
}
