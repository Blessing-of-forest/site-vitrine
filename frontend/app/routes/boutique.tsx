import { Link } from "react-router";

import type { Route } from "./+types/boutique";
import { idYoutube } from "~/components/Lecteur";
import { Banniere } from "~/components/Ui";
import { VideoFond } from "~/components/VideoFond";
import { adresse, ImageContenu, Sections, useContenu } from "~/contenus/rendu";
import type { DocContenu, Element, ImageContenu as TypeImage } from "~/contenus/types";
import { chargerContenu, chargerOuRepli } from "~/lib/api.server";
import { valeurChiffre } from "~/lib/format";
import { useLang } from "~/lib/i18n";
import { lien } from "~/lib/navigation";
import type { Chiffre, Lang } from "~/lib/types";

export const meta: Route.MetaFunction = () => [
  { title: "Boutique · Blessings of the Forest" },
  { name: "description", content: "Musique d'artistes gabonais, pagnes traditionnels et goodies BOTF. Aucun produit à base d'iboga." },
];

export async function loader({ request, params }: Route.LoaderArgs) {
  const lang = params.lang as Lang;
  const [contenu, chiffres] = await Promise.all([
    chargerContenu(request, lang, "boutique"),
    chargerOuRepli<Chiffre[]>(request, lang, "chiffres/", [], { query: { rubrique: "boutique" } }),
  ]);
  return { contenu, chiffre: chiffres[0] ?? null };
}

type Rayon = Element & { titre: string; texte: string; photo: TypeImage | null; vers: string; lien: string };

export default function Boutique({ loaderData: d }: Route.ComponentProps) {
  const lang = useLang();
  const c = useContenu("boutique", d.contenu as DocContenu);
  const { banniere, rayons, note } = c.s;
  const adresseVideo = String(banniere.video ?? "").trim();
  const video = idYoutube(adresseVideo) ?? (/^[\w-]{11}$/.test(adresseVideo) ? adresseVideo : null);
  const rendus = {
    banniere: () => (
      <Banniere fond={video ? <VideoFond id={video} debut={Number(banniere.debut) || 0} titre={banniere.titre} /> : undefined} image={banniere.photo} alt={banniere.photo?.alt ?? ""} legende={banniere.legende} cadrage={banniere.cadrage} style={{ paddingBlock: "clamp(56px,8vw,112px)" }}>
        <div className="wrap pile" style={{ gap: 20 }}>
          <p className="kicker">{banniere.kicker}</p>
          <h1 className="h1" style={{ fontSize: "clamp(42px,6vw,88px)" }}>
            {banniere.titre}
          </h1>
          <p className="lead" style={{ color: "var(--clair-2)" }}>
            {banniere.texte}
          </p>
          {d.chiffre && (
            <p className="mono" style={{ fontSize: 12, color: "var(--clair)" }}>
              {valeurChiffre(d.chiffre, lang).texte} {d.chiffre.libelle.toLowerCase()} · {d.chiffre.source_libelle}
            </p>
          )}
        </div>
      </Banniere>
    ),
    rayons: () => (
      <section className="sec--court sec--papier" style={{ paddingBottom: 0 }}>
        <div className="wrap">
          <ul className="grille rayons" style={{ ["--min" as string]: "280px", gap: 16 }}>
            {(rayons.rayons as Rayon[]).map((r) => (
              <li key={r._id}>
                <Link to={adresse(r.vers, lang) ?? lien(lang, "boutique")} className="rayon">
                  <ImageContenu image={r.photo} alt="" tailles="(min-width: 1120px) 400px, 100vw" style={{ objectPosition: "50% 50%" }} />
                  <span className="pile" style={{ gap: 8, padding: "18px 20px 22px" }}>
                    <strong className="serif" style={{ fontSize: 28, fontWeight: 500, lineHeight: 1.1 }}>
                      {r.titre}
                    </strong>
                    <span style={{ fontSize: 15, lineHeight: 1.55, color: "var(--encre-2)" }}>{r.texte}</span>
                    {r.lien && <span style={{ fontWeight: 600, marginTop: 4 }}>{r.lien}</span>}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    ),
    note: () => (
      <section className="sec--court sec--papier">
        <div className="wrap">
          <div className="surface-sombre" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "12px 20px", borderRadius: 6, padding: "18px 22px" }}>
            <strong className="serif" style={{ fontSize: 22, fontWeight: 500 }}>
              {note.titre}
            </strong>
            <span style={{ fontSize: 15, color: "var(--clair)" }}>{note.texte}</span>
          </div>
        </div>
      </section>
    ),
  };
  return <Sections page={c} rendus={rendus} />;
}
