import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";

import type { Route } from "./+types/accueil";
import { VideoDistante, idYoutube } from "~/components/Lecteur";
import { VideoFond } from "~/components/VideoFond";
import { CarteChiffre, CarteGabon, type PointGabon } from "~/components/Ui";
import { adresse, LienContenu, Sections, useContenu, type Resolveur } from "~/contenus/rendu";
import type { DocContenu, Element, ImageContenu } from "~/contenus/types";
import { chargerContenu, chargerOuRepli, pageVide } from "~/lib/api.server";
import { date, n2, sourceChiffre, TYPES_ACTUALITE } from "~/lib/format";
import { projeter } from "~/lib/gabon";
import { textes, useLang } from "~/lib/i18n";
import { lien } from "~/lib/navigation";
import type { Actualite, AssociationResume, Carte, Chiffre, Document, Jalon, Lang, Page } from "~/lib/types";

export function meta({ params }: Route.MetaArgs) {
  const t = textes((params.lang as Lang) ?? "fr");
  return [
    { title: "Blessings of the Forest · Protéger l'iboga" },
    { name: "description", content: `${t.devise} ONG gabonaise de plaidoyer pour l'iboga, les savoirs traditionnels et les droits des communautés Bwete.` },
  ];
}

export async function loader({ request, params }: Route.LoaderArgs) {
  const lang = params.lang as Lang;
  const [contenu, chiffres, jalons, evenements, actualites, associations, carte, documents, guides] = await Promise.all([
    chargerContenu(request, lang, "accueil"),
    chargerOuRepli<Chiffre[]>(request, lang, "chiffres/", []),
    chargerOuRepli<Jalon[]>(request, lang, "jalons/", []),
    chargerOuRepli<Page<Actualite>>(request, lang, "actualites/", pageVide(), { query: { type: "evenement", a_venir: true } }),
    chargerOuRepli<Page<Actualite>>(request, lang, "actualites/", pageVide()),
    chargerOuRepli<AssociationResume[]>(request, lang, "associations/", []),
    chargerOuRepli<Carte>(request, lang, "associations/carte/", { type: "FeatureCollection", features: [] }),
    chargerOuRepli<Page<Document>>(request, lang, "documents/", pageVide()),
    chargerOuRepli<Page<Document>>(request, lang, "documents/", pageVide(), { query: { categorie: "guide" } }),
  ]);

  // Les chiffres de la rubrique « Accueil » d'abord, puis l'ancrage terrain, rubrique par rubrique.
  const ordre = ["accueil", "plante", "projets", "savoirs", "communautes", "plaidoyer", "rapports"];
  const mosaique = chiffres
    .filter((c) => ordre.includes(c.rubrique))
    .sort((a, b) => ordre.indexOf(a.rubrique) - ordre.indexOf(b.rubrique))
    .slice(0, 11);

  const decret = jalons.find((j) => /0239/.test(j.titre)) ?? null;
  const fichierDecret = decret?.document ? documents.results.find((d) => d.slug === decret.document!.slug)?.fichier ?? null : null;
  const rapport = documents.results.find((d) => d.categorie === "rapport") ?? null;
  const villages = chiffres.find((c) => c.rubrique === "projets" && /villag|aldea/i.test(c.libelle)) ?? null;
  const assos = associations.filter((a) => a.type_marqueur === "association");

  return {
    contenu,
    mosaique,
    decret,
    fichierDecret,
    rapport,
    guide: guides.results[0]?.fichier ?? null,
    evenement: evenements.results[0] ?? null,
    derniere: actualites.results[0] ?? null,
    nbAssociations: assos.length,
    nbProvinces: new Set(assos.map((a) => a.province?.slug).filter(Boolean)).size,
    villages,
    points: carte.features.map((f): PointGabon => ({
      id: f.properties.slug,
      nom: f.properties.nom,
      type: f.properties.type_marqueur,
      ...projeter(f.geometry.coordinates[0], f.geometry.coordinates[1]),
    })),
  };
}

