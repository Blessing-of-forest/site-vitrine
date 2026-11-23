import { useState } from "react";
import { Link } from "react-router";

import type { Route } from "./+types/plaidoyer";
import { Banniere, Galerie } from "~/components/Ui";
import { LienContenu, Sections, useContenu } from "~/contenus/rendu";
import type { DocContenu, Element, ImageContenu } from "~/contenus/types";
import { chargerContenu, chargerOuRepli, pageVide } from "~/lib/api.server";
import { CATEGORIES_DOCUMENT, dateJalon, LANGUES_DOCUMENT, n2, sourceChiffre, STATUTS_JALON, valeurChiffre } from "~/lib/format";
import { useLang, useTextes } from "~/lib/i18n";
import { lien } from "~/lib/navigation";
import type { Chiffre, Document, Jalon, Lang, Page } from "~/lib/types";

export const meta: Route.MetaFunction = () => [
  { title: "Notre plaidoyer · Blessings of the Forest" },
  { name: "description", content: "Faire de la protection de l'iboga une politique publique, au Gabon et sur la scène internationale." },
];

export async function loader({ request, params }: Route.LoaderArgs) {
  const lang = params.lang as Lang;
  const [contenu, jalons, chiffres, communautes, documents] = await Promise.all([
    chargerContenu(request, lang, "plaidoyer"),
    chargerOuRepli<Jalon[]>(request, lang, "jalons/", []),
    chargerOuRepli<Chiffre[]>(request, lang, "chiffres/", [], { query: { rubrique: "plaidoyer" } }),
    chargerOuRepli<Chiffre[]>(request, lang, "chiffres/", [], { query: { rubrique: "communautes" } }),
    chargerOuRepli<Page<Document>>(request, lang, "documents/", pageVide()),
  ]);
  const fichiers = Object.fromEntries(documents.results.map((d) => [d.slug, d.fichier]));
  const conferences = chiffres.find((c) => /conf[ée]renc/i.test(c.libelle)) ?? null;
  return {
    contenu,
    jalons: jalons.map((j) => ({ ...j, fichier: j.document ? (fichiers[j.document.slug] ?? null) : null })),
    chiffres,
    temples: communautes.find((c) => /coalition/i.test(c.libelle)) ?? null,
    villes: conferences?.complement ? conferences.complement.split(/,\s*/) : [],
    conferences,
    documents: documents.results.filter((d) => ["position", "cadre_juridique", "etude"].includes(d.categorie)),
  };
}

const PAYS: Record<string, string> = { Boston: "États-Unis", Denver: "États-Unis", Aspen: "États-Unis", "New York": "États-Unis", Genève: "Suisse", Geneva: "Suisse" };

