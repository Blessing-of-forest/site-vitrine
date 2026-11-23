import { useState } from "react";
import { Form, Link, useNavigation } from "react-router";

import type { Route } from "./+types/savoirs";
import { api, chargerContenu, chargerOuRepli, erreursChamps, pageVide } from "~/lib/api.server";
import { Banniere, BoutonPdf } from "~/components/Ui";
import { LienContenu, lignes, Sections, TexteMd, useContenu } from "~/contenus/rendu";
import type { DocContenu, Element, LienContenu as LienContenuType } from "~/contenus/types";
import { EMAIL, sourceChiffre, valeurChiffre } from "~/lib/format";
import { useLang, useTextes } from "~/lib/i18n";
import { lien } from "~/lib/navigation";
import type { Chiffre, Document, Lang, Page } from "~/lib/types";

export const meta: Route.MetaFunction = () => [
  { title: "Protéger les savoirs · Blessings of the Forest" },
  { name: "description", content: "Les savoirs liés à l'iboga appartiennent aux communautés qui les transmettent." },
];

export async function loader({ request, params }: Route.LoaderArgs) {
  const lang = params.lang as Lang;
  const [contenu, chiffres, rapports, cadres, etudes] = await Promise.all([
    chargerContenu(request, lang, "savoirs"),
    chargerOuRepli<Chiffre[]>(request, lang, "chiffres/", [], { query: { rubrique: "savoirs" } }),
    chargerOuRepli<Chiffre[]>(request, lang, "chiffres/", [], { query: { rubrique: "rapports" } }),
    chargerOuRepli<Page<Document>>(request, lang, "documents/", pageVide(), { query: { categorie: "cadre_juridique" } }),
    chargerOuRepli<Page<Document>>(request, lang, "documents/", pageVide(), { query: { categorie: "etude" } }),
  ]);
  const brevets = chiffres.find((c) => /brevet|patent|patente/i.test(c.libelle)) ?? null;
  const bourses = rapports.find((c) => /bourse|scholar|beca/i.test(c.libelle)) ?? null;
  return {
    contenu,
    brevets,
    bourses,
    // Une seule mention de source sous le bandeau quand les chiffres viennent du même rapport.
    sources: [...new Set([brevets, bourses].filter((c): c is Chiffre => c !== null).map((c) => sourceChiffre(c, lang)))],
    noteImcf: cadres.results.filter((d) => d.slug.startsWith("note-imcf")),
    rapportBrevets: etudes.results.find((d) => /brevet|patent/i.test(d.titre)) ?? null,
  };
}

export async function action({ request, params }: Route.ActionArgs) {
  const f = await request.formData();
  const champ = (k: string) => String(f.get(k) ?? "").trim();
  try {
    const reponse = await api<{ reference: string }>(request, params.lang as Lang, "signalements/", {
      method: "POST",
      body: {
        type: champ("type"),
        lieu: champ("lieu"),
        description: champ("description"),
        anonyme: f.get("anonyme") === "on",
        email: champ("email"),
        langue: params.lang,
      },
    });
    return { reference: reponse.reference, anonyme: f.get("anonyme") === "on", erreurs: {} as Record<string, string> };
  } catch (erreur) {
    return { reference: null, anonyme: false, erreurs: erreursChamps(erreur) };
  }
}

const TYPES_SIGNALEMENT = {
  trafic: "Trafic ou exportation de racines",
  brevet: "Brevet ou publication sans consentement",
  recherche: "Recherche sans accord des communautés",
  vente: "Vente en ligne",
  autre: "Autre",
};

