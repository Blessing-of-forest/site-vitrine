import { useMemo, useState } from "react";
import { Link, type ShouldRevalidateFunctionArgs, useSearchParams } from "react-router";

import type { Route } from "./+types/projets";
import { Domestication, repartirChiffres } from "~/components/Domestication";
import { CarteGabon, IconeMarqueur, Image, type PointGabon } from "~/components/Ui";
import { charger, chargerContenu, chargerOuRepli } from "~/lib/api.server";
import { MARQUEURS } from "~/lib/format";
import { projeter } from "~/lib/gabon";
import { useLang, useTextes } from "~/lib/i18n";
import { lien } from "~/lib/navigation";
import { ImageContenu, LienContenu, Paragraphes as ParagraphesContenu, TexteMd, useContenu } from "~/contenus/rendu";
import type { DocContenu, Element, ImageContenu as ImageType } from "~/contenus/types";

import type { AssociationResume, Carte, Chiffre, Lang, Referentiel, TypeMarqueur } from "~/lib/types";

export const meta: Route.MetaFunction = () => [
  { title: "Projets à impact et associations accompagnées · Blessings of the Forest" },
  { name: "description", content: "Les cinq axes d'action de BOTF auprès des communautés gardiennes de l'iboga, et la carte des associations, temples et sites de plantation accompagnés." },
];

export async function loader({ request, params }: Route.LoaderArgs) {
  const lang = params.lang as Lang;
  const [contenu, associations, carte, provinces, domaines, rites, chiffres] = await Promise.all([
    chargerContenu(request, lang, "projets"),
    charger<AssociationResume[]>(request, lang, "associations/"),
    chargerOuRepli<Carte>(request, lang, "associations/carte/", { type: "FeatureCollection", features: [] }),
    chargerOuRepli<Referentiel[]>(request, lang, "provinces/", []),
    chargerOuRepli<Referentiel[]>(request, lang, "domaines/", []),
    chargerOuRepli<Referentiel[]>(request, lang, "rites/", []),
    chargerOuRepli<Chiffre[]>(request, lang, "chiffres/", [], { query: { rubrique: "plante" } }),
  ]);
  const positions = Object.fromEntries(carte.features.map((f) => [f.properties.slug, projeter(...f.geometry.coordinates)]));
  return { contenu, associations: associations.map((a) => ({ ...a, position: positions[a.slug] ?? null })), provinces, domaines, rites, ...repartirChiffres(chiffres) };
}

// Les filtres ne changent que l'affichage : inutile de réinterroger l'API.
export function shouldRevalidate({ currentUrl, nextUrl, formMethod, defaultShouldRevalidate }: ShouldRevalidateFunctionArgs) {
  if (!formMethod && currentUrl.pathname === nextUrl.pathname) return false;
  return defaultShouldRevalidate;
}

const TYPES = Object.keys(MARQUEURS) as TypeMarqueur[];

type Axe = Element & { titre: string; texte: string; photo: ImageType | null; legende: string };

const NOTES: Record<TypeMarqueur, string> = {
  temple: "Localisation volontairement approximative pour protéger les lieux de culte.",
  plantation: "Site de plantation suivi avec le village partenaire.",
  tournee: "Étape de la tournée nationale de sensibilisation.",
  association: "Association partenaire. Localisation à l'échelle du village.",
};

