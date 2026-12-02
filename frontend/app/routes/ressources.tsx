// Bibliothèque de documents (rapports, études, chartes…), séparée de la page « À propos » (BOTF, 02/12/2026).

import type { Route } from "./+types/ressources";
import { Sections, useContenu } from "~/contenus/rendu";
import type { DocContenu } from "~/contenus/types";
import { chargerContenu, chargerOuRepli, pageVide } from "~/lib/api.server";
import { CATEGORIES_DOCUMENT, LANGUES_DOCUMENT } from "~/lib/format";
import type { CategorieDocument, Document, Lang, Page } from "~/lib/types";

export const meta: Route.MetaFunction = () => [
  { title: "Rapports et ressources · Blessings of the Forest" },
  { name: "description", content: "Rapports d'activité, études, notes de position, guides et textes juridiques de Blessings of the Forest." },
];

export async function loader({ request, params }: Route.LoaderArgs) {
  const lang = params.lang as Lang;
  const [contenu, documents] = await Promise.all([chargerContenu(request, lang, "ressources"), chargerOuRepli<Page<Document>>(request, lang, "documents/", pageVide(), { query: { par_page: 100 } })]);
  return { contenu, documents: documents.results };
}

const ORDRE: CategorieDocument[] = ["rapport", "kit_media", "charte", "etude", "position", "guide", "cadre_juridique"];

export default function Ressources({ loaderData: d }: Route.ComponentProps) {
  const c = useContenu("ressources", d.contenu as DocContenu);
  const ressources = c.s.entete;
  const documents = [...d.documents].sort((a, b) => ORDRE.indexOf(a.categorie) - ORDRE.indexOf(b.categorie) || b.annee - a.annee);
  const rendus = {
    entete: () => (
      <>
        <section className="sec sec--vert" style={{ paddingBlock: "clamp(56px,8vw,112px)" }}>
          <div className="wrap pile" style={{ gap: 20 }}>
            <p className="kicker">{ressources.kicker}</p>
            <h1 className="h1" style={{ fontSize: "clamp(42px,6vw,88px)" }}>
              {ressources.titre}
            </h1>
            <p className="lead" style={{ color: "var(--clair-2)" }}>
              {ressources.texte}
            </p>
          </div>
        </section>
        <section id="documents" className="sec sec--papier2">
          <div className="wrap pile" style={{ gap: 28 }}>
            <span className="mono" style={{ color: "var(--gris)" }}>
              {documents.length} document{documents.length > 1 ? "s" : ""} · PDF
            </span>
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
      </>
    ),
  };
  return <Sections page={c} rendus={rendus} />;
}
