// Formulaire générique d'un modèle : création, modification, suppression, textes traduits, fichiers
// et tableaux liés (morceaux d'un album, photos d'une association…).

import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";

import { erreursParChamp, messageErreur, requete, useDonnees, type DescriptionChamp, type DescriptionModele } from "./api";
import { ChampModele, LANGUES_GESTION, slugifier, viderCacheChoix } from "./champs";
import { useGestion } from "./contexte";

// Pages publiques des contenus qui en ont une (lien « Voir sur le site »).
const PAGES_PUBLIQUES: Record<string, string> = {
  "actualites.actualite": "actualites",
  "projets.association": "projets",
  "temoignages.temoignage": "temoignages",
  "boutique.oeuvre": "boutique",
};

type Valeurs = Record<string, any>;

function cleSaisie(champ: DescriptionChamp, langue: string) {
  return champ.traduit ? `${champ.nom}_${langue}` : champ.nom;
}

type Proprietes = {
  modele: string;
  id: number | "nouveau";
  /** Champ imposé (fiche d'un élément lié : l'album d'un morceau…). */
  fixe?: { champ: string; valeur: number };
  integre?: boolean;
  apresEnregistrement?: (objet: Valeurs) => void;
  apresSuppression?: () => void;
};

export function FicheModele({ modele, id, fixe, integre, apresEnregistrement, apresSuppression }: Proprietes) {
  const { notifier } = useGestion();
  const navigate = useNavigate();
  const { donnees: description, erreur: erreurDescription } = useDonnees<DescriptionModele>(`modeles/${modele}/description/`);
  const [valeurs, setValeurs] = useState<Valeurs | null>(null);
  const [origine, setOrigine] = useState<Valeurs>({});
  const [fichiers, setFichiers] = useState<Record<string, File | null>>({});
  const [erreurs, setErreurs] = useState<Record<string, string>>({});
  const [langue, setLangue] = useState("fr");
  const [envoi, setEnvoi] = useState(false);
  const [slugManuel, setSlugManuel] = useState(id !== "nouveau");
  const [modifie, setModifie] = useState(false);

  useEffect(() => {
    if (!description) return;
    if (id === "nouveau") {
      const initial: Valeurs = {};
      for (const c of description.champs) if (c.defaut !== undefined) initial[cleSaisie(c, "fr")] = c.defaut;
      if (fixe) initial[fixe.champ] = fixe.valeur;
      setValeurs(initial);
      setOrigine({});
      return;
    }
    requete<Valeurs>(`modeles/${modele}/${id}/`)
      .then((v) => {
        setValeurs(v);
        setOrigine(v);
      })
      .catch((e) => notifier(messageErreur(e), "erreur"));
  }, [description, id, modele]);

  useEffect(() => {
    if (!modifie) return;
    const avertir = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", avertir);
    return () => window.removeEventListener("beforeunload", avertir);
  }, [modifie]);

  const champs = useMemo(() => Object.fromEntries((description?.champs ?? []).map((c) => [c.nom, c])), [description]);
  const traduit = description?.champs.some((c) => c.traduit && !c.lecture_seule) ?? false;

  if (erreurDescription) return <p className="g-message g-message--erreur">{erreurDescription}</p>;
  if (!description || !valeurs) return <p className="g-doux">Chargement…</p>;

  const changer = (champ: DescriptionChamp, valeur: any) => {
    setModifie(true);
    setValeurs((v) => {
      const suivant = { ...v!, [cleSaisie(champ, langue)]: valeur };
      // Identifiant d'adresse proposé à partir du nom (comme dans l'admin), tant qu'il n'a pas été modifié.
      if (!slugManuel) {
        for (const c of description.champs) {
          if (c.source_slug?.includes(champ.nom) && (!champ.traduit || langue === "fr")) suivant[c.nom] = slugifier(String(valeur ?? ""));
        }
      }
      return suivant;
    });
    if (champ.type === "slug") setSlugManuel(true);
  };

  const enregistrer = async () => {
    setEnvoi(true);
    setErreurs({});
    const corps: Valeurs = {};
    const envois: Record<string, File> = {};
    for (const c of description.champs) {
      if (c.lecture_seule) continue;
      if (c.type === "fichier" || c.type === "image") {
        if (fichiers[c.nom]) envois[c.nom] = fichiers[c.nom]!;
        else if (valeurs[c.nom] === null && origine[c.nom]) corps[c.nom] = null;
        continue;
      }
      const cles = c.traduit ? LANGUES_GESTION.map((l) => `${c.nom}_${l.code}`) : [c.nom];
      for (const cle of cles) if (cle in valeurs) corps[cle] = valeurs[cle] === "" && (c.type === "date" || c.type === "relation") ? null : valeurs[cle];
    }
    if (fixe) corps[fixe.champ] = fixe.valeur;
    try {
      const objet =
        id === "nouveau"
          ? await requete<Valeurs>(`modeles/${modele}/`, { methode: "POST", corps, fichiers: envois })
          : await requete<Valeurs>(`modeles/${modele}/${id}/`, { methode: "PATCH", corps, fichiers: envois });
      setValeurs(objet);
      setOrigine(objet);
      setFichiers({});
      setModifie(false);
      viderCacheChoix();
      notifier(id === "nouveau" ? `« ${objet._titre} » ajouté.` : "Modifications enregistrées.");
      if (apresEnregistrement) apresEnregistrement(objet);
      else if (id === "nouveau") navigate(`/gestion/m/${modele}/${objet.id}`, { replace: true });
    } catch (e) {
      const parChamp = erreursParChamp(e);
      setErreurs(parChamp);
      notifier(messageErreur(e), "erreur");
    } finally {
      setEnvoi(false);
    }
  };

  const supprimer = async () => {
    if (id === "nouveau" || !window.confirm(`Supprimer « ${valeurs._titre} » ? Cette action est définitive.`)) return;
    try {
      await requete(`modeles/${modele}/${id}/`, { methode: "DELETE" });
      setModifie(false);
      viderCacheChoix();
      notifier("Élément supprimé.");
      if (apresSuppression) apresSuppression();
      else navigate(`/gestion/m/${modele}`);
    } catch (e) {
      notifier(messageErreur(e), "erreur");
    }
  };

  const erreurDe = (c: DescriptionChamp) => erreurs[c.nom] ?? (c.traduit ? erreurs[`${c.nom}_${langue}`] ?? (langue !== "fr" ? undefined : undefined) : undefined);
  const erreursAutresLangues = traduit
    ? LANGUES_GESTION.filter((l) => l.code !== langue && description.champs.some((c) => c.traduit && erreurs[`${c.nom}_${l.code}`]))
    : [];
  const peutModifier = id === "nouveau" ? description.droits.ajouter : description.droits.modifier;
  const page = PAGES_PUBLIQUES[modele];

  return (
    <div className="g-pile" style={{ ["--gap" as string]: "16px" }}>
      <div className="g-barre-actions" style={integre ? { position: "static", margin: 0 } : undefined}>
        {!integre && (
          <div className="g-entete__titre">
            <span className="g-fil">
              <Link to={`/gestion/m/${modele}`}>{description.libelle_pluriel}</Link> ›
            </span>
            <h1>{id === "nouveau" ? `Ajouter : ${description.libelle.toLowerCase()}` : valeurs._titre}</h1>
          </div>
        )}
        <span style={{ flex: 1 }} />
        {traduit && (
          <div className="g-onglets" role="group" aria-label="Langue des textes">
            {LANGUES_GESTION.map((l) => (
              <button key={l.code} type="button" aria-pressed={langue === l.code} onClick={() => setLangue(l.code)} title={l.libelle}>
                {l.code.toUpperCase()}
              </button>
            ))}
          </div>
        )}
        {page && id !== "nouveau" && valeurs.slug && (
          <a className="g-btn" href={`/fr/${page}/${valeurs.slug}`} target="_blank" rel="noopener">
            Voir sur le site ↗
          </a>
        )}
        {id !== "nouveau" && description.droits.supprimer && (
          <button type="button" className="g-btn g-btn--danger" onClick={() => void supprimer()}>
            Supprimer
          </button>
        )}
        {peutModifier && (
          <button type="button" className="g-btn g-btn--principal" disabled={envoi} onClick={() => void enregistrer()}>
            {envoi ? "Enregistrement…" : id === "nouveau" ? "Ajouter" : "Enregistrer"}
          </button>
        )}
      </div>
      {erreursAutresLangues.length > 0 && (
        <p className="g-message g-message--erreur">Erreur dans la version {erreursAutresLangues.map((l) => l.libelle.toLowerCase()).join(", ")} : changez de langue pour la corriger.</p>
      )}
      {traduit && langue !== "fr" && <p className="g-message g-message--info">Textes en {LANGUES_GESTION.find((l) => l.code === langue)?.libelle.toLowerCase()} : vides, ils reprennent le texte français.</p>}
      {description.sections.map((s, i) => (
        <section key={i} className="g-carte g-pile">
          {s.titre && <h2>{s.titre}</h2>}
          {s.aide && <p className="g-aide">{s.aide}</p>}
          <div className="g-section-form">
            {s.champs
              .map((nom) => champs[nom])
              .filter((c): c is DescriptionChamp => !!c && !(fixe && c.nom === fixe.champ))
              .map((c) => (
                <ChampModele
                  key={c.nom}
                  champ={c}
                  valeur={valeurs[cleSaisie(c, langue)]}
                  changer={(v) => changer(c, v)}
                  erreur={erreurDe(c)}
                  fichierChoisi={fichiers[c.nom]}
                  choisirFichier={(f) => {
                    setModifie(true);
                    setFichiers((x) => ({ ...x, [c.nom]: f }));
                  }}
                  lectureSeule={!peutModifier}
                />
              ))}
          </div>
        </section>
      ))}
      {id !== "nouveau" && !integre && description.liens.map((l) => <SousListe key={l.modele} modele={l.modele} champ={l.champ} parent={id} titre={l.libelle} />)}
    </div>
  );
}

