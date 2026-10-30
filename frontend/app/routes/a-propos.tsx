import { Link, useRouteLoaderData } from "react-router";

import type { Route } from "./+types/a-propos";
import { chargerOuRepli, pageVide } from "~/lib/api.server";
import { EQUIPE, HISTOIRE, MEMBRES_HONNEUR } from "~/lib/contenus";
import { CATEGORIES_DOCUMENT, LANGUES_DOCUMENT } from "~/lib/format";
import { useLang } from "~/lib/i18n";
import { lien } from "~/lib/navigation";
import type { CategorieDocument, Document, Lang, Page } from "~/lib/types";
import type { loader as loaderGabarit } from "./gabarit";

export const meta: Route.MetaFunction = () => [
  { title: "À propos et ressources · Blessings of the Forest" },
  { name: "description", content: "Mission, gouvernance, équipe, rapports et ressources de Blessings of the Forest." },
];

export async function loader({ request, params }: Route.LoaderArgs) {
  const documents = await chargerOuRepli<Page<Document>>(request, params.lang as Lang, "documents/", pageVide());
  return { documents: documents.results };
}

const ORDRE: CategorieDocument[] = ["rapport", "kit_media", "charte", "etude", "position", "guide", "cadre_juridique"];

function Section({ id, titre, children }: { id?: string; titre: string; children: React.ReactNode }) {
  return (
    <div id={id} className="grille" style={{ ["--min" as string]: "360px", gap: 32, scrollMarginTop: 140 }}>
      <h2 className="h2" style={{ fontSize: "clamp(30px,3.2vw,46px)" }}>
        {titre}
      </h2>
      <div className="pile" style={{ gap: 16, fontSize: 17, lineHeight: 1.6, color: "var(--encre-2)" }}>
        {children}
      </div>
    </div>
  );
}

