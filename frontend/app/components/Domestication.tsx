// Bloc « Domestication » de la page Projets (déplacé de l'ancien onglet « Protéger la plante ») :
// pieds d'iboga domestiqués, progression sur 3 ans, courbe et rangée d'indicateurs à pictogrammes.

import { CarteChiffre } from "~/components/Ui";
import { TexteMd } from "~/contenus/rendu";
import type { SectionResolue } from "~/contenus/resoudre";
import { nombre, sourceChiffre, valeurChiffre } from "~/lib/format";
import { useLang } from "~/lib/i18n";
import type { Chiffre } from "~/lib/types";

/** Chiffres de la rubrique « Plante » : le nombre de pieds domestiqués, puis les autres indicateurs. */
export function repartirChiffres(chiffres: Chiffre[]) {
  const estPieds = (c: Chiffre) => /pieds|plants|plantas/i.test(c.libelle);
  return { pieds: chiffres.find(estPieds) ?? null, autres: chiffres.filter((c) => !estPieds(c)) };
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

export function Domestication({ v, pieds, autres }: { v: SectionResolue; pieds: Chiffre | null; autres: Chiffre[] }) {
  const lang = useLang();
  const val = pieds ? valeurChiffre(pieds, lang) : null;
  // Source la plus fréquente des indicateurs : affichée une fois au-dessus de la grille.
  const sources = autres.map((x) => sourceChiffre(x, lang));
  const sourceAutres = [...sources].sort((a, b) => sources.filter((s) => s === b).length - sources.filter((s) => s === a).length)[0];
  return (
    <div className="pile" style={{ gap: "clamp(28px,4vw,48px)" }}>
      <div className="grille" style={{ ["--min" as string]: "340px", gap: "clamp(28px,4vw,64px)", alignItems: "center" }}>
        <div className="pile" style={{ gap: 16 }}>
          <p className="kicker">{v.kicker}</p>
          <h3 className="h2" style={{ fontSize: "clamp(28px,3vw,40px)" }}>{v.titre}</h3>
          <TexteMd texte={v.texte} className="texte" />
          {pieds && val && (
            <>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 28, borderTop: "1px solid currentColor", paddingTop: 18 }}>
                <div className="pile" style={{ gap: 4 }}>
                  <span className="serif" style={{ fontSize: 48, lineHeight: 1, whiteSpace: "nowrap" }}>
                    {val.texte}
                  </span>
                  <span style={{ fontSize: 15 }}>{pieds.libelle}</span>
                </div>
                {pieds.complement && (
                  <div className="pile" style={{ gap: 4 }}>
                    <span className="serif" style={{ fontSize: 48, lineHeight: 1, whiteSpace: "nowrap" }}>
                      {pieds.complement.replace(/\s+(en|in)\s.*$/, "")}
                    </span>
                    <span style={{ fontSize: 15 }}>{pieds.complement.match(/\s(en|in)\s.*$/)?.[0].trim() ?? ""}</span>
                  </div>
                )}
              </div>
              <p className="source">{sourceChiffre(pieds, lang)}</p>
            </>
          )}
        </div>
        {pieds && <Courbe pieds={pieds} />}
      </div>
      {autres.length > 0 && (
        <div className="pile" style={{ gap: 16 }}>
          {sourceAutres && <p className="mono" style={{ fontSize: 12, color: "var(--clair)" }}>{sourceAutres}</p>}
          <div className="mosaique">
            {autres.map((x) => (
              <CarteChiffre key={x.id} chiffre={x} sourceCommune={sourceAutres} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
