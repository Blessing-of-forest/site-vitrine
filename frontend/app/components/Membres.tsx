// Éléments communs à l'espace membre, au forum, à l'annuaire et aux candidatures : en-tête de page,
// champs de formulaire avec erreur, badges des statuts de BOTF, invitation à se connecter.

import { useContext, useId, useState } from "react";
import { Link } from "react-router";

import { SiteContexte } from "~/contenus/contexte";
import { useApparence } from "~/contenus/site";
import { adresse, TexteMd } from "~/contenus/rendu";
import type { SectionResolue } from "~/contenus/resoudre";
import type { Element } from "~/contenus/types";
import { useLang } from "~/lib/i18n";
import { erreursEnvoi, useTextesMembres } from "~/lib/membres";
import { lien } from "~/lib/navigation";

/** En-tête vert des sous-pages du Plaidoyer. */
export function EntetePage({ v, children }: { v: SectionResolue; children?: React.ReactNode }) {
  return (
    <section className="sec--vert" style={{ padding: "clamp(44px,6vw,88px) var(--gouttiere)" }}>
      <div className="wrap pile" style={{ gap: 20 }}>
        <p className="kicker">{v.kicker}</p>
        <h1 className="h1" style={{ fontSize: "clamp(38px,5vw,74px)", maxWidth: "22ch" }}>
          {v.titre}
        </h1>
        <p className="lead" style={{ maxWidth: "64ch", color: "var(--clair-2)" }}>
          {v.texte}
        </p>
        {children}
      </div>
    </section>
  );
}

/** Titre et texte d'une section éditable. */
export function BlocTexte({ v, children }: { v: SectionResolue; children?: React.ReactNode }) {
  return (
    <div className="pile bloc-texte">
      {v.titre && <h2 className="h2 onglet-titre">{v.titre}</h2>}
      <TexteMd texte={v.texte} className="onglet-texte" />
      {children}
    </div>
  );
}

type ProprietesChamp = {
  nom: string;
  libelle: string;
  erreur?: string;
  requis?: boolean;
  type?: string;
  defaut?: string;
  max?: number;
  autoComplete?: string;
  lignes?: number;
  aide?: string;
  accept?: string;
  options?: Record<string, string>;
};

