import { useState } from "react";
import { Link } from "react-router";

import type { Route } from "./+types/plante";
import { Banniere, CarteChiffre, CarteGabon, IconeMarqueur, type PointGabon } from "~/components/Ui";
import { chargerOuRepli, pageVide } from "~/lib/api.server";
import { MENACES } from "~/lib/contenus";
import { n2, nombre, sourceChiffre, valeurChiffre } from "~/lib/format";
import { projeter } from "~/lib/gabon";
import { useLang } from "~/lib/i18n";
import { lien } from "~/lib/navigation";
import type { Carte, Chiffre, Document, Lang, Page } from "~/lib/types";

export const meta: Route.MetaFunction = () => [
  { title: "Protéger la plante · Blessings of the Forest" },
  { name: "description", content: "Domestiquer, replanter, tracer : BOTF réduit la pression sur les pieds sauvages avec les villages partenaires." },
];

export async function loader({ request, params }: Route.LoaderArgs) {
  const lang = params.lang as Lang;
  const vide: Carte = { type: "FeatureCollection", features: [] };
  const [chiffres, plantations, agroforesterie, guides, brevets] = await Promise.all([
    chargerOuRepli<Chiffre[]>(request, lang, "chiffres/", [], { query: { rubrique: "plante" } }),
    chargerOuRepli<Carte>(request, lang, "associations/carte/", vide, { query: { type_marqueur: "plantation" } }),
    chargerOuRepli<Carte>(request, lang, "associations/carte/", vide, { query: { domaine: "agroforesterie-iboga" } }),
    chargerOuRepli<Page<Document>>(request, lang, "documents/", pageVide(), { query: { categorie: "guide" } }),
    chargerOuRepli<Chiffre[]>(request, lang, "chiffres/", [], { query: { rubrique: "savoirs" } }),
  ]);
  // Sites de plantation déclarés, puis associations qui cultivent l'iboga (agroforesterie).
  const vus = new Set<string>();
  const sites = [...plantations.features, ...agroforesterie.features]
    .filter((f) => !vus.has(f.properties.slug) && vus.add(f.properties.slug))
    .map((f) => ({
      point: { id: f.properties.slug, nom: f.properties.nom, type: f.properties.type_marqueur, ...projeter(...f.geometry.coordinates) } as PointGabon,
      province: f.properties.province ?? "",
    }));
  return {
    pieds: chiffres.find((c) => /pieds|plants|plantas/i.test(c.libelle)) ?? null,
    autres: chiffres.filter((c) => !/pieds|plants|plantas/i.test(c.libelle)),
    sites,
    guide: guides.results[0] ?? null,
    brevets: brevets.find((c) => /brevet|patent|patente/i.test(c.libelle)) ?? null,
  };
}

/** Courbe « il y a 3 ans → aujourd'hui » quand le complément donne la progression (ex. « +159,4 % en 3 ans »). */
function Courbe({ pieds }: { pieds: Chiffre }) {
  const lang = useLang();
  const fin = parseFloat(pieds.valeur);
  const pct = pieds.complement.match(/\+\s?([\d.,]+)\s?%/);
  const debut = pct ? fin / (1 + parseFloat(pct[1].replace(",", ".")) / 100) : null;
  const echelle = Math.pow(10, Math.ceil(Math.log10(fin)));
  const max = fin <= echelle / 2 ? echelle / 2 : echelle;
  const y = (v: number) => 260 - (v / max) * 230;
  const graduations = [0, 0.25, 0.5, 0.75, 1].map((p) => p * max);
  return (
    <figure className="surface-sombre pile" style={{ padding: "clamp(16px,2.4vw,28px)", gap: 10 }}>
      <svg viewBox="0 0 600 300" role="img" aria-label={`Courbe des pieds d'iboga domestiqués${debut ? ` : de ${nombre(Math.round(debut), lang)} à ${nombre(fin, lang)}` : ""}`} style={{ width: "100%", display: "block" }}>
        <g stroke="rgba(243,239,228,.14)" strokeWidth={1}>
          {graduations.map((g) => (
            <path key={g} d={`M60,${y(g)}H560`} />
          ))}
        </g>
        <g fill="#E1E8DA" fontFamily="IBM Plex Mono, monospace" fontSize={11} textAnchor="end">
          {graduations.map((g) => (
            <text key={g} x={50} y={y(g) + 4}>
              {nombre(g, lang)}
            </text>
          ))}
        </g>
        {debut !== null && (
          <>
            <path d={`M90,${y(debut)}L530,${y(fin)}L530,260L90,260Z`} fill="rgba(162,185,112,.22)" />
            <path d={`M90,${y(debut)}L530,${y(fin)}`} fill="none" stroke="#a2b970" strokeWidth={3} />
            <circle cx={90} cy={y(debut)} r={7} fill="#a2b970" stroke="#1B3313" strokeWidth={2} />
            <text x={104} y={y(debut) - 10} fontFamily="Newsreader, Georgia, serif" fontSize={26} fill="#F3EFE4">
              {nombre(Math.round(debut), lang)}
            </text>
          </>
        )}
        <circle cx={530} cy={y(fin)} r={8} fill="#E8742A" stroke="#1B3313" strokeWidth={2} />
        <text x={516} y={y(fin) - 14} textAnchor="end" fontFamily="Newsreader, Georgia, serif" fontSize={26} fill="#E8742A">
          {nombre(fin, lang)}
        </text>
        <g fill="#E1E8DA" fontFamily="IBM Plex Mono, monospace" fontSize={12} textAnchor="middle">
          {debut !== null && (
            <text x={90} y={284}>
              Il y a 3 ans
            </text>
          )}
          <text x={530} y={284}>
            {pieds.date_source.slice(0, 4)}
          </text>
        </g>
      </svg>
      <figcaption className="source">
        {pieds.libelle} · {sourceChiffre(pieds, lang)}
      </figcaption>
    </figure>
  );
}

