import { Link } from "react-router";

import type { Route } from "./+types/iboga";
import { Banniere, CadrePhoto } from "~/components/Ui";
import { ImageContenu, LienContenu, TexteMd, useContenu } from "~/contenus/rendu";
import type { DocContenu, Element } from "~/contenus/types";
import { chargerContenu, chargerOuRepli } from "~/lib/api.server";
import { n2 } from "~/lib/format";
import { useLang, useTextes } from "~/lib/i18n";
import { lien } from "~/lib/navigation";
import type { Lang, Referentiel } from "~/lib/types";

export const meta: Route.MetaFunction = () => [
  { title: "Pourquoi préserver l'iboga · Blessings of the Forest" },
  { name: "description", content: "Une plante, une tradition spirituelle, des communautés qui en assurent la garde depuis des générations." },
];

export async function loader({ request, params }: Route.LoaderArgs) {
  const lang = params.lang as Lang;
  const [contenu, rites] = await Promise.all([chargerContenu(request, lang, "iboga"), chargerOuRepli<Referentiel[]>(request, lang, "rites/", [])]);
  return { contenu, rites };
}

// Sections affichées comme chapitres numérotés (les autres : bandeau d'en-tête et boutons de fin).
const CHAPITRES = new Set(["plante", "bwete", "transmission", "rites", "nzimbets", "ibogaine"]);

type Rite = Element & { nom: string; statut: string; etat: string; slug: string };