export default function APropos({ loaderData: d }: Route.ComponentProps) {
  const lang = useLang();
  const contact = useRouteLoaderData<typeof loaderGabarit>("routes/gabarit")?.config.contact ?? "info@blessingsoftheforest.org";
  const documents = [...d.documents].sort((a, b) => ORDRE.indexOf(a.categorie) - ORDRE.indexOf(b.categorie) || b.annee - a.annee);
  return (
    <>
      <section className="sec sec--vert" style={{ paddingBlock: "clamp(56px,8vw,112px)" }}>
        <div className="wrap pile" style={{ gap: 20 }}>
          <p className="kicker">À propos</p>
          <h1 className="h1" style={{ fontSize: "clamp(42px,6vw,88px)" }}>
            À propos et ressources
          </h1>
          <p className="lead" style={{ color: "var(--clair-2)" }}>
            Blessings of the Forest est une ONG gabonaise de plaidoyer pour l'iboga, les savoirs traditionnels et les droits des communautés Bwete.
          </p>
          <nav aria-label="Sur cette page" className="rangee" style={{ gap: 8 }}>
            <a className="btn btn--orange" href="#ressources">
              Rapports et ressources
            </a>
            {[
              ["#histoire", "Notre histoire"],
              ["#membres-honneur", "Membres d'honneur"],
              ["#equipe", "Équipe"],
            ].map(([href, texte]) => (
              <a key={href} className="btn btn--contour-clair" href={href}>
                {texte}
              </a>
            ))}
          </nav>
        </div>
      </section>
      <section id="ressources" className="sec sec--papier2" style={{ scrollMarginTop: 120 }}>
        <div className="wrap pile" style={{ gap: 28 }}>
          <div className="entete-sec">
            <div className="pile" style={{ gap: 12, maxWidth: 760 }}>
              <p className="kicker">Bibliothèque</p>
              <h2 className="h2">Rapports et ressources</h2>
              <p className="texte">
                Rapports d'activité, études, notes de position, guides et textes juridiques : des documents publics pour les chercheurs, les partenaires institutionnels, les
                journalistes et toutes les parties prenantes.
              </p>
            </div>
            <span className="mono" style={{ color: "var(--gris)" }}>
              {documents.length} document{documents.length > 1 ? "s" : ""} · PDF
            </span>
          </div>
          {documents.length === 0 && <p className="vide">Les documents seront publiés ici.</p>}
          <ul className="grille grille--fill documents" style={{ ["--min" as string]: "300px", gap: 16 }}>
            {documents.map((doc) => (
              <li key={doc.id}>
                <a href={doc.fichier} target="_blank" rel="noopener" className="document">
                  <span className="mono" style={{ letterSpacing: ".08em", color: "var(--vert)" }}>
                    {CATEGORIES_DOCUMENT[doc.categorie].toUpperCase()} · {doc.annee}
                  </span>
                  <strong className="serif" style={{ fontSize: 22, fontWeight: 500, lineHeight: 1.2 }}>
                    {doc.titre}
                  </strong>
                  {doc.resume && <span className="document__resume">{doc.resume}</span>}
                  <span className="document__pied">
                    <span>{LANGUES_DOCUMENT[doc.langue]}</span>
                    <span style={{ fontWeight: 600 }}>Télécharger (PDF) ↓</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="sec--court sec--papier">
        <div className="wrap pile" style={{ gap: "clamp(48px,6vw,88px)" }}>
          <Section titre="Mission et gouvernance">
            <p>
              BOTF agit d'abord par le plaidoyer : faire reconnaître et protéger l'iboga, les savoirs traditionnels et les droits des communautés Bwete. Les plantations, les bourses et
              le soutien social ancrent ce plaidoyer sur le terrain, au service de la conservation et de la valorisation durable et équitable du patrimoine naturel et culturel des
              peuples autochtones du Gabon.
            </p>
            <div className="grille" style={{ ["--min" as string]: "200px", gap: 12 }}>
              <div className="pile" style={{ borderTop: "1px solid var(--encre)", paddingTop: 12, gap: 4 }}>
                <strong style={{ fontSize: 15 }}>Gabon</strong>
                <span style={{ fontSize: 14, color: "var(--gris)" }}>ONG Blessings Of The Forest Gabon · B.P. 1122, Résidence Jeanne et Blanche, Quartier Louis, Libreville</span>
              </div>
              <div className="pile" style={{ borderTop: "1px solid var(--encre)", paddingTop: 12, gap: 4 }}>
                <strong style={{ fontSize: 15 }}>Royaume-Uni</strong>
                <span style={{ fontSize: 14, color: "var(--gris)" }}>Blessings Of The Forest C.I.C · The Wain House, Stretfordbury, Leominster, Herefordshire, HR6 0LP</span>
              </div>
            </div>
          </Section>

          <div className="pile" style={{ gap: 24 }}>
            <h2 id="histoire" className="h2" style={{ fontSize: "clamp(30px,3.2vw,46px)", scrollMarginTop: 140 }}>
              Notre histoire
            </h2>
            <p className="texte" style={{ maxWidth: "62ch" }}>
              Blessings of the Forest est né du parcours de Yann Guignon, consultant franco-gabonais en médiation interculturelle et développement durable, et de rencontres avec
              les gardiens de la tradition gabonaise. L'organisation repose sur deux structures : Blessings of the Forest CIC au Royaume-Uni, chargée de la levée de fonds et de la
              gestion des projets, et l'ONG Blessings of the Forest Gabon, qui les met en œuvre avec les associations villageoises et les administrations.
            </p>
            <ol className="histoire">
              {HISTOIRE.map((h) => (
                <li key={h.annee}>
                  <span className="serif histoire__annee">{h.annee}</span>
                  <p>{h.texte}</p>
                </li>
              ))}
            </ol>
          </div>

          <div className="pile" style={{ gap: 24 }}>
            <div className="pile" style={{ gap: 8 }}>
              <h2 id="membres-honneur" className="h2" style={{ fontSize: "clamp(30px,3.2vw,46px)", scrollMarginTop: 140 }}>
                Membres d'honneur
              </h2>
              <p className="texte-doux">Les esprits fondateurs de BOTF.</p>
            </div>
            <div className="grille" style={{ ["--min" as string]: "340px", gap: 24 }}>
              {MEMBRES_HONNEUR.map((m) => (
                <article key={m.nom} className="carte membre-honneur">
                  <img src={`/equipe/${m.photo}.webp`} alt={`Portrait de ${m.nom}`} width={160} height={160} loading="lazy" decoding="async" />
                  <div className="pile" style={{ gap: 10 }}>
                    <div className="pile" style={{ gap: 2 }}>
                      <strong className="serif" style={{ fontSize: 26, fontWeight: 500, lineHeight: 1.1 }}>
                        {m.nom}
                      </strong>
                      <span className="mono" style={{ color: "var(--gris)" }}>
                        {m.dates}
                      </span>
                    </div>
                    <span style={{ fontSize: 14, fontWeight: 600 }}>{m.role}</span>
                    {m.texte.map((p) => (
                      <p key={p.slice(0, 20)} style={{ fontSize: 15, lineHeight: 1.6, color: "var(--encre-2)" }}>
                        {p}
                      </p>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          </div>

          <div className="pile" style={{ gap: 20 }}>
            <h2 id="equipe" className="h2" style={{ fontSize: "clamp(30px,3.2vw,46px)", scrollMarginTop: 140 }}>
              Équipe
            </h2>
            <div className="grille grille--fill" style={{ ["--min" as string]: "200px", gap: 16 }}>
              {EQUIPE.map((m) => (
                <div key={m.nom} className="pile" style={{ gap: 8 }}>
                  <img
                    src={`/equipe/${m.photo}.webp`}
                    alt={`Portrait de ${m.nom}`}
                    width={480}
                    height={480}
                    loading="lazy"
                    decoding="async"
                    style={{ width: "100%", height: "auto", aspectRatio: "1", objectFit: "cover", borderRadius: 6, background: "var(--papier-2)" }}
                  />
                  <strong style={{ fontSize: 16, fontWeight: 600 }}>{m.nom}</strong>
                  <span style={{ fontSize: 14, color: "var(--gris)" }}>{m.role}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="surface-sombre" style={{ padding: "clamp(22px,3vw,40px)", display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 20 }}>
            <div className="pile" style={{ gap: 6 }}>
              <strong className="serif" style={{ fontSize: 28, fontWeight: 400 }}>
                Contact
              </strong>
              <a href={`mailto:${contact}`} style={{ color: "var(--papier)", fontSize: 15 }}>
                {contact}
              </a>
            </div>
            <div className="rangee" style={{ gap: 10 }}>
              <Link className="btn btn--contour-clair" to={lien(lang, "faq")}>
                FAQ
              </Link>
              <Link className="btn btn--orange" to={lien(lang, "agir?onglet=partenaire")}>
                Devenir partenaire
              </Link>
            </div>
          </div>

          <Section id="mentions" titre="Mentions légales">
            <p>
              Site édité par Blessings Of The Forest C.I.C (Royaume-Uni), The Wain House, Stretfordbury, Leominster, Herefordshire, HR6 0LP, et par l'ONG Blessings Of The Forest Gabon,
              B.P. 1122, Libreville. Contact : <a href={`mailto:${contact}`} style={{ color: "var(--encre)" }}>{contact}</a>.
            </p>
            <p>Numéro d'enregistrement, directeur de la publication : [à compléter]. Hébergement : Google Cloud Platform.</p>
          </Section>

          <Section id="confidentialite" titre="Confidentialité">
            <p>
              Les paiements (dons et achats de musique) sont traités par Stripe : BOTF ne voit ni ne conserve aucune donnée de carte bancaire. Votre nom et votre e-mail servent à
              vous adresser le reçu et, pour un achat, le lien de téléchargement.
            </p>
            <p>
              Un don ou un achat jamais payé est effacé au bout de 180 jours. Une fois payés, le nom et l'e-mail sont effacés après 7 ans, durée de conservation comptable ; seuls les
              montants et les dates restent. L'e-mail d'une organisation signataire de la charte n'est jamais affiché ; une signature refusée est effacée 90 jours après le refus.
            </p>
            <p>
              Pour consulter, corriger ou effacer vos données : <a href={`mailto:${contact}`} style={{ color: "var(--encre)" }}>{contact}</a>.
            </p>
          </Section>

          <Section id="accessibilite" titre="Accessibilité">
            <p>
              Le site vise le niveau AA des règles d'accessibilité : contrastes suffisants, focus visible au clavier, cibles tactiles d'au moins 44 pixels, textes alternatifs pour les
              images, transcriptions et traductions pour les témoignages. Les animations s'arrêtent si votre système demande de réduire les mouvements.
            </p>
            <p>
              Un obstacle ? Écrivez-nous : <a href={`mailto:${contact}`} style={{ color: "var(--encre)" }}>{contact}</a>.
            </p>
          </Section>
        </div>
      </section>
    </>
  );
}
