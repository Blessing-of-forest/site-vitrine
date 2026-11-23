import { Form, Link, useSubmit } from "react-router";

import type { Route } from "./+types/temoignages";
import { VideoDistante } from "~/components/Lecteur";
import { Pagination } from "~/components/Pagination";
import { CadrePhoto } from "~/components/Ui";
import { chargerContenu, chargerOuRepli, pageVide } from "~/lib/api.server";
import { date } from "~/lib/format";
import { useLang } from "~/lib/i18n";
import { lien } from "~/lib/navigation";
import { LienContenu, Paragraphes as ParagraphesContenu, useContenu } from "~/contenus/rendu";
import type { DocContenu } from "~/contenus/types";

import type { Declaration, Lang, Page, Referentiel, Temoignage } from "~/lib/types";

export const meta: Route.MetaFunction = () => [
  { title: "La voix des communautés · Blessings of the Forest" },
  { name: "description", content: "Déclarations vidéo des représentants des communautés gabonaises et des praticiens traditionnels engagés pour le patrimoine de l'iboga." },
];

export async function loader({ request, params }: Route.LoaderArgs) {
  const lang = params.lang as Lang;
  const url = new URL(request.url);
  const filtres = { province: url.searchParams.get("province"), rite: url.searchParams.get("rite"), langue: url.searchParams.get("langue"), page: url.searchParams.get("page") };
  const [contenu, declarations, temoignages, tous, provinces, rites] = await Promise.all([
    chargerContenu(request, lang, "temoignages"),
    chargerOuRepli<Declaration[]>(request, lang, "declarations/", []),
    chargerOuRepli<Page<Temoignage>>(request, lang, "temoignages/", pageVide(), { query: filtres }),
    chargerOuRepli<Page<Temoignage>>(request, lang, "temoignages/", pageVide()),
    chargerOuRepli<Referentiel[]>(request, lang, "provinces/", []),
    chargerOuRepli<Referentiel[]>(request, lang, "rites/", []),
  ]);
  const langues = [...new Set(tous.results.map((t) => t.langue_origine))].sort();
  return { contenu, declarations, temoignages, nbTemoignages: tous.count, provinces, rites, langues, filtres };
}