function Frise({ jalons, titre }: { jalons: (Jalon & { fichier: string | null })[]; titre: string }) {
  const lang = useLang();
  const dernierAtteint = jalons.map((j) => j.statut).lastIndexOf("atteint");
  const [actif, setActif] = useState(Math.max(0, dernierAtteint));
  const j = jalons[actif];
  const aller = (i: number) => setActif(Math.max(0, Math.min(jalons.length - 1, i)));
  return (
    <section id="frise" className="sec sec--vert" style={{ scrollMarginTop: 120 }}>
      <div className="wrap pile" style={{ gap: 32 }}>
        <div className="entete-sec">
          <h2 className="h2">{titre}</h2>
          <div style={{ display: "flex", gap: 8 }}>
            <button type="button" className="rond-fleche" aria-label="Jalon précédent" disabled={actif === 0} onClick={() => aller(actif - 1)}>
              ←
            </button>
            <button type="button" className="rond-fleche" aria-label="Jalon suivant" disabled={actif === jalons.length - 1} onClick={() => aller(actif + 1)}>
              →
            </button>
          </div>
        </div>
        <div
          role="tablist"
          aria-label="Jalons"
          className="frise"
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") aller(actif + 1);
            if (e.key === "ArrowLeft") aller(actif - 1);
          }}
        >
          <span aria-hidden="true" className="frise__ligne" />
          {jalons.map((x, i) => (
            <button key={x.id} type="button" role="tab" aria-selected={i === actif} tabIndex={i === actif ? 0 : -1} onClick={() => setActif(i)}>
              <span
                className="frise__point"
                style={{
                  background: i === actif ? "var(--orange)" : x.statut === "atteint" ? "var(--papier)" : "var(--foret)",
                  border: `2px solid ${i === actif ? "var(--orange)" : "rgba(243,239,228,.6)"}`,
                }}
              />
              <span className="mono" style={{ fontSize: 12 }}>
                {dateJalon(x, lang)}
              </span>
              <span style={{ fontSize: 15, fontWeight: 600, lineHeight: 1.3, maxWidth: "18ch" }}>{x.titre}</span>
            </button>
          ))}
        </div>
        <div role="tabpanel" className="grille surface-sombre" style={{ ["--min" as string]: "360px", borderRadius: 6, padding: "clamp(24px,3vw,40px)" }}>
          <div className="pile" style={{ gap: 12 }}>
            <span className="mono" style={{ fontSize: 12, color: "var(--vert-pale)" }}>
              JALON {n2(actif)} · {dateJalon(j, lang).toUpperCase()} · {STATUTS_JALON[j.statut].toUpperCase()}
            </span>
            <h3 className="serif" style={{ fontSize: "clamp(28px,2.8vw,40px)", fontWeight: 400, lineHeight: 1.1 }}>
              {j.titre}
            </h3>
          </div>
          <div className="pile" style={{ gap: 18, alignItems: "flex-start" }}>
            {j.description && <p style={{ fontSize: 17, lineHeight: 1.6, color: "var(--clair-2)" }}>{j.description}</p>}
            <div className="rangee">
              {j.actualite && (
                <Link className="btn btn--papier" to={lien(lang, `actualites/${j.actualite.slug}`)}>
                  Lire l'actualité
                </Link>
              )}
              {j.fichier && (
                <a className="btn btn--papier" href={j.fichier} target="_blank" rel="noopener">
                  Voir le document (PDF)
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function Plaidoyer({ loaderData: d }: Route.ComponentProps) {
  const lang = useLang();
  const t = useTextes();
  const c = useContenu("plaidoyer", d.contenu as DocContenu);
  const { banniere, axes, rencontres, frise, chantiers: textesChantiers, international, documents } = c.s;
  const chantiers = d.jalons.filter((j) => j.statut !== "atteint");
  const temples = d.temples ? valeurChiffre(d.temples, lang).texte : null;
  // « {temples} » : nombre de temples de la coalition (chiffres clés) ; la phrase disparaît sans chiffre publié.
  const texteAxe = (texte: string) =>
    texte.includes("{temples}") ? (temples ? texte.replaceAll("{temples}", temples) : texte.replace(/[^.]*\{temples\}[^.]*\.?/g, "").trim()) : texte;
  const rendus = {
    banniere: () => (
      <Banniere image={banniere.photo} alt={banniere.photo?.alt ?? ""} legende={banniere.legende} cadrage={banniere.cadrage}>
        <div className="wrap pile" style={{ gap: 22 }}>
          <p className="kicker">{banniere.kicker}</p>
          <h1 className="h1" style={{ maxWidth: "13ch" }}>
            {banniere.titre}
          </h1>
          <p className="lead" style={{ maxWidth: "52ch" }}>
            {banniere.texte}
          </p>
        </div>
      </Banniere>
    ),
    axes: () => (
      <section className="sec sec--papier">
        <div className="wrap pile" style={{ gap: 32 }}>
          <h2 className="h2">{axes.titre}</h2>
          <div className="grille" style={{ ["--min" as string]: "230px", gap: 12 }}>
            {(axes.axes as (Element & { titre: string; texte: string })[]).map((a, i) => (
              <article key={a._id} data-reveal="1" className="carte pile" style={{ gap: 12, minHeight: 240 }}>
                <span className="mono" style={{ fontSize: 12, color: "var(--vert)" }}>
                  AXE {n2(i)}
                </span>
                <h3 className="serif" style={{ fontSize: 26, fontWeight: 500, lineHeight: 1.1 }}>
                  {a.titre}
                </h3>
                <p className="texte-doux">{texteAxe(a.texte)}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    ),
    rencontres: () => (
      <section className="sec sec--papier" style={{ paddingTop: 0 }}>
        <div className="wrap pile" style={{ gap: 28 }}>
          <div className="pile" style={{ gap: 12, maxWidth: 760 }}>
            <h2 className="h2">{rencontres.titre}</h2>
            <p className="texte">{rencontres.texte}</p>
          </div>
          <Galerie
            photos={(rencontres.photos as (Element & { photo: ImageContenu | null; titre: string; legende: string; cadrage: string })[]).map((p) => ({
              id: p._id,
              image: p.photo,
              titre: p.titre,
              legende: p.legende,
              cadrage: p.cadrage,
            }))}
          />
        </div>
      </section>
    ),
    frise: () => d.jalons.length > 0 && <Frise jalons={d.jalons} titre={frise.titre} />,
    chantiers: () =>
      chantiers.length > 0 && (
        <section className="sec sec--papier">
          <div className="wrap grille" style={{ ["--min" as string]: "360px", gap: 32 }}>
            <div className="pile" style={{ gap: 16 }}>
              <h2 className="h2">{textesChantiers.titre}</h2>
              <p className="texte" style={{ maxWidth: "44ch" }}>
                {chantiers.length > 1 ? `${chantiers.length} chantiers conditionnent la suite.` : "Un chantier conditionne la suite."} {textesChantiers.texte}
              </p>
              <LienContenu valeur={textesChantiers.bouton} className="btn btn--orange" style={{ alignSelf: "flex-start" }} />
            </div>
            <ol className="liste-filets">
              {chantiers.map((j) => (
                <li key={j.id} style={{ display: "flex", gap: 16, padding: "20px 0" }}>
                  <span style={{ width: 14, height: 14, marginTop: 8, border: "2px solid var(--encre)", borderRadius: "50%", flex: "0 0 auto", background: j.statut === "en_cours" ? "var(--orange)" : undefined }} />
                  <div className="pile" style={{ gap: 6 }}>
                    <strong className="serif" style={{ fontSize: 24, fontWeight: 500 }}>
                      {j.titre}
                    </strong>
                    <span className="texte-doux">
                      {STATUTS_JALON[j.statut]} · {dateJalon(j, lang)}
                      {j.description && ` · ${j.description}`}
                    </span>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>
      ),
    international: () =>
      d.villes.length > 0 && (
        <section className="sec sec--vert">
          <div className="wrap grille" style={{ ["--min" as string]: "320px", gap: 32, alignItems: "center" }}>
            <div className="pile" style={{ gap: 16 }}>
              <h2 className="h2">{international.titre}</h2>
              <div className="pile" style={{ borderTop: "1px solid rgba(243,239,228,.2)" }}>
                {d.villes.map((v) => (
                  <div key={v} style={{ display: "flex", justifyContent: "space-between", padding: "14px 0", borderBottom: "1px solid var(--filet-clair)" }}>
                    <strong style={{ fontWeight: 600 }}>{/gen[eè]v/i.test(v) ? `OMPI, ${v}` : v}</strong>
                    <span style={{ color: "var(--clair)" }}>{PAYS[v] ?? ""}</span>
                  </div>
                ))}
              </div>
              {d.conferences && <p className="source">{sourceChiffre(d.conferences, lang)}</p>}
            </div>
            <figure className="pile" style={{ gap: 8 }}>
              <svg viewBox="0 0 580 252" role="img" aria-label="Schéma des interventions depuis Libreville vers Boston, Denver, Aspen et Genève" style={{ width: "100%", background: "var(--foret)", borderRadius: 6 }}>
                <g stroke="rgba(243,239,228,.08)" strokeWidth={1}>
                  <path d="M0,40H580M0,100H580M0,160H580M0,220H580M60,0V252M120,0V252M180,0V252M240,0V252M300,0V252M360,0V252M420,0V252M480,0V252M540,0V252" />
                </g>
                <g fill="none" stroke="#E8742A" strokeWidth={1.5} strokeDasharray="4 4">
                  <path d="M558,218Q400,60 216,51" />
                  <path d="M558,218Q340,80 80,61" />
                  <path d="M558,218Q330,90 73,63" />
                  <path d="M558,218Q600,120 525,35" />
                </g>
                <g fill="#F3EFE4">
                  <circle cx={216} cy={51} r={5} />
                  <circle cx={80} cy={61} r={5} />
                  <circle cx={73} cy={63} r={5} />
                  <circle cx={525} cy={35} r={5} />
                </g>
                <circle cx={558} cy={218} r={7} fill="#E8742A" />
                <g fill="#F3EFE4" fontFamily="IBM Plex Mono, monospace" fontSize={12}>
                  <text x={224} y={46}>
                    Boston
                  </text>
                  <text x={88} y={56}>
                    Denver
                  </text>
                  <text x={40} y={84}>
                    Aspen
                  </text>
                  <text x={458} y={28}>
                    OMPI Genève
                  </text>
                  <text x={478} y={240}>
                    Libreville
                  </text>
                </g>
              </svg>
              <figcaption className="source">Schéma, positions approximatives.</figcaption>
            </figure>
          </div>
        </section>
      ),
    documents: () => (
      <section className="sec sec--papier">
        <div className="wrap pile" style={{ gap: 24 }}>
          <h2 className="h2">{documents.titre}</h2>
          {d.documents.length > 0 ? (
            <div className="grille" style={{ ["--min" as string]: "280px", gap: 12 }}>
              <Link to={lien(lang, "plaidoyer/brevets")} className="carte" style={{ display: "flex", justifyContent: "space-between", gap: 16, alignItems: "center", padding: 20, minHeight: 96 }}>
                <strong style={{ fontSize: 16, fontWeight: 600 }}>{t.explorerCarte}</strong>
                <span aria-hidden="true">→</span>
              </Link>
              {d.documents.map((doc) => (
                <a key={doc.id} href={doc.fichier} target="_blank" rel="noopener" className="carte" style={{ display: "flex", justifyContent: "space-between", gap: 16, alignItems: "center", padding: 20, minHeight: 96 }}>
                  <span className="pile" style={{ gap: 6 }}>
                    <strong style={{ fontSize: 16, fontWeight: 600 }}>{doc.titre}</strong>
                    <span className="mono" style={{ color: "var(--gris)" }}>
                      PDF · {CATEGORIES_DOCUMENT[doc.categorie].toUpperCase()} · {doc.annee} · {LANGUES_DOCUMENT[doc.langue]}
                    </span>
                  </span>
                  <span aria-hidden="true">↓</span>
                </a>
              ))}
            </div>
          ) : (
            <p className="vide">{documents.vide}</p>
          )}
          <LienContenu valeur={documents.bouton} className="btn btn--encre" style={{ alignSelf: "flex-start", marginTop: 12 }} />
        </div>
      </section>
    ),
  };
  return <Sections page={c} rendus={rendus} />;
}