export default function Projets({ loaderData: d }: Route.ComponentProps) {
  const lang = useLang();
  const tr = useTextes();
  const page = useContenu("projets", d.contenu as DocContenu);
  const { entete, intro, axes, domestication } = page.s;
  const [params, setParams] = useSearchParams();
  const [selection, setSelection] = useState<string | null>(null);
  const [survol, setSurvol] = useState<string | null>(null);
  const [onglet, setOnglet] = useState<"carte" | "liste">("carte");

  const province = params.get("province") ?? "";
  const domaine = params.get("domaine") ?? "";
  const rite = params.get("rite") ?? "";
  const types = new Set((params.get("types") ?? TYPES.join(",")).split(",").filter(Boolean) as TypeMarqueur[]);

  const filtrer = (cle: string, valeur: string) => {
    setSelection(null);
    setParams(
      (p) => {
        if (valeur) p.set(cle, valeur);
        else p.delete(cle);
        return p;
      },
      { replace: true, preventScrollReset: true },
    );
  };
  const basculerType = (t: TypeMarqueur) => {
    const suivant = new Set(types);
    if (suivant.has(t)) suivant.delete(t);
    else suivant.add(t);
    filtrer("types", suivant.size === TYPES.length ? "" : [...suivant].join(","));
  };

  const resultats = useMemo(
    () =>
      d.associations.filter(
        (a) =>
          types.has(a.type_marqueur) &&
          (!province || a.province?.slug === province) &&
          (!domaine || a.domaines.some((x) => x.slug === domaine)) &&
          (!rite || a.rites.some((x) => x.slug === rite)),
      ),
    [d.associations, province, domaine, rite, [...types].join()],
  );
  const points: PointGabon[] = resultats.filter((a) => a.position).map((a) => ({ id: a.slug, nom: a.nom, type: a.type_marqueur, ...a.position! }));
  const choisie = resultats.find((a) => a.slug === selection);
  const presents = TYPES.filter((t) => d.associations.some((a) => a.type_marqueur === t));

  const listeAxes = page.visible("axes") ? ((axes.axes ?? []) as Axe[]) : [];
  const sommaire = [...(page.visible("intro") ? [{ id: "resume", numero: "", nom: tr.resume }] : []), ...listeAxes.map((axe, i) => ({ id: `axe-${i + 1}`, numero: `${tr.axe} ${i + 1}`, nom: axe.titre }))];
  return (
    <>
    <section className="sec--vert" style={{ padding: "clamp(40px,5vw,72px) clamp(16px,4vw,64px) clamp(36px,4vw,56px)" }}>
      <div className="pile" style={{ maxWidth: 1320, margin: "0 auto", gap: 20 }}>
        <p className="kicker">
          {entete.kicker} · {new Set(d.associations.map((a) => a.province?.slug).filter(Boolean)).size} provinces
        </p>
        <h1 className="h1" style={{ fontSize: "clamp(38px,4.8vw,72px)", maxWidth: "20ch" }}>
          {entete.titre}
        </h1>
      </div>
    </section>
    {sommaire.length > 0 && (
      <section className="sec--court sec--papier">
        <div className="wrap" style={{ display: "flex", gap: "clamp(32px,5vw,80px)", alignItems: "flex-start" }}>
        <nav aria-label={tr.sommaire} className="desk pile" style={{ flex: "0 0 230px", position: "sticky", top: 140, borderTop: "1px solid var(--encre)" }}>
          {sommaire.map((x) => (
            <a key={x.id} href={`#${x.id}`} className="chapitre">
              {x.numero && (
                <span className="mono" style={{ flex: "0 0 auto", fontSize: 12, lineHeight: 1.9, color: "var(--vert)" }}>
                  {x.numero}
                </span>
              )}
              {x.nom}
            </a>
          ))}
        </nav>
        <div className="pile axes-corps">
        {page.visible("intro") && (
          <div id="resume" className="pile axe-ancre" style={{ gap: 14 }}>
            <p className="kicker">{tr.resume}</p>
            <TexteMd texte={intro.texte} className="axe__texte axe__resume" />
          </div>
        )}
        <ol className="axes">
          {listeAxes.map((axe, i) => (
            <li key={axe._id} id={`axe-${i + 1}`} className="axe-ligne axe-ancre">
              <div className="axe" data-reveal="1">
                <div className="pile" style={{ gap: 14 }}>
                  <p className="kicker">{tr.axe} {i + 1}</p>
                  <h2 className="h2" style={{ fontSize: "clamp(28px,3vw,42px)" }}>{axe.titre}</h2>
                  <TexteMd texte={axe.texte} className="axe__texte" />
                </div>
                {axe.photo?.url && (
                  <figure className="pile" style={{ gap: 8, margin: 0 }}>
                    <ImageContenu image={axe.photo} className="axe__photo" tailles="(min-width: 1120px) 520px, 100vw" />
                    {axe.legende && <figcaption className="source">{axe.legende}</figcaption>}
                  </figure>
                )}
              </div>
              {i === 0 && page.visible("domestication") && (
                <div className="surface-sombre axe-domestication">
                  <Domestication v={domestication} pieds={d.pieds} autres={d.autres} />
                </div>
              )}
            </li>
          ))}
        </ol>
        </div>
        </div>
      </section>
    )}
    <section className="sec--vert" style={{ padding: "clamp(40px,5vw,72px) clamp(16px,4vw,64px) clamp(48px,6vw,96px)" }}>
      <div className="pile" style={{ maxWidth: 1320, margin: "0 auto", gap: 24 }}>
        {entete.texte && (
          <p style={{ fontSize: 15, lineHeight: 1.5, color: "var(--clair)", maxWidth: "70ch" }}>
            {entete.texte}
          </p>
        )}

        <div className="filtres filtres--sombre">
          <label>
            Province
            <select value={province} onChange={(e) => filtrer("province", e.target.value)}>
              <option value="">Toutes les provinces</option>
              {d.provinces.map((p) => (
                <option key={p.slug} value={p.slug}>
                  {p.nom}
                </option>
              ))}
            </select>
          </label>
          <label>
            Domaine d'activité
            <select value={domaine} onChange={(e) => filtrer("domaine", e.target.value)}>
              <option value="">Tous les domaines</option>
              {d.domaines.map((p) => (
                <option key={p.slug} value={p.slug}>
                  {p.nom}
                </option>
              ))}
            </select>
          </label>
          <label>
            Peuple ou rite
            <select value={rite} onChange={(e) => filtrer("rite", e.target.value)}>
              <option value="">Tous</option>
              {d.rites.map((p) => (
                <option key={p.slug} value={p.slug}>
                  {p.nom}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="btn btn--contour-clair"
            style={{ borderRadius: 6, minHeight: 44, padding: "0 16px", fontWeight: 400 }}
            onClick={() => {
              setSelection(null);
              setParams(new URLSearchParams(), { replace: true, preventScrollReset: true });
            }}
          >
            Réinitialiser
          </button>
        </div>

        <div role="group" aria-label="Types de lieux" style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
          {presents.map((t) => (
            <button key={t} type="button" className="puce puce--sombre" aria-pressed={types.has(t)} onClick={() => basculerType(t)} style={{ minHeight: 40, padding: "0 14px" }}>
              <span style={{ opacity: types.has(t) ? 1 : 0.35, display: "flex" }}>
                <IconeMarqueur type={t} />
              </span>
              {MARQUEURS[t].label}{" "}
              <span className="mono" style={{ fontSize: 12, opacity: 0.8 }}>
                {d.associations.filter((a) => a.type_marqueur === t).length}
              </span>
            </button>
          ))}
          <span role="status" className="etat" style={{ marginLeft: "auto" }}>
            {resultats.length} {resultats.length > 1 ? "résultats" : "résultat"}
          </span>
        </div>

        <div role="tablist" className="mob" style={{ display: "flex", border: "1px solid rgba(243,239,228,.3)", borderRadius: 999, padding: 3 }}>
          {(["carte", "liste"] as const).map((o) => (
            <button
              key={o}
              type="button"
              role="tab"
              aria-selected={onglet === o}
              onClick={() => setOnglet(o)}
              style={{ flex: 1, minHeight: 44, border: 0, borderRadius: 999, fontWeight: 600, cursor: "pointer", background: onglet === o ? "var(--papier)" : "transparent", color: onglet === o ? "var(--noir)" : "var(--papier)" }}
            >
              {o === "carte" ? "Carte" : `Liste (${resultats.length})`}
            </button>
          ))}
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 20, alignItems: "flex-start" }}>
          <div className={`surface-sombre ${onglet === "liste" ? "masque-mobile" : ""}`} style={{ position: "relative", flex: "1.3 1 420px", minWidth: 0, padding: 12 }}>
            <CarteGabon
              points={points}
              selection={selection}
              survol={survol}
              onSelection={setSelection}
              onSurvol={setSurvol}
              provinces={d.provinces}
              provinceActive={province}
              onProvince={(slug) => filtrer("province", province === slug ? "" : slug)}
              label="Carte du Gabon avec les projets, temples, sites de plantation et étapes de la tournée"
              style={{ maxHeight: 640 }}
            />
            {resultats.length === 0 && (
              <p style={{ position: "absolute", left: "50%", top: "45%", transform: "translateX(-50%)", background: "var(--vert)", padding: "12px 16px", borderRadius: 6, fontSize: 14 }}>
                Aucun résultat pour ces filtres.
              </p>
            )}
            {choisie && (
              <div role="dialog" aria-label="Aperçu" className="apercu">
                <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "flex-start" }}>
                  <span className="mono" style={{ display: "flex", alignItems: "center", gap: 8, letterSpacing: ".1em", color: "var(--vert)", textTransform: "uppercase" }}>
                    <IconeMarqueur type={choisie.type_marqueur} taille={14} contour="#17201A" />
                    {MARQUEURS[choisie.type_marqueur].label}
                  </span>
                  <button type="button" aria-label="Fermer l'aperçu" onClick={() => setSelection(null)} style={{ width: 36, height: 36, margin: "-8px -8px 0 0", border: 0, background: "transparent", fontSize: 20, cursor: "pointer" }}>
                    ×
                  </button>
                </div>
                <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
                  {choisie.logo && <Image src={choisie.logo} variantes={choisie.logo_variantes} alt="" tailles="56px" className="logo-asso" style={{ width: 56, height: 56 }} />}
                  <strong className="serif" style={{ fontSize: 26, fontWeight: 500, lineHeight: 1.1 }}>
                    {choisie.nom}
                  </strong>
                </div>
                <span style={{ fontSize: 14, color: "var(--gris)" }}>
                  {[choisie.village, choisie.province?.nom, choisie.rites.map((r) => r.nom).join(", ")].filter(Boolean).join(" · ")}
                </span>
                {choisie.domaines.length > 0 && <span style={{ fontSize: 14 }}>{choisie.domaines.map((x) => x.nom).join(" · ")}</span>}
                <p style={{ fontSize: 13, lineHeight: 1.5, color: "var(--gris)" }}>{NOTES[choisie.type_marqueur]}</p>
                <Link className="btn btn--encre btn--sm" style={{ alignSelf: "flex-start" }} to={lien(lang, `projets/${choisie.slug}`)}>
                  Voir la fiche →
                </Link>
              </div>
            )}
          </div>

          <div className={onglet === "carte" ? "masque-mobile" : ""} style={{ flex: "1 1 320px", minWidth: 0, background: "var(--fond)", color: "var(--encre)", borderRadius: 8, maxHeight: 700, overflowY: "auto" }}>
            <ul style={{ listStyle: "none", margin: 0, padding: 6 }}>
              {resultats.map((a) => (
                <li
                  key={a.slug}
                  onMouseEnter={() => setSurvol(a.slug)}
                  onMouseLeave={() => setSurvol(null)}
                  style={{ display: "flex", gap: 12, alignItems: "center", padding: 12, borderRadius: 6, borderBottom: "1px solid rgba(23,32,26,.1)", background: selection === a.slug ? "var(--papier-2)" : survol === a.slug ? "#F7F3EA" : "transparent" }}
                >
                  {a.logo ? (
                    <Image src={a.logo} variantes={a.logo_variantes} alt="" tailles="40px" className="logo-asso" style={{ width: 40, height: 40 }} />
                  ) : (
                    <span style={{ width: 40, display: "flex", justifyContent: "center", flex: "0 0 auto" }}>
                      <IconeMarqueur type={a.type_marqueur} taille={18} contour="#17201A" />
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setSelection(a.slug);
                      if (a.position) setOnglet("carte");
                    }}
                    disabled={!a.position}
                    title={a.position ? undefined : "Position non publiée"}
                    style={{ flex: 1, minWidth: 0, textAlign: "left", background: "none", border: 0, padding: 0, cursor: a.position ? "pointer" : "default", display: "flex", flexDirection: "column", gap: 3, color: "var(--encre)", minHeight: 44, justifyContent: "center" }}
                  >
                    <strong style={{ fontSize: 15, fontWeight: 600 }}>{a.nom}</strong>
                    <span style={{ fontSize: 13, color: "var(--gris)" }}>
                      {[MARQUEURS[a.type_marqueur].label, a.province?.nom, a.rites.map((r) => r.nom).join(", ") || null].filter(Boolean).join(" · ")}
                    </span>
                  </button>
                  <Link to={lien(lang, `projets/${a.slug}`)} aria-label={`Fiche : ${a.nom}`} className="puce" style={{ minHeight: 40, padding: "0 12px", fontSize: 13, flex: "0 0 auto" }}>
                    Fiche
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
    </>
  );
}
