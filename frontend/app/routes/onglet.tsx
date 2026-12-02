// Onglets 2 à 6 de « L'iboga » : un même gabarit (bandeau, sommaire, chapitres, parties « En savoir plus »
// repliées, sources, pages précédente et suivante, retour en haut). Contenus : registre/onglets.ts.

import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router";

import type { Route } from "./+types/onglet";
import { BLOCS, BlocHtml } from "~/components/BlocHtml";
import { BlocsSavoirs } from "~/components/Savoirs";
import TendancesIboga from "~/components/tendances-iboga/TendancesIboga";
import { Banniere } from "~/components/Ui";
import { REGISTRE } from "~/contenus/registre";
import type { CleOnglet } from "~/contenus/registre/onglets";
import { ImageContenu, LienContenu, TexteMd, useContenu } from "~/contenus/rendu";
import { resoudrePage, type SectionResolue } from "~/contenus/resoudre";
import type { DocContenu, Element, ImageContenu as Image } from "~/contenus/types";
import { chargerContenu } from "~/lib/api.server";
import { n2 } from "~/lib/format";
import { useLang, useTextes } from "~/lib/i18n";
import { cheminSansLangue, lien, SOUS_PAGES } from "~/lib/navigation";
import { chargerSavoirs, envoyerSignalement } from "~/lib/savoirs.server";
import type { Lang } from "~/lib/types";

/** Dernier segment de l'adresse (« iboga/foret ») → clé du contenu. */
const CLES: Record<string, CleOnglet> = {
  foret: "iboga-foret",
  peuples: "iboga-peuples",
  ibogaine: "iboga-ibogaine",
  commerce: "iboga-commerce",
  protection: "iboga-protection",
};

function cleDepuis(url: string): CleOnglet {
  // Navigation côté navigateur : React Router demande « /fr/iboga/peuples.data » ; on retire ce suffixe.
  const chemin = new URL(url).pathname.replace(/\.data$/, "").replace(/\/$/, "");
  const cle = CLES[chemin.split("/").pop() ?? ""];
  if (!cle) throw new Response("Introuvable", { status: 404 });
  return cle;
}

/** Sections qui ne sont pas des chapitres du sommaire. */
const HORS_CHAPITRES = new Set(["banniere", "sources", "suite", "etude"]);

/** Sections de « Savoirs » reprises dans le sommaire → ancre. */
const ANCRES_SAVOIRS: Record<string, string> = { cadres: "cadres", signalement: "signaler" };

export async function loader({ request, params }: Route.LoaderArgs) {
  const lang = params.lang as Lang;
  const cle = cleDepuis(request.url);
  const [contenu, savoirs] = await Promise.all([chargerContenu(request, lang, cle), cle === "iboga-protection" ? chargerSavoirs(request, lang) : null]);
  const { banniere } = resoudrePage(REGISTRE[cle], contenu, lang).s;
  return { cle, contenu, savoirs, titre: String(banniere.titre ?? ""), description: String(banniere.texte ?? "") };
}

export async function action({ request, params }: Route.ActionArgs) {
  if (cleDepuis(request.url) !== "iboga-protection") throw new Response("Méthode non autorisée", { status: 405 });
  return envoyerSignalement(request, params.lang as Lang);
}

export const meta: Route.MetaFunction = ({ loaderData: data }) => [
  { title: `${data?.titre ?? "L'iboga"} · Blessings of the Forest` },
  { name: "description", content: data?.description ?? "" },
];

type Photo = Element & { image: Image | null; legende: string };

function Photos({ photos, cote }: { photos: Photo[]; cote?: boolean }) {
  const visibles = photos.filter((p) => p.image?.url);
  if (!visibles.length) return null;
  return (
    <div className={`onglet-photos${visibles.length > 1 ? " onglet-photos--multi" : ""}`}>
      {visibles.map((p) => (
        <figure key={p._id} className="pile" style={{ gap: 8 }}>
          <ImageContenu image={p.image} className="onglet-img" tailles={cote ? "(min-width: 1120px) 340px, 100vw" : "(min-width: 1120px) 760px, 100vw"} />
          {p.legende && (
            <figcaption className="source" style={{ fontSize: 12 }}>
              <TexteMd texte={p.legende} enLigne />
            </figcaption>
          )}
        </figure>
      ))}
    </div>
  );
}

/**
 * Étude de l'équipe Data : chiffres clés et courbe d'abord, le reste (une douzaine d'écrans) à la demande.
 * Une fois dépliée, un repère fixe rappelle que la page continue après l'étude.
 */
