import { useState } from "react";

import { erreursParChamp, messageErreur, requete } from "~/gestion/api";
import { useGestion } from "~/gestion/contexte";

export default function MonCompte() {
  const { session, notifier } = useGestion();
  const u = session.utilisateur!;
  const [v, setV] = useState({ actuel: "", nouveau: "", confirmation: "" });
  const [erreurs, setErreurs] = useState<Record<string, string>>({});
  const changer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (v.nouveau !== v.confirmation) return setErreurs({ confirmation: "Les deux mots de passe ne correspondent pas." });
    try {
      await requete("compte/mot-de-passe/", { methode: "POST", corps: { actuel: v.actuel, nouveau: v.nouveau } });
      setV({ actuel: "", nouveau: "", confirmation: "" });
      setErreurs({});
      notifier("Mot de passe modifié.");
    } catch (err) {
      setErreurs(erreursParChamp(err));
      notifier(messageErreur(err), "erreur");
    }
  };
  return (
    <div className="g-pile" style={{ ["--gap" as string]: "16px", maxWidth: 720 }}>
      <div className="g-entete">
        <div className="g-entete__titre">
          <h1>Mon compte</h1>
        </div>
      </div>
      <section className="g-carte g-pile">
        <h2>{u.nom}</h2>
        <p className="g-doux">
          Identifiant : {u.identifiant}
          {u.email && ` · ${u.email}`}
        </p>
        <p>Rôles : {[u.administrateur ? "Administrateur principal" : null, ...u.groupes].filter(Boolean).join(", ") || "aucun"}</p>
        <p className="g-aide">Pour changer de téléphone ou récupérer des codes de secours, demandez-le à un administrateur principal.</p>
      </section>
      <form className="g-carte g-pile" onSubmit={(e) => void changer(e)}>
        <h2>Changer de mot de passe</h2>
        {(["actuel", "nouveau", "confirmation"] as const).map((cle) => (
          <div key={cle} className="g-champ">
            <label htmlFor={`mdp-${cle}`}>{{ actuel: "Mot de passe actuel", nouveau: "Nouveau mot de passe (12 caractères au moins)", confirmation: "Confirmer le nouveau mot de passe" }[cle]}</label>
            <input id={`mdp-${cle}`} type="password" value={v[cle]} onChange={(e) => setV({ ...v, [cle]: e.target.value })} autoComplete={cle === "actuel" ? "current-password" : "new-password"} required />
            {erreurs[cle] && <span className="g-erreur">{erreurs[cle]}</span>}
          </div>
        ))}
        <button type="submit" className="g-btn g-btn--principal" style={{ alignSelf: "flex-start" }}>
          Changer le mot de passe
        </button>
      </form>
    </div>
  );
}
