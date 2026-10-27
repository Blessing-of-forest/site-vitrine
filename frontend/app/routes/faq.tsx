import { Link } from "react-router";

import type { Route } from "./+types/faq";
import { useAgir } from "~/components/Chrome";
import { useLang } from "~/lib/i18n";
import { lien } from "~/lib/navigation";

export const meta: Route.MetaFunction = () => [
  { title: "Questions fréquentes · Blessings of the Forest" },
  { name: "description", content: "BOTF ne vend pas d'iboga et ne fournit aucune information sur la consommation, le dosage ou l'achat." },
];

export default function Faq() {
  const lang = useLang();
  const { ouvrir } = useAgir();
  return (
    <section className="sec--papier" style={{ padding: "clamp(48px,7vw,104px) var(--gouttiere)" }}>
      <div className="pile" style={{ maxWidth: 860, margin: "0 auto", gap: 28 }}>
        <h1 className="h1 h1--page">Questions fréquentes</h1>
        <div className="message-ok" style={{ padding: "clamp(22px,3vw,36px)", gap: 12 }}>
          <span className="mono" style={{ fontSize: 12, letterSpacing: ".14em", color: "var(--orange)" }}>
            À LIRE EN PREMIER
          </span>
          <h2 className="serif" style={{ fontSize: "clamp(30px,3vw,42px)", fontWeight: 400, lineHeight: 1.1 }}>
            Nous ne vendons pas d'iboga.
          </h2>
          <p style={{ fontSize: 17, lineHeight: 1.6, color: "var(--clair-2)" }}>
            BOTF ne vend ni racine, ni écorce, ni extrait, ni ibogaïne. BOTF ne fournit aucune information sur la consommation, le dosage ou l'achat, et ne recommande aucun prestataire.
          </p>
        </div>
        <div className="pile" style={{ borderTop: "1px solid var(--encre)" }}>
          <details className="question">
            <summary>Que propose la boutique ?</summary>
            <p>
              Des albums d'artistes gabonais partenaires, traditionnels et contemporains, et des goodies. Aucun produit à base d'iboga.{" "}
              <Link to={lien(lang, "boutique")} style={{ color: "var(--encre)" }}>
                Voir la boutique
              </Link>
            </p>
          </details>
          <details className="question">
            <summary>Quelle différence entre iboga et ibogaïne ?</summary>
            <p>
              L'iboga est la plante et le patrimoine. L'ibogaïne est une molécule extraite de sa racine.{" "}
              <Link to={lien(lang, "iboga#ch6")} style={{ color: "var(--encre)" }}>
                En savoir plus
              </Link>
            </p>
          </details>
          <details className="question">
            <summary>Comment soutenir BOTF ?</summary>
            <p>
              Par un don, un partenariat ou la signature de la charte.{" "}
              <button type="button" className="lien-simple" style={{ minHeight: 0, padding: 0, fontWeight: 400 }} onClick={ouvrir}>
                Agir
              </button>
            </p>
          </details>
          <details className="question">
            <summary>Où va l'argent de la musique ?</summary>
            <p>Les recettes des albums reviennent entièrement aux artistes. Les reversements ont lieu tous les deux mois.</p>
          </details>
          <details className="question">
            <summary>Comment signaler un trafic ou un brevet suspect ?</summary>
            <p>
              Par le formulaire de signalement de la page{" "}
              <Link to={lien(lang, "iboga/savoirs#signaler")} style={{ color: "var(--encre)" }}>
                Protéger les savoirs
              </Link>
              . Ne vous mettez jamais en danger pour recueillir une preuve.
            </p>
          </details>
        </div>
      </div>
    </section>
  );
}
