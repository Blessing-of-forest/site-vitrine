import { Link } from "react-router";

import type { Route } from "./+types/boutique-artisanat";
import { Image } from "~/components/Ui";
import { VideoFond } from "~/components/VideoFond";
import { chargerOuRepli } from "~/lib/api.server";
import { prix } from "~/lib/format";
import { useLang } from "~/lib/i18n";
import { lien } from "~/lib/navigation";
import type { Lang, ProduitArtisanal } from "~/lib/types";

export const meta: Route.MetaFunction = () => [
  { title: "Produits artisanaux · Boutique · Blessings of the Forest" },
  { name: "description", content: "Les pagnes traditionnels du Gabon : histoire, symbolique Bwiti et savoir-faire des artisanes. Bientôt disponibles à la vente." },
];

export async function loader({ request, params }: Route.LoaderArgs) {
  return { produits: await chargerOuRepli<ProduitArtisanal[]>(request, params.lang as Lang, "boutique/artisanat/", []) };
}

// Bandeau : reportage vidéo sur la confection des pagnes, lu à partir de 3 min 10 s.
const VIDEO = "UXbjCr5JYyY";

const MOTIFS = [
  ["Les feuilles", "Elles symbolisent la médecine et les propriétés thérapeutiques."],
  ["La lune", "Un symbole majeur dans le Bwiti."],
  ["Le soleil", "Un motif qui évoque la lumière et l'énergie spirituelle."],
  ["La queue d'oiseau", "Un motif complexe et figuratif."],
];

