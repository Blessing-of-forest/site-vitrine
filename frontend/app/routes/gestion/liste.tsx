import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router";

import { messageErreur, requete, telecharger, useDonnees, type DescriptionModele } from "~/gestion/api";
import { useChoix } from "~/gestion/champs";
import { useGestion } from "~/gestion/contexte";

type Ligne = { id: number; titre: string; colonnes: Record<string, string | boolean> };
type PageLignes = { count: number; next: string | null; previous: string | null; results: Ligne[] };

function FiltreRelation({ nom, libelle, modele, valeur, changer }: { nom: string; libelle: string; modele: string; valeur: string; changer: (v: string) => void }) {
  const choix = useChoix(modele);
  return (
    <div className="g-champ">
      <label htmlFor={`f-${nom}`}>{libelle}</label>
      <select id={`f-${nom}`} value={valeur} onChange={(e) => changer(e.target.value)}>
        <option value="">Tous</option>
        {choix.map((c) => (
          <option key={c.id} value={c.id}>
            {c.libelle}
          </option>
        ))}
      </select>
    </div>
  );
}

export default function ListeGestion() {
  const { modele = "" } = useParams();
  const { notifier } = useGestion();
  const [params, setParams] = useSearchParams();
  const { donnees: description, erreur } = useDonnees<DescriptionModele>(`modeles/${modele}/description/`);
  const parametres = Object.fromEntries([...params.entries()]);
  const { donnees: page, chargement, recharger } = useDonnees<PageLignes>(description ? `modeles/${modele}/` : null, parametres);
  const [coches, setCoches] = useState<number[]>([]);
  const [action, setAction] = useState("");
  const [recherche, setRecherche] = useState(params.get("recherche") ?? "");

  useEffect(() => {
    setCoches([]);
    setRecherche(params.get("recherche") ?? "");
  }, [modele]);

  if (erreur) return <p className="g-message g-message--erreur">{erreur}</p>;
  if (!description) return <p className="g-doux">Chargement…</p>;

  const changerParam = (cle: string, valeur: string) => {
    const suivant = new URLSearchParams(params);
    if (valeur) suivant.set(cle, valeur);
    else suivant.delete(cle);
    if (cle !== "page") suivant.delete("page");
    setParams(suivant, { replace: true });
  };
  const tri = params.get("tri") ?? "";
  const numero = Number(params.get("page") ?? 1);
  const pages = page ? Math.max(1, Math.ceil(page.count / 25)) : 1;

  const executer = async () => {
    if (!action || coches.length === 0) return;
    if (action === "_supprimer") {
      if (!window.confirm(`Supprimer ${coches.length} élément(s) ? Cette action est définitive.`)) return;
    }
    try {
      const reponse = await requete<{ messages: string[] } | Blob>(action === "_supprimer" ? `modeles/${modele}/supprimer/` : `modeles/${modele}/actions/${action}/`, {
        methode: "POST",
        corps: { ids: coches },
      });
      if (reponse instanceof Blob) {
        telecharger(reponse, `${modele.split(".")[1]}-${new Date().toISOString().slice(0, 10)}.csv`);
        notifier("Fichier téléchargé.");
      } else {
        notifier(reponse.messages.join(" "));
      }
      setCoches([]);
      setAction("");
      void recharger();
    } catch (e) {
      notifier(messageErreur(e), "erreur");
    }
  };

  const toutCoche = !!page && page.results.length > 0 && page.results.every((l) => coches.includes(l.id));

  return (
    <div className="g-pile" style={{ ["--gap" as string]: "14px" }}>
      <div className="g-entete">
        <div className="g-entete__titre">
          <h1>{description.libelle_pluriel}</h1>
          {page && <span className="g-doux">{page.count} élément(s)</span>}
        </div>
        {description.droits.ajouter && (
          <Link className="g-btn g-btn--principal" to={`/gestion/m/${modele}/nouveau`}>
            + Ajouter
          </Link>
        )}
      </div>

      <div className="g-filtres">
        {description.recherche && (
          <form
            className="g-champ"
            style={{ minWidth: 240, flex: "1 1 240px" }}
            onSubmit={(e) => {
              e.preventDefault();
              changerParam("recherche", recherche.trim());
            }}
          >
            <label htmlFor="recherche">Rechercher</label>
            <input id="recherche" type="search" value={recherche} onChange={(e) => setRecherche(e.target.value)} placeholder="Nom, titre, e-mail…" />
          </form>
        )}
        {description.filtres.map((f) =>
          f.relation ? (
            <FiltreRelation key={f.nom} nom={f.nom} libelle={f.libelle} modele={f.relation} valeur={params.get(`f_${f.nom}`) ?? ""} changer={(v) => changerParam(`f_${f.nom}`, v)} />
          ) : (
            <div key={f.nom} className="g-champ">
              <label htmlFor={`f-${f.nom}`}>{f.libelle}</label>
              <select id={`f-${f.nom}`} value={params.get(`f_${f.nom}`) ?? ""} onChange={(e) => changerParam(`f_${f.nom}`, e.target.value)}>
                <option value="">Tous</option>
                {f.choix?.map((c) => (
                  <option key={c.valeur} value={c.valeur}>
                    {c.libelle}
                  </option>
                ))}
              </select>
            </div>
          ),
        )}
        {[...params.keys()].some((k) => k.startsWith("f_") || k === "recherche") && (
          <button type="button" className="g-btn g-btn--discret" onClick={() => setParams({}, { replace: true })}>
            Effacer les filtres
          </button>
        )}
      </div>

      {(description.actions.length > 0 || description.droits.supprimer) && (
        <div className="g-rangee">
          <select value={action} onChange={(e) => setAction(e.target.value)} aria-label="Action groupée" style={{ width: "auto", minWidth: 220 }}>
            <option value="">Actions groupées…</option>
            {description.actions.map((a) => (
              <option key={a.nom} value={a.nom}>
                {a.libelle}
              </option>
            ))}
            {description.droits.supprimer && <option value="_supprimer">Supprimer la sélection</option>}
          </select>
          <button type="button" className="g-btn" disabled={!action || coches.length === 0} onClick={() => void executer()}>
            Appliquer ({coches.length})
          </button>
        </div>
      )}

      <div className="g-tableau-cadre">
        <table className="g-tableau">
          <thead>
            <tr>
              <th style={{ width: 32 }}>
                <input
                  type="checkbox"
                  aria-label="Tout sélectionner"
                  checked={toutCoche}
                  onChange={(e) => setCoches(e.target.checked ? (page?.results ?? []).map((l) => l.id) : [])}
                />
              </th>
              {description.colonnes.map((c) => {
                const triable = c.type !== "calcule" && c.nom !== "__str__";
                return (
                  <th key={c.nom} aria-sort={tri === c.nom ? "ascending" : tri === `-${c.nom}` ? "descending" : undefined}>
                    {triable ? (
                      <button type="button" onClick={() => changerParam("tri", tri === c.nom ? `-${c.nom}` : c.nom)}>
                        {c.libelle} {tri === c.nom ? "↑" : tri === `-${c.nom}` ? "↓" : ""}
                      </button>
                    ) : (
                      c.libelle
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {chargement && !page && (
              <tr>
                <td colSpan={description.colonnes.length + 1} className="g-doux">
                  Chargement…
                </td>
              </tr>
            )}
            {page?.results.length === 0 && (
              <tr>
                <td colSpan={description.colonnes.length + 1} className="g-doux">
                  Aucun élément.
                </td>
              </tr>
            )}
            {page?.results.map((ligne) => (
              <tr key={ligne.id}>
                <td>
                  <input
                    type="checkbox"
                    aria-label={`Sélectionner ${ligne.titre}`}
                    checked={coches.includes(ligne.id)}
                    onChange={(e) => setCoches((c) => (e.target.checked ? [...c, ligne.id] : c.filter((x) => x !== ligne.id)))}
                  />
                </td>
                {description.colonnes.map((c, i) => {
                  const v = c.nom === "__str__" ? ligne.titre : ligne.colonnes[c.nom];
                  const contenu = typeof v === "boolean" ? <span className={v ? "g-oui" : "g-non"}>{v ? "✓" : "✕"}</span> : String(v ?? "") || (i === 0 ? ligne.titre : "");
                  return (
                    <td key={c.nom} className={i === 0 ? "g-titre-ligne" : undefined}>
                      {i === 0 ? <Link to={`/gestion/m/${modele}/${ligne.id}`}>{contenu || "(sans titre)"}</Link> : contenu}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <div className="g-pagination">
          <button type="button" className="g-btn g-btn--petit" disabled={numero <= 1} onClick={() => changerParam("page", String(numero - 1))}>
            ← Précédente
          </button>
          <span className="g-doux">
            Page {numero} sur {pages}
          </span>
          <button type="button" className="g-btn g-btn--petit" disabled={numero >= pages} onClick={() => changerParam("page", String(numero + 1))}>
            Suivante →
          </button>
        </div>
      )}
    </div>
  );
}