export default function Iboga({ loaderData }: Route.ComponentProps) {
  const lang = useLang();
  const t = useTextes();
  const c = useContenu("iboga", loaderData.contenu as DocContenu);
  const { banniere, suite } = c.s;
  const chapitres = c.ordre.filter((id) => CHAPITRES.has(id));

  const corps: Record<string, (v: Record<string, any>) => React.ReactNode> = {
    plante: (v) => (
      <>
        <TexteMd texte={v.texte} simple />
        {v.photo?.url && (
          <figure className="pile" style={{ gap: 8 }}>
            <CadrePhoto legende="" style={{ padding: 0 }}>
              <ImageContenu image={v.photo} tailles="(min-width: 1120px) 760px, 100vw" style={{ objectPosition: "50% 60%" }} />
            </CadrePhoto>
            {v.legende && (
              <figcaption className="source">
                <TexteMd texte={v.legende} enLigne />
              </figcaption>
            )}
          </figure>
        )}
      </>
    ),
    bwete: (v) => <TexteMd texte={v.texte} simple />,
    transmission: (v) => <TexteMd texte={v.texte} simple />,
    rites: (v) => (
      <>
        <TexteMd texte={v.texte} simple />
        <ul className="grille rites" style={{ ["--min" as string]: "132px", gap: 10 }}>
          {(v.rites as Rite[]).map((r) => {
            const rite = r.slug ? loaderData.rites.find((x) => x.slug === r.slug) : undefined;
            const contenu = (
              <>
                <strong className="serif" style={{ fontSize: 24, fontWeight: 500, lineHeight: 1.1 }}>
                  {r.nom}
                </strong>
                {r.statut && <span className={`statut statut--${r.etat}`}>{r.statut}</span>}
                {rite && v.lien_associations && <span style={{ marginTop: "auto", fontSize: 14, fontWeight: 600 }}>{v.lien_associations}</span>}
              </>
            );
            return (
              <li key={r._id}>
                {rite ? (
                  <Link to={lien(lang, `projets?rite=${rite.slug}`)} className="carte pile rite">
                    {contenu}
                  </Link>
                ) : (
                  <div className="carte pile rite">{contenu}</div>
                )}
              </li>
            );
          })}
        </ul>
      </>
    ),
    nzimbets: (v) => (
      <>
        <TexteMd texte={v.texte} simple />
        <Link to={lien(lang, "plaidoyer/brevets")} className="lien-simple" style={{ alignSelf: "flex-start" }}>
          {t.explorerCarte} →
        </Link>
        {v.photo?.url && (
          <figure className="pile" style={{ gap: 8 }}>
            <CadrePhoto legende="" ratio="4/3" style={{ padding: 0 }}>
              <ImageContenu image={v.photo} tailles="(min-width: 1120px) 760px, 100vw" />
            </CadrePhoto>
            {v.legende && (
              <figcaption className="source">
                <TexteMd texte={v.legende} enLigne />
              </figcaption>
            )}
          </figure>
        )}
        <TexteMd texte={v.suite} simple />
      </>
    ),
    ibogaine: (v) => (
      <>
        <div className="grille" style={{ ["--min" as string]: "260px", gap: 1, background: "var(--encre)", border: "1px solid var(--encre)", borderRadius: 6, overflow: "hidden" }}>
          <div className="pile" style={{ background: "var(--vert)", color: "var(--papier)", padding: 24, gap: 12 }}>
            <span className="mono" style={{ letterSpacing: ".14em", color: "var(--vert-pale)", textTransform: "uppercase" }}>
              {v.iboga_kicker}
            </span>
            <strong className="serif" style={{ fontSize: 28, fontWeight: 500 }}>
              {v.iboga_titre}
            </strong>
            <div style={{ fontSize: 16, lineHeight: 1.6, color: "var(--clair-2)" }}>
              <TexteMd texte={v.iboga_texte} simple />
            </div>
          </div>
          <div className="pile" style={{ background: "var(--papier-3)", padding: 24, gap: 12 }}>
            <span className="mono" style={{ letterSpacing: ".14em", color: "var(--vert)", textTransform: "uppercase" }}>
              {v.ibogaine_kicker}
            </span>
            <strong className="serif" style={{ fontSize: 28, fontWeight: 500, color: "var(--encre)" }}>
              <TexteMd texte={v.ibogaine_titre} enLigne />
            </strong>
            <div style={{ fontSize: 16, lineHeight: 1.6 }}>
              <TexteMd texte={v.ibogaine_texte} simple />
            </div>
          </div>
        </div>
        <div style={{ fontSize: 15, color: "var(--gris)" }}>
          <TexteMd texte={v.avertissement} simple />
        </div>
      </>
    ),
  };

  return (
    <>
      <Banniere image={banniere.photo} alt={banniere.photo?.alt ?? ""} legende={banniere.legende} cadrage={banniere.cadrage}>
        <div className="wrap pile" style={{ gap: 22 }}>
          <p className="kicker">{banniere.kicker}</p>
          <h1 className="h1" style={{ maxWidth: "14ch" }}>
            {banniere.titre}
          </h1>
          <p className="lead">{banniere.texte}</p>
        </div>
      </Banniere>
      <section className="sec--court sec--papier">
        <div className="wrap" style={{ display: "flex", gap: "clamp(32px,5vw,80px)", alignItems: "flex-start" }}>
          <nav aria-label="Chapitres" className="desk pile" style={{ flex: "0 0 230px", position: "sticky", top: 140, borderTop: "1px solid var(--encre)" }}>
            {chapitres.map((id, i) => (
              <a key={id} href={`#${id}`} className="chapitre">
                <span className="mono" style={{ fontSize: 12, color: "var(--vert)" }}>
                  {n2(i)}
                </span>
                {c.s[id].nav}
              </a>
            ))}
          </nav>
          <article className="pile" style={{ flex: 1, minWidth: 0, maxWidth: 760, gap: "clamp(48px,6vw,88px)", fontSize: 19, lineHeight: 1.7, color: "var(--encre-2)" }}>
            {chapitres.map((id, i) => (
              <div key={id} id={id} data-reveal="1" className="pile" style={{ gap: 20, scrollMarginTop: 140 }}>
                <p className="kicker">
                  {n2(i)} · {c.s[id].nav}
                </p>
                <h2 className="h2" style={{ fontSize: "clamp(32px,3.4vw,48px)", lineHeight: 1.08, color: "var(--encre)" }}>
                  {c.s[id].titre}
                </h2>
                {corps[id]?.(c.s[id])}
              </div>
            ))}
            {c.visible("suite") && (suite.bouton1?.libelle || suite.bouton2?.libelle) && (
              <div className="rangee" style={{ borderTop: "1px solid var(--encre)", paddingTop: 28 }}>
                <LienContenu valeur={suite.bouton1} className="btn btn--orange" />
                <LienContenu valeur={suite.bouton2} className="btn btn--contour" />
              </div>
            )}
          </article>
        </div>
      </section>
    </>
  );
}
