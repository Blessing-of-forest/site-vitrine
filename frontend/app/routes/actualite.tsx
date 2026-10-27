import { Link } from "react-router";

import type { Route } from "./+types/actualite";
import { VideoDistante } from "~/components/Lecteur";
import { Markdown, Paragraphes } from "~/components/Markdown";
import { CadrePhoto, Image } from "~/components/Ui";
import { charger, chargerOuRepli, pageVide } from "~/lib/api.server";
import { date, TYPES_ACTUALITE } from "~/lib/format";
import { useLang } from "~/lib/i18n";
import { lien } from "~/lib/navigation";
import type { Actualite, AssociationResume, Lang, Page } from "~/lib/types";

export const meta: Route.MetaFunction = ({ loaderData: data }) => [
  { title: data ? `${data.actualite.titre} · Blessings of the Forest` : "Blessings of the Forest" },
  { name: "description", content: data?.actualite.resume.slice(0, 160) ?? "" },
  ...(data?.actualite.image ? [{ property: "og:image", content: data.actualite.image_variantes?.["1200"] ?? data.actualite.image }] : []),
];

export async function loader({ request, params }: Route.LoaderArgs) {
  const lang = params.lang as Lang;
  const actualite = await charger<Actualite>(request, lang, `actualites/${params.slug}/`);
  const [proches, associations] = await Promise.all([
    chargerOuRepli<Page<Actualite>>(request, lang, "actualites/", pageVide(), { query: { theme: actualite.themes[0]?.slug } }),
    actualite.associations.length ? chargerOuRepli<AssociationResume[]>(request, lang, "associations/", []) : Promise.resolve([]),
  ]);
  return {
    actualite,
    proches: proches.results.filter((a) => a.slug !== actualite.slug).slice(0, 3),
    // Seules les associations publiées sont renvoyées par l'API : les autres ne sont pas citées.
    associations: associations.filter((x) => actualite.associations.includes(x.slug)),
  };
}

const FORMATS: Record<string, string> = {
  tribune: "Tribune",
  communique: "Communiqué de presse",
  video: "Vidéo",
  podcast: "Podcast",
  documentaire: "Documentaire",
  declaration: "Déclaration officielle",
};

function Bloc({ titre, texte }: { titre: string; texte: string }) {
  if (!texte) return null;
  return (
    <div className="pile" style={{ gap: 8, borderTop: "1px solid var(--encre)", paddingTop: 16 }}>
      <h2 className="kicker">{titre}</h2>
      <Paragraphes texte={texte} className="texte" />
    </div>
  );
}

