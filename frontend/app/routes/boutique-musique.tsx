import { Link } from "react-router";

import type { Route } from "./+types/boutique-musique";
import { LecteurAudio } from "~/components/Lecteur";
import { Banniere, CadrePhoto, Image } from "~/components/Ui";
import { Sections, useContenu } from "~/contenus/rendu";
import type { DocContenu } from "~/contenus/types";
import { charger, chargerContenu } from "~/lib/api.server";
import { prix } from "~/lib/format";
import { useLang } from "~/lib/i18n";
import { lien } from "~/lib/navigation";
import type { Artiste, Lang, Oeuvre, OeuvreResume } from "~/lib/types";

export const meta: Route.MetaFunction = () => [
  { title: "Produits musicaux · Boutique · Blessings of the Forest" },
  { name: "description", content: "Musiques traditionnelles et modernes d'artistes gabonais produits avec BOTF : extraits à écouter et liens d'achat." },
];

export async function loader({ request, params }: Route.LoaderArgs) {
  const lang = params.lang as Lang;
  const [contenu, artistes, oeuvres] = await Promise.all([
    chargerContenu(request, lang, "boutique-musique"),
    charger<Artiste[]>(request, lang, "boutique/artistes/"),
    charger<Oeuvre[]>(request, lang, "boutique/oeuvres/", { query: { genre: "traditionnel" } }),
  ]);
  return { contenu, traditionnelles: oeuvres, modernes: artistes.filter((a) => a.genre === "contemporain") };
}

/**
 * Liens d'achat réellement disponibles, sans bouton inactif : paiement sur le site quand l'œuvre est en vente,
 * sinon la boutique externe (ancien site) et GStore Media (paiement en FCFA depuis le Gabon).
 */
function Achats({ oeuvre }: { oeuvre: OeuvreResume }) {
  const lang = useLang();
  const montant = oeuvre.prix ? ` · ${prix(oeuvre.prix, lang)}` : "";
  const liens = [
    oeuvre.en_vente && { texte: `Acheter${montant}`, vers: lien(lang, `boutique/${oeuvre.slug}`), interne: true },
    !oeuvre.en_vente && oeuvre.lien_achat && { texte: `Acheter en ligne${montant}`, vers: oeuvre.lien_achat },
    oeuvre.lien_gstore && { texte: "Acheter sur GStore (FCFA)", vers: oeuvre.lien_gstore },
  ].filter((l): l is { texte: string; vers: string; interne?: boolean } => !!l);
  if (liens.length === 0) return <span className="statut statut--a-venir">Bientôt disponible</span>;
  return (
    <div className="rangee" style={{ gap: 8 }}>
      {liens.map((l, i) =>
        l.interne ? (
          <Link key={l.vers} to={l.vers} className={`btn btn--sm ${i === 0 ? "btn--orange" : "btn--contour"}`}>
            {l.texte}
          </Link>
        ) : (
          <a key={l.vers} href={l.vers} target="_blank" rel="noopener" className={`btn btn--sm ${i === 0 ? "btn--orange" : "btn--contour"}`}>
            {l.texte} ↗
          </a>
        ),
      )}
    </div>
  );
}

function Pochette({ oeuvre }: { oeuvre: OeuvreResume }) {
  return (
    <CadrePhoto legende="Pochette à fournir" ratio="1" style={oeuvre.pochette ? { padding: 0 } : undefined}>
      {oeuvre.pochette ? <Image src={oeuvre.pochette} variantes={oeuvre.pochette_variantes} alt={`Pochette de ${oeuvre.titre}`} tailles="(max-width: 700px) 100vw, 320px" /> : undefined}
    </CadrePhoto>
  );
}

