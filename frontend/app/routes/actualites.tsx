import { Link, useSearchParams } from "react-router";

import type { Route } from "./+types/actualites";
import { Pagination } from "~/components/Pagination";
import { Image } from "~/components/Ui";
import { chargerContenu, chargerOuRepli, pageVide } from "~/lib/api.server";
import { date, TYPES_ACTUALITE } from "~/lib/format";
import { useLang } from "~/lib/i18n";
import { lien } from "~/lib/navigation";
import { LienContenu, Paragraphes as ParagraphesContenu, useContenu } from "~/contenus/rendu";
import type { DocContenu } from "~/contenus/types";

import type { Actualite, Lang, Page, Referentiel, TypeActualite } from "~/lib/types";

export const meta: Route.MetaFunction = () => [
  { title: "Actualités · Blessings of the Forest" },
  { name: "description", content: "Revue de presse, événements, productions et actualités de BOTF." },
];

export async function loader({ request, params }: Route.LoaderArgs) {
  const lang = params.lang as Lang;
  const url = new URL(request.url);
  const type = url.searchParams.get("type") ?? "";
  const theme = url.searchParams.get("theme") ?? "";
  const page = url.searchParams.get("page") ?? "";
  const avecAgenda = !page && (!type || type === "evenement");
  const [contenu, actualites, agenda, themes] = await Promise.all([
    chargerContenu(request, lang, "actualites"),
    chargerOuRepli<Page<Actualite>>(request, lang, "actualites/", pageVide(), { query: { type, theme, page } }),
    avecAgenda ? chargerOuRepli<Page<Actualite>>(request, lang, "actualites/", pageVide(), { query: { a_venir: true, theme } }) : Promise.resolve(pageVide<Actualite>()),
    chargerOuRepli<Referentiel[]>(request, lang, "themes/", []),
  ]);
  const aVenir = new Set(agenda.results.map((a) => a.slug));
  return { contenu, aVenir: agenda.results, liste: { ...actualites, results: actualites.results.filter((a) => !aVenir.has(a.slug)) }, themes };
}

const TYPES: TypeActualite[] = ["presse", "evenement", "production", "actualite"];

export default function Actualites({ loaderData: d }: Route.ComponentProps) {
  const lang = useLang();
  const [params] = useSearchParams();
  const entete = useContenu("actualites", d.contenu as DocContenu).s.entete;
  const type = params.get("type") ?? "";
  const theme = params.get("theme") ?? "";
  const vers = (cle: "type" | "theme", valeur: string) => {
    const p = new URLSearchParams(params);
    p.delete("page");
    if (valeur) p.set(cle, valeur);
    else p.delete(cle);
    const q = p.toString();
    return `${lien(lang, "actualites")}${q ? `?${q}` : ""}`;
  };
  const tags = (a: Actualite) => a.themes.map((t) => `#${t.nom.toLowerCase()}`).join("  ");
  return (
    <section className="sec--papier" style={{ padding: "clamp(48px,7vw,104px) var(--gouttiere)" }}>
      <div className="wrap pile" style={{ gap: 24 }}>
        <h1 className="h1 h1--page">{entete.titre}</h1>
        {entete.texte && (
          <div className="pile" style={{ gap: 10, maxWidth: 760, fontSize: 18, lineHeight: 1.6, color: "var(--encre-2)" }}>
            <ParagraphesContenu texte={entete.texte} />
          </div>
        )}
        <div role="group" aria-label="Type" className="rangee" style={{ gap: 8 }}>
          {["", ...TYPES].map((x) => (
            <Link key={x} to={vers("type", x)} preventScrollReset className="puce" aria-current={type === x ? "true" : undefined}>
              {x ? TYPES_ACTUALITE[lang][x as TypeActualite] : "Tous les types"}
            </Link>
          ))}
        </div>
        {d.themes.length > 0 && (
          <div role="group" aria-label="Thématique" className="rangee" style={{ gap: 6 }}>
            {[{ slug: "", nom: "" }, ...d.themes].map((x) => (
              <Link key={x.slug} to={vers("theme", x.slug)} preventScrollReset className="puce puce--mono" aria-current={theme === x.slug ? "true" : undefined}>
                {x.slug ? `#${x.nom.toLowerCase()}` : "Toutes les thématiques"}
              </Link>
            ))}
          </div>
        )}
        {d.aVenir.length === 0 && d.liste.results.length === 0 && <p className="vide">Aucun contenu pour ces filtres.</p>}
        {d.aVenir.length > 0 && (
          <div className="pile" style={{ gap: 12 }}>
            <h2 className="kicker" style={{ fontWeight: 500 }}>
              À venir
            </h2>
            <div className="grille" style={{ ["--min" as string]: "380px", gap: 12 }}>
              {d.aVenir.map((a) => (
                <Link key={a.slug} to={lien(lang, `actualites/${a.slug}`)} className="carte-agenda">
                  <span className="mono" style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", fontSize: 12 }}>
                    <span style={{ color: "var(--vert-pale)" }}>{TYPES_ACTUALITE[lang][a.type]}</span>
                    <span style={{ border: "1px solid rgba(243,239,228,.4)", borderRadius: 999, padding: "2px 10px" }}>{[date(a.date_debut, lang), a.lieu].filter(Boolean).join(" · ") || "Date à confirmer"}</span>
                  </span>
                  <strong className="serif" style={{ fontSize: 30, fontWeight: 400, lineHeight: 1.1 }}>
                    {a.titre}
                  </strong>
                  <span className="mono" style={{ marginTop: "auto", color: "var(--clair)" }}>
                    {tags(a)}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        )}
        <div className="grille grille--fill" style={{ ["--min" as string]: "290px", gap: 16 }}>
          {d.liste.results.map((a) => (
            <Link key={a.slug} to={lien(lang, `actualites/${a.slug}`)} className="carte pile" style={{ padding: 0, overflow: "hidden" }}>
              <span className="cadre-photo" style={{ aspectRatio: "16/9", borderRadius: 0, padding: 0 }} role={a.image ? undefined : "img"} aria-label={a.image ? undefined : "Visuel d'illustration à fournir"}>
                <Image src={a.image} variantes={a.image_variantes} alt={a.texte_alternatif} tailles="(max-width: 700px) 100vw, 400px" />
              </span>
              <span className="pile" style={{ padding: 18, gap: 10, flex: 1, width: "100%" }}>
                <span className="mono" style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                  <span style={{ color: "var(--vert)", textTransform: "uppercase", letterSpacing: ".06em" }}>
                    {TYPES_ACTUALITE[lang][a.type]}
                    {a.media_nom && ` · ${a.media_nom}`}
                  </span>
                  <span style={{ whiteSpace: "nowrap" }}>{date(a.date_publication, lang)}</span>
                </span>
                <strong className="serif" style={{ fontSize: 22, fontWeight: 500, lineHeight: 1.2 }}>
                  {a.titre}
                </strong>
                <span className="mono" style={{ marginTop: "auto", color: "var(--gris)" }}>
                  {tags(a)}
                </span>
              </span>
            </Link>
          ))}
        </div>
        <Pagination page={d.liste} />
      </div>
    </section>
  );
}