export default function Plante({ loaderData: d }: Route.ComponentProps) {
  const lang = useLang();
  const [selection, setSelection] = useState<string | null>(null);
  const v = d.pieds ? valeurChiffre(d.pieds, lang) : null;
  // Source la plus fréquente des chiffres : affichée une fois au-dessus de la grille.
  const sources = d.autres.map((c) => sourceChiffre(c, lang));
  const sourceAutres = [...sources].sort((a, b) => sources.filter((s) => s === b).length - sources.filter((s) => s === a).length)[0];
  return (
    <>
      <Banniere
        photo="banniere-plante"
        alt="Jeunes plants d'iboga dans une plantation"
        legende="Plantation d'iboga de l'association Opango Motsi, Saint-Martin, avril 2022"
        style={{ paddingBlock: "clamp(56px,8vw,112px)" }}
      >
        <div className="wrap pile" style={{ gap: 20 }}>
          <p className="kicker">L'iboga</p>
          <h1 className="h1" style={{ fontSize: "clamp(42px,6vw,88px)" }}>
            Protéger la plante
          </h1>
          <p className="lead" style={{ color: "var(--clair-2)" }}>
            Domestiquer, replanter, tracer : BOTF réduit la pression sur les pieds sauvages avec les villages partenaires.
          </p>
        </div>
      </Banniere>

      <section className="sec--court sec--papier">
        <div className="wrap grille" style={{ ["--min" as string]: "380px", gap: "clamp(28px,4vw,64px)", alignItems: "center" }}>
          <div className="pile" style={{ gap: 16 }}>
            <p className="kicker">01 · Domestication</p>
            <h2 className="h2">Des pieds domestiqués pour soulager la forêt</h2>
            <p className="texte" style={{ maxWidth: "48ch" }}>
              Les villages partenaires cultivent l'iboga en pépinière. Chaque pied domestiqué est un pied sauvage qui reste en terre jusqu'à maturité.
            </p>
            {d.pieds && v && (
              <>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 28, borderTop: "1px solid var(--encre)", paddingTop: 18 }}>
                  <div className="pile" style={{ gap: 4 }}>
                    <span className="serif" style={{ fontSize: 48, lineHeight: 1, whiteSpace: "nowrap" }}>
                      {v.texte}
                    </span>
                    <span style={{ fontSize: 15 }}>{d.pieds.libelle}</span>
                  </div>
                  {d.pieds.complement && (
                    <div className="pile" style={{ gap: 4 }}>
                      <span className="serif" style={{ fontSize: 48, lineHeight: 1, whiteSpace: "nowrap" }}>
                        {d.pieds.complement.replace(/\s+en\s.*$/, "")}
                      </span>
                      <span style={{ fontSize: 15 }}>{d.pieds.complement.match(/\sen\s.*$/)?.[0].trim() ?? ""}</span>
                    </div>
                  )}
                </div>
                <p className="source">{sourceChiffre(d.pieds, lang)}</p>
              </>
            )}
          </div>
          {d.pieds && <Courbe pieds={d.pieds} />}
        </div>
      </section>

      {d.autres.length > 0 && (
        <section className="sec--vert" style={{ padding: "0 var(--gouttiere) clamp(48px,6vw,96px)", paddingTop: "clamp(48px,6vw,96px)" }}>
          <div className="wrap pile" style={{ gap: 16 }}>
            {sourceAutres && <p className="mono" style={{ fontSize: 12, color: "var(--clair)" }}>{sourceAutres}</p>}
            <div className="mosaique">
              {d.autres.map((c) => (
                <CarteChiffre key={c.id} chiffre={c} sourceCommune={sourceAutres} />
              ))}
            </div>
          </div>
        </section>
      )}

      {d.sites.length > 0 && (
        <section className="sec--court sec--vert" style={{ borderTop: "1px solid var(--filet-clair)" }}>
          <div className="wrap grille" style={{ ["--min" as string]: "360px", gap: "clamp(28px,4vw,64px)", alignItems: "center" }}>
            <div className="surface-sombre" style={{ padding: 12 }}>
              <CarteGabon
                points={d.sites.map((s) => s.point)}
                couleur="#a2b970"
                selection={selection}
                onSelection={(id) => setSelection((s) => (s === id ? null : id))}
                label="Carte des sites de plantation au Gabon"
                style={{ maxHeight: 520 }}
              />
            </div>
            <div className="pile" style={{ gap: 16 }}>
              <p className="kicker">02 · Sites de plantation</p>
              <h2 className="h2">Où poussent les pieds domestiqués</h2>
              <ul style={{ listStyle: "none", padding: 0, borderTop: "1px solid rgba(243,239,228,.3)" }}>
                {d.sites.map((s) => (
                  <li key={s.point.id} style={{ borderBottom: "1px solid rgba(243,239,228,.16)" }}>
                    <button
                      type="button"
                      aria-pressed={selection === s.point.id}
                      onClick={() => setSelection((x) => (x === s.point.id ? null : s.point.id))}
                      className="ligne-site"
                      style={{ background: selection === s.point.id ? "rgba(243,239,228,.14)" : "transparent" }}
                    >
                      <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <IconeMarqueur type={s.point.type} taille={14} />
                        {s.point.nom}
                      </span>
                      <span className="mono" style={{ fontSize: 12, color: "var(--clair)" }}>
                        {s.province}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              <p style={{ fontSize: 13, color: "var(--clair)" }}>Positions publiées à l'échelle du village.</p>
              <Link className="btn btn--papier" style={{ alignSelf: "flex-start" }} to={lien(lang, "projets?domaine=agroforesterie-iboga")}>
                Ouvrir la carte complète →
              </Link>
            </div>
          </div>
        </section>
      )}

      <section className="sec--court sec--papier">
        <div className="wrap pile" style={{ gap: 28 }}>
          <div className="entete-sec">
            <div className="pile" style={{ gap: 12 }}>
              <p className="kicker">03 · Fiche</p>
              <h2 className="h2">Les menaces en 5 points</h2>
            </div>
            {d.guide && (
              <a className="btn btn--contour btn--sm" href={d.guide.fichier} target="_blank" rel="noopener">
                {d.guide.titre} (PDF)
              </a>
            )}
          </div>
          <ol className="grille" style={{ listStyle: "none", padding: 0, ["--min" as string]: "220px", gap: 1, background: "rgba(23,32,26,.2)", border: "1px solid rgba(23,32,26,.2)", borderRadius: 6, overflow: "hidden" }}>
            {MENACES.map(([titre, texte], i) => (
              <li key={titre} data-reveal="1" className="pile" style={{ background: "var(--papier-3)", padding: 22, gap: 10, minHeight: 200 }}>
                <span className="serif" style={{ fontSize: 40, lineHeight: 1, color: "var(--vert)" }}>
                  {n2(i)}
                </span>
                <strong className="serif" style={{ fontSize: 23, fontWeight: 500, lineHeight: 1.15 }}>
                  {titre}
                </strong>
                <span className="texte-doux">
                  {texte}
                  {titre === "Biopiraterie" && d.brevets && ` ${valeurChiffre(d.brevets, lang).texte} ${d.brevets.libelle.toLowerCase()}.`}
                </span>
              </li>
            ))}
          </ol>
          <div className="rangee">
            <Link className="btn btn--encre" to={lien(lang, "iboga/savoirs")}>
              Protéger les savoirs →
            </Link>
            <Link className="btn btn--orange" to={lien(lang, "agir")}>
              Financer une pépinière
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
