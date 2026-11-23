import { Link } from "react-router";

import type { Route } from "./+types/boutique-artisanat";
import { idYoutube } from "~/components/Lecteur";
import { Image } from "~/components/Ui";
import { VideoFond } from "~/components/VideoFond";
import { Paragraphes, Sections, TexteMd, useContenu } from "~/contenus/rendu";
import type { DocContenu, Element } from "~/contenus/types";
import { chargerContenu, chargerOuRepli } from "~/lib/api.server";
import { prix } from "~/lib/format";
import { useLang } from "~/lib/i18n";
import { lien } from "~/lib/navigation";
import type { Lang, ProduitArtisanal } from "~/lib/types";

export const meta: Route.MetaFunction = () => [
  { title: "Produits artisanaux · Boutique · Blessings of the Forest" },
  { name: "description", content: "Les pagnes traditionnels du Gabon : histoire, symbolique Bwiti et savoir-faire des artisanes. Bientôt disponibles à la vente." },
];

export async function loader({ request, params }: Route.LoaderArgs) {
  const lang = params.lang as Lang;
  const [contenu, produits] = await Promise.all([
    chargerContenu(request, lang, "boutique-artisanat"),
    chargerOuRepli<ProduitArtisanal[]>(request, lang, "boutique/artisanat/", []),
  ]);
  return { contenu, produits };
}