/** Tableau d'éléments liés à la fiche (ex. morceaux de l'album), modifiables dans une fenêtre. */
function SousListe({ modele, champ, parent, titre }: { modele: string; champ: string; parent: number; titre: string }) {
  const { donnees: description } = useDonnees<DescriptionModele>(`modeles/${modele}/description/`);
  const { donnees, recharger } = useDonnees<{ results: { id: number; titre: string; colonnes: Record<string, any> }[] }>(`modeles/${modele}/`, { [`f_${champ}`]: parent, par_page: 200 });
  const [ouvert, setOuvert] = useState<number | "nouveau" | null>(null);
  if (!description) return null;
  const colonnes = description.colonnes.filter((c) => c.nom !== champ);
  return (
    <section className="g-carte g-pile">
      <div className="g-rangee">
        <h2 style={{ marginRight: "auto" }}>{titre}</h2>
        {description.droits.ajouter && (
          <button type="button" className="g-btn g-btn--petit" onClick={() => setOuvert("nouveau")}>
            + Ajouter
          </button>
        )}
      </div>
      {donnees && donnees.results.length === 0 && <p className="g-doux">Aucun élément.</p>}
      {donnees && donnees.results.length > 0 && (
        <div className="g-tableau-cadre">
          <table className="g-tableau">
            <thead>
              <tr>
                {colonnes.map((c) => (
                  <th key={c.nom}>{c.libelle}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {donnees.results.map((ligne) => (
                <tr key={ligne.id}>
                  {colonnes.map((c, i) => (
                    <td key={c.nom}>
                      {i === 0 ? (
                        <button type="button" className="g-btn g-btn--discret g-btn--petit" style={{ padding: 0 }} onClick={() => setOuvert(ligne.id)}>
                          {String(ligne.colonnes[c.nom] ?? ligne.titre) || ligne.titre}
                        </button>
                      ) : typeof ligne.colonnes[c.nom] === "boolean" ? (
                        <span className={ligne.colonnes[c.nom] ? "g-oui" : "g-non"}>{ligne.colonnes[c.nom] ? "✓" : "✕"}</span>
                      ) : (
                        String(ligne.colonnes[c.nom] ?? "")
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {ouvert !== null && (
        <Modale titre={ouvert === "nouveau" ? `Ajouter : ${description.libelle.toLowerCase()}` : description.libelle} fermer={() => setOuvert(null)}>
          <FicheModele
            modele={modele}
            id={ouvert}
            fixe={{ champ, valeur: parent }}
            integre
            apresEnregistrement={() => {
              setOuvert(null);
              void recharger();
            }}
            apresSuppression={() => {
              setOuvert(null);
              void recharger();
            }}
          />
        </Modale>
      )}
    </section>
  );
}

export function Modale({ titre, fermer, children, etroite }: { titre: string; fermer: () => void; children: React.ReactNode; etroite?: boolean }) {
  useEffect(() => {
    const echap = (e: KeyboardEvent) => e.key === "Escape" && fermer();
    document.addEventListener("keydown", echap);
    return () => document.removeEventListener("keydown", echap);
  }, [fermer]);
  return (
    <div className="g-modale" role="dialog" aria-modal="true" aria-label={titre} onMouseDown={(e) => e.target === e.currentTarget && fermer()}>
      <div className={`g-modale__corps ${etroite ? "g-modale__corps--etroit" : ""}`}>
        <div className="g-modale__entete">
          <h2>{titre}</h2>
          <button type="button" className="g-icone-btn" aria-label="Fermer" onClick={fermer}>
            ✕
          </button>
        </div>
        <div className="g-modale__contenu">{children}</div>
      </div>
    </div>
  );
}
