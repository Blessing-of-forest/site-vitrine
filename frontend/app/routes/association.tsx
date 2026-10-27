import { Link } from "react-router";

import type { Route } from "./+types/association";
import { Markdown } from "~/components/Markdown";
import { CadrePhoto, CarteGabon, Image } from "~/components/Ui";
import { charger, chargerOuRepli, pageVide } from "~/lib/api.server";
import { date, MARQUEURS, nombre, TYPES_ACTUALITE } from "~/lib/format";
import { projeter } from "~/lib/gabon";
import { useLang } from "~/lib/i18n";
import { lien } from "~/lib/navigation";
import type { Actualite, Association, AssociationResume, Lang, Page, Temoignage } from "~/lib/types";

export const meta: Route.MetaFunction = ({ loaderData: data }) => [
  { title: data ? `${data.association.nom} · Blessings of the Forest` : "Blessings of the Forest" },
  { name: "description", content: data?.association.presentation.replace(/[#*]/g, "").slice(0, 160) ?? "" },
];

export async function loader({ request, params }: Route.LoaderArgs) {
  const lang = params.lang as Lang;
  const [association, actualites, temoignages, toutes] = await Promise.all([
    charger<Association>(request, lang, `associations/${params.slug}/`),
    chargerOuRepli<Page<Actualite>>(request, lang, "actualites/", pageVide(), { query: { association: params.slug } }),
    chargerOuRepli<Page<Temoignage>>(request, lang, "temoignages/", pageVide(), { query: { association: params.slug } }),
    chargerOuRepli<AssociationResume[]>(request, lang, "associations/", []),
  ]);
  const autres = toutes.filter((a) => a.slug !== association.slug && a.type_marqueur === "association");
  const memeProvince = autres.filter((a) => a.province?.slug === association.province?.slug);
  return {
    association,
    actualites: actualites.results.slice(0, 4),
    temoignages: temoignages.results.slice(0, 3),
    autres: [...memeProvince, ...autres.filter((a) => !memeProvince.includes(a))].slice(0, 4),
  };
}

function Ligne({ terme, children }: { terme: string; children: React.ReactNode }) {
  return (
    <>
      <dt>{terme}</dt>
      <dd>{children}</dd>
    </>
  );
}

export default function FicheAssociation({ loaderData: d }: Route.ComponentProps) {
  const lang = useLang();
  const a = d.association;
  const pos = a.position ? projeter(a.position.longitude, a.position.latitude) : null;
  const resultats = (
    [
      [a.pieds_plantes, "pieds d'iboga plantés"],
      [a.ruches, "ruches"],
      [a.beneficiaires, "bénéficiaires"],
      [a.activites_generatrices, "activités génératrices de revenus"],
    ] as const
  ).filter(([v]) => v !== null);
  const [photo, ...galerie] = a.photos;
  return (
    <section className="sec--papier" style={{ padding: "clamp(32px,4vw,56px) var(--gouttiere) clamp(56px,8vw,120px)" }}>
      <div className="wrap pile" style={{ gap: 32 }}>
        <Link to={lien(lang, "projets")} className="retour">
          ← Retour à la carte
        </Link>
        <div className="grille" style={{ ["--min" as string]: "420px", gap: "clamp(24px,4vw,56px)" }}>
          <div className="pile" style={{ gap: 20, minWidth: 0 }}>
            <div className="rangee" style={{ gap: 8 }}>
              <span className="pastille pastille--mono pastille--encre">{a.type_marqueur === "association" ? "Association partenaire" : MARQUEURS[a.type_marqueur].label}</span>
              {a.rites.map((r) => (
                <span key={r.slug} className="pastille pastille--mono pastille--contour">
                  Rite : {r.nom}
                </span>
              ))}
            </div>
            <div style={{ display: "flex", gap: 20, alignItems: "center" }}>
              {a.logo && <Image src={a.logo} variantes={a.logo_variantes} alt={`Logo de ${a.nom}`} tailles="96px" style={{ width: 96, height: 96, objectFit: "contain", borderRadius: 8, background: "#fff", flex: "0 0 auto" }} />}
              <h1 className="h1" style={{ fontSize: "clamp(40px,5vw,76px)" }}>
                {a.nom}
              </h1>
            </div>
            <dl className="fiche">
              <Ligne terme="Statut">{a.statut_juridique || (a.type_marqueur === "association" ? "Association partenaire" : MARQUEURS[a.type_marqueur].label)}</Ligne>
              {a.date_partenariat && <Ligne terme="Partenariat depuis">{date(a.date_partenariat, lang, "mois")}</Ligne>}
              <Ligne terme="Localisation">{[a.village, a.departement, a.province ? `province ${a.province.nom}` : null].filter(Boolean).join(", ") || "Non publiée"}</Ligne>
              {a.rites.length > 0 && <Ligne terme="Rite concerné">{a.rites.map((r) => r.nom).join(", ")}</Ligne>}
              {a.domaines.length > 0 && (
                <Ligne terme="Activités">
                  <span style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {a.domaines.map((x) => (
                      <Link key={x.slug} to={lien(lang, `projets?domaine=${x.slug}`)} className="pastille" style={{ fontSize: 13, padding: "4px 10px", color: "var(--encre)", textDecoration: "none" }}>
                        {x.nom}
                      </Link>
                    ))}
                  </span>
                </Ligne>
              )}
              {a.site_web && (
                <Ligne terme="Site web">
                  <a href={a.site_web} target="_blank" rel="noopener" style={{ color: "var(--encre)" }}>
                    {a.site_web.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}
                  </a>
                </Ligne>
              )}
              {a.contact && (
                <Ligne terme="Contact">
                  {[a.contact.referent, a.contact.telephone].filter(Boolean).join(" · ")}
                  {a.contact.email && (
                    <>
                      {" · "}
                      <a href={`mailto:${a.contact.email}`} style={{ color: "var(--encre)" }}>
                        {a.contact.email}
                      </a>
                    </>
                  )}
                </Ligne>
              )}
            </dl>
            {photo ? (
              <figure className="pile" style={{ gap: 8 }}>
                <CadrePhoto legende={photo.texte_alternatif} ratio="16/9" style={{ padding: 0 }}>
                  <Image src={photo.image} variantes={photo.image_variantes} alt={photo.texte_alternatif} prioritaire />
                </CadrePhoto>
                {(photo.legende || photo.credit) && <figcaption className="source">{[photo.legende, photo.credit && `Photo : ${photo.credit}`].filter(Boolean).join(" · ")}</figcaption>}
              </figure>
            ) : (
              <CadrePhoto legende="Photo autorisée : membres de l'association devant la pépinière" ratio="16/9" />
            )}
            {galerie.length > 0 && (
              <div className="grille" style={{ ["--min" as string]: "140px", gap: 8 }}>
                {galerie.map((p) => (
                  <a key={p.image} href={p.image} target="_blank" rel="noopener" title={p.legende || p.texte_alternatif}>
                    <CadrePhoto legende={p.texte_alternatif} ratio="1" style={{ padding: 0 }}>
                      <Image src={p.image} variantes={p.image_variantes} alt={p.texte_alternatif} tailles="200px" />
                    </CadrePhoto>
                  </a>
                ))}
              </div>
            )}
            {a.presentation && (
              <div className="pile" style={{ gap: 12, marginTop: 12 }}>
                <h2 className="h3">Présentation</h2>
                <Markdown texte={a.presentation} />
              </div>
            )}
          </div>

          <div className="pile" style={{ gap: 20, minWidth: 0 }}>
            <div style={{ background: "var(--vert)", borderRadius: 8, padding: 16 }}>
              <CarteGabon
                points={pos ? [{ id: a.slug, nom: a.nom, type: a.type_marqueur, ...pos }] : []}
                couleur="#F3EFE4"
                halo={pos ?? undefined}
                label={pos ? "Position de l'association sur la carte du Gabon" : "Carte du Gabon"}
                style={{ maxHeight: 360 }}
              />
              <p className="mono" style={{ color: "var(--clair)", paddingTop: 8 }}>
                {pos ? `Position à l'échelle du village · ${a.province?.nom ?? ""}` : "Position non publiée"}
              </p>
            </div>
            {resultats.length > 0 && (
              <div className="pile" style={{ gap: 12 }}>
                <h2 className="h3">Résultats</h2>
                <div className="grille" style={{ ["--min" as string]: "150px", gap: 10 }}>
                  {resultats.map(([v, libelle]) => (
                    <div key={libelle} className="pile" style={{ border: "1px solid rgba(23,32,26,.2)", borderRadius: 6, padding: 16, gap: 6 }}>
                      <span className="serif" style={{ fontSize: 28 }}>
                        {nombre(v!, lang)}
                      </span>
                      <span style={{ fontSize: 13 }}>{libelle}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {d.actualites.length > 0 && (
              <div className="pile" style={{ gap: 10 }}>
                <h2 className="h3">Actualités liées</h2>
                {d.actualites.map((x) => (
                  <Link key={x.slug} to={lien(lang, `actualites/${x.slug}`)} className="carte pile" style={{ gap: 4, padding: "14px 16px" }}>
                    <span className="mono" style={{ color: "var(--vert)" }}>
                      {TYPES_ACTUALITE[lang][x.type]} · {date(x.date_publication, lang)}
                    </span>
                    <strong style={{ fontSize: 15, fontWeight: 600 }}>{x.titre}</strong>
                  </Link>
                ))}
              </div>
            )}
            {d.temoignages.length > 0 && (
              <div className="pile" style={{ gap: 10 }}>
                <h2 className="h3">Témoignages</h2>
                {d.temoignages.map((x) => (
                  <Link key={x.slug} to={lien(lang, `temoignages/${x.slug}`)} className="carte pile" style={{ gap: 4, padding: "14px 16px" }}>
                    <strong style={{ fontSize: 15, fontWeight: 600 }}>{x.titre}</strong>
                    <span style={{ fontSize: 13, color: "var(--gris)" }}>{[x.rite?.nom, x.province.nom, x.langue_origine].filter(Boolean).join(" · ")}</span>
                  </Link>
                ))}
              </div>
            )}
            {d.autres.length > 0 && (
              <div className="pile" style={{ gap: 10 }}>
                <h2 className="serif" style={{ fontSize: 22, fontWeight: 500 }}>
                  Autres associations
                </h2>
                <div className="rangee" style={{ gap: 8 }}>
                  {d.autres.map((o) => (
                    <Link key={o.slug} to={lien(lang, `projets/${o.slug}`)} className="puce" style={{ borderColor: "rgba(23,32,26,.3)" }}>
                      {o.nom}
                      {o.province && ` · ${o.province.nom}`}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