// Position du visage de l'intervenant dans les vidéos connues (proportions de l'image), gardé visible sur mobile.
const VISAGES: Record<string, { x: number; y: number }> = {
  "GSs-BVy2MC0": { x: 0.52, y: 0.27 },
  ELLpdhdQB1Y: { x: 0.58, y: 0.3 },
};
const VIDEO_PAR_DEFAUT = "GSs-BVy2MC0";

type Scene = Element & {
  k: string;
  titre: string;
  texte: string;
  legende: string;
  photo: ImageContenu | null;
  cadrage: string;
  lien1: { libelle: string; url: string };
  lien2: { libelle: string; url: string };
  points: string;
  bouton1: { libelle: string; url: string };
  bouton2: { libelle: string; url: string };
};

/** Points clés d'une scène : une ligne « Titre | explication » par point. */
function points(texte: string): { t: string; d: string }[] {
  return (texte ?? "")
    .split("\n")
    .map((l) => l.split("|"))
    .filter((p) => p[0]?.trim())
    .map(([t, ...d]) => ({ t: t.trim(), d: d.join("|").trim() }));
}

function LegendeScene({ scene, resolveur }: { scene: Scene; resolveur: Resolveur }) {
  return (
    <figcaption className="recit-cadre__legende">
      {scene.legende}
      {(scene.lien1?.libelle || scene.lien2?.libelle) && (
        <span className="recit-cadre__liens">
          {[scene.lien1, scene.lien2].map((l, i) => (
            <LienContenu key={i} valeur={l} resolveur={resolveur} suffixe={l?.url?.startsWith("document:") ? " (PDF)" : " →"} />
          ))}
        </span>
      )}
    </figcaption>
  );
}

function PhotoRecit({ scene, visible, tailles, chargement }: { scene: Scene; visible: boolean; tailles: string; chargement: "eager" | "lazy" }) {
  if (!scene.photo?.url) return null;
  const versions = scene.photo.variantes ? Object.entries(scene.photo.variantes).map(([l, u]) => `${u} ${l}w`).join(", ") : undefined;
  return (
    <img
      src={scene.photo.url}
      srcSet={versions}
      sizes={versions ? tailles : undefined}
      alt={scene.photo.alt || scene.legende}
      loading={chargement}
      decoding="async"
      className="recit-cadre__photo"
      style={{ objectPosition: scene.cadrage, opacity: visible ? 1 : 0 }}
      aria-hidden={visible ? undefined : true}
    />
  );
}