function Etude({ suite }: { suite?: { id: string; nav: string } }) {
  const t = useTextes();
  const [depliee, setDepliee] = useState(false);
  const haut = useRef<HTMLDivElement>(null);
  return (
    <div ref={haut} className={`etude${depliee ? "" : " etude--repliee"}`}>
      <TendancesIboga integree />
      <p className="etude__suite">
        <button
          type="button"
          className="btn btn--orange"
          aria-expanded={depliee}
          onClick={() => {
            if (depliee) haut.current?.scrollIntoView();
            setDepliee(!depliee);
          }}
        >
          {depliee ? t.etudeReplier : t.etudeDeplier}
        </button>
      </p>
      {depliee && suite && (
        <a href={`#${suite.id}`} className="etude__continuer">
          {t.pageContinue} : {suite.nav} <span aria-hidden="true">↓</span>
        </a>
      )}
    </div>
  );
}

function CorpsChapitre({ v }: { v: SectionResolue }) {
  const bloc = v.visuel ? BLOCS[v.visuel as string] : undefined;
  const photos = (v.photos ?? []) as Photo[];
  const cote = v.disposition === "cote" && photos.some((p) => p.image?.url);
  const texte = <TexteMd texte={v.texte} className="onglet-texte" />;
  return (
    <>
      {cote ? (
        <div className="onglet-cote">
          <div style={{ minWidth: 0 }}>{texte}</div>
          <Photos photos={photos} cote />
        </div>
      ) : (
        texte
      )}
      {bloc && <BlocHtml src={bloc.src} titre={bloc.titre} hauteur={bloc.hauteur} />}
      {!cote && <Photos photos={photos} />}
      <TexteMd texte={v.suite} className="onglet-texte" />
      {v.bouton?.libelle && <LienContenu valeur={v.bouton} className="btn btn--orange" style={{ alignSelf: "flex-start" }} suffixe=" →" />}
      {v.visuel === "etude" && <Etude />}
    </>
  );
}

/** Liens vers l'onglet précédent et le suivant de « L'iboga ». */
function PrecedentSuivant() {
  const lang = useLang();
  const t = useTextes();
  const chemin = cheminSansLangue(useLocation().pathname);
  const onglets = SOUS_PAGES.iboga ?? [];
  const i = onglets.findIndex((o) => o.chemin === chemin);
  if (i < 0) return null;
  const avant = onglets[i - 1];
  const apres = onglets[i + 1];
  return (
    <nav className="precedent-suivant" aria-label={t.nav.iboga}>
      {avant ? (
        <Link to={lien(lang, avant.chemin)} rel="prev">
          <span className="mono">← {t.pagePrecedente}</span>
          <span className="serif">{t.sous[avant.id]}</span>
        </Link>
      ) : (
        <span />
      )}
      {apres && (
        <Link to={lien(lang, apres.chemin)} rel="next" style={{ textAlign: "right", alignItems: "flex-end" }}>
          <span className="mono">{t.pageSuivante} →</span>
          <span className="serif">{t.sous[apres.id]}</span>
        </Link>
      )}
    </nav>
  );
}

/** Bouton flottant, visible après défilement, qui remonte en haut de la page en douceur. */
function RetourHaut() {
  const t = useTextes();
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const suivre = () => setVisible(window.scrollY > 700);
    suivre();
    window.addEventListener("scroll", suivre, { passive: true });
    return () => window.removeEventListener("scroll", suivre);
  }, []);
  return (
    <button
      type="button"
      className={`retour-haut${visible ? " retour-haut--visible" : ""}`}
      aria-label={t.retourHaut}
      title={t.retourHaut}
      tabIndex={visible ? 0 : -1}
      onClick={() => {
        const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({ top: 0, behavior: reduit ? "auto" : "smooth" });
      }}
    >
      <span aria-hidden="true">↑</span>
    </button>
  );
}

