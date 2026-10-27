import { Link } from "react-router";

import type { Route } from "./+types/temoignage";
import { LecteurAudio, VideoDistante } from "~/components/Lecteur";
import { Paragraphes } from "~/components/Markdown";
import { charger, chargerOuRepli, pageVide } from "~/lib/api.server";
import { date } from "~/lib/format";
import { useLang } from "~/lib/i18n";
import { lien } from "~/lib/navigation";
import type { Lang, Page, Temoignage } from "~/lib/types";

export const meta: Route.MetaFunction = ({ loaderData: data }) => [
  { title: data ? `${data.temoignage.titre} · La voix des communautés` : "Blessings of the Forest" },
  { name: "description", content: data?.temoignage.citation ?? "" },
];

export async function loader({ request, params }: Route.LoaderArgs) {
  const lang = params.lang as Lang;
  const [temoignage, autres] = await Promise.all([
    charger<Temoignage>(request, lang, `temoignages/${params.slug}/`),
    chargerOuRepli<Page<Temoignage>>(request, lang, "temoignages/", pageVide()),
  ]);
  return { temoignage, autres: autres.results.filter((t) => t.slug !== temoignage.slug).slice(0, 3) };
}

const NOMS_LANGUES: Record<Lang, string> = { fr: "FRANÇAIS", en: "ENGLISH", es: "ESPAÑOL" };

export default function PageTemoignage({ loaderData: d }: Route.ComponentProps) {
  const lang = useLang();
  const t = d.temoignage;
  return (
    <section className="sec--papier" style={{ padding: "clamp(32px,4vw,56px) var(--gouttiere) clamp(56px,8vw,120px)" }}>
      <div className="wrap pile" style={{ gap: 28 }}>
        <Link to={lien(lang, "temoignages")} className="retour">
          ← Tous les témoignages
        </Link>
        <div className="pile" style={{ gap: 16 }}>
          {t.verifie && (
            <span className="badge-verifie">
              <span aria-hidden="true">✓</span>Témoignage vérifié le {date(t.date_validation, lang, "long")}
            </span>
          )}
          <h1 className="h1" style={{ fontSize: "clamp(38px,4.8vw,72px)", lineHeight: 1.02, maxWidth: "20ch" }}>
            {t.titre}
          </h1>
          <p style={{ fontSize: 16, color: "var(--gris)" }}>
            {[t.nom_affiche, t.rite?.nom, t.province.nom, `Version originale en ${t.langue_origine}`].filter(Boolean).join(" · ")}
          </p>
        </div>

        {t.citation && (
          <p className="serif" style={{ fontSize: "clamp(26px,2.6vw,34px)", lineHeight: 1.3, borderTop: "1px solid var(--encre)", paddingTop: 20, maxWidth: "40ch" }}>
            « {t.citation} »
          </p>
        )}

        <div className="lecteur">
          {t.media_fichier && t.type_media === "audio" && <LecteurAudio src={t.media_fichier} titre={t.titre} sousTitre={`Enregistrement original · ${t.langue_origine}`} />}
          {t.media_fichier && t.type_media === "video" && (
            // Les sous-titres d'un autre domaine (bucket des médias) exigent une requête CORS.
            <video controls preload="metadata" style={{ width: "100%", borderRadius: 6, background: "#000" }} crossOrigin={t.sous_titres ? "anonymous" : undefined}>
              <source src={t.media_fichier} />
              {t.sous_titres && <track kind="subtitles" src={t.sous_titres} srcLang={lang} label="Sous-titres" default />}
            </video>
          )}
          {!t.media_fichier && t.media_url && <VideoDistante url={t.media_url} titre={t.titre} />}
          <p className="mono" style={{ color: "var(--clair)" }}>
            {t.type_media === "audio" ? "Audio" : "Vidéo"} · format léger pour bas débit · transcription disponible ci-dessous
          </p>
        </div>

        <div className="grille" style={{ ["--min" as string]: "340px", gap: 1, background: "rgba(23,32,26,.2)", border: "1px solid rgba(23,32,26,.2)", borderRadius: 6, overflow: "hidden" }}>
          <div lang="und" className="pile" style={{ background: "var(--papier-3)", padding: 24, gap: 14 }}>
            <span className="mono" style={{ letterSpacing: ".12em", color: "var(--vert)" }}>
              TRANSCRIPTION · {t.langue_origine.toUpperCase()}
            </span>
            <Paragraphes texte={t.transcription} className="texte-temoignage" />
          </div>
          <div className="pile" style={{ background: "var(--papier-3)", padding: 24, gap: 14 }}>
            <span className="mono" style={{ letterSpacing: ".12em", color: "var(--vert)" }}>
              TRADUCTION{lang === "fr" ? ` · ${NOMS_LANGUES.fr}` : ""}
            </span>
            <Paragraphes texte={t.traduction} className="texte-temoignage" />
          </div>
        </div>

        <div className="grille" style={{ ["--min" as string]: "340px", alignItems: "start" }}>
          <div className="pile" style={{ gap: 12 }}>
            <h2 className="h3">Fiche de traçabilité</h2>
            <dl className="fiche">
              <dt>Date du recueil</dt>
              <dd>{date(t.date_recueil, lang, "long")}</dd>
              <dt>Lieu</dt>
              <dd>{t.lieu}</dd>
              <dt>Province</dt>
              <dd>{t.province.nom}</dd>
              {t.rite && (
                <>
                  <dt>Rite</dt>
                  <dd>{t.rite.nom}</dd>
                </>
              )}
              <dt>Langue</dt>
              <dd>{t.langue_origine}</dd>
              {t.autorite_validation && (
                <>
                  <dt>Validé par</dt>
                  <dd>
                    {t.autorite_validation}
                    {t.date_validation && `, le ${date(t.date_validation, lang, "long")}`}
                  </dd>
                </>
              )}
              <dt>Consentement</dt>
              <dd>Recueilli et conservé par BOTF</dd>
              {t.association && (
                <>
                  <dt>Association</dt>
                  <dd>
                    <Link to={lien(lang, `projets/${t.association}`)} style={{ color: "var(--encre)" }}>
                      Voir la fiche
                    </Link>
                  </dd>
                </>
              )}
            </dl>
          </div>
          {d.autres.length > 0 && (
            <div className="pile" style={{ gap: 12 }}>
              <h2 className="h3">Autres témoignages</h2>
              {d.autres.map((o) => (
                <Link key={o.slug} to={lien(lang, `temoignages/${o.slug}`)} className="carte" style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", padding: 16, minHeight: 64 }}>
                  <span className="pile" style={{ gap: 4 }}>
                    <strong style={{ fontSize: 16, fontWeight: 600 }}>{o.titre}</strong>
                    <span style={{ fontSize: 13, color: "var(--gris)" }}>{[o.rite?.nom, o.province.nom, o.langue_origine].filter(Boolean).join(" · ")}</span>
                  </span>
                  <span aria-hidden="true">→</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