export default function BoutiqueArtisanat({ loaderData: d }: Route.ComponentProps) {
  const lang = useLang();
  const enVente = d.produits.some((p) => p.disponible);
  return (
    <>
      <section className="sec--vert" style={{ position: "relative", minHeight: "clamp(460px,44vw,620px)", display: "flex", alignItems: "flex-end", overflow: "hidden" }}>
        <VideoFond id={VIDEO} debut={190} titre="Confection des pagnes traditionnels au Gabon" />
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(90deg,rgba(27,51,19,.85) 0%,rgba(27,51,19,.5) 50%,rgba(27,51,19,.15) 85%),linear-gradient(0deg,rgba(27,51,19,.7) 0%,rgba(27,51,19,0) 55%)" }} />
        <a className="mono desk credit-video" href={`https://www.youtube.com/watch?v=${VIDEO}&t=190s`} target="_blank" rel="noopener">
          VIDÉO : LA CONFECTION DES PAGNES ↗
        </a>
        <div className="wrap pile" style={{ position: "relative", width: "100%", padding: "clamp(48px,7vw,96px) var(--gouttiere)", gap: 20 }}>
          <p className="kicker">Boutique</p>
          <h1 className="h1" style={{ fontSize: "clamp(42px,6vw,88px)" }}>
            Produits artisanaux
          </h1>
          <p className="lead" style={{ color: "var(--clair-2)", maxWidth: "52ch" }}>
            Le pagne traditionnel ne se réduit pas à une simple pièce d'étoffe : au Gabon, il est un support d'expression culturelle, spirituelle et identitaire.
          </p>
        </div>
      </section>

      <section className="sec sec--papier">
        <div className="wrap grille" style={{ ["--min" as string]: "320px", gap: "clamp(32px,5vw,72px)", alignItems: "start" }}>
          <div className="pile" style={{ gap: 14 }}>
            <p className="kicker">01 · Histoire</p>
            <h2 className="h2">De la fibre végétale aux textiles modernes</h2>
            <p className="texte">
              Avant l'introduction du tissu wax contemporain au Gabon, les coutumes imposaient l'usage exclusif de matériaux d'origine végétale ou animale pour confectionner
              les vêtements. Les habits traditionnels étaient façonnés avec soin à partir de feuilles de raphia tissées à la main.
            </p>
            <p className="texte">
              Avec le temps et l'arrivée de nouvelles étoffes, la fabrication des pagnes a conservé ses méthodes artisanales et la transmission de ses codes visuels.
            </p>
          </div>
          <div className="pile" style={{ gap: 14 }}>
            <p className="kicker">02 · Savoir-faire</p>
            <h2 className="h2">Artisanat et autonomie des femmes</h2>
            <p className="texte">
              Des artisanes, à l'image d'Habibetu Condo (nom de baptême Nando), sélectionnent leurs étoffes au marché de Baseline avant de les façonner et de les ajuster en
              atelier.
            </p>
            <p className="texte">
              Grâce à des initiatives soutenues par Blessings Of The Forest et le village d'Abando, la fabrication des pagnes est une activité génératrice de revenus. Ces
              programmes permettent aux femmes d'acquérir divers savoir-faire artisanaux (confection de tissus traditionnels, tricot de chapeaux), renforçant leur autonomie tout
              en préservant l'héritage culturel.
            </p>
          </div>
        </div>
      </section>

      <section className="sec sec--vert">
        <div className="wrap pile" style={{ gap: 28 }}>
          <div className="pile" style={{ gap: 14, maxWidth: 760 }}>
            <p className="kicker">03 · Symbolique</p>
            <h2 className="h2">Symbolisme spirituel et tradition Bwiti</h2>
            <p className="texte">
              Dans la confection du pagne traditionnel, le choix des motifs et des couleurs n'est jamais le fruit du hasard. Chaque élément graphique porte une charge symbolique
              liée aux croyances et aux rites locaux, en particulier dans la tradition Bwiti.
            </p>
          </div>
          <div className="grille" style={{ ["--min" as string]: "220px", gap: 1, background: "rgba(243,239,228,.16)", border: "1px solid rgba(243,239,228,.16)" }}>
            {MOTIFS.map(([titre, texte]) => (
              <div key={titre} className="pile" style={{ background: "var(--foret)", padding: 22, gap: 8 }}>
                <span className="mono" style={{ letterSpacing: ".14em", color: "var(--clair)" }}>
                  MOTIF SACRÉ
                </span>
                <strong className="serif" style={{ fontSize: 24, fontWeight: 500 }}>
                  {titre}
                </strong>
                <span style={{ fontSize: 15, lineHeight: 1.55, color: "var(--clair-2)" }}>{texte}</span>
              </div>
            ))}
          </div>
          <div className="grille" style={{ ["--min" as string]: "300px", gap: 24 }}>
            <div className="pile" style={{ gap: 10 }}>
              <div style={{ display: "flex", gap: 6 }} aria-hidden="true">
                {["#b3261e", "#f3efe4", "#111"].map((c) => (
                  <span key={c} style={{ width: 28, height: 28, borderRadius: "50%", background: c, border: "1px solid rgba(243,239,228,.5)" }} />
                ))}
              </div>
              <strong className="serif" style={{ fontSize: 24, fontWeight: 500 }}>
                La triade sacrée
              </strong>
              <p className="texte">Une combinaison visuelle marquante réunit le rouge, le blanc et le noir, couleurs fondamentales de la tradition.</p>
            </div>
            <div className="pile" style={{ gap: 10 }}>
              <strong className="serif" style={{ fontSize: 24, fontWeight: 500 }}>
                L'identité nationale
              </strong>
              <p className="texte">Ces couleurs traditionnelles sont parfois associées aux teintes du drapeau gabonais, liant ainsi le patrimoine spirituel à l'identité nationale.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="sec sec--papier">
        <div className="wrap pile" style={{ gap: 28 }}>
          <div className="entete-sec">
            <div className="pile" style={{ gap: 12, maxWidth: 760 }}>
              <p className="kicker">Galerie</p>
              <h2 className="h2">Les pagnes</h2>
            </div>
            {!enVente && <span className="statut statut--en-cours">Bientôt disponibles à la vente</span>}
          </div>
          {d.produits.length === 0 && <p className="vide">La galerie des pagnes sera bientôt en ligne.</p>}
          <ul className="galerie" style={{ ["--min" as string]: "220px" }}>
            {d.produits.map((p) => (
              <li key={p.slug} className="pile" style={{ gap: 10 }}>
                <div className="galerie__cadre" style={{ aspectRatio: "1", background: "#fff", border: "1px solid rgba(23,32,26,.1)" }}>
                  <Image src={p.photo} variantes={p.photo_variantes} alt={p.texte_alternatif || p.nom} tailles="(min-width: 1120px) 300px, 50vw" style={{ objectFit: "contain" }} />
                </div>
                <strong className="galerie__titre" style={{ fontSize: 18 }}>
                  {p.nom}
                </strong>
                {p.artisan && <span className="galerie__legende">{p.artisan}</span>}
                {p.description && <span className="galerie__legende">{p.description}</span>}
                {p.disponible && p.prix && p.lien_achat ? (
                  <a className="btn btn--orange btn--sm" href={p.lien_achat} target="_blank" rel="noopener" style={{ alignSelf: "flex-start" }}>
                    Acheter · {prix(p.prix, lang)} ↗
                  </a>
                ) : (
                  <span className="statut statut--a-venir">Bientôt disponible</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="sec--papier" style={{ padding: "0 var(--gouttiere) 48px" }}>
        <div className="wrap rangee">
          <Link className="btn btn--contour" to={lien(lang, "boutique/musique")}>
            Produits musicaux →
          </Link>
          <Link className="btn btn--contour" to={lien(lang, "boutique/goodies")}>
            Goodies →
          </Link>
        </div>
      </section>
    </>
  );
}
