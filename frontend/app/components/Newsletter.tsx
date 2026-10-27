import { Form } from "react-router";

import { useLang, useTextes } from "~/lib/i18n";
import { lien } from "~/lib/navigation";

/** Formulaire d'inscription, partagé avec le panneau « Agir ». */
export function FormulaireNewsletter({ resultat, envoi, Composant = Form }: { resultat?: { ok: boolean; erreurs: Record<string, string> }; envoi: boolean; Composant?: typeof Form }) {
  const lang = useLang();
  const t = useTextes();
  if (resultat?.ok)
    return (
      <p role="status" style={{ fontSize: 15, lineHeight: 1.5 }}>
        <strong>{t.newsletterEnvoye}</strong> {t.newsletterVerifier}
      </p>
    );
  const erreur = resultat?.erreurs.email ?? resultat?.erreurs.detail;
  return (
    <Composant method="post" action={lien(lang, "newsletter")} className="pile" style={{ gap: 10 }}>
      <input type="hidden" name="intention" value="inscrire" />
      <label htmlFor="nl-mail" style={{ fontSize: 14, fontWeight: 600 }}>
        {t.newsletterEmail}
      </label>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <input
          id="nl-mail"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="vous@exemple.org"
          aria-invalid={!!erreur || undefined}
          style={{ flex: "1 1 180px", minHeight: 48, padding: "0 14px", border: "1px solid var(--bord)", borderRadius: 8, background: "#fff" }}
        />
        <button type="submit" className="btn btn--encre" disabled={envoi}>
          {t.newsletterBouton}
        </button>
      </div>
      {erreur && (
        <p role="alert" className="erreur" style={{ marginTop: 0 }}>
          {erreur}
        </p>
      )}
      <p className="source">{t.newsletterAide}</p>
    </Composant>
  );
}
