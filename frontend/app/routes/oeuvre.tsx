import { useState } from "react";
import { Form, Link, redirect, useNavigation } from "react-router";

import type { Route } from "./+types/oeuvre";
import { LecteurAudio } from "~/components/Lecteur";
import { Paragraphes } from "~/components/Markdown";
import { CadrePhoto, Image } from "~/components/Ui";
import { api, charger, chargerOuRepli, erreursChamps } from "~/lib/api.server";
import { EMAIL, prix } from "~/lib/format";
import { useLang } from "~/lib/i18n";
import { lien } from "~/lib/navigation";
import type { Artiste, Lang, Oeuvre } from "~/lib/types";

export const meta: Route.MetaFunction = ({ loaderData: data }) => [
  { title: data ? `${data.oeuvre.titre} · ${data.oeuvre.artiste.nom} · Boutique BOTF` : "Boutique BOTF" },
  { name: "description", content: data?.oeuvre.description.slice(0, 160) ?? "" },
];

export async function loader({ request, params }: Route.LoaderArgs) {
  const lang = params.lang as Lang;
  const oeuvre = await charger<Oeuvre>(request, lang, `boutique/oeuvres/${params.slug}/`);
  const artiste = await chargerOuRepli<Artiste | null>(request, lang, `boutique/artistes/${oeuvre.artiste.slug}/`, null);
  return { oeuvre, artiste };
}

export async function action({ request, params }: Route.ActionArgs) {
  const lang = params.lang as Lang;
  const f = await request.formData();
  let session: { url: string };
  try {
    session = await api<{ url: string }>(request, lang, "boutique/achats/", {
      method: "POST",
      body: {
        oeuvre: params.slug,
        email: String(f.get("email") ?? "").trim(),
        nom: String(f.get("nom") ?? "").trim(),
        newsletter: f.get("newsletter") === "on",
        renonce_retractation: f.get("renonce_retractation") === "on",
        langue: lang,
      },
    });
  } catch (erreur) {
    return { erreurs: erreursChamps(erreur) };
  }
  return redirect(session.url);
}

/** Durée DRF « 00:04:32 » ou « 272.0 » en « 4:32 ». */
function duree(valeur: string | null): string {
  if (!valeur) return "";
  const parties = valeur.split(":").map(Number);
  const secondes = parties.length === 3 ? parties[0] * 3600 + parties[1] * 60 + parties[2] : Number(valeur);
  return `${Math.floor(secondes / 60)}:${String(Math.round(secondes % 60)).padStart(2, "0")}`;
}

function Achat({ oeuvre, erreursServeur }: { oeuvre: Oeuvre; erreursServeur: Record<string, string> }) {
  const lang = useLang();
  const envoi = useNavigation().state !== "idle";
  const [erreurs, setErreurs] = useState<Record<string, string>>({});
  const tout = { ...erreursServeur, ...erreurs };
  const verifier = (e: React.FormEvent<HTMLFormElement>) => {
    const f = new FormData(e.currentTarget);
    const er: Record<string, string> = {};
    if (!EMAIL.test(String(f.get("email") ?? ""))) er.email = "Saisissez une adresse e-mail valide : le lien de téléchargement y sera envoyé.";
    if (f.get("renonce_retractation") !== "on") er.renonce_retractation = "Cochez cette case pour un téléchargement immédiat.";
    setErreurs(er);
    if (Object.keys(er).length) e.preventDefault();
  };
  return (
    <Form method="post" noValidate onSubmit={verifier} className="carte pile" style={{ gap: 16, borderRadius: 8 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12 }}>
        <strong className="serif" style={{ fontSize: 28, fontWeight: 500 }}>
          {prix(oeuvre.prix!, lang)}
        </strong>
        <span className="mono" style={{ color: "var(--gris)" }}>
          {oeuvre.type === "album" ? "ALBUM COMPLET · MP3 (ZIP)" : "TITRE · MP3"}
        </span>
      </div>
      {(tout.detail || tout.oeuvre) && <p className="erreur-bloc">{tout.detail ?? tout.oeuvre}</p>}
      <label className="champ">
        E-mail *<span className="champ-aide">Le lien de téléchargement (7 jours, 5 téléchargements) y sera envoyé.</span>
        <input name="email" type="email" autoComplete="email" aria-invalid={!!tout.email || undefined} />
      </label>
      {tout.email && (
        <p role="alert" className="erreur">
          {tout.email}
        </p>
      )}
      <label className="champ">
        Nom
        <input name="nom" autoComplete="name" maxLength={150} />
      </label>
      <label className="case">
        <input type="checkbox" name="newsletter" />
        Recevoir la newsletter de BOTF.
      </label>
      <label className="case">
        <input type="checkbox" name="renonce_retractation" aria-invalid={!!tout.renonce_retractation || undefined} />
        J'accepte que le téléchargement commence immédiatement et je renonce à mon droit de rétractation. *
      </label>
      {tout.renonce_retractation && (
        <p role="alert" className="erreur">
          {tout.renonce_retractation}
        </p>
      )}
      <button type="submit" className="btn btn--orange btn--bloc" disabled={envoi}>
        {envoi ? "Redirection vers le paiement…" : `Acheter pour ${prix(oeuvre.prix!, lang)}`}
      </button>
      <p className="source">Paiement sécurisé par Stripe. Les recettes reviennent entièrement à l'artiste.</p>
    </Form>
  );
}