export default function PageActualite({ loaderData: d }: Route.ComponentProps) {
  const lang = useLang();
  const a = d.actualite;
  const presse = a.type === "presse";
  const evenement = a.type === "evenement";
  return (
    <>
      <section className="sec--vert" style={{ padding: "clamp(32px,4vw,56px) var(--gouttiere) clamp(48px,6vw,88px)" }}>
        <div className="wrap pile" style={{ gap: 22 }}>
          <Link to={lien(lang, "actualites")} className="retour" style={{ color: "var(--papier)" }}>
            ← Toutes les actualités
          </Link>
          <p className="kicker">
            {TYPES_ACTUALITE[lang][a.type]}
            {a.media_nom && ` · ${a.media_nom}`}
            {a.format && ` · ${FORMATS[a.format] ?? a.format}`} · {date(a.date_publication, lang, "long")}
          </p>
          <h1 className="h1" style={{ fontSize: "clamp(36px,4.6vw,68px)", lineHeight: 1.04, maxWidth: "24ch" }}>
            {a.titre}
          </h1>
          {a.resume && !presse && <p className="lead">{a.resume}</p>}
          {a.themes.length > 0 && (
            <div className="rangee" style={{ gap: 6 }}>
              {a.themes.map((t) => (
                <Link key={t.slug} to={lien(lang, `actualites?theme=${t.slug}`)} className="puce puce--mono puce--sombre">
                  #{t.nom.toLowerCase()}
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
      <section className="sec--court sec--papier">
        <div className="wrap" style={{ display: "flex", flexWrap: "wrap", gap: "clamp(28px,4vw,64px)", alignItems: "flex-start" }}>
          <article className="pile" style={{ gap: 24, flex: "2 1 520px", minWidth: 0, maxWidth: 800 }}>
            {a.image && (
              <figure className="pile" style={{ gap: 8 }}>
                <CadrePhoto legende={a.texte_alternatif} ratio="16/9" style={{ padding: 0 }}>
                  <Image src={a.image} variantes={a.image_variantes} alt={a.texte_alternatif} tailles="(max-width: 900px) 100vw, 800px" prioritaire />
                </CadrePhoto>
                {a.droits_utilisation && <figcaption className="source">{a.droits_utilisation}</figcaption>}
              </figure>
            )}
            {a.url_media && <VideoDistante url={a.url_media} titre={a.titre} />}
            {presse && (
              <div className="pile" style={{ gap: 20 }}>
                <Bloc titre="Ce qui s'est passé" texte={a.resume} />
                <Bloc titre="Acteurs clés" texte={a.acteurs} />
                <Bloc titre="Pourquoi c'est important" texte={a.enjeu} />
                <Bloc titre="Implication pour le Gabon" texte={a.implication_gabon} />
              </div>
            )}
            {a.contenu && <Markdown texte={a.contenu} />}
            <div className="rangee">
              {a.lien_externe && (
                <a className="btn btn--orange" href={a.lien_externe} target="_blank" rel="noopener">
                  {presse ? `Lire l'article${a.media_nom ? ` sur ${a.media_nom}` : ""}` : "En savoir plus"}
                </a>
              )}
              {a.fichier && (
                <a className="btn btn--encre" href={a.fichier} target="_blank" rel="noopener">
                  Télécharger le document (PDF)
                </a>
              )}
              {a.lien_inscription && (
                <a className="btn btn--orange" href={a.lien_inscription} target="_blank" rel="noopener">
                  S'inscrire
                </a>
              )}
            </div>
          </article>
          <aside className="pile" style={{ gap: 20, flex: "1 1 300px", minWidth: 0 }}>
            {(evenement || a.auteur || a.langue_origine !== lang) && (
              <dl className="fiche">
                {evenement && a.date_debut && (
                  <>
                    <dt>Date</dt>
                    <dd>
                      {date(a.date_debut, lang, "long")}
                      {a.date_fin && a.date_fin.slice(0, 10) !== a.date_debut.slice(0, 10) && ` au ${date(a.date_fin, lang, "long")}`}
                    </dd>
                  </>
                )}
                {a.lieu && (
                  <>
                    <dt>Lieu</dt>
                    <dd>{a.lieu}</dd>
                  </>
                )}
                {a.role_botf && (
                  <>
                    <dt>Rôle de BOTF</dt>
                    <dd>{a.role_botf}</dd>
                  </>
                )}
                {a.auteur && (
                  <>
                    <dt>Auteur</dt>
                    <dd>{a.auteur}</dd>
                  </>
                )}
                {a.langue_origine && a.langue_origine !== lang && (
                  <>
                    <dt>Langue d'origine</dt>
                    <dd>{{ fr: "Français", en: "Anglais", es: "Espagnol" }[a.langue_origine] ?? "Autre"}</dd>
                  </>
                )}
              </dl>
            )}
            {d.associations.length > 0 && (
              <div className="pile" style={{ gap: 10 }}>
                <h2 className="serif" style={{ fontSize: 22, fontWeight: 500 }}>
                  Associations concernées
                </h2>
                <div className="rangee" style={{ gap: 8 }}>
                  {d.associations.map((x) => (
                    <Link key={x.slug} to={lien(lang, `projets/${x.slug}`)} className="puce">
                      {x.nom}
                    </Link>
                  ))}
                </div>
              </div>
            )}
            {d.proches.length > 0 && (
              <div className="pile" style={{ gap: 10 }}>
                <h2 className="serif" style={{ fontSize: 22, fontWeight: 500 }}>
                  À lire aussi
                </h2>
                {d.proches.map((x) => (
                  <Link key={x.slug} to={lien(lang, `actualites/${x.slug}`)} className="carte pile" style={{ gap: 4, padding: "14px 16px" }}>
                    <span className="mono" style={{ color: "var(--vert)" }}>
                      {TYPES_ACTUALITE[lang][x.type]} · {date(x.date_publication, lang)}
                    </span>
                    <strong style={{ fontSize: 15, fontWeight: 600 }}>{x.titre}</strong>
                  </Link>
                ))}
              </div>
            )}
          </aside>
        </div>
      </section>
    </>
  );
}
