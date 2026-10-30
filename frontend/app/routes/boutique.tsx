import { Link } from "react-router";

import type { Route } from "./+types/boutique";
import { Banniere } from "~/components/Ui";
import { chargerOuRepli } from "~/lib/api.server";
import { valeurChiffre } from "~/lib/format";
import { useLang } from "~/lib/i18n";
import { lien } from "~/lib/navigation";
import type { Chiffre, Lang } from "~/lib/types";

export const meta: Route.MetaFunction = () => [
  { title: "Boutique · Blessings of the Forest" },
  { name: "description", content: "Musique d'artistes gabonais, pagnes traditionnels et goodies BOTF. Aucun produit à base d'iboga." },
];

export async function loader({ request, params }: Route.LoaderArgs) {
  const chiffres = await chargerOuRepli<Chiffre[]>(request, params.lang as Lang, "chiffres/", [], { query: { rubrique: "boutique" } });
  return { chiffre: chiffres[0] ?? null };
}

const RAYONS = [
  {
    chemin: "boutique/musique",
    titre: "Produits musicaux",
    texte: "Musiques traditionnelles et modernes d'artistes gabonais : extraits à écouter et liens d'achat.",
    photo: "/photos/missambo-2-640.webp",
    cadrage: "50% 50%",
  },
  {
    chemin: "boutique/artisanat",
    titre: "Produits artisanaux",
    texte: "Les pagnes traditionnels, leur histoire et leur symbolique. Bientôt disponibles à la vente.",
    photo: "/photos/banniere-boutique-960.webp",
    cadrage: "50% 50%",
  },
  {
    chemin: "boutique/goodies",
    titre: "Goodies",
    texte: "T-shirts, sacs et objets aux couleurs de BOTF, au profit de ses programmes.",
    photo: "/photos/banniere-goodies-960.webp",
    cadrage: "50% 60%",
  },
];

export default function Boutique({ loaderData: d }: Route.ComponentProps) {
  const lang = useLang();
  return (
    <>
      <Banniere photo="banniere-boutique" alt="Un album, un pagne et l'équipe de BOTF en t-shirts" style={{ paddingBlock: "clamp(56px,8vw,112px)" }}>
        <div className="wrap pile" style={{ gap: 20 }}>
          <p className="kicker">Boutique</p>
          <h1 className="h1" style={{ fontSize: "clamp(42px,6vw,88px)" }}>
            Boutique
          </h1>
          <p className="lead" style={{ color: "var(--clair-2)" }}>
            Musique, artisanat et goodies : des productions culturelles gabonaises et des objets BOTF. Les recettes de la musique reviennent entièrement aux artistes.
          </p>
          {d.chiffre && (
            <p className="mono" style={{ fontSize: 12, color: "var(--clair)" }}>
              {valeurChiffre(d.chiffre, lang).texte} {d.chiffre.libelle.toLowerCase()} · {d.chiffre.source_libelle}
            </p>
          )}
        </div>
      </Banniere>

      <section className="sec--court sec--papier">
        <div className="wrap pile" style={{ gap: "clamp(28px,4vw,48px)" }}>
          <ul className="grille rayons" style={{ ["--min" as string]: "280px", gap: 16 }}>
            {RAYONS.map((r) => (
              <li key={r.chemin}>
                <Link to={lien(lang, r.chemin)} className="rayon">
                  <img src={r.photo} alt="" loading="lazy" decoding="async" style={{ objectPosition: r.cadrage }} />
                  <span className="pile" style={{ gap: 8, padding: "18px 20px 22px" }}>
                    <strong className="serif" style={{ fontSize: 28, fontWeight: 500, lineHeight: 1.1 }}>
                      {r.titre}
                    </strong>
                    <span style={{ fontSize: 15, lineHeight: 1.55, color: "var(--encre-2)" }}>{r.texte}</span>
                    <span style={{ fontWeight: 600, marginTop: 4 }}>Découvrir →</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="surface-sombre" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "12px 20px", borderRadius: 6, padding: "18px 22px" }}>
            <strong className="serif" style={{ fontSize: 22, fontWeight: 500 }}>
              Aucun produit à base d'iboga.
            </strong>
            <span style={{ fontSize: 15, color: "var(--clair)" }}>Ni racine, ni écorce, ni extrait. Les ventes financent le travail des artistes et les programmes de BOTF.</span>
          </div>
        </div>
      </section>
    </>
  );
}
