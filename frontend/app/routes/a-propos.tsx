import { useEffect } from "react";
import { Link, useNavigate, useRouteLoaderData } from "react-router";

import type { Route } from "./+types/a-propos";
import { FriseHistoire, type ChapitreHistoire, type EtapeHistoire } from "~/components/FriseHistoire";
import { Badges } from "~/components/Membres";
import { ImageContenu, LienContenu, Paragraphes, Sections, TexteMd, useContenu } from "~/contenus/rendu";
import { useApparence } from "~/contenus/site";
import type { DocContenu, Element, ImageContenu as TypeImage } from "~/contenus/types";
import { chargerContenu } from "~/lib/api.server";
import { useLang, useTextes } from "~/lib/i18n";
import { lien } from "~/lib/navigation";
import type { Lang } from "~/lib/types";
import type { loader as loaderGabarit } from "./gabarit";

export const meta: Route.MetaFunction = () => [
  { title: "À propos · Blessings of the Forest" },
  { name: "description", content: "Mission, gouvernance, histoire et équipe de Blessings of the Forest." },
];

export async function loader({ request, params }: Route.LoaderArgs) {
  return { contenu: await chargerContenu(request, params.lang as Lang, "a-propos") };
}

// Ancres de la navigation en haut de page (sections qui existent et sont visibles).
const ANCRES: [string, string][] = [
  ["histoire", "histoire"],
  ["honneur", "membres-honneur"],
  ["equipe", "equipe"],
];

function Bloc({ id, titre, children }: { id?: string; titre: string; children: React.ReactNode }) {
  return (
    <section className="sec--papier" style={{ padding: "clamp(28px,4vw,56px) var(--gouttiere)" }}>
      <div id={id} className="wrap grille" style={{ ["--min" as string]: "360px", gap: 32, scrollMarginTop: 140 }}>
        <h2 className="h2" style={{ fontSize: "clamp(30px,3.2vw,46px)" }}>
          {titre}
        </h2>
        <div className="pile" style={{ gap: 16, fontSize: 17, lineHeight: 1.6, color: "var(--encre-2)" }}>
          {children}
        </div>
      </div>
    </section>
  );
}

type Membre = Element & { nom: string; dates?: string; photo: TypeImage | null; role: string; texte?: string };

