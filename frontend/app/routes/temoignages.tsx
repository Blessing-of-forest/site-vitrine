import { Form, Link, useSubmit } from "react-router";

import type { Route } from "./+types/temoignages";
import { Pagination } from "~/components/Pagination";
import { CadrePhoto } from "~/components/Ui";
import { chargerOuRepli, pageVide } from "~/lib/api.server";
import { useLang } from "~/lib/i18n";
import { lien } from "~/lib/navigation";
import type { Lang, Page, Referentiel, Temoignage } from "~/lib/types";

export const meta: Route.MetaFunction = () => [
  { title: "La voix des communautés · Blessings of the Forest" },
  { name: "description", content: "Témoignages recueillis avec consentement, publiés dans leur langue d'origine, traduits et vérifiés." },
];

export async function loader({ request, params }: Route.LoaderArgs) {
  const lang = params.lang as Lang;
  const url = new URL(request.url);
  const filtres = { province: url.searchParams.get("province"), rite: url.searchParams.get("rite"), langue: url.searchParams.get("langue"), page: url.searchParams.get("page") };
  const [temoignages, tous, provinces, rites] = await Promise.all([
    chargerOuRepli<Page<Temoignage>>(request, lang, "temoignages/", pageVide(), { query: filtres }),
    chargerOuRepli<Page<Temoignage>>(request, lang, "temoignages/", pageVide()),
    chargerOuRepli<Referentiel[]>(request, lang, "provinces/", []),
    chargerOuRepli<Referentiel[]>(request, lang, "rites/", []),
  ]);
  const langues = [...new Set(tous.results.map((t) => t.langue_origine))].sort();
  return { temoignages, provinces, rites, langues, filtres };
}

export default function Temoignages({ loaderData: d }: Route.ComponentProps) {
  const lang = useLang();
  const soumettre = useSubmit();
  const { results, count } = d.temoignages;
  return (
    <section className="sec--papier" style={{ padding: "clamp(48px,7vw,104px) var(--gouttiere)" }}>
      <div className="wrap pile" style={{ gap: 28 }}>
        <div className="pile" style={{ gap: 14, maxWidth: 760 }}>
          <p className="kicker">Témoignages · Version originale et traduction</p>
          <h1 className="h1 h1--page">La voix des communautés</h1>
          <p style={{ fontSize: 18, lineHeight: 1.6, color: "var(--encre-2)" }}>Chaque témoignage est recueilli avec consentement, publié dans sa langue d'origine, traduit et vérifié.</p>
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
  );
}
