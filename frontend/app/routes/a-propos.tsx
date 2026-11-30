import { useRouteLoaderData } from "react-router";

import type { Route } from "./+types/a-propos";
import { Badges } from "~/components/Membres";
import { ImageContenu, LienContenu, Paragraphes, Sections, TexteMd, useContenu } from "~/contenus/rendu";
import { useApparence } from "~/contenus/site";
import type { DocContenu, Element, ImageContenu as TypeImage } from "~/contenus/types";
import { chargerContenu, chargerOuRepli, pageVide } from "~/lib/api.server";
import { CATEGORIES_DOCUMENT, LANGUES_DOCUMENT } from "~/lib/format";
import type { CategorieDocument, Document, Lang, Page } from "~/lib/types";
import type { loader as loaderGabarit } from "./gabarit";

export const meta: Route.MetaFunction = () => [
  { title: "À propos et ressources · Blessings of the Forest" },
  { name: "description", content: "Mission, gouvernance, équipe, rapports et ressources de Blessings of the Forest." },
];

export async function loader({ request, params }: Route.LoaderArgs) {
  const lang = params.lang as Lang;
  const [contenu, documents] = await Promise.all([
    chargerContenu(request, lang, "a-propos"),
    chargerOuRepli<Page<Document>>(request, lang, "documents/", pageVide(), { query: { par_page: 100 } }),
  ]);
  return { contenu, documents: documents.results };
}

const ORDRE: CategorieDocument[] = ["rapport", "kit_media", "charte", "etude", "position", "guide", "cadre_juridique"];

// Ancres de la navigation en haut de page (sections qui existent et sont visibles).
const ANCRES: [string, string][] = [
  ["histoire", "histoire"],
  ["honneur", "membres-honneur"],
  ["equipe", "equipe"],
];

function Bloc({ id, titre, children }: { id?: string; titre: string; children: React.ReactNode }) {
  return (
    <section className="sec--papier" style={{ padding: "clamp(28px,4vw,56px) var(--gouttiere)" }}>
      <div id={id} className="wrap grille" style={{ ["--min" as string]: "360px", gap: 32, scrollMarginTop: 140 }}>
        <h2 className="h2" style={{ fontSize: "clamp(30px,3.2vw,46px)" }}>
          {titre}
        </h2>
        <div className="pile" style={{ gap: 16, fontSize: 17, lineHeight: 1.6, color: "var(--encre-2)" }}>
          {children}
        </div>
      </div>
    </section>
  );
}

type Membre = Element & { nom: string; dates?: string; photo: TypeImage | null; role: string; texte?: string };