export default function BoutiqueArtisanat({ loaderData: d }: Route.ComponentProps) {
  const lang = useLang();
  const c = useContenu("boutique-artisanat", d.contenu as DocContenu);
  const { banniere, histoire, symbolique, galerie } = c.s;
  const enVente = d.produits.some((p) => p.disponible);
  const video = idYoutube(String(banniere.video ?? "")) ?? (/^[\w-]{11}$/.test(String(banniere.video ?? "")) ? String(banniere.video) : null);
  const debut = Number(banniere.debut) || 0;
  const rendus = {
    banniere: () => (
      <section className="sec--vert" style={{ position: "relative", minHeight: "clamp(460px,44vw,620px)", display: "flex", alignItems: "flex-end", overflow: "hidden" }}>
        {video && <VideoFond id={video} debut={debut} titre={banniere.credit || banniere.titre} />}
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(90deg,rgba(27,51,19,.85) 0%,rgba(27,51,19,.5) 50%,rgba(27,51,19,.15) 85%),linear-gradient(0deg,rgba(27,51,19,.7) 0%,rgba(27,51,19,0) 55%)" }} />
        {video && banniere.credit && (
          <a className="mono desk credit-video" href={`https://www.youtube.com/watch?v=${video}${debut ? `&t=${debut}s` : ""}`} target="_blank" rel="noopener">
            {String(banniere.credit).toUpperCase()} ↗
          </a>
        )}
        <div className="wrap pile" style={{ position: "relative", width: "100%", padding: "clamp(48px,7vw,96px) var(--gouttiere)", gap: 20 }}>
          <p className="kicker">{banniere.kicker}</p>
          <h1 className="h1" style={{ fontSize: "clamp(42px,6vw,88px)" }}>
            {banniere.titre}
          </h1>
          <p className="lead" style={{ color: "var(--clair-2)", maxWidth: "52ch" }}>
            {banniere.texte}
          </p>
        </div>
      </section>
    ),
    histoire: () => (
      <section className="sec sec--papier">
        <div className="wrap grille" style={{ ["--min" as string]: "320px", gap: "clamp(32px,5vw,72px)", alignItems: "start" }}>
          {(["histoire", "savoir"] as const).map((bloc) => (
            <div key={bloc} className="pile texte" style={{ gap: 14 }}>
              <p className="kicker">{histoire[`${bloc}_kicker`]}</p>
              <h2 className="h2">{histoire[`${bloc}_titre`]}</h2>
              <TexteMd texte={histoire[`${bloc}_texte`]} simple />
            </div>
          ))}
        </div>
      </section>
    ),
    symbolique: () => (
      <section className="sec sec--vert">
        <div className="wrap pile" style={{ gap: 28 }}>
          <div className="pile" style={{ gap: 14, maxWidth: 760 }}>
            <p className="kicker">{symbolique.kicker}</p>
            <h2 className="h2">{symbolique.titre}</h2>
            <Paragraphes texte={symbolique.texte} className="texte" />
          </div>
          <div className="grille" style={{ ["--min" as string]: "220px", gap: 1, background: "rgba(243,239,228,.16)", border: "1px solid rgba(243,239,228,.16)" }}>
            {(symbolique.motifs as (Element & { titre: string; texte: string })[]).map((m) => (
              <div key={m._id} className="pile" style={{ background: "var(--foret)", padding: 22, gap: 8 }}>
                <span className="mono" style={{ letterSpacing: ".14em", color: "var(--clair)", textTransform: "uppercase" }}>
                  {symbolique.motif_etiquette}
                </span>
                <strong className="serif" style={{ fontSize: 24, fontWeight: 500 }}>
                  {m.titre}
                </strong>
                <span style={{ fontSize: 15, lineHeight: 1.55, color: "var(--clair-2)" }}>{m.texte}</span>
              </div>
            ))}
          </div>
          <div className="grille" style={{ ["--min" as string]: "300px", gap: 24 }}>
            <div className="pile" style={{ gap: 10 }}>
              <div style={{ display: "flex", gap: 6 }} aria-hidden="true">
                {["#b3261e", "#f3efe4", "#111"].map((couleur) => (
                  <span key={couleur} style={{ width: 28, height: 28, borderRadius: "50%", background: couleur, border: "1px solid rgba(243,239,228,.5)" }} />
                ))}
              </div>
              <strong className="serif" style={{ fontSize: 24, fontWeight: 500 }}>
                {symbolique.triade_titre}
              </strong>
              <p className="texte">{symbolique.triade_texte}</p>
            </div>
            <div className="pile" style={{ gap: 10 }}>
              <strong className="serif" style={{ fontSize: 24, fontWeight: 500 }}>
                {symbolique.identite_titre}
              </strong>
              <p className="texte">{symbolique.identite_texte}</p>
            </div>
          </div>
        </div>
      </section>
    ),
    galerie: () => (
      <section className="sec sec--papier">
        <div className="wrap pile" style={{ gap: 28 }}>
          <div className="entete-sec">
            <div className="pile" style={{ gap: 12, maxWidth: 760 }}>
              <p className="kicker">{galerie.kicker}</p>
              <h2 className="h2">{galerie.titre}</h2>
            </div>
            {!enVente && galerie.mention && <span className="statut statut--en-cours">{galerie.mention}</span>}
          </div>
          {d.produits.length === 0 && <p className="vide">{galerie.vide}</p>}
          <ul className="galerie" style={{ ["--min" as string]: "220px" }}>
            {d.produits.map((p) => (
              <li key={p.slug} className="pile" style={{ gap: 10 }}>
                <div className="galerie__cadre" style={{ aspectRatio: "1", background: "#fff", border: "1px solid rgba(23,32,26,.1)" }}>
                  <Image src={p.photo} variantes={p.photo_variantes} alt={p.texte_alternatif || p.nom} tailles="(min-width: 1120px) 300px, 50vw" style={{ objectFit: "contain" }} />
                </div>
                <strong className="galerie__titre" style={{ fontSize: 18 }}>
                  {p.nom}
                </strong>
                {p.artisan && <span className="galerie__legende">{p.artisan}</span>}
                {p.description && <span className="galerie__legende">{p.description}</span>}
                {p.disponible && p.prix && p.lien_achat ? (
                  <a className="btn btn--orange btn--sm" href={p.lien_achat} target="_blank" rel="noopener" style={{ alignSelf: "flex-start" }}>
                    Acheter · {prix(p.prix, lang)} ↗
                  </a>
                ) : (
                  <span className="statut statut--a-venir">{galerie.bientot}</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      </section>
    ),
  };
  return (
    <>
      <Sections page={c} rendus={rendus} />
      <section className="sec--papier" style={{ padding: "0 var(--gouttiere) 48px" }}>
        <div className="wrap rangee">
          <Link className="btn btn--contour" to={lien(lang, "boutique/musique")}>
            Produits musicaux →
          </Link>
          <Link className="btn btn--contour" to={lien(lang, "boutique/goodies")}>
            Goodies →
          </Link>
        </div>
      </section>
    </>
  );
}
