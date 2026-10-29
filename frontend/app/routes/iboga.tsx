import { Link } from "react-router";

import type { Route } from "./+types/iboga";
import { CadrePhoto, Terme } from "~/components/Ui";
import { chargerOuRepli } from "~/lib/api.server";
import { n2 } from "~/lib/format";
import { useLang } from "~/lib/i18n";
import { lien } from "~/lib/navigation";
import type { Lang, Referentiel } from "~/lib/types";

export const meta: Route.MetaFunction = () => [
  { title: "Pourquoi l'iboga compte · Blessings of the Forest" },
  { name: "description", content: "Une plante, une tradition spirituelle, des communautés qui en assurent la garde depuis des générations." },
];

export async function loader({ request, params }: Route.LoaderArgs) {
  return { rites: await chargerOuRepli<Referentiel[]>(request, params.lang as Lang, "rites/", []) };
}

const CHAPITRES = ["La plante", "Le Bwete", "Initiation et transmission", "Les traditions", "Le rôle des Nzimbets", "Iboga ou ibogaïne ?"];

function Chapitre({ n, titre, children }: { n: number; titre: string; children: React.ReactNode }) {
  return (
    <div id={`ch${n + 1}`} data-reveal="1" className="pile" style={{ gap: 20, scrollMarginTop: 140 }}>
      <p className="kicker">
        {n2(n)} · {CHAPITRES[n]}
      </p>
      <h2 className="h2" style={{ fontSize: "clamp(32px,3.4vw,48px)", lineHeight: 1.08, color: "var(--encre)" }}>
        {titre}
      </h2>
      {children}
    </div>
  );
}