export default function Onglet({ loaderData, actionData }: Route.ComponentProps) {
  const t = useTextes();
  const c = useContenu(loaderData.cle, loaderData.contenu as DocContenu);
  const { banniere, sources, suite } = c.s;
  const chapitres = c.ordre.filter((id) => !HORS_CHAPITRES.has(id));
  const sommaire = chapitres.filter((id) => c.s[id].nav && !c.s[id].replie);
  const etude = c.s.etude && c.visible("etude");
  // Fin de l'onglet « Protection » : ces sections poursuivent la numérotation des chapitres.
  const savoirs = useContenu("savoirs", (loaderData.savoirs?.contenu ?? null) as DocContenu | null);
  const finSommaire = loaderData.savoirs ? savoirs.ordre.filter((id) => id in ANCRES_SAVOIRS) : [];

  return (
    <>
      <Banniere image={banniere.photo} alt={banniere.photo?.alt ?? ""} legende={banniere.legende} cadrage={banniere.cadrage}>
        <div className="wrap pile" style={{ gap: 22 }}>
          <p className="kicker">{banniere.kicker}</p>
          <h1 className="h1" style={{ maxWidth: "18ch" }}>
            {banniere.titre}
          </h1>
          <p className="lead">{banniere.texte}</p>
        </div>
      </Banniere>
      {etude && (
        <section id="etude" aria-label={t.etude} style={{ scrollMarginTop: 120 }}>
          {t.etudeEnFrancais && <p style={{ margin: 0, padding: "10px var(--gouttiere)", background: "var(--foret)", color: "var(--papier)", fontSize: 14 }}>{t.etudeEnFrancais}</p>}
          <Etude suite={sommaire[0] ? { id: sommaire[0], nav: c.s[sommaire[0]].nav } : undefined} />
          {sommaire.length > 0 && (
            <nav aria-label={t.pageContinue} className="suite-page">
              <div className="wrap pile" style={{ gap: 22 }}>
                <p className="suite-page__titre">
                  <span className="suite-page__fleche" aria-hidden="true">
                    ↓
                  </span>
                  {t.pageContinue}
                </p>
                <ul className="grille" style={{ ["--min" as string]: "240px", gap: 14, listStyle: "none", padding: 0 }}>
                  {sommaire.map((id, i) => (
                    <li key={id}>
                      <a href={`#${id}`} className="suite-page__carte">
                        <span className="mono">{n2(i)}</span>
                        <span className="serif">{c.s[id].nav}</span>
                        <span aria-hidden="true">↓</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </nav>
          )}
        </section>
      )}
      <section className="sec--court sec--papier">
        <div className="wrap" style={{ display: "flex", gap: "clamp(32px,5vw,80px)", alignItems: "flex-start" }}>
          {sommaire.length > 1 && (
            <nav aria-label={t.sommaire} className="desk pile" style={{ flex: "0 0 230px", position: "sticky", top: 140, borderTop: "1px solid var(--encre)" }}>
              {sommaire.map((id, i) => (
                <a key={id} href={`#${id}`} className="chapitre">
                  <span className="mono" style={{ fontSize: 12, color: "var(--vert)" }}>
                    {n2(i)}
                  </span>
                  {c.s[id].nav}
                </a>
              ))}
              {finSommaire.map((id, i) => (
                <a key={id} href={`#${ANCRES_SAVOIRS[id]}`} className="chapitre">
                  <span className="mono" style={{ fontSize: 12, color: "var(--vert)" }}>
                    {n2(sommaire.length + i)}
                  </span>
                  {String(savoirs.s[id].kicker).replace(/^\d+\s*·\s*/, "")}
                </a>
              ))}
            </nav>
          )}
          <article className="pile onglet-article">
            {chapitres.map((id) => {
              const v = c.s[id];
              if (v.replie)
                return (
                  <details key={id} id={id} className="accordeon">
                    <summary>
                      <span className="serif">{v.titre}</span>
                    </summary>
                    <div className="pile accordeon__corps">
                      <CorpsChapitre v={v} />
                    </div>
                  </details>
                );
              const numero = sommaire.indexOf(id);
              return (
                <div key={id} id={id} data-reveal="1" className="pile onglet-chapitre">
                  {v.nav && numero >= 0 && (
                    <p className="kicker">
                      {n2(numero)} · {v.nav}
                    </p>
                  )}
                  {v.titre && <h2 className="h2 onglet-titre">{v.titre}</h2>}
                  <CorpsChapitre v={v} />
                </div>
              );
            })}
            {c.visible("sources") && sources.texte && (
              <div className="onglet-sources">
                <strong>{t.sources} : </strong>
                <TexteMd texte={sources.texte} enLigne />
              </div>
            )}
          </article>
        </div>
      </section>
      {loaderData.savoirs && <BlocsSavoirs d={loaderData.savoirs} resultat={actionData} />}
      <section className="sec--papier" style={{ padding: "0 var(--gouttiere) clamp(48px,6vw,88px)" }}>
        <div className="wrap pile" style={{ gap: 32 }}>
          {c.visible("suite") && (suite.bouton1?.libelle || suite.bouton2?.libelle) && (
            <div className="rangee" style={{ borderTop: "1px solid var(--encre)", paddingTop: 28 }}>
              <LienContenu valeur={suite.bouton1} className="btn btn--orange" />
              <LienContenu valeur={suite.bouton2} className="btn btn--contour" />
            </div>
          )}
          <PrecedentSuivant />
        </div>
      </section>
      <RetourHaut />
    </>
  );
}