function Signalement({ resultat }: { resultat: Route.ComponentProps["actionData"] }) {
  const envoi = useNavigation().state === "submitting";
  const [anonyme, setAnonyme] = useState(false);
  const [nouveau, setNouveau] = useState(false);
  const [erreursLocales, setErreursLocales] = useState<Record<string, string>>({});
  const e = { ...(resultat?.erreurs ?? {}), ...erreursLocales };
  if (resultat?.reference && !nouveau)
    return (
      <div role="status" className="pile" style={{ gap: 12 }}>
        <strong className="serif" style={{ fontSize: 28, fontWeight: 500 }}>
          Signalement reçu.
        </strong>
        <p style={{ fontSize: 15, lineHeight: 1.55, color: "var(--encre-2)" }}>
          Référence <strong>{resultat.reference}</strong>.{" "}
          {resultat.anonyme ? "Signalement anonyme : aucune réponse ne vous sera adressée." : "L'équipe de veille vous recontactera si nécessaire."}
        </p>
        <button type="button" className="btn btn--encre btn--sm" style={{ alignSelf: "flex-start" }} onClick={() => setNouveau(true)}>
          Nouveau signalement
        </button>
      </div>
    );
  const verifier = (ev: React.FormEvent<HTMLFormElement>) => {
    const f = new FormData(ev.currentTarget);
    const er: Record<string, string> = {};
    if (!f.get("type")) er.type = "Choisissez un type.";
    if (!String(f.get("description") ?? "").trim()) er.description = "Décrivez brièvement les faits.";
    const email = String(f.get("email") ?? "");
    if (!anonyme && email && !EMAIL.test(email)) er.email = "Adresse e-mail invalide.";
    setErreursLocales(er);
    if (Object.keys(er).length) ev.preventDefault();
    else setNouveau(false);
  };
  return (
    <Form method="post" preventScrollReset noValidate onSubmit={verifier} className="pile" style={{ gap: 14 }}>
      {e.detail && <p className="erreur-bloc">{e.detail}</p>}
      <label className="champ">
        Type d'exploitation *
        <select name="type" defaultValue="" aria-invalid={!!e.type || undefined}>
          <option value="">Choisir</option>
          {Object.entries(TYPES_SIGNALEMENT).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
      </label>
      {e.type && (
        <p role="alert" className="erreur">
          {e.type.startsWith("«") ? "Choisissez un type." : e.type}
        </p>
      )}
      <label className="champ">
        Lieu, lien ou référence
        <input name="lieu" maxLength={300} placeholder="Province, site web, n° de brevet…" />
      </label>
      <label className="champ">
        Description *
        <textarea name="description" rows={4} maxLength={5000} aria-invalid={!!e.description || undefined} />
      </label>
      {e.description && (
        <p role="alert" className="erreur">
          {e.description}
        </p>
      )}
      <label className="case" style={{ alignItems: "center", minHeight: 44 }}>
        <input type="checkbox" name="anonyme" checked={anonyme} onChange={(ev) => setAnonyme(ev.target.checked)} />
        Rester anonyme
      </label>
      {!anonyme && (
        <>
          <label className="champ">
            E-mail pour être recontacté
            <input name="email" type="email" autoComplete="email" aria-invalid={!!e.email || undefined} />
          </label>
          {e.email && (
            <p role="alert" className="erreur">
              {e.email}
            </p>
          )}
        </>
      )}
      <button type="submit" className="btn btn--orange btn--lg" style={{ alignSelf: "flex-start" }} disabled={envoi}>
        {envoi ? "Envoi…" : "Envoyer le signalement"}
      </button>
      <p className="source">Transmis par e-mail à l'équipe de veille de BOTF, jamais enregistré sur le site. Aucune adresse de connexion n'est transmise.</p>
    </Form>
  );
}

type TexteJuridique = Element & { niveau: string; date: string; nom: string; objet: string; iboga: string; lien1: LienContenuType; lien2: LienContenuType };

export default function Savoirs({ loaderData: d, actionData }: Route.ComponentProps) {
  const lang = useLang();
  const t = useTextes();
  const c = useContenu("savoirs", d.contenu as DocContenu);
  const { banniere, cadres, actions, signalement, suite } = c.s;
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
    cadres: () => (
      <section className="sec--court sec--papier">
        <div className="wrap pile" style={{ gap: 28 }}>
          <div className="pile" style={{ gap: 12, maxWidth: 760 }}>
            <p className="kicker">{cadres.kicker}</p>
            <h2 className="h2">{cadres.titre}</h2>
            <p className="texte">{cadres.texte}</p>
          </div>
          <div className="grille" style={{ ["--min" as string]: "340px", gap: 12 }}>
            {(cadres.textes as TexteJuridique[]).map((t) => (
              <article key={t._id} data-reveal="1" className="carte pile" style={{ gap: 12 }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                  <span className="mono" style={{ letterSpacing: ".1em", color: "var(--vert)" }}>
                    {t.niveau}
                  </span>
                  {t.date && (
                    <span className="mono" style={{ padding: "2px 9px", border: "1px solid var(--encre)", borderRadius: 999 }}>
                      {t.date}
                    </span>
                  )}
                </div>
                <h3 className="serif" style={{ fontSize: 24, fontWeight: 500, lineHeight: 1.15 }}>
                  {t.nom}
                </h3>
                <p style={{ fontSize: 15, lineHeight: 1.55, color: "var(--encre-2)" }}>{t.objet}</p>
                {t.iboga && (
                  <div className="pile" style={{ borderTop: "1px solid rgba(23,32,26,.15)", paddingTop: 12, gap: 4 }}>
                    <span style={{ fontSize: 13, fontWeight: 600 }}>Pour l'iboga</span>
                    <span style={{ fontSize: 14, lineHeight: 1.5, color: "var(--gris)" }}>{t.iboga}</span>
                  </div>
                )}
                {(t.lien1?.libelle || t.lien2?.libelle) && (
                  <div className="pile" style={{ marginTop: "auto", gap: 6 }}>
                    <LienContenu valeur={t.lien1} className="lien-simple" style={{ color: "var(--encre)" }} suffixe=" ↗" />
                    <LienContenu valeur={t.lien2} className="lien-simple" style={{ color: "var(--encre)" }} suffixe=" ↗" />
                  </div>
                )}
              </article>
            ))}
          </div>
          {d.noteImcf.length > 0 && (
            <div className="carte grille" style={{ ["--min" as string]: "280px", gap: "16px 32px", alignItems: "center", background: "var(--papier-3)" }}>
              <div className="pile" style={{ gap: 8 }}>
                <span className="mono" style={{ letterSpacing: ".1em", color: "var(--vert)", textTransform: "uppercase" }}>
                  {cadres.imcf_kicker}
                </span>
                <strong className="serif" style={{ fontSize: 24, fontWeight: 500, lineHeight: 1.15 }}>
                  {cadres.imcf_titre}
                </strong>
                <span className="texte-doux">
                  <TexteMd texte={cadres.imcf_texte} enLigne />
                </span>
              </div>
              <div className="rangee">
                {d.noteImcf.map((n) => (
                  <BoutonPdf key={n.slug} href={n.fichier} className="btn btn--encre btn--sm">
                    {n.langue === "en" ? "Briefing note (EN, PDF)" : "Note en français (PDF)"}
                  </BoutonPdf>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    ),
    actions: () => (
      <section className="sec--papier" style={{ padding: "0 var(--gouttiere) clamp(40px,5vw,72px)" }}>
        <div className="wrap pile" style={{ gap: 16 }}>
          <div className="grille" style={{ ["--min" as string]: "260px", gap: 1, background: "rgba(23,32,26,.2)", borderTop: "1px solid var(--encre)" }}>
            <div className="pile" style={{ background: "var(--fond)", padding: "20px 20px 20px 0", gap: 6 }}>
              <strong className="serif" style={{ fontSize: 22, fontWeight: 500 }}>
                {actions.transmission_titre}
              </strong>
              <span className="texte-doux">{actions.transmission_texte}</span>
            </div>
            <div className="pile" style={{ background: "var(--fond)", padding: 20, gap: 6 }}>
              <strong className="serif" style={{ fontSize: 22, fontWeight: 500 }}>
                {actions.brevets_titre}
              </strong>
              <span className="texte-doux">
                {d.brevets ? `${valeurChiffre(d.brevets, lang).texte} ${d.brevets.libelle.toLowerCase()}. ` : ""}
                <TexteMd texte={actions.brevets_texte} enLigne />
              </span>
              <BoutonPdf href={d.rapportBrevets?.fichier} className="lien-simple">
                {actions.brevets_rapport}
              </BoutonPdf>
              <Link to={lien(lang, "plaidoyer/brevets")} className="lien-simple">
                {t.explorerCarte} →
              </Link>
            </div>
            <div className="pile" style={{ background: "var(--fond)", padding: 20, gap: 6 }}>
              <strong className="serif" style={{ fontSize: 22, fontWeight: 500 }}>
                {actions.bourses_titre}
              </strong>
              <span className="texte-doux">{d.bourses ? `${valeurChiffre(d.bourses, lang).texte} ${d.bourses.libelle.toLowerCase()}.` : actions.bourses_texte}</span>
            </div>
          </div>
          {d.sources.length > 0 && <p className="source">{d.sources.join(" · ")}</p>}
        </div>
      </section>
    ),
    signalement: () => (
      <section id="signaler" className="sec--court sec--vert">
        <div className="wrap grille" style={{ ["--min" as string]: "380px", gap: "clamp(28px,4vw,64px)", alignItems: "start" }}>
          <div className="pile" style={{ gap: 16 }}>
            <p className="kicker">{signalement.kicker}</p>
            <h2 className="h2" style={{ fontSize: "clamp(34px,4vw,60px)", lineHeight: 1.02 }}>
              {signalement.titre}
            </h2>
            <p className="texte" style={{ maxWidth: "46ch" }}>
              {signalement.texte}
            </p>
            {lignes(signalement.consignes).length > 0 && (
              <ul style={{ paddingLeft: 18, fontSize: 15, lineHeight: 1.7, color: "var(--clair-2)" }}>
                {lignes(signalement.consignes).map((l) => (
                  <li key={l}>{l}</li>
                ))}
              </ul>
            )}
          </div>
          <div className="sur-clair" style={{ background: "var(--fond)", color: "var(--encre)", borderRadius: 8, padding: "clamp(20px,3vw,32px)" }}>
            <Signalement resultat={actionData} />
          </div>
        </div>
      </section>
    ),
    suite: () => (
      <section className="sec--papier" style={{ padding: "40px var(--gouttiere)" }}>
        <div className="wrap rangee">
          <LienContenu valeur={suite.bouton1} className="btn btn--encre" />
          <LienContenu valeur={suite.bouton2} className="btn btn--contour" />
        </div>
      </section>
    ),
  };
  return <Sections page={c} rendus={rendus} />;
}