export default function Iboga({ loaderData }: Route.ComponentProps) {
  const lang = useLang();
  return (
    <>
      <section className="sec sec--vert">
        <div className="wrap pile" style={{ gap: 22 }}>
          <p className="kicker">Récit · 12 min de lecture</p>
          <h1 className="h1" style={{ maxWidth: "14ch" }}>
            Pourquoi l'iboga compte
          </h1>
          <p className="lead">Une plante, une tradition spirituelle, des communautés qui en assurent la garde depuis des générations. Survolez les termes soulignés pour leur définition.</p>
        </div>
      </section>
      <section className="sec--court sec--papier">
        <div className="wrap" style={{ display: "flex", gap: "clamp(32px,5vw,80px)", alignItems: "flex-start" }}>
          <nav aria-label="Chapitres" className="desk pile" style={{ flex: "0 0 230px", position: "sticky", top: 140, borderTop: "1px solid var(--encre)" }}>
            {CHAPITRES.map((c, i) => (
              <a key={c} href={`#ch${i + 1}`} className="chapitre">
                <span className="mono" style={{ fontSize: 12, color: "var(--vert)" }}>
                  {n2(i)}
                </span>
                {c}
              </a>
            ))}
          </nav>
          <article className="pile" style={{ flex: 1, minWidth: 0, maxWidth: 760, gap: "clamp(48px,6vw,88px)", fontSize: 19, lineHeight: 1.7, color: "var(--encre-2)" }}>
            <Chapitre n={0} titre="Un arbuste du sous-bois gabonais">
              <p>
                L'iboga, de son nom botanique{" "}
                <Terme italique definition="Nom scientifique de l'iboga, arbuste de la famille des Apocynacées.">
                  Tabernanthe iboga
                </Terme>
                , pousse à l'ombre des grands arbres. Sa croissance est lente. Sa racine concentre ce que les communautés Bwete considèrent comme son essence.
              </p>
              <figure className="pile" style={{ gap: 8 }}>
                <CadrePhoto legende="" style={{ padding: 0 }}>
                  <img
                    src="/photos/iboga-plantation-960.webp"
                    srcSet="/photos/iboga-plantation-640.webp 640w, /photos/iboga-plantation-960.webp 960w, /photos/iboga-plantation-1280.webp 1280w"
                    sizes="(min-width: 1120px) 760px, 100vw"
                    alt="Jeunes pieds d'iboga plantés en sous-bois, à l'ombre des grands arbres"
                    loading="lazy"
                    decoding="async"
                    style={{ objectPosition: "50% 60%" }}
                  />
                </CadrePhoto>
                <figcaption className="source">Jeunes pieds d'iboga plantés en sous-bois, à l'ombre des grands arbres</figcaption>
              </figure>
            </Chapitre>
            <Chapitre n={1} titre="Une tradition vivante">
              <p>
                Le{" "}
                <Terme definition="Tradition spirituelle et initiatique du Gabon, dans laquelle l'iboga occupe une place centrale. Aussi écrit Bwiti.">Bwete</Terme> structure la vie
                spirituelle de nombreuses communautés gabonaises. Il organise le rapport aux ancêtres, à la forêt et à la communauté. L'iboga en est indissociable.
              </p>
            </Chapitre>
            <Chapitre n={2} titre="Un savoir qui se transmet de personne à personne">
              <p>
                Les savoirs liés à l'iboga se transmettent dans un cadre initiatique, d'aîné à cadet. Ils ne sont pas écrits. C'est pourquoi leur protection passe par celle des
                personnes et des lieux qui les portent. BOTF ne décrit pas le contenu des rites et n'en publie aucune image.
              </p>
            </Chapitre>
            <Chapitre n={3} titre="Plusieurs rites, une même plante">
              {loaderData.rites.length > 0 ? (
                <div className="grille" style={{ ["--min" as string]: "200px", gap: 12 }}>
                  {loaderData.rites.map((r) => (
                    <Link key={r.slug} to={lien(lang, `projets?rite=${r.slug}`)} className="carte pile" style={{ padding: 18, gap: 8, minHeight: 130 }}>
                      <strong className="serif" style={{ fontSize: 24, fontWeight: 500 }}>
                        {r.nom}
                      </strong>
                      <span style={{ marginTop: "auto", fontSize: 14, fontWeight: 600 }}>Associations liées →</span>
                    </Link>
                  ))}
                </div>
              ) : (
                <p>Missoko, Dissumba, Babongo, Benga/Myènè, Fang : chaque tradition garde ses lieux, ses savoirs et ses gardiens.</p>
              )}
            </Chapitre>
            <Chapitre n={4} titre="Les gardiens des savoirs">
              <p>
                Les{" "}
                <Terme definition="[Définition à valider avec les communautés]">Nzimbets</Terme> [Texte à rédiger avec les Nzimbets et les communautés concernées.]
              </p>
            </Chapitre>
            <Chapitre n={5} titre="Iboga ou ibogaïne ?">
              <div className="grille" style={{ ["--min" as string]: "260px", gap: 1, background: "var(--encre)", border: "1px solid var(--encre)", borderRadius: 6, overflow: "hidden" }}>
                <div className="pile" style={{ background: "var(--vert)", color: "var(--papier)", padding: 24, gap: 12 }}>
                  <span className="mono" style={{ letterSpacing: ".14em", color: "var(--vert-pale)" }}>
                    L'IBOGA
                  </span>
                  <strong className="serif" style={{ fontSize: 28, fontWeight: 500 }}>
                    La plante et le patrimoine
                  </strong>
                  <p style={{ fontSize: 16, lineHeight: 1.6, color: "var(--clair-2)" }}>
                    Un arbuste, des savoirs, des rites et des communautés. Patrimoine stratégique national depuis le décret n°0239 du 22 mai 2026.
                  </p>
                </div>
                <div className="pile" style={{ background: "var(--papier-3)", padding: 24, gap: 12 }}>
                  <span className="mono" style={{ letterSpacing: ".14em", color: "var(--vert)" }}>
                    L'IBOGAÏNE
                  </span>
                  <strong className="serif" style={{ fontSize: 28, fontWeight: 500, color: "var(--encre)" }}>
                    Une <Terme definition="Alcaloïde présent dans la racine de l'iboga.">molécule</Terme> étudiée à l'étranger
                  </strong>
                  <p style={{ fontSize: 16, lineHeight: 1.6 }}>
                    Extraite de la racine, elle fait l'objet de recherches hors du Gabon. Son étude ne peut se faire sans le consentement des détenteurs des savoirs ni sans partage des
                    bénéfices. Toute appropriation sans accord relève de la{" "}
                    <Terme definition="Appropriation de ressources biologiques ou de savoirs traditionnels sans consentement ni partage des bénéfices.">biopiraterie</Terme>.
                  </p>
                </div>
              </div>
              <p style={{ fontSize: 15, color: "var(--gris)" }}>
                BOTF ne donne aucune information sur la consommation, le dosage ou l'achat.{" "}
                <Link to={lien(lang, "faq")} style={{ color: "var(--encre)" }}>
                  Consulter la FAQ
                </Link>
              </p>
            </Chapitre>
            <div className="rangee" style={{ borderTop: "1px solid var(--encre)", paddingTop: 28 }}>
              <Link className="btn btn--orange" to={lien(lang, "plaidoyer")}>
                Notre plaidoyer
              </Link>
              <Link className="btn btn--contour" to={lien(lang, "temoignages")}>
                La voix des communautés
              </Link>
            </div>
          </article>
        </div>
      </section>
    </>
  );
}
