import { Link, useSearchParams } from "react-router";

import type { Route } from "./+types/boutique";
import { LecteurAudio } from "~/components/Lecteur";
import { CadrePhoto, Image } from "~/components/Ui";
import { charger, chargerOuRepli, configPublique } from "~/lib/api.server";
import { prix, valeurChiffre } from "~/lib/format";
import { useLang } from "~/lib/i18n";
import { lien } from "~/lib/navigation";
import type { Artiste, Chiffre, Lang, Oeuvre } from "~/lib/types";

export const meta: Route.MetaFunction = () => [
  { title: "Boutique et artistes · Blessings of the Forest" },
  { name: "description", content: "Musique traditionnelle et contemporaine d'artistes gabonais produits par BOTF. Aucun produit à base d'iboga." },
];

export async function loader({ request, params }: Route.LoaderArgs) {
  const lang = params.lang as Lang;
  const [artistes, oeuvres, chiffres] = await Promise.all([
    charger<Artiste[]>(request, lang, "boutique/artistes/"),
    charger<Oeuvre[]>(request, lang, "boutique/oeuvres/"),
    chargerOuRepli<Chiffre[]>(request, lang, "chiffres/", [], { query: { rubrique: "boutique" } }),
  ]);
  return { artistes, oeuvres, chiffre: chiffres[0] ?? null, spreadshop: configPublique.spreadshop };
}

export function shouldRevalidate({ currentUrl, nextUrl, defaultShouldRevalidate }: { currentUrl: URL; nextUrl: URL; defaultShouldRevalidate: boolean }) {
  return currentUrl.pathname === nextUrl.pathname ? false : defaultShouldRevalidate;
}

const GENRES = { traditionnel: "Musique traditionnelle", contemporain: "Musique contemporaine" } as const;

export default function Boutique({ loaderData: d }: Route.ComponentProps) {
  const lang = useLang();
  const [params, setParams] = useSearchParams();
  const genre = params.get("genre") as keyof typeof GENRES | null;
  const artistes = d.artistes.filter((a) => !genre || a.genre === genre);
  const oeuvres = d.oeuvres.filter((o) => !genre || o.artiste.genre === genre);
  return (
    <>
      <section className="sec sec--vert" style={{ paddingBlock: "clamp(56px,8vw,112px)" }}>
        <div className="wrap pile" style={{ gap: 20 }}>
          <p className="kicker">Boutique</p>
          <h1 className="h1" style={{ fontSize: "clamp(42px,6vw,88px)" }}>
            Boutique et artistes
          </h1>
          <p className="lead" style={{ color: "var(--clair-2)" }}>
            Des albums d'artistes gabonais, traditionnels et contemporains, produits avec BOTF. Les recettes de la musique reviennent entièrement aux artistes.
          </p>
          {d.chiffre && (
            <p className="mono" style={{ fontSize: 12, color: "var(--clair)" }}>
              {valeurChiffre(d.chiffre, lang).texte} {d.chiffre.libelle.toLowerCase()} · {d.chiffre.source_libelle}
            </p>
          )}
        </div>
      </section>
      <section className="sec--court sec--papier">
        <div className="wrap pile" style={{ gap: "clamp(40px,5vw,72px)" }}>
          <div className="surface-sombre" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "12px 20px", borderRadius: 6, padding: "18px 22px" }}>
            <strong className="serif" style={{ fontSize: 22, fontWeight: 500 }}>
              Aucun produit à base d'iboga.
            </strong>
            <span style={{ fontSize: 15, color: "var(--clair)" }}>Ni racine, ni écorce, ni extrait. Les ventes financent le travail des artistes et les programmes de BOTF.</span>
          </div>

          <div role="group" aria-label="Genre" className="rangee" style={{ gap: 8 }}>
            {[null, "traditionnel", "contemporain"].map((g) => (
              <button
                key={g ?? "tous"}
                type="button"
                className="puce"
                aria-pressed={genre === g}
                onClick={() => setParams(g ? { genre: g } : {}, { replace: true, preventScrollReset: true })}
              >
                {g ? GENRES[g as keyof typeof GENRES] : "Toute la musique"}
              </button>
            ))}
            {d.spreadshop && (
              <a className="puce" href={d.spreadshop} target="_blank" rel="noopener">
                Goodies (Spreadshop) ↗
              </a>
            )}
          </div>

          {artistes.length > 0 && (
            <div className="pile" style={{ gap: 20 }}>
              <h2 className="h2" style={{ fontSize: "clamp(30px,3.2vw,46px)" }}>
                Artistes partenaires
              </h2>
              <div className="grille" style={{ ["--min" as string]: "260px", gap: 16 }}>
                {artistes.map((a) => (
                  <article key={a.slug} className="pile" style={{ gap: 12 }}>
                    <CadrePhoto legende={a.photo ? `Portrait de ${a.nom}` : "Photo de l'artiste à fournir"} ratio="4/5" style={a.photo ? { padding: 0 } : undefined}>
                      {a.photo ? <Image src={a.photo} variantes={a.photo_variantes} alt={`Portrait de ${a.nom}`} tailles="(max-width: 700px) 100vw, 320px" /> : undefined}
                    </CadrePhoto>
                    <strong className="serif" style={{ fontSize: 24, fontWeight: 500 }}>
                      {a.nom}
                    </strong>
                    <span style={{ fontSize: 14, color: "var(--gris)" }}>{[a.instrument, a.rite?.nom, GENRES[a.genre]].filter(Boolean).join(" · ")}</span>
                    {a.biographie && <p style={{ fontSize: 15, lineHeight: 1.55, color: "var(--encre-2)" }}>{a.biographie}</p>}
                  </article>
                ))}
              </div>
            </div>
          )}

          <div className="pile" style={{ gap: 20 }}>
            <h2 className="h2" style={{ fontSize: "clamp(30px,3.2vw,46px)" }}>
              Albums
            </h2>
            {oeuvres.length === 0 && <p className="vide">Les albums seront bientôt disponibles.</p>}
            <div className="grille grille--fill" style={{ ["--min" as string]: "220px", gap: 24 }}>
              {oeuvres.map((o) => (
                <article key={o.slug} className="pile" style={{ gap: 10 }}>
                  <Link to={lien(lang, `boutique/${o.slug}`)} style={{ display: "block", textDecoration: "none" }} aria-label={`${o.titre}, ${o.artiste.nom}`}>
                    <CadrePhoto legende="Pochette à fournir" ratio="1" style={o.pochette ? { padding: 0 } : undefined}>
                      {o.pochette ? <Image src={o.pochette} variantes={o.pochette_variantes} alt={`Pochette de ${o.titre}`} tailles="(max-width: 700px) 100vw, 280px" /> : undefined}
                    </CadrePhoto>
                  </Link>
                  <Link to={lien(lang, `boutique/${o.slug}`)} style={{ color: "var(--encre)", textDecoration: "none" }}>
                    <strong style={{ fontSize: 16, fontWeight: 600 }}>{o.titre}</strong>
                  </Link>
                  <span style={{ fontSize: 14, color: "var(--gris)" }}>
                    {o.artiste.nom} · {o.type === "album" ? (o.pistes.length ? `Album, ${o.pistes.length} titres` : "Album") : "Titre"} · {o.en_vente && o.prix ? prix(o.prix, lang) : "Bientôt disponible"}
                  </span>
                  {o.extrait && <LecteurAudio src={o.extrait} titre={`extrait de ${o.titre}`} compact />}
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