export default function APropos({ loaderData: d }: Route.ComponentProps) {
  const apparence = useApparence();
  const gabarit = useRouteLoaderData<typeof loaderGabarit>("routes/gabarit");
  const contact = apparence.pied?.email || (gabarit?.config.contact ?? "info@blessingsoftheforest.org");
  const c = useContenu("a-propos", d.contenu as DocContenu);
  const { entete, ressources, mission, histoire, honneur, equipe, contact: encart, mentions, confidentialite, accessibilite } = c.s;
  const documents = [...d.documents].sort((a, b) => ORDRE.indexOf(a.categorie) - ORDRE.indexOf(b.categorie) || b.annee - a.annee);
  const rendus = {
    entete: () => (
      <section className="sec sec--vert" style={{ paddingBlock: "clamp(56px,8vw,112px)" }}>
        <div className="wrap pile" style={{ gap: 20 }}>
          <p className="kicker">{entete.kicker}</p>
          <h1 className="h1" style={{ fontSize: "clamp(42px,6vw,88px)" }}>
            {entete.titre}
          </h1>
          <p className="lead" style={{ color: "var(--clair-2)" }}>
            {entete.texte}
          </p>
          <nav aria-label="Sur cette page" className="rangee" style={{ gap: 8 }}>
            {c.visible("ressources") && (
              <a className="btn btn--orange" href="#ressources">
                {ressources.titre}
              </a>
            )}
            {ANCRES.filter(([id]) => c.visible(id)).map(([id, ancre]) => (
              <a key={id} className="btn btn--contour-clair" href={`#${ancre}`}>
                {c.s[id].titre}
              </a>
            ))}
          </nav>
          <Badges sombre style={{ marginTop: 20 }} />
        </div>
      </section>
    ),
    ressources: () => (
      <section id="ressources" className="sec sec--papier2" style={{ scrollMarginTop: 120 }}>
        <div className="wrap pile" style={{ gap: 28 }}>
          <div className="entete-sec">
            <div className="pile" style={{ gap: 12, maxWidth: 760 }}>
              <p className="kicker">{ressources.kicker}</p>
              <h2 className="h2">{ressources.titre}</h2>
              <p className="texte">{ressources.texte}</p>
            </div>
            <span className="mono" style={{ color: "var(--gris)" }}>
              {documents.length} document{documents.length > 1 ? "s" : ""} · PDF
            </span>
          </div>
          {documents.length === 0 && <p className="vide">Les documents seront publiés ici.</p>}
          <ul className="grille grille--fill documents" style={{ ["--min" as string]: "300px", gap: 16 }}>
            {documents.map((doc) => (
              <li key={doc.id}>
                <a href={doc.fichier} target="_blank" rel="noopener" className="document">
                  <span className="mono" style={{ letterSpacing: ".08em", color: "var(--vert)" }}>
                    {CATEGORIES_DOCUMENT[doc.categorie].toUpperCase()} · {doc.annee}
                  </span>
                  <strong className="serif" style={{ fontSize: 22, fontWeight: 500, lineHeight: 1.2 }}>
                    {doc.titre}
                  </strong>
                  {doc.resume && <span className="document__resume">{doc.resume}</span>}
                  <span className="document__pied">
                    <span>{LANGUES_DOCUMENT[doc.langue]}</span>
                    <span style={{ fontWeight: 600 }}>Télécharger (PDF) ↓</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>
    ),
    mission: () => (
      <Bloc titre={mission.titre}>
        <TexteMd texte={mission.texte} contact={contact} simple />
        <div className="grille" style={{ ["--min" as string]: "200px", gap: 12 }}>
          {[1, 2].map((n) =>
            apparence.pied?.[`adresse_${n}`] ? (
              <div key={n} className="pile" style={{ borderTop: "1px solid var(--encre)", paddingTop: 12, gap: 4 }}>
                <strong style={{ fontSize: 15 }}>{apparence.pied[`adresse_${n}_titre`]}</strong>
                <span style={{ fontSize: 14, color: "var(--gris)" }}>{apparence.pied[`adresse_${n}`]}</span>
              </div>
            ) : null,
          )}
        </div>
      </Bloc>
    ),
    histoire: () => (
      <section className="sec--papier" style={{ padding: "clamp(28px,4vw,56px) var(--gouttiere)" }}>
        <div className="wrap pile" style={{ gap: 24 }}>
          <h2 id="histoire" className="h2" style={{ fontSize: "clamp(30px,3.2vw,46px)", scrollMarginTop: 140 }}>
            {histoire.titre}
          </h2>
          <div className="texte pile" style={{ maxWidth: "62ch", gap: 12 }}>
            <Paragraphes texte={histoire.texte} />
          </div>
          <ol className="histoire">
            {(histoire.etapes as (Element & { annee: string; texte: string })[]).map((h) => (
              <li key={h._id}>
                <span className="serif histoire__annee">{h.annee}</span>
                <p>{h.texte}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    ),
    honneur: () => (
      <section className="sec--papier" style={{ padding: "clamp(28px,4vw,56px) var(--gouttiere)" }}>
        <div className="wrap pile" style={{ gap: 24 }}>
          <div className="pile" style={{ gap: 8 }}>
            <h2 id="membres-honneur" className="h2" style={{ fontSize: "clamp(30px,3.2vw,46px)", scrollMarginTop: 140 }}>
              {honneur.titre}
            </h2>
            {honneur.sous_titre && <p className="texte-doux">{honneur.sous_titre}</p>}
          </div>
          <div className="grille" style={{ ["--min" as string]: "340px", gap: 24 }}>
            {(honneur.membres as Membre[]).map((m) => (
              <article key={m._id} className="carte membre-honneur">
                <ImageContenu image={m.photo} alt={m.photo?.alt || `Portrait de ${m.nom}`} tailles="120px" />
                <div className="pile" style={{ gap: 10 }}>
                  <div className="pile" style={{ gap: 2 }}>
                    <strong className="serif" style={{ fontSize: 26, fontWeight: 500, lineHeight: 1.1 }}>
                      {m.nom}
                    </strong>
                    {m.dates && (
                      <span className="mono" style={{ color: "var(--gris)" }}>
                        {m.dates}
                      </span>
                    )}
                  </div>
                  {m.role && <span style={{ fontSize: 14, fontWeight: 600 }}>{m.role}</span>}
                  <Paragraphes texte={m.texte} style={{ fontSize: 15, lineHeight: 1.6, color: "var(--encre-2)" }} />
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    ),
    equipe: () => (
      <section className="sec--papier" style={{ padding: "clamp(28px,4vw,56px) var(--gouttiere)" }}>
        <div className="wrap pile" style={{ gap: 20 }}>
          <h2 id="equipe" className="h2" style={{ fontSize: "clamp(30px,3.2vw,46px)", scrollMarginTop: 140 }}>
            {equipe.titre}
          </h2>
          <div className="grille grille--fill" style={{ ["--min" as string]: "200px", gap: 16 }}>
            {(equipe.membres as Membre[]).map((m) => (
              <div key={m._id} className="pile" style={{ gap: 8 }}>
                <ImageContenu
                  image={m.photo}
                  alt={m.photo?.alt || `Portrait de ${m.nom}`}
                  tailles="240px"
                  style={{ width: "100%", height: "auto", aspectRatio: "1", objectFit: "cover", borderRadius: 6, background: "var(--papier-2)" }}
                />
                <strong style={{ fontSize: 16, fontWeight: 600 }}>{m.nom}</strong>
                <span style={{ fontSize: 14, color: "var(--gris)" }}>{m.role}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    ),
    contact: () => (
      <section id="contact" className="sec--papier" style={{ padding: "clamp(28px,4vw,56px) var(--gouttiere)", scrollMarginTop: 140 }}>
        <div className="wrap surface-sombre" style={{ padding: "clamp(22px,3vw,40px)", display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 20 }}>
          <div className="pile" style={{ gap: 6 }}>
            <strong className="serif" style={{ fontSize: 28, fontWeight: 400 }}>
              {encart.titre}
            </strong>
            <a href={`mailto:${contact}`} style={{ color: "var(--papier)", fontSize: 15 }}>
              {contact}
            </a>
          </div>
          <div className="rangee" style={{ gap: 10 }}>
            <LienContenu valeur={encart.bouton1} className="btn btn--contour-clair" />
            <LienContenu valeur={encart.bouton2} className="btn btn--orange" />
          </div>
        </div>
      </section>
    ),
    mentions: () => (
      <Bloc id="mentions" titre={mentions.titre}>
        <TexteMd texte={mentions.texte} contact={contact} simple />
      </Bloc>
    ),
    confidentialite: () => (
      <Bloc id="confidentialite" titre={confidentialite.titre}>
        <TexteMd texte={confidentialite.texte} contact={contact} simple />
      </Bloc>
    ),
    accessibilite: () => (
      <Bloc id="accessibilite" titre={accessibilite.titre}>
        <TexteMd texte={accessibilite.texte} contact={contact} simple />
      </Bloc>
    ),
  };
  return <Sections page={c} rendus={rendus} />;
}
