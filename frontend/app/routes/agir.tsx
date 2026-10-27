import { useState } from "react";
import { Form, Link, redirect, useNavigation, useSearchParams } from "react-router";

import type { Route } from "./+types/agir";
import { CarteChiffre } from "~/components/Ui";
import { api, chargerOuRepli, erreursChamps } from "~/lib/api.server";
import { EMAIL, nombre } from "~/lib/format";
import { useLang } from "~/lib/i18n";
import { lien } from "~/lib/navigation";
import type { Chiffre, ConfigurationDons, Lang } from "~/lib/types";

export const meta: Route.MetaFunction = () => [
  { title: "Agir · Blessings of the Forest" },
  { name: "description", content: "Soutenir la protection de l'iboga : don ponctuel ou mensuel, partenariat." },
];

export async function loader({ request, params }: Route.LoaderArgs) {
  const lang = params.lang as Lang;
  const [configuration, chiffres] = await Promise.all([
    chargerOuRepli<ConfigurationDons | null>(request, lang, "dons/configuration/", null),
    chargerOuRepli<Chiffre[]>(request, lang, "chiffres/", [], { query: { rubrique: "projets" } }),
  ]);
  return { configuration, villages: chiffres.find((c) => /villag|aldea/i.test(c.libelle)) ?? null };
}

export async function action({ request, params }: Route.ActionArgs) {
  const lang = params.lang as Lang;
  const f = await request.formData();
  const champ = (k: string) => String(f.get(k) ?? "").trim();

  if (f.get("intention") === "partenariat") {
    try {
      await api(request, lang, "partenariats/", {
        method: "POST",
        body: {
          organisation: champ("organisation"),
          type_partenariat: champ("type_partenariat"),
          pays: champ("pays"),
          nom: champ("nom"),
          email: champ("email"),
          projet: champ("projet"),
          langue: lang,
        },
      });
      return { intention: "partenariat" as const, ok: true, organisation: champ("organisation"), erreurs: {} as Record<string, string> };
    } catch (erreur) {
      return { intention: "partenariat" as const, ok: false, organisation: "", erreurs: erreursChamps(erreur) };
    }
  }

  let session: { url: string };
  try {
    session = await api<{ url: string }>(request, lang, "dons/", {
      method: "POST",
      body: {
        frequence: f.get("frequence"),
        montant: String(f.get("montant") ?? "").replace(",", "."),
        nom: String(f.get("nom") ?? "").trim(),
        email: String(f.get("email") ?? "").trim(),
        anonyme: f.get("anonyme") === "on",
        newsletter: f.get("newsletter") === "on",
        langue: lang,
      },
    });
  } catch (erreur) {
    return { intention: "don" as const, ok: false, organisation: "", erreurs: erreursChamps(erreur) };
  }
  // Page de paiement Stripe : le don ne sera confirmé que par le webhook, jamais par ce retour.
  return redirect(session.url);
}

