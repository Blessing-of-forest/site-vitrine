import { useState } from "react";

import { erreursParChamp, messageErreur, requete, useDonnees } from "~/gestion/api";
import { useGestion } from "~/gestion/contexte";
import { Modale } from "~/gestion/fiche";

type Compte = {
  id: number;
  username: string;
  first_name: string;
  last_name: string;
  email: string;
  is_active: boolean;
  is_superuser: boolean;
  groupes: string[];
  double_auth: boolean;
  last_login: string | null;
};
type Groupe = { nom: string; membres: number };
type Activation = { qr_svg: string; lien: string; codes_secours: string[] };

const ROLES: Record<string, string> = {
  Rédaction: "Contenus du site : pages, apparence, actualités, projets, boutique, médiathèque, demandes de partenariat.",
  Trésorerie: "Consultation des dons et des achats, montants suggérés, relevés de reversement aux artistes.",
};

function FormulaireCompte({ compte, groupes, fermer, apres }: { compte: Compte | null; groupes: Groupe[]; fermer: () => void; apres: () => void }) {
  const { notifier } = useGestion();
  const [v, setV] = useState({
    username: compte?.username ?? "",
    first_name: compte?.first_name ?? "",
    last_name: compte?.last_name ?? "",
    email: compte?.email ?? "",
    is_active: compte?.is_active ?? true,
    is_superuser: compte?.is_superuser ?? false,
    groupes: compte?.groupes ?? ["Rédaction"],
    mot_de_passe: "",
  });
  const [erreurs, setErreurs] = useState<Record<string, string>>({});
  const enregistrer = async () => {
    try {
      const corps = { ...v, ...(v.mot_de_passe ? {} : { mot_de_passe: undefined }) };
      await requete(compte ? `utilisateurs/${compte.id}/` : "utilisateurs/", { methode: compte ? "PATCH" : "POST", corps });
      notifier(compte ? "Compte modifié." : "Compte créé. Activez maintenant sa double authentification.");
      apres();
      fermer();
    } catch (e) {
      setErreurs(erreursParChamp(e));
      notifier(messageErreur(e), "erreur");
    }
  };
  const texte = (cle: "username" | "first_name" | "last_name" | "email" | "mot_de_passe", libelle: string, type = "text") => (
    <div className="g-champ">
      <label htmlFor={`u-${cle}`}>{libelle}</label>
      <input id={`u-${cle}`} type={type} value={v[cle]} onChange={(e) => setV({ ...v, [cle]: e.target.value })} autoComplete={cle === "mot_de_passe" ? "new-password" : "off"} />
      {erreurs[cle] && <span className="g-erreur">{erreurs[cle]}</span>}
    </div>
  );
  return (
    <Modale titre={compte ? `Modifier le compte de ${compte.username}` : "Nouveau compte"} fermer={fermer} etroite>
      <div className="g-pile" style={{ ["--gap" as string]: "14px" }}>
        {erreurs.detail && <p className="g-message g-message--erreur">{erreurs.detail}</p>}
        {texte("username", "Identifiant de connexion")}
        <div className="g-grille" style={{ ["--min" as string]: "200px" }}>
          {texte("first_name", "Prénom")}
          {texte("last_name", "Nom")}
        </div>
        {texte("email", "E-mail", "email")}
        {texte("mot_de_passe", compte ? "Nouveau mot de passe (facultatif)" : "Mot de passe provisoire (12 caractères au moins)", "password")}
        <fieldset className="g-pile" style={{ border: "1px solid var(--g-bord)", borderRadius: 4, padding: 12 }}>
          <legend className="g-libelle">Rôles</legend>
          {groupes.map((g) => (
            <label key={g.nom} className="g-case" style={{ alignItems: "flex-start" }}>
              <input
                type="checkbox"
                checked={v.groupes.includes(g.nom)}
                onChange={(e) => setV({ ...v, groupes: e.target.checked ? [...v.groupes, g.nom] : v.groupes.filter((x) => x !== g.nom) })}
              />
              <span>
                {g.nom}
                {ROLES[g.nom] && <span className="g-aide" style={{ display: "block", fontWeight: 400 }}>{ROLES[g.nom]}</span>}
              </span>
            </label>
          ))}
          <label className="g-case" style={{ alignItems: "flex-start" }}>
            <input type="checkbox" checked={v.is_superuser} onChange={(e) => setV({ ...v, is_superuser: e.target.checked })} />
            <span>
              Administrateur principal
              <span className="g-aide" style={{ display: "block", fontWeight: 400 }}>
                Tous les droits, y compris la gestion des comptes de l'équipe.
              </span>
            </span>
          </label>
        </fieldset>
        <label className="g-case">
          <input type="checkbox" checked={v.is_active} onChange={(e) => setV({ ...v, is_active: e.target.checked })} />
          Compte actif (décocher pour bloquer l'accès sans supprimer le compte)
        </label>
        <div className="g-rangee">
          <button type="button" className="g-btn g-btn--principal" onClick={() => void enregistrer()}>
            {compte ? "Enregistrer" : "Créer le compte"}
          </button>
          <button type="button" className="g-btn g-btn--discret" onClick={fermer}>
            Annuler
          </button>
        </div>
      </div>
    </Modale>
  );
}

export default function Comptes() {
  const { notifier, session } = useGestion();
  const { donnees: comptes, recharger, erreur } = useDonnees<Compte[]>("utilisateurs/");
  const { donnees: groupes } = useDonnees<Groupe[]>("groupes/");
  const [edition, setEdition] = useState<Compte | null | "nouveau">(null);
  const [activation, setActivation] = useState<{ compte: Compte; donnees: Activation } | null>(null);

  if (erreur) return <p className="g-message g-message--erreur">{erreur}</p>;

  const activer = async (c: Compte) => {
    if (c.double_auth && !window.confirm(`Remplacer la double authentification de ${c.username} ? Son ancien téléphone et ses codes de secours ne fonctionneront plus.`)) return;
    try {
      setActivation({ compte: c, donnees: await requete<Activation>(`utilisateurs/${c.id}/double-auth/`, { methode: "POST" }) });
      void recharger();
    } catch (e) {
      notifier(messageErreur(e), "erreur");
    }
  };
  const supprimer = async (c: Compte) => {
    if (!window.confirm(`Supprimer le compte ${c.username} ? Pour suspendre l'accès sans supprimer, décochez plutôt « Compte actif ».`)) return;
    try {
      await requete(`utilisateurs/${c.id}/`, { methode: "DELETE" });
      notifier("Compte supprimé.");
      void recharger();
    } catch (e) {
      notifier(messageErreur(e), "erreur");
    }
  };

  return (
    <div className="g-pile" style={{ ["--gap" as string]: "14px" }}>
      <div className="g-entete">
        <div className="g-entete__titre">
          <h1>Comptes de l'équipe</h1>
          <span className="g-doux">Chaque personne se connecte avec son mot de passe et le code de son application d'authentification.</span>
        </div>
        <button type="button" className="g-btn g-btn--principal" onClick={() => setEdition("nouveau")}>
          + Nouveau compte
        </button>
      </div>
      <div className="g-tableau-cadre">
        <table className="g-tableau">
          <thead>
            <tr>
              <th>Identifiant</th>
              <th>Nom</th>
              <th>Rôles</th>
              <th>Double authentification</th>
              <th>Dernière connexion</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {comptes?.map((c) => (
              <tr key={c.id}>
                <td className="g-titre-ligne">
                  <button type="button" className="g-btn g-btn--discret g-btn--petit" style={{ padding: 0 }} onClick={() => setEdition(c)}>
                    {c.username}
                  </button>
                  {!c.is_active && <span className="g-pastille" style={{ marginLeft: 6 }}>Bloqué</span>}
                </td>
                <td>{[c.first_name, c.last_name].filter(Boolean).join(" ") || <span className="g-doux">…</span>}</td>
                <td>{[c.is_superuser ? "Administrateur" : null, ...c.groupes].filter(Boolean).join(", ") || <span className="g-doux">Aucun</span>}</td>
                <td>{c.double_auth ? <span className="g-pastille g-pastille--ok">Activée</span> : <span className="g-pastille g-pastille--attention">À activer</span>}</td>
                <td className="g-doux">{c.last_login ? new Date(c.last_login).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" }) : "Jamais"}</td>
                <td>
                  <div className="g-rangee" style={{ justifyContent: "flex-end" }}>
                    <button type="button" className="g-btn g-btn--petit" onClick={() => void activer(c)}>
                      {c.double_auth ? "Nouveau téléphone" : "Activer la double authentification"}
                    </button>
                    {c.id !== session.utilisateur?.id && (
                      <button type="button" className="g-btn g-btn--petit g-btn--danger" onClick={() => void supprimer(c)}>
                        Supprimer
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {edition && <FormulaireCompte compte={edition === "nouveau" ? null : edition} groupes={groupes ?? []} fermer={() => setEdition(null)} apres={() => void recharger()} />}
      {activation && (
        <Modale titre={`Double authentification de ${activation.compte.username}`} fermer={() => setActivation(null)} etroite>
          <div className="g-pile" style={{ ["--gap" as string]: "14px" }}>
            <p>
              À transmettre en main propre à la personne (jamais par e-mail). Elle scanne ce code avec une application d'authentification (Google Authenticator, Microsoft
              Authenticator, 2FAS…), puis garde les codes de secours en lieu sûr.
            </p>
            <img src={`data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(activation.donnees.qr_svg)))}`} alt="QR code à scanner" style={{ width: 220, height: 220, alignSelf: "center", background: "#fff" }} />
            <details>
              <summary className="g-petit">Lien à saisir à la main dans l'application</summary>
              <code style={{ wordBreak: "break-all", fontSize: 12 }}>{activation.donnees.lien}</code>
            </details>
            <div>
              <p className="g-libelle">Codes de secours (un seul usage chacun)</p>
              <div className="g-grille" style={{ ["--min" as string]: "110px", gap: 6, fontFamily: "monospace" }}>
                {activation.donnees.codes_secours.map((c) => (
                  <span key={c} className="g-pastille" style={{ justifyContent: "center", fontSize: 13 }}>
                    {c}
                  </span>
                ))}
              </div>
            </div>
            <p className="g-message g-message--info">Ces informations ne seront plus affichées après la fermeture de cette fenêtre.</p>
            <button type="button" className="g-btn g-btn--principal" onClick={() => setActivation(null)}>
              C'est noté
            </button>
          </div>
        </Modale>
      )}
    </div>
  );
}