export default function BoutiqueMusique({ loaderData: d }: Route.ComponentProps) {
  const lang = useLang();
  const c = useContenu("boutique-musique", d.contenu as DocContenu);
  const { banniere, traditionnelles, modernes } = c.s;
  const rendus = {
    banniere: () => (
      <Banniere image={banniere.photo} alt={banniere.photo?.alt ?? ""} legende={banniere.legende} cadrage={banniere.cadrage} style={{ paddingBlock: "clamp(56px,8vw,112px)" }}>
        <div className="wrap pile" style={{ gap: 20 }}>
          <p className="kicker">{banniere.kicker}</p>
          <h1 className="h1" style={{ fontSize: "clamp(42px,6vw,88px)" }}>
            {banniere.titre}
          </h1>
          <p className="lead" style={{ color: "var(--clair-2)" }}>
            {banniere.texte}
          </p>
        </div>
      </Banniere>
    ),
    traditionnelles: () => (
      <section className="sec sec--papier">
        <div className="wrap pile" style={{ gap: 28 }}>
          <div className="pile" style={{ gap: 12, maxWidth: 760 }}>
            <p className="kicker">{traditionnelles.kicker}</p>
            <h2 className="h2">{traditionnelles.titre}</h2>
            <p className="texte">{traditionnelles.texte}</p>
          </div>
          {d.traditionnelles.length === 0 && <p className="vide">Les albums seront bientôt disponibles.</p>}
          <div className="grille grille--fill" style={{ ["--min" as string]: "250px", gap: "32px 24px" }}>
            {d.traditionnelles.map((o) => (
              <article key={o.slug} className="pile" style={{ gap: 12 }}>
                <Link to={lien(lang, `boutique/${o.slug}`)} style={{ display: "block" }} aria-label={`${o.titre}, ${o.artiste.nom} : détail de l'album`}>
                  <Pochette oeuvre={o} />
                </Link>
                <div className="pile" style={{ gap: 4 }}>
                  <Link to={lien(lang, `boutique/${o.slug}`)} style={{ color: "var(--encre)", textDecoration: "none" }}>
                    <strong className="serif" style={{ fontSize: 22, fontWeight: 500, lineHeight: 1.15 }}>
                      {o.titre}
                    </strong>
                  </Link>
                  <span style={{ fontSize: 14, color: "var(--gris)" }}>
                    {[o.artiste.nom, o.annee, o.type === "album" && o.pistes.length ? `${o.pistes.length} titres` : null].filter(Boolean).join(" · ")}
                  </span>
                </div>
                {o.extrait && <LecteurAudio src={o.extrait} titre={`extrait de ${o.titre}`} compact />}
                <Achats oeuvre={o} />
              </article>
            ))}
          </div>
        </div>
      </section>
    ),
    modernes: () => (
      <section className="sec sec--papier2">
        <div className="wrap pile" style={{ gap: 28 }}>
          <div className="pile" style={{ gap: 12, maxWidth: 760 }}>
            <p className="kicker">{modernes.kicker}</p>
            <h2 className="h2">{modernes.titre}</h2>
          </div>
          {d.modernes.length === 0 && <p className="vide">Les projets modernes seront bientôt présentés.</p>}
          <div className="pile" style={{ gap: "clamp(32px,4vw,56px)" }}>
            {d.modernes.map((a) => {
              return (
                <article key={a.slug} className="pile" style={{ gap: 20 }}>
                  <div className="pile" style={{ gap: 8, maxWidth: 760 }}>
                    <h3 className="serif" style={{ fontSize: "clamp(28px,2.6vw,38px)", fontWeight: 500, lineHeight: 1.1 }}>
                      {a.nom}
                    </h3>
                    {a.biographie && <p className="texte">{a.biographie}</p>}
                  </div>
                  {a.oeuvres.length === 0 ? (
                    <div className="carte pile" style={{ gap: 8, borderStyle: "dashed", maxWidth: 520 }}>
                      <span className="statut statut--a-venir" style={{ alignSelf: "flex-start" }}>
                        À venir
                      </span>
                      <span className="texte-doux">{modernes.a_venir}</span>
                    </div>
                  ) : (
                    <div className="grille grille--fill" style={{ ["--min" as string]: "250px", gap: "32px 24px" }}>
                      {a.oeuvres.map((o) => (
                        <div key={o.slug} className="pile" style={{ gap: 12 }}>
                          <Pochette oeuvre={o} />
                          <strong className="serif" style={{ fontSize: 22, fontWeight: 500 }}>
                            {o.titre}
                          </strong>
                          {o.extrait && <LecteurAudio src={o.extrait} titre={`extrait de ${o.titre}`} compact />}
                          <Achats oeuvre={o} />
                        </div>
                      ))}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      </section>
    ),
  };
  return (
    <>
      <Sections page={c} rendus={rendus} />
      <section className="sec--papier" style={{ padding: "40px var(--gouttiere)" }}>
        <div className="wrap rangee">
          <Link className="btn btn--contour" to={lien(lang, "boutique/artisanat")}>
            Produits artisanaux →
          </Link>
          <Link className="btn btn--contour" to={lien(lang, "boutique/goodies")}>
            Goodies →
          </Link>
        </div>
      </section>
    </>
  );
}
