import { useState } from "react";
import { Form, useNavigation, useSearchParams } from "react-router";

import type { Route } from "./+types/vision";
import { api, chargerOuRepli, erreursChamps, pageVide } from "~/lib/api.server";
import { ACTEURS } from "~/lib/contenus";
import { CATEGORIES_SIGNATAIRE, date, n2 } from "~/lib/format";
import { useLang } from "~/lib/i18n";
import type { CategorieSignataire, Document, Lang, Page, Signataire } from "~/lib/types";

export const meta: Route.MetaFunction = () => [
  { title: "Vision et appel international · Blessings of the Forest" },
  { name: "description", content: "Ce qui doit changer, ce que BOTF attend de chacun, et la charte d'engagement à signer." },
];

export async function loader({ request, params }: Route.LoaderArgs) {
  const lang = params.lang as Lang;
  const [signataires, chartes] = await Promise.all([
    chargerOuRepli<Signataire[]>(request, lang, "charte/signataires/", []),
    chargerOuRepli<Page<Document>>(request, lang, "documents/", pageVide(), { query: { categorie: "charte" } }),
  ]);
  return { signataires, charte: chartes.results[0] ?? null };
}

export async function action({ request, params }: Route.ActionArgs) {
  const f = await request.formData();
  const champ = (k: string) => String(f.get(k) ?? "").trim();
  try {
    await api(request, params.lang as Lang, "charte/signataires/", {
      method: "POST",
      body: {
        organisation: champ("organisation"),
        pays: champ("pays"),
        categorie: champ("categorie"),
        site_web: champ("site_web"),
        nom_contact: champ("nom_contact"),
        fonction_contact: champ("fonction_contact"),
        email: champ("email"),
        message: champ("message"),
        accepte_charte: f.get("accepte_charte") === "on",
      },
    });
    return { ok: true as const, erreurs: {} as Record<string, string> };
  } catch (erreur) {
    return { ok: false as const, erreurs: erreursChamps(erreur) };
  }
}

const AVANT_APRES = [
  ["L'iboga quitte le Gabon sans traçabilité.", "Chaque filière est légale, suivie et contrôlée."],
  ["Des savoirs sont brevetés sans consentement.", "Les détenteurs des savoirs consentent et partagent les bénéfices."],
  ["Les communautés Bwete sont absentes des décisions.", "Elles siègent là où se décide l'avenir de l'iboga."],
  ["La plante est récoltée avant maturité.", "Les pieds domestiqués remplacent la cueillette sauvage."],
];

function Erreur({ texte }: { texte?: string }) {
  return texte ? (
    <p role="alert" className="erreur">
      {texte}
    </p>
  ) : null;
}