export default function Temoignages({ loaderData: d }: Route.ComponentProps) {
  const lang = useLang();
  const soumettre = useSubmit();
  const { results, count } = d.temoignages;
  const c = useContenu("temoignages", d.contenu as DocContenu);
  const { declarations: textes, recueillis } = c.s;
  return (
    <>
    <section className="sec--papier" style={{ padding: "clamp(48px,7vw,104px) var(--gouttiere)" }}>
      <div className="wrap pile" style={{ gap: 28 }}>
        <div className="pile" style={{ gap: 14, maxWidth: 760 }}>
          <p className="kicker">{textes.kicker}</p>
          <h1 className="h1 h1--page">{textes.titre}</h1>
          <p style={{ fontSize: 18, lineHeight: 1.6, color: "var(--encre-2)" }}>{textes.texte}</p>
        </div>
        {d.declarations.length === 0 ? (
          <p className="vide">Les déclarations seront publiées ici.</p>
        ) : (
          <div className="pile" style={{ gap: "clamp(28px,4vw,48px)" }}>
            {d.declarations.map((x) => (
              <CarteDeclaration key={x.slug} declaration={x} voir={textes.voir} versionFr={textes.version_fr} />
            ))}
          </div>
        )}
        <LienContenu valeur={textes.chaine} className="lien-simple" style={{ color: "var(--encre)", alignSelf: "flex-start" }} />
      </div>
    </section>

    {d.nbTemoignages > 0 && c.visible("recueillis") && (
    <section className="sec--papier" style={{ padding: "0 var(--gouttiere) clamp(48px,7vw,104px)" }}>
      <div className="wrap pile" style={{ gap: 28, borderTop: "1px solid var(--encre)", paddingTop: "clamp(32px,4vw,56px)" }}>
        <div className="pile" style={{ gap: 14, maxWidth: 760 }}>
          <p className="kicker">{recueillis.kicker}</p>
          <h2 className="h2">{recueillis.titre}</h2>
          <p style={{ fontSize: 18, lineHeight: 1.6, color: "var(--encre-2)" }}>{recueillis.texte}</p>
        </div>
        <Form method="get" preventScrollReset className="filtres filtres--clair" onChange={(e) => soumettre(e.currentTarget, { preventScrollReset: true, replace: true })}>
          <label>
            Rite
            <select name="rite" defaultValue={d.filtres.rite ?? ""}>
              <option value="">Tous</option>
              {d.rites.map((r) => (
                <option key={r.slug} value={r.slug}>
                  {r.nom}
                </option>
              ))}
            </select>
          </label>
          <label>
            Province
            <select name="province" defaultValue={d.filtres.province ?? ""}>
              <option value="">Toutes</option>
              {d.provinces.map((r) => (
                <option key={r.slug} value={r.slug}>
                  {r.nom}
                </option>
              ))}
            </select>
          </label>
          <label>
            Langue
            <select name="langue" defaultValue={d.filtres.langue ?? ""}>
              <option value="">Toutes</option>
              {d.langues.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </label>
          <noscript>
            <button type="submit" className="btn btn--encre btn--sm">
              Filtrer
            </button>
          </noscript>
          <span role="status" className="etat" style={{ paddingBottom: 12 }}>
            {count} témoignage{count > 1 ? "s" : ""}
          </span>
        </Form>
        {results.length === 0 && (
          <p className="vide">{Object.values(d.filtres).some(Boolean) ? "Aucun témoignage pour ces filtres." : "Les premiers témoignages, en cours de validation par les communautés, seront publiés ici."}</p>
        )}
        <div className="grille grille--fill" style={{ ["--min" as string]: "280px", gap: 16 }}>
          {results.map((t) => (
            <article key={t.slug} data-reveal="1" className="carte pile" style={{ padding: 0, overflow: "hidden" }}>
              <CadrePhoto legende={`${t.type_media === "video" ? "Vidéo" : "Enregistrement audio"} · ${t.lieu}`} ratio="3/2" style={{ borderRadius: 0 }} />
              <div className="pile" style={{ padding: 18, gap: 12, flex: 1 }}>
                <h2 className="serif" style={{ fontSize: 24, fontWeight: 500, lineHeight: 1.15 }}>
                  {t.titre}
                </h2>
                {t.citation && (
                  <p className="serif" style={{ fontStyle: "italic", fontSize: 18, color: "var(--gris)" }}>
                    « {t.citation} »
                  </p>
                )}
                {t.nom_affiche && <p style={{ fontSize: 14, color: "var(--gris)" }}>{t.nom_affiche}</p>}
                <div className="rangee" style={{ gap: 6 }}>
                  {[t.rite?.nom, t.province.nom, t.langue_origine].filter(Boolean).map((x) => (
                    <span key={x} className="pastille">
                      {x}
                    </span>
                  ))}
                </div>
                <Link to={lien(lang, `temoignages/${t.slug}`)} className="btn btn--encre btn--sm" style={{ marginTop: "auto", alignSelf: "flex-start" }}>
                  Écouter et lire →
                </Link>
              </div>
            </article>
          ))}
        </div>
        <Pagination page={d.temoignages} />
      </div>
    </section>
    )}
    </>
  );
}

function CarteDeclaration({ declaration: x, voir, versionFr }: { declaration: Declaration; voir: string; versionFr: string }) {
  const lang = useLang();
  const details = [
    ["Lieu", x.lieu],
    ["Événement", [x.evenement, x.date ? date(x.date, lang) : ""].filter(Boolean).join(", ")],
    ["Langues", x.langues],
  ].filter(([, v]) => v);
  return (
    <article id={x.slug} data-reveal="1" className="declaration">
      <VideoDistante url={x.url_video} titre={x.titre} compacte />
      <div className="pile" style={{ gap: 14 }}>
        <h2 className="serif" style={{ fontSize: "clamp(24px,2.2vw,30px)", fontWeight: 500, lineHeight: 1.15 }}>
          {x.titre}
        </h2>
        {(x.intervenant || x.organisations.length > 0) && (
          <p style={{ fontSize: 15, lineHeight: 1.5, color: "var(--encre-2)" }}>
            {x.intervenant && <strong style={{ fontWeight: 600 }}>{x.intervenant}</strong>}
            {x.intervenant && x.organisations.length > 0 && " · "}
            {x.organisations.map((o, i) => (
              <span key={o.nom}>
                {i > 0 && ", "}
                {o.slug ? (
                  <Link to={lien(lang, `projets/${o.slug}`)} style={{ color: "var(--encre)" }}>
                    {o.nom}
                  </Link>
                ) : (
                  o.nom
                )}
              </span>
            ))}
          </p>
        )}
        <p style={{ fontSize: 16, lineHeight: 1.65, color: "var(--encre-2)" }}>{x.resume}</p>
        {details.length > 0 && (
          <dl className="declaration__details">
            {details.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        )}
        <div className="rangee" style={{ marginTop: 4 }}>
          <a className="btn btn--encre btn--sm" href={x.url_video} target="_blank" rel="noopener">
            {voir}
          </a>
          {x.url_video_fr && (
            <a className="btn btn--contour btn--sm" href={x.url_video_fr} target="_blank" rel="noopener">
              {versionFr}
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