function Recit({ scenes, resolveur }: { scenes: Scene[]; resolveur: Resolveur }) {
  const [etape, setEtape] = useState(0);
  const conteneur = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const articles = conteneur.current?.querySelectorAll<HTMLElement>("[data-step]");
    if (!articles?.length) return;
    const o = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setEtape(Number((e.target as HTMLElement).dataset.step))), {
      rootMargin: "-45% 0px -45% 0px",
    });
    articles.forEach((a) => o.observe(a));
    return () => o.disconnect();
  }, [scenes.length]);
  if (scenes.length === 0) return null;
  const scene = scenes[Math.min(etape, scenes.length - 1)];
  return (
    <section aria-label="Pourquoi protéger l'iboga" className="sec--vert" style={{ padding: "0 var(--gouttiere)" }}>
      <div className="wrap" style={{ display: "flex", gap: "clamp(32px,5vw,80px)" }}>
        <div className="desk" style={{ flex: "0 0 46%" }}>
          <div className="pile" style={{ position: "sticky", top: 110, padding: "40px 0", gap: 16 }}>
            <div style={{ display: "flex", gap: 6 }}>
              {scenes.map((s, i) => (
                <span key={s._id} style={{ flex: 1, height: 3, borderRadius: 2, background: etape >= i ? "var(--orange)" : "rgba(243,239,228,.2)", transition: "background .4s" }} />
              ))}
            </div>
            <figure className="recit-cadre" style={{ aspectRatio: "4/5", maxHeight: "62vh", width: "100%" }}>
              {/* Les photos sont superposées : celle de la scène lue apparaît en fondu. */}
              {scenes.map((s, i) => (
                <PhotoRecit key={s._id} scene={s} visible={i === etape} tailles="(min-width: 1120px) 46vw, 100vw" chargement={i === 0 ? "eager" : "lazy"} />
              ))}
              <span className="recit-cadre__voile" aria-hidden="true" />
              <span className="serif recit-cadre__numero" aria-hidden="true">
                {n2(etape)}
                <span style={{ fontSize: 24, color: "var(--clair)" }}> / {n2(scenes.length - 1)}</span>
              </span>
              <LegendeScene scene={scene} resolveur={resolveur} />
            </figure>
          </div>
        </div>
        <div ref={conteneur} style={{ flex: 1, minWidth: 0 }}>
          {scenes.map((s, i) => (
            <article key={s._id} data-step={i} className="pile recit-etape" style={{ opacity: etape === i ? 1 : undefined }}>
              <figure className="recit-cadre mob" style={{ aspectRatio: "4/3" }}>
                <PhotoRecit scene={s} visible tailles="100vw" chargement="lazy" />
                <span className="recit-cadre__voile" aria-hidden="true" />
                <LegendeScene scene={s} resolveur={resolveur} />
              </figure>
              <p className="kicker">{s.k}</p>
              <h2 className="h2" style={{ lineHeight: 1.08 }}>
                {s.titre}
              </h2>
              <p style={{ fontSize: 18, lineHeight: 1.65, color: "var(--clair-2)", maxWidth: "52ch" }}>{s.texte}</p>
              {points(s.points).length > 0 && (
                <div className="pile">
                  {points(s.points).map((p) => (
                    <div key={p.t} style={{ display: "grid", gridTemplateColumns: "minmax(120px,170px) 1fr", gap: 16, padding: "16px 0", borderTop: "1px solid var(--filet-clair)" }}>
                      <strong className="serif" style={{ fontSize: 22, fontWeight: 500 }}>
                        {p.t}
                      </strong>
                      <span style={{ fontSize: 16, lineHeight: 1.55, color: "var(--clair-2)" }}>{p.d}</span>
                    </div>
                  ))}
                </div>
              )}
              {(s.bouton1?.libelle || s.bouton2?.libelle) && (
                <div className="rangee">
                  <LienContenu valeur={s.bouton1} className="btn btn--orange" />
                  <LienContenu valeur={s.bouton2} className="btn btn--contour-clair" />
                </div>
              )}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function Video({ v }: { v: Record<string, any> }) {
  const lang = useLang();
  const [sousTitres, setSousTitres] = useState(true);
  if (!v.url) return null;
  return (
    <section className="sec sec--vert">
      <div className="wrap pile" style={{ gap: 20 }}>
        <div className="entete-sec">
          <h2 className="h2" style={{ fontSize: "clamp(30px,3.2vw,46px)" }}>
            {v.titre}
          </h2>
          <button type="button" className="btn btn--contour-clair btn--sm" aria-pressed={sousTitres} onClick={() => setSousTitres((s) => !s)} style={{ fontSize: 14, fontWeight: 400 }}>
            {sousTitres ? "Sous-titres FR : activés" : "Sous-titres FR : désactivés"}
          </button>
        </div>
        <VideoDistante url={v.url} titre={v.titre_video} options={`&hl=${lang}${sousTitres ? `&cc_load_policy=1&cc_lang_pref=${lang}` : ""}`} mention={v.mention} />
        <LienContenu valeur={v.tous} style={{ color: "var(--papier)", alignSelf: "flex-start" }} />
      </div>
    </section>
  );
}

export default function Accueil({ loaderData: d }: Route.ComponentProps) {
  const lang = useLang();
  const c = useContenu("accueil", d.contenu as DocContenu);
  const { hero, decret, chiffres, actualite_carte: ac, portes, video, partenaires } = c.s;
  const resolveur: Resolveur = { "document:guide": d.guide };
  const sourceMosaique = d.mosaique[0] ? sourceChiffre(d.mosaique[0], lang) : "";
  const evt = d.evenement ?? d.derniere;
  const idVideo = idYoutube(String(hero.video ?? "")) ?? (/^[\w-]{11}$/.test(String(hero.video ?? "")) ? String(hero.video) : VIDEO_PAR_DEFAUT);

  const rendus = {
    hero: () => (
      <section className="sec--vert" style={{ position: "relative", minHeight: "clamp(600px,58vw,780px)", display: "flex", alignItems: "flex-end", overflow: "hidden" }}>
        <VideoFond id={idVideo} debut={Number(hero.debut) || 0} sujet={VISAGES[idVideo]} titre={hero.credit || hero.titre} />
        <div
          className="accueil-hero__voile"
          style={{ position: "absolute", inset: 0, background: "linear-gradient(90deg,rgba(27,51,19,.8) 0%,rgba(27,51,19,.45) 45%,rgba(27,51,19,.1) 75%),linear-gradient(180deg,rgba(53,108,36,.25) 0%,rgba(53,108,36,.35) 50%,rgba(53,108,36,.95) 92%)" }}
        />
        {hero.credit && (
          <a className="mono desk credit-video" href={`https://www.youtube.com/watch?v=${idVideo}`} target="_blank" rel="noopener">
            {String(hero.credit).toUpperCase()} ↗
          </a>
        )}
        <div className="pile accueil-hero__contenu" style={{ position: "relative", width: "100%", maxWidth: 1280, margin: "0 auto", gap: 28 }}>
          <p className="kicker" style={{ letterSpacing: ".16em", color: "var(--vert-pale)" }}>
            {hero.kicker}
          </p>
          <h1 className="h1" style={{ fontSize: "clamp(42px,6.6vw,104px)", letterSpacing: "-.015em", maxWidth: "15ch" }}>
            {hero.titre}
          </h1>
          <p style={{ fontSize: "clamp(17px,1.5vw,21px)", lineHeight: 1.55, color: "var(--clair-2)", maxWidth: "58ch" }}>{hero.texte}</p>
          <div className="rangee">
            <LienContenu valeur={hero.bouton1} className="btn btn--orange btn--lg" />
            <LienContenu valeur={hero.bouton2} className="btn btn--contour-clair btn--lg" />
          </div>
          {hero.defilement && (
            <p className="mono" style={{ letterSpacing: ".12em", color: "var(--clair)", textTransform: "uppercase" }}>
              {hero.defilement}
            </p>
          )}
        </div>
      </section>
    ),
    recit: () => <Recit scenes={(c.s.recit.scenes ?? []) as Scene[]} resolveur={resolveur} />,
    decret: () => (
      <section className="sec sec--olive">
        <div data-reveal="1" className="wrap grille" style={{ ["--min" as string]: "380px", gap: "clamp(24px,4vw,64px)", alignItems: "end", borderTop: "3px solid var(--encre)", paddingTop: 28 }}>
          <div className="pile" style={{ gap: 14 }}>
            <p className="kicker" style={{ color: "var(--encre)" }}>
              {decret.kicker}
            </p>
            <h2 className="h2" style={{ fontSize: "clamp(36px,4.6vw,68px)", lineHeight: 1.02 }}>
              {decret.titre}
            </h2>
          </div>
          <div className="pile" style={{ gap: 18 }}>
            <p style={{ fontSize: 18, lineHeight: 1.6, color: "var(--encre-2)", maxWidth: "52ch" }}>
              {decret.texte ||
                d.decret?.description ||
                "Le Gabon reconnaît officiellement l'iboga comme ressource stratégique. Ce décret est une étape du plaidoyer mené par BOTF. Il doit maintenant se traduire en protection effective sur le terrain."}
            </p>
            <div className="rangee">
              {d.fichierDecret && decret.bouton_pdf && (
                <a className="btn btn--encre" href={d.fichierDecret} target="_blank" rel="noopener">
                  {decret.bouton_pdf}
                </a>
              )}
              <LienContenu valeur={decret.bouton} className="btn btn--contour" />
            </div>
          </div>
        </div>
      </section>
    ),
    chiffres: () =>
      d.mosaique.length > 0 && (
        <section className="sec sec--vert">
          <div className="wrap pile" style={{ gap: 36 }}>
            <div className="entete-sec">
              <h2 className="h2" style={{ maxWidth: "18ch" }}>
                {chiffres.titre}
              </h2>
              <p className="mono" style={{ fontSize: 12, color: "var(--clair)", maxWidth: "40ch" }}>
                {sourceMosaique}
              </p>
            </div>
            <div className="mosaique">
              {d.mosaique.map((x) => (
                <CarteChiffre key={x.id} chiffre={x} sourceCommune={sourceMosaique} />
              ))}
              {d.rapport ? (
                <a href={d.rapport.fichier} target="_blank" rel="noopener" className="chiffre" style={{ background: "var(--foret-2)", justifyContent: "space-between", textDecoration: "none", color: "var(--papier)" }}>
                  <span className="serif" style={{ fontSize: "clamp(19px,1.8vw,26px)", lineHeight: 1.15 }}>
                    Lire : {d.rapport.titre}
                  </span>
                  <span aria-hidden="true" style={{ fontSize: 24 }}>
                    →
                  </span>
                </a>
              ) : (
                <Link to={lien(lang, "a-propos#ressources")} className="chiffre" style={{ background: "var(--foret-2)", justifyContent: "space-between", textDecoration: "none", color: "var(--papier)" }}>
                  <span className="serif" style={{ fontSize: "clamp(19px,1.8vw,26px)", lineHeight: 1.15 }}>
                    {chiffres.rapports}
                  </span>
                  <span aria-hidden="true" style={{ fontSize: 24 }}>
                    →
                  </span>
                </Link>
              )}
            </div>
          </div>
        </section>
      ),
    actualite_carte: () => (
      <section className="sec sec--papier">
        <div className="wrap grille" style={{ ["--min" as string]: "420px" }}>
          {evt && (
            <article data-reveal="1" className="pile" style={{ background: "var(--papier-2)", borderRadius: 6, padding: "clamp(24px,3vw,44px)", gap: 18 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                <span className="kicker" style={{ letterSpacing: ".12em" }}>
                  {d.evenement ? ac.evenement : ac.derniere}
                </span>
                <span className="mono" style={{ fontSize: 12, border: "1px solid var(--encre)", borderRadius: 999, padding: "3px 10px" }}>
                  {d.evenement
                    ? [date(evt.date_debut, lang), evt.lieu].filter(Boolean).join(" · ") || "Date et lieu à confirmer"
                    : `${TYPES_ACTUALITE[lang][evt.type]} · ${date(evt.date_publication, lang)}`}
                </span>
              </div>
              <h2 className="serif" style={{ fontWeight: 400, fontSize: "clamp(34px,3.6vw,52px)", lineHeight: 1.04 }}>
                {evt.titre}
              </h2>
              {evt.resume && <p style={{ fontSize: 17, lineHeight: 1.6, color: "var(--encre-2)" }}>{evt.resume}</p>}
              {evt.role_botf && (
                <div className="pile" style={{ borderTop: "1px solid rgba(23,32,26,.16)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "12px 0", fontSize: 15 }}>
                    <span>Rôle de BOTF</span>
                    <strong style={{ fontWeight: 600 }}>{evt.role_botf}</strong>
                  </div>
                </div>
              )}
              <div className="rangee" style={{ marginTop: "auto" }}>
                <Link className="btn btn--encre" to={lien(lang, `actualites/${evt.slug}`)}>
                  {d.evenement ? ac.bouton_evenement : ac.bouton_actualite}
                </Link>
                <LienContenu valeur={ac.soutenir} className="btn btn--orange" />
              </div>
            </article>
          )}
          <Link
            data-reveal="1"
            to={lien(lang, "projets")}
            aria-label="Ouvrir la carte des projets et associations"
            className="carte-projets"
            style={{ background: "var(--vert)", color: "var(--papier)", borderRadius: 6, padding: "clamp(24px,3vw,44px)", display: "flex", gap: 20, flexWrap: "wrap", textDecoration: "none", alignItems: "stretch" }}
          >
            <div className="pile" style={{ flex: "1 1 200px", gap: 14 }}>
              <span className="kicker" style={{ letterSpacing: ".12em", color: "var(--vert-pale)" }}>
                {ac.carte}
              </span>
              <span className="serif" style={{ fontSize: "clamp(30px,3vw,42px)", lineHeight: 1.08 }}>
                {[`${d.nbAssociations} associations`, d.villages ? `${Math.round(parseFloat(d.villages.valeur))} villages` : null, d.nbProvinces ? `${d.nbProvinces} provinces` : null]
                  .filter(Boolean)
                  .join(", ")}
              </span>
              <span style={{ marginTop: "auto", fontWeight: 600 }}>{ac.carte_lien}</span>
            </div>
            <CarteGabon points={d.points} fond="#1B3313" label="" style={{ flex: "1 1 180px", maxHeight: 300, width: "auto" }} />
          </Link>
        </div>
      </section>
    ),
    portes: () => (
      <section className="sec--papier" style={{ padding: "0 var(--gouttiere) clamp(56px,8vw,120px)" }}>
        <div className="wrap pile" style={{ gap: 28 }}>
          <h2 className="h2">{portes.titre}</h2>
          <div className="grille" style={{ ["--min" as string]: "280px", gap: 0, borderTop: "1px solid var(--encre)" }}>
            {(portes.portes as (Element & { qui: string; quoi: string; vers: string })[]).map((p, i) => (
              <Link key={p._id} to={adresse(p.vers, lang) ?? lien(lang)} className="porte">
                <span className="mono" style={{ fontSize: 12, color: "var(--vert)", paddingTop: 6 }}>
                  {n2(i)}
                </span>
                <span className="pile" style={{ flex: 1, gap: 6 }}>
                  <strong className="serif" style={{ fontSize: 25, fontWeight: 500, lineHeight: 1.1 }}>
                    {p.qui}
                  </strong>
                  <span style={{ fontSize: 15, lineHeight: 1.45, color: "var(--gris)" }}>{p.quoi}</span>
                </span>
                <span aria-hidden="true" style={{ fontSize: 20, paddingTop: 4 }}>
                  →
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    ),
    video: () => <Video v={video} />,
    partenaires: () => (
      <section className="sec--papier" style={{ padding: "clamp(40px,5vw,72px) var(--gouttiere)" }}>
        <div className="wrap pile" style={{ gap: 20 }}>
          <h2 className="mono" style={{ fontSize: 12, fontWeight: 400, letterSpacing: ".12em", color: "var(--gris)", textTransform: "uppercase" }}>
            {partenaires.titre}
          </h2>
          <ul className="partenaires">
            {(partenaires.partenaires as (Element & { nom: string; logo: ImageContenu | null; url: string })[]).map((p) => {
              const href = adresse(p.url, lang);
              const contenu = (
                <>
                  {p.logo?.url && <img src={p.logo.url} alt="" width={120} height={120} loading="lazy" decoding="async" />}
                  <span>{p.nom}</span>
                </>
              );
              return (
                <li key={p._id}>
                  {href?.startsWith(`/${lang}`) ? (
                    <Link to={href} className="partenaire">
                      {contenu}
                    </Link>
                  ) : href ? (
                    <a href={href} target="_blank" rel="noopener" className="partenaire">
                      {contenu}
                    </a>
                  ) : (
                    <span className="partenaire">{contenu}</span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    ),
  };

  return <Sections page={c} rendus={rendus} />;
}