function FormulaireCharte({ resultat }: { resultat: Route.ComponentProps["actionData"] }) {
  const envoi = useNavigation().state === "submitting";
  const [nouvelle, setNouvelle] = useState(false);
  const e = resultat?.erreurs ?? {};
  if (resultat?.ok && !nouvelle)
    return (
      <div role="status" className="message-ok">
        <strong className="serif" style={{ fontSize: 26, fontWeight: 500 }}>
          Merci, votre signature est enregistrée.
        </strong>
        <p style={{ fontSize: 15, color: "var(--clair-2)" }}>Elle apparaîtra dans la liste publique après vérification par l'équipe de BOTF.</p>
        <button type="button" className="btn btn--papier btn--sm" style={{ alignSelf: "flex-start" }} onClick={() => setNouvelle(true)}>
          Nouvelle signature
        </button>
      </div>
    );
  return (
    <Form method="post" preventScrollReset className="pile" style={{ gap: 14 }} onSubmit={() => setNouvelle(false)}>
      {e.detail && <p className="erreur-bloc">{e.detail}</p>}
      {e.non_field_errors && <p className="erreur-bloc">{e.non_field_errors}</p>}
      <label className="champ champ--papier">
        Organisation *
        <input name="organisation" required maxLength={200} aria-invalid={!!e.organisation || undefined} />
      </label>
      <Erreur texte={e.organisation} />
      <label className="champ champ--papier">
        Pays *
        <input name="pays" required maxLength={100} aria-invalid={!!e.pays || undefined} />
      </label>
      <Erreur texte={e.pays} />
      <label className="champ champ--papier">
        Catégorie d'acteur *
        <select name="categorie" required defaultValue="" aria-invalid={!!e.categorie || undefined}>
          <option value="">Choisir</option>
          {Object.entries(CATEGORIES_SIGNATAIRE).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
      </label>
      <Erreur texte={e.categorie && "Choisissez une catégorie."} />
      <label className="champ champ--papier">
        Site web
        <input name="site_web" type="url" placeholder="https://" aria-invalid={!!e.site_web || undefined} />
      </label>
      <Erreur texte={e.site_web} />
      <div className="grille" style={{ ["--min" as string]: "200px", gap: 14 }}>
        <label className="champ champ--papier">
          Nom du signataire *
          <input name="nom_contact" required maxLength={150} autoComplete="name" aria-invalid={!!e.nom_contact || undefined} />
        </label>
        <label className="champ champ--papier">
          Fonction
          <input name="fonction_contact" maxLength={150} autoComplete="organization-title" />
        </label>
      </div>
      <Erreur texte={e.nom_contact} />
      <label className="champ champ--papier">
        E-mail *<span className="champ-aide">Pour vérifier la signature. Jamais affiché.</span>
        <input name="email" type="email" required autoComplete="email" aria-invalid={!!e.email || undefined} />
      </label>
      <Erreur texte={e.email} />
      <label className="champ champ--papier">
        Message
        <textarea name="message" rows={3} />
      </label>
      <label className="case">
        <input type="checkbox" name="accepte_charte" required />
        J'ai lu la charte et j'engage mon organisation à la respecter.
      </label>
      <Erreur texte={e.accepte_charte} />
      <button type="submit" className="btn btn--orange btn--lg" style={{ alignSelf: "flex-start" }} disabled={envoi}>
        {envoi ? "Envoi…" : "Signer la charte"}
      </button>
    </Form>
  );
}

export default function Vision({ loaderData: d, actionData }: Route.ComponentProps) {
  const lang = useLang();
  const [params] = useSearchParams();
  const [onglet, setOnglet] = useState(ACTEURS.find((a) => a.id === params.get("acteur"))?.id ?? ACTEURS[0].id);
  const acteur = ACTEURS.find((a) => a.id === onglet)!;
  return (
    <>
      <section className="sec sec--vert">
        <div className="wrap pile" style={{ gap: 36 }}>
          <div className="pile" style={{ gap: 18 }}>
            <p className="kicker">Vision et appel international</p>
            <h1 className="h1" style={{ maxWidth: "14ch" }}>
              Ce qui doit changer
            </h1>
          </div>
          <div className="grille" style={{ ["--min" as string]: "300px", gap: 1, background: "rgba(243,239,228,.16)", border: "1px solid rgba(243,239,228,.16)" }}>
            {AVANT_APRES.map(([avant, apres]) => (
              <div key={avant} className="pile" style={{ background: "var(--foret)", padding: 22, gap: 6 }}>
                <span className="mono" style={{ letterSpacing: ".14em", color: "var(--clair)" }}>
                  AUJOURD'HUI
                </span>
                <p style={{ fontSize: 17, lineHeight: 1.5, color: "var(--clair-2)" }}>{avant}</p>
                <span className="mono" style={{ letterSpacing: ".14em", color: "var(--orange)", marginTop: 12 }}>
                  DEMAIN
                </span>
                <p className="serif" style={{ fontSize: 24, lineHeight: 1.25 }}>
                  {apres}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="acteurs" className="sec sec--papier" style={{ scrollMarginTop: 120 }}>
        <div className="wrap pile" style={{ gap: 24 }}>
          <h2 className="h2">Ce que BOTF attend de chacun</h2>
          <div role="tablist" aria-label="Acteurs" style={{ display: "flex", gap: 6, overflowX: "auto", paddingBottom: 4 }}>
            {ACTEURS.map((a) => (
              <button key={a.id} type="button" role="tab" aria-selected={a.id === onglet} className="puce" style={{ whiteSpace: "nowrap", borderColor: "var(--encre)" }} onClick={() => setOnglet(a.id)}>
                {a.label}
              </button>
            ))}
          </div>
          <div role="tabpanel" className="grille carte" style={{ ["--min" as string]: "340px", padding: "clamp(20px,3vw,40px)" }}>
            <h3 className="serif" style={{ fontSize: "clamp(30px,3vw,44px)", fontWeight: 400, lineHeight: 1.05 }}>
              {acteur.label}
            </h3>
            <ol className="liste-filets">
              {acteur.attentes.map((x, i) => (
                <li key={x} style={{ display: "flex", gap: 14, padding: "16px 0", fontSize: 17, lineHeight: 1.5 }}>
                  <span className="mono" style={{ fontSize: 12, color: "var(--vert)", paddingTop: 4 }}>
                    {n2(i)}
                  </span>
                  {x}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section id="charte" className="sec sec--papier2" style={{ scrollMarginTop: 120 }}>
        <div className="wrap grille" style={{ ["--min" as string]: "400px", gap: "clamp(24px,4vw,56px)", alignItems: "start" }}>
          <div className="pile" style={{ gap: 18 }}>
            <h2 className="h2">Signer la charte</h2>
            <p className="texte">La charte engage votre organisation à respecter l'origine gabonaise de l'iboga, le consentement des communautés et le partage des bénéfices.</p>
            {d.charte && (
              <a className="btn btn--contour btn--sm" style={{ alignSelf: "flex-start" }} href={d.charte.fichier} target="_blank" rel="noopener">
                Lire la charte (PDF)
              </a>
            )}
            <FormulaireCharte resultat={actionData} />
          </div>
          <div className="pile" style={{ background: "var(--papier-3)", borderRadius: 8, padding: "clamp(20px,2.6vw,32px)", gap: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12 }}>
              <h3 className="serif" style={{ fontSize: 26, fontWeight: 500 }}>
                Signataires
              </h3>
              <span className="mono" style={{ fontSize: 12 }}>
                {d.signataires.length} au total
              </span>
            </div>
            {d.signataires.length > 0 ? (
              <ul className="liste-filets">
                {d.signataires.map((s, i) => (
                  <li key={`${s.organisation}-${i}`} style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: "4px 12px", padding: "14px 0" }}>
                    <strong style={{ fontSize: 15, fontWeight: 600 }}>{s.site_web ? <a href={s.site_web} target="_blank" rel="noopener nofollow" style={{ color: "var(--encre)" }}>{s.organisation}</a> : s.organisation}</strong>
                    <span className="mono" style={{ color: "var(--gris)" }}>
                      {date(s.date_validation, lang)}
                    </span>
                    <span style={{ fontSize: 13, color: "var(--gris)" }}>
                      {s.pays} · {CATEGORIES_SIGNATAIRE[s.categorie as CategorieSignataire] ?? s.categorie}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="texte-doux" style={{ borderTop: "1px solid var(--encre)", paddingTop: 14 }}>
                Aucune signature validée pour l'instant. Soyez la première organisation à s'engager.
              </p>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