export function ChampForm({ nom, libelle, erreur, requis, type = "text", defaut, max, autoComplete, lignes, aide, accept, options }: ProprietesChamp) {
  const t = useTextesMembres();
  const id = useId();
  const commun = {
    id,
    name: nom,
    "aria-invalid": erreur ? true : undefined,
    "aria-describedby": erreur ? `${id}-e` : undefined,
    required: requis,
  };
  return (
    <div className="pile" style={{ gap: 14 }}>
      <label className="champ" htmlFor={id}>
        <span>
          {libelle}
          {requis ? " *" : <span className="champ-aide"> ({t.facultatif})</span>}
        </span>
        {options ? (
          <select {...commun} defaultValue={defaut ?? ""}>
            {!defaut && <option value="">{t.choisir}</option>}
            {Object.entries(options).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        ) : lignes ? (
          <textarea {...commun} rows={lignes} maxLength={max} defaultValue={defaut} />
        ) : (
          <input {...commun} type={type} maxLength={max} autoComplete={autoComplete} accept={accept} defaultValue={type === "file" ? undefined : defaut} style={type === "file" ? { padding: 11 } : undefined} />
        )}
        {aide && <span className="champ-aide">{aide}</span>}
      </label>
      {erreur && (
        <p id={`${id}-e`} role="alert" className="erreur">
          {erreur}
        </p>
      )}
    </div>
  );
}

/** Champ invisible pour un humain : un robot qui le remplit est ignoré (anti-spam). */
export function Piege() {
  return (
    <div aria-hidden="true" style={{ position: "absolute", left: -9999, width: 1, height: 1, overflow: "hidden" }}>
      <label>
        Site web
        <input name="site_web" tabIndex={-1} autoComplete="off" />
      </label>
    </div>
  );
}

/** Envoi d'un formulaire à l'API : état, erreurs par champ, vérification des champs obligatoires. */
export function useEnvoi() {
  const t = useTextesMembres();
  const [envoi, setEnvoi] = useState(false);
  const [erreurs, setErreurs] = useState<Record<string, string>>({});
  async function envoyer(e: React.FormEvent<HTMLFormElement>, action: (f: FormData, formulaire: HTMLFormElement) => Promise<void>, requis: string[] = [], plus: Record<string, string> = {}) {
    e.preventDefault();
    const formulaire = e.currentTarget;
    const f = new FormData(formulaire);
    const manquants: Record<string, string> = {};
    for (const nom of requis) if (!String(f.get(nom) ?? "").trim()) manquants[nom] = plus[nom] ?? t.obligatoire;
    setErreurs(manquants);
    if (Object.keys(manquants).length) {
      formulaire.querySelector<HTMLElement>(`[name="${Object.keys(manquants)[0]}"]`)?.focus();
      return;
    }
    setEnvoi(true);
    try {
      await action(f, formulaire);
    } catch (erreur) {
      setErreurs(erreursEnvoi(erreur, t));
    } finally {
      setEnvoi(false);
    }
  }
  return { envoi, erreurs, setErreurs, envoyer };
}

export function ErreurGenerale({ erreurs, champs = [] }: { erreurs: Record<string, string>; champs?: string[] }) {
  // Une erreur sur un champ absent du formulaire reste visible ici.
  const autres = Object.entries(erreurs).filter(([k]) => k === "detail" || (champs.length > 0 && !champs.includes(k)));
  if (!autres.length) return null;
  return (
    <p role="alert" className="erreur-bloc">
      {autres.map(([, v]) => v).join(" ")}
    </p>
  );
}

/** Boutons « Se connecter » et « Créer un compte », avec retour sur la page en cours. */
export function InvitationConnexion({ texte, retour }: { texte: string; retour: "questions" | "centres" }) {
  return (
    <div className="pile" style={{ gap: 14 }}>
      <p className="texte-doux">{texte}</p>
      <BoutonsCompte retour={retour} />
    </div>
  );
}

/** « Se connecter » et « Créer un compte », avec retour sur la page d'origine. */
export function BoutonsCompte({ retour = "questions" }: { retour?: "questions" | "centres" }) {
  const lang = useLang();
  const t = useTextesMembres();
  return (
    <div className="rangee">
      <Link className="btn btn--encre" to={lien(lang, `espace-membre?retour=${retour}`)}>
        {t.connexion}
      </Link>
      <Link className="btn btn--orange" to={lien(lang, `espace-membre?inscription=1&retour=${retour}`)}>
        {t.inscription}
      </Link>
    </div>
  );
}

type Badge = Element & { texte: string; lien_libelle?: string; url?: string };

/** Les trois statuts de BOTF (Apparence › Statuts de BOTF). */
export function Badges({ sombre, style }: { sombre?: boolean; style?: React.CSSProperties }) {
  const lang = useLang();
  const a = useApparence();
  const contexte = useContext(SiteContexte);
  const badges = ((a.badges?.badges ?? []) as Badge[]).filter((b) => b.texte);
  if (!(contexte?.visible("badges") ?? true) || badges.length === 0) return null;
  return (
    <ul className={`badges${sombre ? " badges--sombre" : ""}`} style={style}>
      {badges.map((b) => {
        const href = adresse(b.url, lang);
        return (
          <li key={b._id} className="badge">
            <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2.8 19 5.6v5.6c0 4.6-3 8.2-7 10-4-1.8-7-5.4-7-10V5.6Z" />
              <path d="m8.6 11.8 2.4 2.4 4.4-4.6" />
            </svg>
            <span>
              {b.texte}
              {href && b.lien_libelle && (
                <>
                  {" "}
                  <a href={href} target="_blank" rel="noopener">
                    {b.lien_libelle} ↗
                  </a>
                </>
              )}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
