// Champs de formulaire des modèles (actualités, associations, œuvres…), décrits par l'API de gestion.

import { useEffect, useState } from "react";

import { requete, type DescriptionChamp } from "./api";

export const LANGUES_GESTION = [
  { code: "fr", libelle: "Français" },
  { code: "en", libelle: "English" },
  { code: "es", libelle: "Español" },
];

/** Choix proposés pour un champ lié (mis en cache le temps de la session). */
const cacheChoix = new Map<string, Promise<{ id: number; libelle: string }[]>>();
export function useChoix(modele: string | undefined) {
  const [choix, setChoix] = useState<{ id: number; libelle: string }[]>([]);
  useEffect(() => {
    if (!modele) return;
    if (!cacheChoix.has(modele)) cacheChoix.set(modele, requete(`modeles/${modele}/choix/`).catch(() => []));
    let actif = true;
    void cacheChoix.get(modele)!.then((c) => actif && setChoix(c));
    return () => {
      actif = false;
    };
  }, [modele]);
  return choix;
}
export const viderCacheChoix = () => cacheChoix.clear();

export function slugifier(texte: string): string {
  return texte
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "-")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export type Fichier = { nom: string; url: string | null; apercu?: string } | null;

type ProprietesChamp = {
  champ: DescriptionChamp;
  valeur: any;
  changer: (valeur: any) => void;
  erreur?: string;
  /** Fichier choisi, pas encore envoyé. */
  fichierChoisi?: File | null;
  choisirFichier?: (f: File | null) => void;
  lectureSeule?: boolean;
};

