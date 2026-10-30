import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";

import type { Route } from "./+types/accueil";
import { VideoDistante } from "~/components/Lecteur";
import { VideoFond } from "~/components/VideoFond";
import { CarteChiffre, CarteGabon, type PointGabon } from "~/components/Ui";
import { chargerOuRepli, pageVide } from "~/lib/api.server";
import { PARTENAIRES } from "~/lib/contenus";
import { date, n2, sourceChiffre, TYPES_ACTUALITE } from "~/lib/format";
import { projeter } from "~/lib/gabon";
import { textes, useLang, useTextes } from "~/lib/i18n";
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
  const [chiffres, jalons, evenements, actualites, associations, carte, documents, guides] = await Promise.all([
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

const SCENES = [
  {
    k: "01 · La plante",
    titre: "Un arbuste du sous-bois, lent à grandir",
    texte:
      "Tabernanthe iboga pousse dans le sous-bois des forêts d'Afrique centrale. Sa racine est au cœur des traditions Bwete. Un pied met plusieurs années à atteindre sa maturité : chaque pied arraché trop tôt est une perte durable.",
    legende: "Delphine Angue Minko et une jeune fille, plantation de jeunes plants d'iboga, association Ebyeng Edzuameniene (A2E)",
    liens: [
      { texte: "Guide de plantation", vers: "guide" },
      { texte: "Fiche A2E", vers: "projets/ebyeng-edzuameniene" },
    ],
    photo: "recit-plante",
    cadrage: "42% 60%",
    points: [],
  },
  {
    k: "02 · Les communautés Bwete",
    titre: "Des gardiens, des rites, une transmission",
    texte:
      "Le Bwete est une tradition spirituelle et initiatique transmise de génération en génération au Gabon. Missoko, Dissumba, Babongo, Benga/Myènè, Fang : chaque tradition garde ses lieux, ses savoirs et ses gardiens.",
    legende: "Maître Moubeyi Bouale, représentant l'ONG Maghanga Ma Nzambé, déclaration à Psychedelic Science 2025",
    liens: [
      { texte: "Voir la déclaration", vers: "temoignages#maitre-moubeyi-bouale-psychedelic-science-2025" },
      { texte: "Fiche Maghanga Ma Nzambé", vers: "projets/maghanga-ma-nzambe" },
    ],
    photo: "recit-communautes",
    cadrage: "50% 55%",
    points: [],
  },
  {
    k: "03 · Les menaces",
    titre: "Une plante convoitée, des droits ignorés",
    texte: "La demande étrangère pèse sur la ressource et sur les savoirs qui l'entourent.",
    legende: "Arbuste d'iboga portant des fruits, à hauteur d'un jeune garçon",
    liens: [],
    photo: "recit-menaces",
    cadrage: "38% 50%",
    points: [
      { t: "Surexploitation", d: "Des pieds sauvages sont arrachés avant maturité." },
      { t: "Trafic", d: "La racine quitte le pays par des circuits illégaux." },
      { t: "Biopiraterie", d: "Des brevets sont déposés sans consentement ni partage des bénéfices." },
    ],
  },
  {
    k: "04 · Le plaidoyer de BOTF",
    titre: "Porter la voix des communautés là où se prennent les décisions",
    texte:
      "BOTF défend l'iboga, les savoirs traditionnels et les droits des communautés Bwete auprès des institutions gabonaises et internationales. Le décret n°0239 du 22 mai 2026 fait de l'iboga un patrimoine stratégique national.",
    legende: "Plaidoyer de Maître Moubeyi Bouale, président de Maghanga Ma Nzambé, conférence d'Aspen, novembre 2025",
    liens: [],
    photo: "recit-plaidoyer",
    cadrage: "50% 25%",
    points: [],
    cta: true,
  },
];

// Vidéo de fond du bandeau d'accueil (YouTube) : intervention à la conférence Horizons 2026,
// lue à partir de 12 s, après le générique dont le texte gênerait la lecture du titre.
const VIDEO_BANDEAU = "ELLpdhdQB1Y";
// Visage de l'intervenante dans l'image (proportions de la largeur et de la hauteur), gardé visible sur mobile.
const VISAGE = { x: 0.58, y: 0.3 };

const PORTES = [
  { qui: "Institutions gabonaises", quoi: "Le décret, les notes de position, les Assises nationales.", vers: "plaidoyer" },
  { qui: "Communautés", quoi: "Les associations partenaires et la parole des communautés.", vers: "temoignages" },
  { qui: "Chercheurs et cliniques", quoi: "Ce que BOTF attend de la recherche et des cliniques.", vers: "plaidoyer/vision?acteur=chercheurs#acteurs" },
  { qui: "Organisations partenaires", quoi: "Rejoindre le réseau et signer la charte.", vers: "agir?onglet=partenaire" },
  { qui: "Bailleurs", quoi: "Les priorités à financer en 2026-2027.", vers: "plaidoyer/vision?acteur=bailleurs#acteurs" },
  { qui: "Médias", quoi: "Revue de presse, kit média, contacts.", vers: "actualites?type=presse" },
  { qui: "Jeunesse", quoi: "Transmission des savoirs, bourses, engagement.", vers: "iboga/savoirs" },
];

function LienInterneOuPdf({ href, pdf, ...reste }: { href: string; pdf: boolean; className: string; style: React.CSSProperties; children: React.ReactNode }) {
  return pdf ? <a href={href} target="_blank" rel="noopener" {...reste} /> : <Link to={href} {...reste} />;
}

/** Légende d'une scène, avec ses liens (fiche de l'association, guide, déclaration). */
function LegendeScene({ scene, guide }: { scene: (typeof SCENES)[number]; guide: string | null }) {
  const lang = useLang();
  const liens = scene.liens.filter((l) => l.vers !== "guide" || guide);
  return (
    <figcaption className="recit-cadre__legende">
      {scene.legende}
      {liens.length > 0 && (
        <span className="recit-cadre__liens">
          {liens.map((l) =>
            l.vers === "guide" ? (
              <a key={l.vers} href={guide!} target="_blank" rel="noopener">
                {l.texte} (PDF)
              </a>
            ) : (
              <Link key={l.vers} to={lien(lang, l.vers)}>
                {l.texte} →
              </Link>
            ),
          )}
        </span>
      )}
    </figcaption>
  );
}

function PhotoRecit({ scene, visible, tailles, chargement }: { scene: (typeof SCENES)[number]; visible: boolean; tailles: string; chargement: "eager" | "lazy" }) {
  return (
    <img
      src={`/photos/${scene.photo}-1280.webp`}
      srcSet={`/photos/${scene.photo}-640.webp 640w, /photos/${scene.photo}-1280.webp 1280w`}
      sizes={tailles}
      alt={scene.legende}
      loading={chargement}
      decoding="async"
      className="recit-cadre__photo"
      style={{ objectPosition: scene.cadrage, opacity: visible ? 1 : 0 }}
      aria-hidden={visible ? undefined : true}
    />
  );
}

function Recit({ guide }: { guide: string | null }) {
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
  }, []);
  const lang = useLang();
  const scene = SCENES[etape];
  return (
    <section aria-label="Pourquoi protéger l'iboga" className="sec--vert" style={{ padding: "0 var(--gouttiere)" }}>
      <div className="wrap" style={{ display: "flex", gap: "clamp(32px,5vw,80px)" }}>
        <div className="desk" style={{ flex: "0 0 46%" }}>
          <div className="pile" style={{ position: "sticky", top: 110, padding: "40px 0", gap: 16 }}>
            <div style={{ display: "flex", gap: 6 }}>
              {SCENES.map((_, i) => (
                <span key={i} style={{ flex: 1, height: 3, borderRadius: 2, background: etape >= i ? "var(--orange)" : "rgba(243,239,228,.2)", transition: "background .4s" }} />
              ))}
            </div>
            <figure className="recit-cadre" style={{ aspectRatio: "4/5", maxHeight: "62vh", width: "100%" }}>
              {/* Les quatre photos sont superposées : celle de la scène lue apparaît en fondu. */}
              {SCENES.map((s, i) => (
                <PhotoRecit key={s.photo} scene={s} visible={i === etape} tailles="(min-width: 1120px) 46vw, 100vw" chargement={i === 0 ? "eager" : "lazy"} />
              ))}
              <span className="recit-cadre__voile" aria-hidden="true" />
              <span className="serif recit-cadre__numero" aria-hidden="true">
                {n2(etape)}
                <span style={{ fontSize: 24, color: "var(--clair)" }}> / 04</span>
              </span>
              <LegendeScene scene={scene} guide={guide} />
            </figure>
          </div>
        </div>
        <div ref={conteneur} style={{ flex: 1, minWidth: 0 }}>
          {SCENES.map((s, i) => (
            <article key={i} data-step={i} className="pile recit-etape" style={{ opacity: etape === i ? 1 : undefined }}>
              <figure className="recit-cadre mob" style={{ aspectRatio: "4/3" }}>
                <PhotoRecit scene={s} visible tailles="100vw" chargement="lazy" />
                <span className="recit-cadre__voile" aria-hidden="true" />
                <LegendeScene scene={s} guide={guide} />
              </figure>
              <p className="kicker">{s.k}</p>
              <h2 className="h2" style={{ lineHeight: 1.08 }}>
                {s.titre}
              </h2>
              <p style={{ fontSize: 18, lineHeight: 1.65, color: "var(--clair-2)", maxWidth: "52ch" }}>{s.texte}</p>
              {s.points.length > 0 && (
                <div className="pile">
                  {s.points.map((p) => (
                    <div key={p.t} style={{ display: "grid", gridTemplateColumns: "minmax(120px,170px) 1fr", gap: 16, padding: "16px 0", borderTop: "1px solid var(--filet-clair)" }}>
                      <strong className="serif" style={{ fontSize: 22, fontWeight: 500 }}>
                        {p.t}
                      </strong>
                      <span style={{ fontSize: 16, lineHeight: 1.55, color: "var(--clair-2)" }}>{p.d}</span>
                    </div>
                  ))}
                </div>
              )}
              {s.cta && (
                <div className="rangee">
                  <Link className="btn btn--orange" to={lien(lang, "plaidoyer")}>
                    Voir notre plaidoyer
                  </Link>
                  <Link className="btn btn--contour-clair" to={lien(lang, "plaidoyer#frise")}>
                    Les jalons du plaidoyer
                  </Link>
                </div>
              )}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function Video() {
  const lang = useLang();
  const [sousTitres, setSousTitres] = useState(true);
  return (
    <section className="sec sec--vert">
      <div className="wrap pile" style={{ gap: 20 }}>
        <div className="entete-sec">
          <h2 className="h2" style={{ fontSize: "clamp(30px,3.2vw,46px)" }}>
            BOTF en vidéo
          </h2>
          <button type="button" className="btn btn--contour-clair btn--sm" aria-pressed={sousTitres} onClick={() => setSousTitres((s) => !s)} style={{ fontSize: 14, fontWeight: 400 }}>
            {sousTitres ? "Sous-titres FR : activés" : "Sous-titres FR : désactivés"}
          </button>
        </div>
        <VideoDistante
          url="https://www.youtube.com/watch?v=tAc2LCcZ4cU"
          titre="Conservation au Gabon : l'action de Blessings of the Forest pour l'iboga et la biodiversité"
          options={`&hl=${lang}${sousTitres ? `&cc_load_policy=1&cc_lang_pref=${lang}` : ""}`}
          mention="Vidéo sous-titrée · YouTube · chargement au clic"
        />
        <a href="https://www.youtube.com/@blessingsoftheforest/videos" target="_blank" rel="noopener" style={{ color: "var(--papier)", alignSelf: "flex-start" }}>
          Toutes les vidéos de BOTF
        </a>
      </div>
    </section>
  );
}

export default function Accueil({ loaderData: d }: Route.ComponentProps) {
  const lang = useLang();
  const t = useTextes();
  const sourceMosaique = d.mosaique[0] ? sourceChiffre(d.mosaique[0], lang) : "";
  const evt = d.evenement ?? d.derniere;
  return (
    <>
      <section className="sec--vert" style={{ position: "relative", minHeight: "clamp(600px,58vw,780px)", display: "flex", alignItems: "flex-end", overflow: "hidden" }}>
        <VideoFond id={VIDEO_BANDEAU} debut={12} sujet={VISAGE} titre="Before Ibogaine, There Was Eboghe : Paule-Prisca Ognigui Ebe, conférence Horizons 2026" />
        <div className="accueil-hero__voile" style={{ position: "absolute", inset: 0, background: "linear-gradient(90deg,rgba(27,51,19,.8) 0%,rgba(27,51,19,.45) 45%,rgba(27,51,19,.1) 75%),linear-gradient(180deg,rgba(53,108,36,.25) 0%,rgba(53,108,36,.35) 50%,rgba(53,108,36,.95) 92%)" }} />
        <a
          className="mono desk credit-video"
          href={`https://www.youtube.com/watch?v=${VIDEO_BANDEAU}`}
          target="_blank"
          rel="noopener"
        >
          VIDÉO : PAULE-PRISCA OGNIGUI EBE, CONFÉRENCE HORIZONS 2026 ↗
        </a>
        <div className="pile accueil-hero__contenu" style={{ position: "relative", width: "100%", maxWidth: 1280, margin: "0 auto", gap: 28 }}>
          <p className="kicker" style={{ letterSpacing: ".16em", color: "var(--vert-pale)" }}>
            ONG gabonaise de plaidoyer · Iboga · Savoirs · Droits
          </p>
          <h1 className="h1" style={{ fontSize: "clamp(42px,6.6vw,104px)", letterSpacing: "-.015em", maxWidth: "15ch" }}>
            {t.devise}
          </h1>
          <p style={{ fontSize: "clamp(17px,1.5vw,21px)", lineHeight: 1.55, color: "var(--clair-2)", maxWidth: "58ch" }}>
            Blessings of the Forest défend l'iboga, les savoirs traditionnels qui l'entourent et les droits des communautés Bwete qui les transmettent, au Gabon et sur la scène internationale.
          </p>
          <div className="rangee">
            <Link className="btn btn--orange btn--lg" to={lien(lang, "iboga")}>
              Comprendre l'enjeu
            </Link>
            <Link className="btn btn--contour-clair btn--lg" to={lien(lang, "plaidoyer")}>
              Notre plaidoyer
            </Link>
          </div>
          <p className="mono" style={{ letterSpacing: ".12em", color: "var(--clair)" }}>
            ↓ FAIRE DÉFILER · 4 SCÈNES
          </p>
        </div>
      </section>

      <Recit guide={d.guide} />

      <section className="sec sec--olive">
        <div data-reveal="1" className="wrap grille" style={{ ["--min" as string]: "380px", gap: "clamp(24px,4vw,64px)", alignItems: "end", borderTop: "3px solid var(--encre)", paddingTop: 28 }}>
          <div className="pile" style={{ gap: 14 }}>
            <p className="kicker" style={{ color: "var(--encre)" }}>
              Décret n°0239 du 22 mai 2026
            </p>
            <h2 className="h2" style={{ fontSize: "clamp(36px,4.6vw,68px)", lineHeight: 1.02 }}>
              L'iboga, patrimoine stratégique national.
            </h2>
          </div>
          <div className="pile" style={{ gap: 18 }}>
            <p style={{ fontSize: 18, lineHeight: 1.6, color: "var(--encre-2)", maxWidth: "52ch" }}>
              {d.decret?.description ||
                "Le Gabon reconnaît officiellement l'iboga comme ressource stratégique. Ce décret est une étape du plaidoyer mené par BOTF. Il doit maintenant se traduire en protection effective sur le terrain."}
            </p>
            <div className="rangee">
              {d.fichierDecret && (
                <a className="btn btn--encre" href={d.fichierDecret} target="_blank" rel="noopener">
                  Télécharger le décret (PDF)
                </a>
              )}
              <Link className="btn btn--contour" to={lien(lang, "plaidoyer#frise")}>
                Voir la frise du plaidoyer
              </Link>
            </div>
          </div>
        </div>
      </section>

      {d.mosaique.length > 0 && (
        <section className="sec sec--vert">
          <div className="wrap pile" style={{ gap: 36 }}>
            <div className="entete-sec">
              <h2 className="h2" style={{ maxWidth: "18ch" }}>
                L'ancrage terrain, en chiffres
              </h2>
              <p className="mono" style={{ fontSize: 12, color: "var(--clair)", maxWidth: "40ch" }}>
                {sourceMosaique}
              </p>
            </div>
            <div className="mosaique">
              {d.mosaique.map((c) => (
                <CarteChiffre key={c.id} chiffre={c} sourceCommune={sourceMosaique} />
              ))}
              <LienInterneOuPdf
                href={d.rapport ? d.rapport.fichier : lien(lang, "a-propos#ressources")}
                pdf={!!d.rapport}
                className="chiffre"
                style={{ background: "var(--foret-2)", justifyContent: "space-between", textDecoration: "none", color: "var(--papier)" }}
              >
                <span className="serif" style={{ fontSize: "clamp(19px,1.8vw,26px)", lineHeight: 1.15 }}>
                  {d.rapport ? `Lire : ${d.rapport.titre}` : "Rapports et ressources de BOTF"}
                </span>
                <span aria-hidden="true" style={{ fontSize: 24 }}>
                  →
                </span>
              </LienInterneOuPdf>
            </div>
          </div>
        </section>
      )}

      <section className="sec sec--papier">
        <div className="wrap grille" style={{ ["--min" as string]: "420px" }}>
          {evt && (
            <article data-reveal="1" className="pile" style={{ background: "var(--papier-2)", borderRadius: 6, padding: "clamp(24px,3vw,44px)", gap: 18 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                <span className="kicker" style={{ letterSpacing: ".12em" }}>
                  {d.evenement ? "Prochain événement" : "Dernière actualité"}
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
                  {d.evenement ? "Suivre l'événement" : "Lire l'actualité"}
                </Link>
                <Link className="btn btn--orange" to={lien(lang, "agir")}>
                  Soutenir BOTF
                </Link>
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
                Annuaire des projets
              </span>
              <span className="serif" style={{ fontSize: "clamp(30px,3vw,42px)", lineHeight: 1.08 }}>
                {[
                  `${d.nbAssociations} associations`,
                  d.villages ? `${Math.round(parseFloat(d.villages.valeur))} villages` : null,
                  d.nbProvinces ? `${d.nbProvinces} provinces` : null,
                ]
                  .filter(Boolean)
                  .join(", ")}
              </span>
              <span style={{ marginTop: "auto", fontWeight: 600 }}>Explorer la carte →</span>
            </div>
            <CarteGabon points={d.points} fond="#1B3313" label="" style={{ flex: "1 1 180px", maxHeight: 300, width: "auto" }} />
          </Link>
        </div>
      </section>

      <section className="sec--papier" style={{ padding: "0 var(--gouttiere) clamp(56px,8vw,120px)" }}>
        <div className="wrap pile" style={{ gap: 28 }}>
          <h2 className="h2">Vous êtes…</h2>
          <div className="grille" style={{ ["--min" as string]: "280px", gap: 0, borderTop: "1px solid var(--encre)" }}>
            {PORTES.map((p, i) => (
              <Link key={p.qui} to={lien(lang, p.vers)} className="porte">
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

      <Video />

      <section className="sec--papier" style={{ padding: "clamp(40px,5vw,72px) var(--gouttiere)" }}>
        <div className="wrap pile" style={{ gap: 20 }}>
          <h2 className="mono" style={{ fontSize: 12, fontWeight: 400, letterSpacing: ".12em", color: "var(--gris)" }}>
            ILS NOUS ACCOMPAGNENT
          </h2>
          <ul className="partenaires">
            {PARTENAIRES.map((p) => {
              const contenu = (
                <>
                  <img src={`/partenaires/${p.logo}.webp`} alt="" width={120} height={120} loading="lazy" decoding="async" />
                  <span>{p.nom}</span>
                </>
              );
              return (
                <li key={p.nom}>
                  {p.interne ? (
                    <Link to={lien(lang, p.interne)} className="partenaire">
                      {contenu}
                    </Link>
                  ) : (
                    <a href={p.url} target="_blank" rel="noopener" className="partenaire">
                      {contenu}
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    </>
  );
}
