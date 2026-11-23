import { Link } from "react-router";

import type { Route } from "./+types/boutique-goodies";
import { Banniere } from "~/components/Ui";
import { adresse, Paragraphes, Sections, TexteMd, useContenu } from "~/contenus/rendu";
import type { DocContenu } from "~/contenus/types";
import { chargerContenu } from "~/lib/api.server";
import { useLang } from "~/lib/i18n";
import { lien } from "~/lib/navigation";
import type { Lang } from "~/lib/types";

export const meta: Route.MetaFunction = () => [
  { title: "Goodies · Boutique · Blessings of the Forest" },
  { name: "description", content: "T-shirts, sacs et objets aux couleurs de Blessings of the Forest, au profit de ses programmes." },
];

export async function loader({ request, params }: Route.LoaderArgs) {
  return { contenu: await chargerContenu(request, params.lang as Lang, "boutique-goodies") };
}

export default function BoutiqueGoodies({ loaderData: d }: Route.ComponentProps) {
  const lang = useLang();
  const c = useContenu("boutique-goodies", d.contenu as DocContenu);
  const { banniere, boutique } = c.s;
  // Boutique Spreadshop intégrée telle que sur l'ancien site (code fourni par BOTF) ; adresse réglable.
  const url = adresse(boutique.url, lang);
  const rendus = {
    banniere: () => (
      <Banniere image={banniere.photo} alt={banniere.photo?.alt ?? ""} legende={banniere.legende} cadrage={banniere.cadrage} style={{ paddingBlock: "clamp(56px,8vw,112px)" }}>
        <div className="wrap pile" style={{ gap: 20 }}>
          <p className="kicker">{banniere.kicker}</p>
          <h1 className="h1" style={{ fontSize: "clamp(42px,6vw,88px)" }}>
            {banniere.titre}
          </h1>
          <p className="lead" style={{ color: "var(--clair-2)" }}>
            {banniere.texte}
          </p>
        </div>
      </Banniere>
    ),
    boutique: () => (
      <section className="sec--court sec--papier">
        <div className="wrap pile" style={{ gap: 16 }}>
          <div className="entete-sec">
            <div className="texte pile" style={{ maxWidth: "60ch", gap: 8 }}>
              <Paragraphes texte={boutique.texte} />
            </div>
            {url && boutique.lien && (
              <a className="lien-simple" href={url} target="_blank" rel="noopener" style={{ color: "var(--encre)" }}>
                {boutique.lien}
              </a>
            )}
          </div>
          {boutique.note && (
            <div className="carte" style={{ fontSize: 14, lineHeight: 1.55, color: "var(--encre-2)", background: "var(--papier-3)" }}>
              <TexteMd texte={boutique.note} simple />
            </div>
          )}
          {url && <iframe src={url} name="BOTF" title="Boutique de goodies Blessings of the Forest (Spreadshop)" className="goodies" loading="lazy" />}
        </div>
      </section>
    ),
  };
  return (
    <>
      <Sections page={c} rendus={rendus} />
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