function versDateHeureLocale(valeur: string | null): string {
  if (!valeur) return "";
  const d = new Date(valeur);
  if (Number.isNaN(d.getTime())) return "";
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function ChampModele({ champ, valeur, changer, erreur, fichierChoisi, choisirFichier, lectureSeule }: ProprietesChamp) {
  const id = `champ-${champ.nom}`;
  const seul = lectureSeule || champ.lecture_seule;
  const choixRelation = useChoix(champ.type === "relation" || champ.type === "relations" ? champ.relation : undefined);
  let saisie: React.ReactNode;
  switch (champ.type) {
    case "booleen":
      return (
        <div className="g-champ">
          <label className="g-case">
            <input type="checkbox" id={id} checked={!!valeur} disabled={seul} onChange={(e) => changer(e.target.checked)} />
            {champ.libelle}
          </label>
          {champ.aide && <span className="g-aide">{champ.aide}</span>}
          {erreur && <span className="g-erreur">{erreur}</span>}
        </div>
      );
    case "texte_long":
      saisie = <textarea id={id} value={valeur ?? ""} readOnly={seul} rows={champ.nom.includes("contenu") || champ.nom.includes("presentation") ? 12 : 5} onChange={(e) => changer(e.target.value)} />;
      break;
    case "entier":
    case "decimal":
      saisie = (
        <input
          id={id}
          type="number"
          step={champ.type === "decimal" ? (champ.decimales ? 1 / 10 ** champ.decimales : "any") : 1}
          value={valeur ?? ""}
          readOnly={seul}
          onChange={(e) => changer(e.target.value === "" ? null : e.target.value)}
        />
      );
      break;
    case "date":
      saisie = <input id={id} type="date" value={valeur ?? ""} readOnly={seul} onChange={(e) => changer(e.target.value || null)} />;
      break;
    case "date_heure":
      saisie = (
        <input id={id} type="datetime-local" value={versDateHeureLocale(valeur)} readOnly={seul} onChange={(e) => changer(e.target.value ? new Date(e.target.value).toISOString() : null)} />
      );
      break;
    case "relation":
      saisie = (
        <select id={id} value={valeur ?? ""} disabled={seul} onChange={(e) => changer(e.target.value === "" ? null : Number(e.target.value))}>
          <option value="">{champ.requis ? "Choisir…" : "Aucun"}</option>
          {choixRelation.map((c) => (
            <option key={c.id} value={c.id}>
              {c.libelle}
            </option>
          ))}
        </select>
      );
      break;
    case "relations": {
      const choisis: number[] = Array.isArray(valeur) ? valeur : [];
      saisie = (
        <div className="g-pile" style={{ ["--gap" as string]: "4px", maxHeight: 220, overflowY: "auto", border: "1px solid #b8bfb4", borderRadius: 4, padding: 8, background: "#fff" }}>
          {choixRelation.length === 0 && <span className="g-aide">Aucun élément.</span>}
          {choixRelation.map((c) => (
            <label key={c.id} className="g-case" style={{ fontWeight: 400 }}>
              <input
                type="checkbox"
                disabled={seul}
                checked={choisis.includes(c.id)}
                onChange={(e) => changer(e.target.checked ? [...choisis, c.id] : choisis.filter((x) => x !== c.id))}
              />
              {c.libelle}
            </label>
          ))}
        </div>
      );
      break;
    }
    case "fichier":
    case "image": {
      const actuel = valeur as Fichier;
      const apercu = fichierChoisi && champ.type === "image" ? URL.createObjectURL(fichierChoisi) : actuel?.apercu || (champ.type === "image" ? actuel?.url : null);
      saisie = (
        <div className="g-image">
          {champ.type === "image" && <div className="g-image__apercu" style={apercu ? { backgroundImage: `url("${apercu}")` } : undefined} />}
          <div className="g-pile" style={{ ["--gap" as string]: "6px", minWidth: 0 }}>
            {fichierChoisi ? (
              <span className="g-petit">Nouveau fichier : {fichierChoisi.name} (envoyé à l'enregistrement)</span>
            ) : actuel?.url ? (
              <a href={actuel.url} target="_blank" rel="noopener" className="g-petit" style={{ wordBreak: "break-all" }}>
                {actuel.nom}
              </a>
            ) : actuel ? (
              <span className="g-petit">{actuel.nom} (fichier privé)</span>
            ) : (
              <span className="g-petit g-doux">Aucun fichier</span>
            )}
            {!seul && (
              <div className="g-rangee">
                <label className="g-btn g-btn--petit">
                  {actuel || fichierChoisi ? "Remplacer" : "Choisir un fichier"}
                  <input type="file" hidden accept={champ.type === "image" ? "image/jpeg,image/png,image/webp" : undefined} onChange={(e) => choisirFichier?.(e.target.files?.[0] ?? null)} />
                </label>
                {(actuel || fichierChoisi) && !champ.requis && (
                  <button
                    type="button"
                    className="g-btn g-btn--petit g-btn--danger"
                    onClick={() => {
                      choisirFichier?.(null);
                      changer(null);
                    }}
                  >
                    Retirer
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      );
      break;
    }
    case "json":
      saisie = <textarea id={id} value={typeof valeur === "string" ? valeur : JSON.stringify(valeur ?? null, null, 2)} readOnly rows={4} />;
      break;
    default:
      if (champ.choix) {
        saisie = (
          <select id={id} value={valeur ?? ""} disabled={seul} onChange={(e) => changer(e.target.value)}>
            {!champ.requis && <option value="">Aucun</option>}
            {champ.choix.map((c) => (
              <option key={String(c.valeur)} value={String(c.valeur)}>
                {c.libelle}
              </option>
            ))}
          </select>
        );
      } else {
        saisie = (
          <input
            id={id}
            type={champ.type === "email" ? "email" : champ.type === "url" ? "url" : "text"}
            value={valeur ?? ""}
            readOnly={seul}
            maxLength={champ.longueur_max}
            onChange={(e) => changer(e.target.value)}
          />
        );
      }
  }
  return (
    <div className={`g-champ ${champ.type === "texte_long" || champ.type === "relations" ? "g-large" : ""}`}>
      <label htmlFor={id}>
        {champ.libelle}
        {champ.requis && !seul && <span className="g-requis"> *</span>}
      </label>
      {saisie}
      {champ.aide && <span className="g-aide">{champ.aide}</span>}
      {erreur && <span className="g-erreur">{erreur}</span>}
    </div>
  );
}