function FormulaireDon({ config, erreursServeur }: { config: ConfigurationDons; erreursServeur: Record<string, string> }) {
  const lang = useLang();
  const envoi = useNavigation().state !== "idle";
  const [frequence, setFrequence] = useState<"ponctuel" | "mensuel">("mensuel");
  const suggeres = config.montants[frequence];
  const [choisi, setChoisi] = useState<number | null>(suggeres[1] ?? suggeres[0] ?? null);
  const [libre, setLibre] = useState("");
  const [erreurs, setErreurs] = useState<Record<string, string>>({});
  const montant = libre ? parseFloat(libre.replace(",", ".")) : choisi;
  const tout = { ...erreursServeur, ...erreurs };
  const libelleMontant = montant ? `${nombre(montant, lang, Number.isInteger(montant) ? 0 : 2)} €` : "";

  const verifier = (e: React.FormEvent<HTMLFormElement>) => {
    const f = new FormData(e.currentTarget);
    const er: Record<string, string> = {};
    if (!montant || Number.isNaN(montant)) er.montant = "Choisissez ou saisissez un montant.";
    else if (montant < config.minimum) er.montant = `Le don minimum est de ${config.minimum} €.`;
    else if (montant > config.maximum) er.montant = `Au-delà de ${nombre(config.maximum, lang)} €, merci de nous contacter directement.`;
    if (!String(f.get("nom") ?? "").trim()) er.nom = "Indiquez votre nom.";
    if (!EMAIL.test(String(f.get("email") ?? ""))) er.email = "Saisissez une adresse e-mail valide.";
    setErreurs(er);
    if (Object.keys(er).length) e.preventDefault();
  };

  return (
    <Form method="post" noValidate onSubmit={verifier} className="carte pile" style={{ padding: "clamp(20px,3vw,32px)", gap: 20, borderRadius: 8 }}>
      {tout.detail && <p className="erreur-bloc">{tout.detail}</p>}
      <fieldset className="pile" style={{ border: 0, margin: 0, padding: 0, gap: 10 }}>
        <legend style={{ fontSize: 14, fontWeight: 600, marginBottom: 10 }}>Fréquence</legend>
        <input type="hidden" name="frequence" value={frequence} />
        <div style={{ display: "flex", gap: 8 }}>
          {(["ponctuel", "mensuel"] as const).map((x) => (
            <button
              key={x}
              type="button"
              className="puce"
              aria-pressed={frequence === x}
              style={{ flex: 1, minHeight: 48, borderRadius: 6, justifyContent: "center", fontWeight: 600 }}
              onClick={() => {
                setFrequence(x);
                const s = config.montants[x];
                setChoisi(s[1] ?? s[0] ?? null);
              }}
            >
              {x === "ponctuel" ? "Ponctuel" : "Mensuel"}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset className="pile" style={{ border: 0, margin: 0, padding: 0, gap: 10 }}>
        <legend style={{ fontSize: 14, fontWeight: 600, marginBottom: 10 }}>Montant{frequence === "mensuel" ? " par mois" : ""}</legend>
        <input type="hidden" name="montant" value={montant && !Number.isNaN(montant) ? String(montant) : ""} />
        {suggeres.length > 0 && (
          <div className="grille" style={{ ["--min" as string]: "110px", gap: 8 }}>
            {suggeres.map((m) => (
              <button
                key={m}
                type="button"
                className="puce"
                aria-pressed={!libre && choisi === m}
                style={{ minHeight: 52, borderRadius: 6, justifyContent: "center", fontWeight: 700, fontSize: 16 }}
                onClick={() => {
                  setChoisi(m);
                  setLibre("");
                }}
              >
                {nombre(m, lang)}&nbsp;€
              </button>
            ))}
          </div>
        )}
        <label className="champ" style={{ fontWeight: 400, fontSize: 13, color: "var(--gris)" }}>
          Autre montant (€, de {config.minimum} à {nombre(config.maximum, lang)})
          <input inputMode="decimal" value={libre} onChange={(e) => setLibre(e.target.value.replace(/[^0-9.,]/g, ""))} aria-invalid={!!tout.montant || undefined} />
        </label>
        {tout.montant && (
          <p role="alert" className="erreur" style={{ marginTop: 0 }}>
            {tout.montant}
          </p>
        )}
      </fieldset>
      <label className="champ">
        Nom *
        <input name="nom" autoComplete="name" maxLength={150} aria-invalid={!!tout.nom || undefined} />
      </label>
      {tout.nom && (
        <p role="alert" className="erreur" style={{ marginTop: -14 }}>
          {tout.nom}
        </p>
      )}
      <label className="champ">
        E-mail *<span className="champ-aide">Pour le reçu de paiement.</span>
        <input name="email" type="email" autoComplete="email" aria-invalid={!!tout.email || undefined} />
      </label>
      {tout.email && (
        <p role="alert" className="erreur" style={{ marginTop: -14 }}>
          {tout.email}
        </p>
      )}
      <label className="case">
        <input type="checkbox" name="anonyme" />
        Ne jamais citer mon nom publiquement (don anonyme).
      </label>
      <label className="case">
        <input type="checkbox" name="newsletter" />
        Recevoir la newsletter de BOTF.
      </label>
      <button type="submit" className="btn btn--orange btn--bloc" disabled={envoi}>
        {envoi ? "Redirection vers le paiement…" : `Donner ${libelleMontant}${frequence === "mensuel" && libelleMontant ? " par mois" : ""}`}
      </button>
      <p className="source">Paiement sécurisé par Stripe. Vous serez redirigé vers sa page de paiement.</p>
      {frequence === "mensuel" && config.portail_url && (
        <p style={{ fontSize: 14 }}>
          Déjà donateur mensuel ?{" "}
          <a href={config.portail_url} style={{ color: "var(--encre)" }}>
            Gérer ou résilier mon don
          </a>
        </p>
      )}
    </Form>
  );
}

const TYPES_PARTENARIAT = {
  institution: "Institution publique",
  ong: "ONG ou association",
  fondation: "Fondation ou bailleur",
  recherche: "Recherche",
  media: "Média",
  entreprise: "Entreprise",
};

function FormulairePartenaire({ resultat }: { resultat: Route.ComponentProps["actionData"] }) {
  const envoi = useNavigation().state === "submitting";
  const [nouvelle, setNouvelle] = useState(false);
  const [erreursLocales, setErreursLocales] = useState<Record<string, string>>({});
  const retour = resultat?.intention === "partenariat" ? resultat : null;
  const e = { ...(retour?.erreurs ?? {}), ...erreursLocales };
  if (retour?.ok && !nouvelle)
    return (
      <div role="status" className="message-ok" style={{ padding: 28 }}>
        <strong className="serif" style={{ fontSize: 32, fontWeight: 400 }}>
          Demande envoyée.
        </strong>
        <p style={{ fontSize: 16, color: "var(--clair-2)" }}>L'équipe partenariats de BOTF revient vers {retour.organisation} par e-mail.</p>
        <button type="button" className="btn btn--papier btn--sm" style={{ alignSelf: "flex-start" }} onClick={() => setNouvelle(true)}>
          Nouvelle demande
        </button>
      </div>
    );
  const verifier = (ev: React.FormEvent<HTMLFormElement>) => {
    const f = new FormData(ev.currentTarget);
    const er: Record<string, string> = {};
    if (!String(f.get("organisation") ?? "").trim()) er.organisation = "Indiquez le nom de l'organisation.";
    if (!f.get("type_partenariat")) er.type_partenariat = "Choisissez un type.";
    if (!EMAIL.test(String(f.get("email") ?? ""))) er.email = "Saisissez une adresse e-mail valide.";
    setErreursLocales(er);
    if (Object.keys(er).length) ev.preventDefault();
    else setNouvelle(false);
  };
  const erreur = (cle: string) =>
    e[cle] ? (
      <p role="alert" className="erreur">
        {e[cle]}
      </p>
    ) : null;
  return (
    <Form method="post" preventScrollReset noValidate onSubmit={verifier} className="carte pile" style={{ padding: "clamp(20px,3vw,32px)", gap: 16, borderRadius: 8 }}>
      <input type="hidden" name="intention" value="partenariat" />
      {e.detail && <p className="erreur-bloc">{e.detail}</p>}
      <label className="champ">
        Organisation *
        <input name="organisation" maxLength={200} autoComplete="organization" aria-invalid={!!e.organisation || undefined} />
      </label>
      {erreur("organisation")}
      <label className="champ">
        Type de partenariat *
        <select name="type_partenariat" defaultValue="" aria-invalid={!!e.type_partenariat || undefined}>
          <option value="">Choisir</option>
          {Object.entries(TYPES_PARTENARIAT).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
      </label>
      {e.type_partenariat && (
        <p role="alert" className="erreur">
          Choisissez un type.
        </p>
      )}
      <div className="grille" style={{ ["--min" as string]: "200px", gap: 16 }}>
        <label className="champ">
          Pays
          <input name="pays" maxLength={100} autoComplete="country-name" />
        </label>
        <label className="champ">
          Votre nom
          <input name="nom" maxLength={150} autoComplete="name" />
        </label>
      </div>
      <label className="champ">
        E-mail *
        <input name="email" type="email" autoComplete="email" aria-invalid={!!e.email || undefined} />
      </label>
      {erreur("email")}
      <label className="champ">
        Votre projet
        <textarea name="projet" rows={4} />
      </label>
      <button type="submit" className="btn btn--orange btn--bloc" style={{ minHeight: 54, fontSize: 16 }} disabled={envoi}>
        {envoi ? "Envoi…" : "Envoyer la demande"}
      </button>
    </Form>
  );
}

export default function Agir({ loaderData: d, actionData }: Route.ComponentProps) {
  const lang = useLang();
  const [params, setParams] = useSearchParams();
  const onglet = params.get("onglet") === "partenaire" ? "partenaire" : "don";
  return (
    <section className="sec--papier" style={{ padding: "clamp(48px,7vw,104px) var(--gouttiere)" }}>
      <div className="pile" style={{ maxWidth: 1100, margin: "0 auto", gap: 28 }}>
        <div className="pile" style={{ gap: 14 }}>
          <p className="kicker">Agir</p>
          <h1 className="h1 h1--page">Soutenir la protection de l'iboga</h1>
        </div>
        {params.get("annule") && <p className="erreur-bloc" style={{ color: "var(--encre)", background: "var(--papier-2)" }}>Paiement annulé : aucun montant n'a été prélevé.</p>}
        <div role="tablist" style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {(
            [
              ["don", "Soutenir"],
              ["partenaire", "Devenir partenaire"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={onglet === id}
              className="puce"
              style={{ minHeight: 48, padding: "0 20px", fontWeight: 600, borderColor: "var(--encre)" }}
              onClick={() => setParams(id === "don" ? {} : { onglet: id }, { replace: true, preventScrollReset: true })}
            >
              {label}
            </button>
          ))}
        </div>
        {onglet === "don" ? (
          <div className="grille" style={{ ["--min" as string]: "400px", alignItems: "start" }}>
            {d.configuration ? (
              <FormulaireDon config={d.configuration} erreursServeur={actionData?.intention === "don" ? actionData.erreurs : {}} />
            ) : (
              <p className="erreur-bloc">Le don en ligne est momentanément indisponible. Merci de réessayer un peu plus tard.</p>
            )}
            <div className="pile" style={{ gap: 16 }}>
              <h2 className="serif" style={{ fontSize: 30, fontWeight: 400, lineHeight: 1.1 }}>
                Votre don finance le plaidoyer et le terrain
              </h2>
              <p style={{ fontSize: 16, lineHeight: 1.6, color: "var(--encre-2)" }}>
                Priorités 2026 : tenue des Assises nationales, création de la Fédération nationale Bwete Mombe, mission officielle aux États-Unis, poursuite des pépinières et des bourses.
              </p>
              {d.villages && (
                <div className="sur-sombre" style={{ borderRadius: 6, overflow: "hidden" }}>
                  <CarteChiffre chiffre={d.villages} illustration={false} />
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="grille" style={{ ["--min" as string]: "400px", alignItems: "start" }}>
            <FormulairePartenaire resultat={actionData} />
            <div className="pile" style={{ gap: 14 }}>
              <h2 className="serif" style={{ fontSize: 30, fontWeight: 400, lineHeight: 1.1 }}>
                Devenir partenaire
              </h2>
              <p style={{ fontSize: 16, lineHeight: 1.6, color: "var(--encre-2)" }}>
                Institutions, ONG, fondations, recherche et médias : construisons des partenariats qui respectent l'origine gabonaise des savoirs.
              </p>
              <Link className="btn btn--contour btn--sm" style={{ alignSelf: "flex-start" }} to={lien(lang, "plaidoyer/vision#charte")}>
                Signer d'abord la charte →
              </Link>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