export default function APropos({ loaderData: d }: Route.ComponentProps) {
  const apparence = useApparence();
  const gabarit = useRouteLoaderData<typeof loaderGabarit>("routes/gabarit");
  const contact = apparence.pied?.email || (gabarit?.config.contact ?? "info@blessingsoftheforest.org");
  const lang = useLang();
  const t = useTextes();
  const navigate = useNavigate();
  const c = useContenu("a-propos", d.contenu as DocContenu);
  const { entete, mission, histoire, honneur, equipe, contact: encart, mentions, confidentialite, accessibilite } = c.s;
  // Anciens liens « a-propos#ressources » : la bibliothèque a sa page.
  useEffect(() => {
    if (window.location.hash === "#ressources") navigate(lien(lang, "ressources"), { replace: true });
  }, [lang, navigate]);
  const rendus = {
    entete: () => (
      <section className="sec sec--vert" style={{ paddingBlock: "clamp(56px,8vw,112px)" }}>
        <div className="wrap pile" style={{ gap: 20 }}>
          <p className="kicker">{entete.kicker}</p>
          <h1 className="h1" style={{ fontSize: "clamp(42px,6vw,88px)" }}>
            {entete.titre}
          </h1>
          <p className="lead" style={{ color: "var(--clair-2)" }}>
            {entete.texte}
          </p>
          <nav aria-label="Sur cette page" className="rangee" style={{ gap: 8 }}>
            <Link className="btn btn--orange" to={lien(lang, "ressources")}>
              {t.sous.ressources}
            </Link>
            {ANCRES.filter(([id]) => c.visible(id)).map(([id, ancre]) => (
              <a key={id} className="btn btn--contour-clair" href={`#${ancre}`}>
                {c.s[id].titre}
              </a>
            ))}
          </nav>
          <Badges sombre style={{ marginTop: 20 }} />
        </div>
      </section>
    ),
    mission: () => (
      <Bloc titre={mission.titre}>
        <TexteMd texte={mission.texte} contact={contact} simple />
        <div className="grille" style={{ ["--min" as string]: "200px", gap: 12 }}>
          {[1, 2].map((n) =>
            apparence.pied?.[`adresse_${n}`] ? (
              <div key={n} className="pile" style={{ borderTop: "1px solid var(--encre)", paddingTop: 12, gap: 4 }}>
                <strong style={{ fontSize: 15 }}>{apparence.pied[`adresse_${n}_titre`]}</strong>
                <span style={{ fontSize: 14, color: "var(--gris)" }}>{apparence.pied[`adresse_${n}`]}</span>
              </div>
            ) : null,
          )}
        </div>
      </Bloc>
    ),
    histoire: () => (
      <section className="sec--papier" style={{ padding: "clamp(28px,4vw,56px) var(--gouttiere)" }}>
        <div className="wrap pile" style={{ gap: 24 }}>
          <h2 id="histoire" className="h2" style={{ fontSize: "clamp(30px,3.2vw,46px)", scrollMarginTop: 140 }}>
            {histoire.titre}
          </h2>
          <div className="texte pile" style={{ maxWidth: "62ch", gap: 12 }}>
            <Paragraphes texte={histoire.texte} />
          </div>
          <FriseHistoire etapes={(histoire.etapes ?? []) as EtapeHistoire[]} chapitres={(histoire.chapitres ?? []) as ChapitreHistoire[]} />
        </div>
      </section>
    ),
    honneur: () => (
      <section className="sec--papier" style={{ padding: "clamp(28px,4vw,56px) var(--gouttiere)" }}>
        <div className="wrap pile" style={{ gap: 24 }}>
          <div className="pile" style={{ gap: 8 }}>
            <h2 id="membres-honneur" className="h2" style={{ fontSize: "clamp(30px,3.2vw,46px)", scrollMarginTop: 140 }}>
              {honneur.titre}
            </h2>
            {honneur.sous_titre && <p className="texte-doux">{honneur.sous_titre}</p>}
          </div>
          <div className="grille" style={{ ["--min" as string]: "340px", gap: 24 }}>
            {(honneur.membres as Membre[]).map((m) => (
              <article key={m._id} className="carte membre-honneur">
                <ImageContenu image={m.photo} alt={m.photo?.alt || `Portrait de ${m.nom}`} tailles="120px" />
                <div className="pile" style={{ gap: 10 }}>
                  <div className="pile" style={{ gap: 2 }}>
                    <strong className="serif" style={{ fontSize: 26, fontWeight: 500, lineHeight: 1.1 }}>
                      {m.nom}
                    </strong>
                    {m.dates && (
                      <span className="mono" style={{ color: "var(--gris)" }}>
                        {m.dates}
                      </span>
                    )}
                  </div>
                  {m.role && <span style={{ fontSize: 14, fontWeight: 600 }}>{m.role}</span>}
                  <Paragraphes texte={m.texte} style={{ fontSize: 15, lineHeight: 1.6, color: "var(--encre-2)" }} />
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    ),
    equipe: () => (
      <section className="sec--papier" style={{ padding: "clamp(28px,4vw,56px) var(--gouttiere)" }}>
        <div className="wrap pile" style={{ gap: 20 }}>
          <h2 id="equipe" className="h2" style={{ fontSize: "clamp(30px,3.2vw,46px)", scrollMarginTop: 140 }}>
            {equipe.titre}
          </h2>
          <ul className="equipe-grille">
            {(equipe.membres as Membre[]).map((m) => (
              <li key={m._id} className="pile" style={{ gap: 8 }}>
                <ImageContenu
                  image={m.photo}
                  alt={m.photo?.alt || `Portrait de ${m.nom}`}
                  tailles="240px"
                  style={{ width: "100%", height: "auto", aspectRatio: "1", objectFit: "cover", borderRadius: 6, background: "var(--papier-2)" }}
                />
                <strong style={{ fontSize: 16, fontWeight: 600 }}>{m.nom}</strong>
                <span style={{ fontSize: 14, color: "var(--gris)" }}>{m.role}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    ),
    contact: () => (
      <section id="contact" className="sec--papier" style={{ padding: "clamp(28px,4vw,56px) var(--gouttiere)", scrollMarginTop: 140 }}>
        <div className="wrap surface-sombre" style={{ padding: "clamp(22px,3vw,40px)", display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 20 }}>
          <div className="pile" style={{ gap: 6 }}>
            <strong className="serif" style={{ fontSize: 28, fontWeight: 400 }}>
              {encart.titre}
            </strong>
            <a href={`mailto:${contact}`} style={{ color: "var(--papier)", fontSize: 15 }}>
              {contact}
            </a>
          </div>
          <div className="rangee" style={{ gap: 10 }}>
            <LienContenu valeur={encart.bouton1} className="btn btn--contour-clair" />
            <LienContenu valeur={encart.bouton2} className="btn btn--orange" />
          </div>
        </div>
      </section>
    ),
    mentions: () => (
      <Bloc id="mentions" titre={mentions.titre}>
        <TexteMd texte={mentions.texte} contact={contact} simple />
      </Bloc>
    ),
    confidentialite: () => (
      <Bloc id="confidentialite" titre={confidentialite.titre}>
        <TexteMd texte={confidentialite.texte} contact={contact} simple />
      </Bloc>
    ),
    accessibilite: () => (
      <Bloc id="accessibilite" titre={accessibilite.titre}>
        <TexteMd texte={accessibilite.texte} contact={contact} simple />
      </Bloc>
    ),
  };
  return <Sections page={c} rendus={rendus} />;
}
