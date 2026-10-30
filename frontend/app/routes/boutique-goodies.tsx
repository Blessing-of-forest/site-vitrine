import { Link } from "react-router";

import type { Route } from "./+types/boutique-goodies";
import { Banniere } from "~/components/Ui";
import { useLang } from "~/lib/i18n";
import { lien } from "~/lib/navigation";

export const meta: Route.MetaFunction = () => [
  { title: "Goodies · Boutique · Blessings of the Forest" },
  { name: "description", content: "T-shirts, sacs et objets aux couleurs de Blessings of the Forest, au profit de ses programmes." },
];

// Boutique Spreadshop intégrée telle que sur l'ancien site (code fourni par BOTF).
const BOUTIQUE_GOODIES = "https://blessingsoftheforest.org/spreadshop/";

export default function BoutiqueGoodies() {
  const lang = useLang();
  return (
    <>
      <Banniere
        photo="banniere-goodies"
        alt="Membres et partenaires de BOTF en t-shirts de l'association"
        legende="L'équipe de BOTF et ses partenaires, en t-shirts de l'association"
        cadrage="50% 60%"
        style={{ paddingBlock: "clamp(56px,8vw,112px)" }}
      >
        <div className="wrap pile" style={{ gap: 20 }}>
          <p className="kicker">Boutique</p>
          <h1 className="h1" style={{ fontSize: "clamp(42px,6vw,88px)" }}>
            Goodies
          </h1>
          <p className="lead" style={{ color: "var(--clair-2)" }}>
            T-shirts, sacs et objets aux couleurs de Blessings of the Forest. Chaque achat soutient les programmes de BOTF.
          </p>
        </div>
      </Banniere>

      <section className="sec--court sec--papier">
        <div className="wrap pile" style={{ gap: 16 }}>
          <div className="entete-sec">
            <p className="texte" style={{ maxWidth: "60ch" }}>
              Commande, paiement et livraison sont assurés par Spreadshop. Aucun produit à base d'iboga.
            </p>
            <a className="lien-simple" href={BOUTIQUE_GOODIES} target="_blank" rel="noopener" style={{ color: "var(--encre)" }}>
              Ouvrir la boutique dans un nouvel onglet ↗
            </a>
          </div>
          {/* Spreadshop refuse de servir certains pays (constaté depuis le Bénin le 30/10/2026) : le cadre reste alors vide. */}
          <p className="carte" style={{ fontSize: 14, lineHeight: 1.55, color: "var(--encre-2)", background: "var(--papier-3)" }}>
            La boutique ne s'affiche pas ? Spreadshop ne propose pas ses services dans tous les pays : dans certains, la page reste vide. Pour commander un goodie depuis un pays
            non desservi, écrivez à{" "}
            <a href="mailto:info@blessingsoftheforest.org" style={{ color: "var(--encre)" }}>
              info@blessingsoftheforest.org
            </a>
            .
          </p>
          <iframe src={BOUTIQUE_GOODIES} name="BOTF" title="Boutique de goodies Blessings of the Forest (Spreadshop)" className="goodies" loading="lazy" />
        </div>
      </section>

      <section className="sec--papier" style={{ padding: "0 var(--gouttiere) 48px" }}>
        <div className="wrap rangee">
          <Link className="btn btn--contour" to={lien(lang, "boutique/musique")}>
            Produits musicaux →
          </Link>
          <Link className="btn btn--contour" to={lien(lang, "boutique/artisanat")}>
            Produits artisanaux →
          </Link>
        </div>
      </section>
    </>
  );
}