export default function PageOeuvre({ loaderData: d, actionData }: Route.ComponentProps) {
  const lang = useLang();
  const o = d.oeuvre;
  return (
    <section className="sec--papier" style={{ padding: "clamp(32px,4vw,56px) var(--gouttiere) clamp(56px,8vw,120px)" }}>
      <div className="wrap pile" style={{ gap: 28 }}>
        <Link to={lien(lang, "boutique/musique")} className="retour">
          ← Produits musicaux
        </Link>
        <div className="grille" style={{ ["--min" as string]: "380px", gap: "clamp(24px,4vw,56px)", alignItems: "start" }}>
          <div className="pile" style={{ gap: 16 }}>
            <CadrePhoto legende="Pochette à fournir" ratio="1" style={o.pochette ? { padding: 0 } : undefined}>
              {o.pochette ? <Image src={o.pochette} variantes={o.pochette_variantes} alt={`Pochette de ${o.titre}`} prioritaire /> : undefined}
            </CadrePhoto>
            {o.extrait && (
              <div className="lecteur">
                <LecteurAudio src={o.extrait} titre={`extrait de ${o.titre}`} sousTitre="Extrait de 30 secondes" />
              </div>
            )}
          </div>
          <div className="pile" style={{ gap: 20 }}>
            <div className="pile" style={{ gap: 10 }}>
              <p className="kicker">
                {o.type === "album" ? "Album" : "Titre"}
                {o.annee && ` · ${o.annee}`}
                {o.production && ` · ${o.production}`}
              </p>
              <h1 className="h1" style={{ fontSize: "clamp(38px,4.8vw,72px)" }}>
                {o.titre}
              </h1>
              <p style={{ fontSize: 18, color: "var(--gris)" }}>{o.artiste.nom}</p>
            </div>
            {o.description && <Paragraphes texte={o.description} className="texte" />}
            {o.en_vente && o.prix ? (
              <Achat oeuvre={o} erreursServeur={actionData?.erreurs ?? {}} />
            ) : o.lien_achat ? (
              <a className="btn btn--orange" style={{ alignSelf: "flex-start" }} href={o.lien_achat} target="_blank" rel="noopener">
                Acheter en ligne{o.prix ? ` · ${prix(o.prix, lang)}` : ""} ↗
              </a>
            ) : (
              !o.lien_gstore && (
                <p className="pastille pastille--mono pastille--contour" style={{ alignSelf: "flex-start" }}>
                  Bientôt disponible
                </p>
              )
            )}
            {o.lien_gstore && (
              <a className="btn btn--contour" style={{ alignSelf: "flex-start" }} href={o.lien_gstore} target="_blank" rel="noopener">
                Payer en FCFA depuis le Gabon (GStore Media) ↗
              </a>
            )}
            {o.pistes.length > 0 && (
              <div className="pile" style={{ gap: 10 }}>
                <h2 className="h3">Morceaux</h2>
                <ol className="liste-filets">
                  {o.pistes.map((p) => (
                    <li key={p.numero} style={{ display: "flex", gap: 14, padding: "12px 0", fontSize: 15 }}>
                      <span className="mono" style={{ fontSize: 12, color: "var(--vert)", paddingTop: 3 }}>
                        {String(p.numero).padStart(2, "0")}
                      </span>
                      <span style={{ flex: 1 }}>{p.titre}</span>
                      <span className="mono" style={{ fontSize: 12, color: "var(--gris)" }}>
                        {duree(p.duree)}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
            {d.artiste?.biographie && (
              <div className="pile" style={{ gap: 10 }}>
                <h2 className="h3">L'artiste</h2>
                <p className="texte">{d.artiste.biographie}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
