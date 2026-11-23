// Appels à l'API de gestion depuis le navigateur. Le site et l'API sont servis sous la même adresse
// (Nginx en production, proxy de Vite en développement) : le cookie de session suit chaque requête.

import { useCallback, useEffect, useState } from "react";

export class ErreurApi extends Error {
  constructor(
    public statut: number,
    public corps: any,
  ) {
    super(typeof corps?.detail === "string" ? corps.detail : `Erreur ${statut}`);
  }
}

function jetonCsrf(): string {
  return document.cookie.match(/(?:^|;\s*)csrftoken=([^;]+)/)?.[1] ?? "";
}

type Options = { methode?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"; corps?: unknown; fichiers?: Record<string, File>; requete?: Record<string, string | number | undefined | null> };

/** Requête vers /api/gestion/… ; renvoie le JSON (ou un Blob pour un fichier à télécharger). */
export async function requete<T = any>(chemin: string, { methode = "GET", corps, fichiers, requete: parametres }: Options = {}): Promise<T> {
  const url = new URL(`/api/gestion/${chemin.replace(/^\//, "")}`, window.location.origin);
  for (const [cle, valeur] of Object.entries(parametres ?? {})) {
    if (valeur !== undefined && valeur !== null && valeur !== "") url.searchParams.set(cle, String(valeur));
  }
  const entetes: Record<string, string> = { Accept: "application/json", "X-CSRFToken": jetonCsrf() };
  let body: BodyInit | undefined;
  if (fichiers && Object.keys(fichiers).length > 0) {
    const formulaire = new FormData();
    formulaire.append("_donnees", JSON.stringify(corps ?? {}));
    for (const [nom, fichier] of Object.entries(fichiers)) formulaire.append(nom, fichier);
    body = formulaire;
  } else if (corps !== undefined) {
    entetes["Content-Type"] = "application/json";
    body = JSON.stringify(corps);
  }
  const reponse = await fetch(url, { method: methode, headers: entetes, body, credentials: "same-origin" });
  const type = reponse.headers.get("content-type") ?? "";
  if (reponse.ok && !type.includes("json") && reponse.status !== 204) {
    return (await reponse.blob()) as T;
  }
  const texte = await reponse.text();
  const donnees = texte ? (type.includes("json") ? JSON.parse(texte) : { detail: texte.slice(0, 300) }) : null;
  if (!reponse.ok) throw new ErreurApi(reponse.status, donnees);
  return donnees as T;
}

/** Envoi direct de FormData (médiathèque : plusieurs fichiers, champs simples). */
export async function envoyerFormulaire<T = any>(chemin: string, formulaire: FormData, methode: "POST" | "PATCH" = "POST"): Promise<T> {
  const reponse = await fetch(`/api/gestion/${chemin}`, {
    method: methode,
    headers: { Accept: "application/json", "X-CSRFToken": jetonCsrf() },
    body: formulaire,
    credentials: "same-origin",
  });
  const donnees = await reponse.json().catch(() => null);
  if (!reponse.ok) throw new ErreurApi(reponse.status, donnees);
  return donnees as T;
}

/** Message lisible d'une erreur de l'API (premier message de chaque champ). */
export function messageErreur(erreur: unknown): string {
  if (erreur instanceof ErreurApi) {
    if (erreur.statut === 403 && !erreur.corps?.detail) return "Vous n'avez pas les droits pour cette action.";
    const corps = erreur.corps;
    if (corps && typeof corps === "object") {
      if (typeof corps.detail === "string") return corps.detail;
      const premier = Object.entries(corps)[0];
      if (premier) return `${premier[0]} : ${Array.isArray(premier[1]) ? premier[1][0] : String(premier[1])}`;
    }
    return erreur.message;
  }
  return "Connexion au serveur impossible. Vérifiez votre connexion et réessayez.";
}

/** Erreurs par champ ({champ: message}) d'une réponse 400 de l'API. */
export function erreursParChamp(erreur: unknown): Record<string, string> {
  if (!(erreur instanceof ErreurApi) || !erreur.corps || typeof erreur.corps !== "object") return {};
  return Object.fromEntries(Object.entries(erreur.corps).map(([k, v]) => [k, Array.isArray(v) ? String(v[0]) : String(v)]));
}

/** Données d'une adresse de l'API, rechargeables. */
export function useDonnees<T>(chemin: string | null, parametres?: Record<string, string | number | undefined | null>) {
  const [donnees, setDonnees] = useState<T | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [chargement, setChargement] = useState(true);
  const cle = JSON.stringify(parametres ?? {});
  const charger = useCallback(async () => {
    if (!chemin) return;
    setChargement(true);
    try {
      setDonnees(await requete<T>(chemin, { requete: JSON.parse(cle) }));
      setErreur(null);
    } catch (e) {
      setErreur(messageErreur(e));
    } finally {
      setChargement(false);
    }
  }, [chemin, cle]);
  useEffect(() => {
    void charger();
  }, [charger]);
  return { donnees, erreur, chargement, recharger: charger, setDonnees };
}

/** Télécharge un fichier reçu de l'API (export CSV d'une action groupée). */
export function telecharger(blob: Blob, nom: string) {
  const url = URL.createObjectURL(blob);
  const lien = document.createElement("a");
  lien.href = url;
  lien.download = nom;
  lien.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export type Session = {
  connecte: boolean;
  double_auth: boolean;
  utilisateur?: {
    id: number;
    identifiant: string;
    nom: string;
    email: string;
    administrateur: boolean;
    groupes: string[];
    permissions: string[];
  };
};

export type Rubrique = { titre: string; id: string; modeles: { cle: string; libelle: string }[] };

export type DescriptionChamp = {
  nom: string;
  libelle: string;
  type: string;
  aide: string;
  requis: boolean;
  lecture_seule: boolean;
  traduit: boolean;
  choix?: { valeur: string | number; libelle: string }[];
  longueur_max?: number;
  relation?: string;
  decimales?: number;
  source_slug?: string[];
  defaut?: unknown;
};

export type DescriptionModele = {
  cle: string;
  libelle: string;
  libelle_pluriel: string;
  champs: DescriptionChamp[];
  sections: { titre: string; champs: string[]; aide: string }[];
  colonnes: { nom: string; libelle: string; type: string }[];
  recherche: boolean;
  filtres: { nom: string; libelle: string; choix?: { valeur: string; libelle: string }[]; relation?: string; special?: boolean }[];
  liens: { modele: string; champ: string; libelle: string }[];
  actions: { nom: string; libelle: string }[];
  langues: string[];
  droits: { voir: boolean; ajouter: boolean; modifier: boolean; supprimer: boolean };
};

export type Media = {
  id: number;
  url: string | null;
  variantes: Record<string, string> | null;
  titre: string;
  texte_alternatif: string;
  legende: string;
  credit: string;
  type: "image" | "document";
  largeur: number | null;
  hauteur: number | null;
  taille: number;
  cree_le: string;
  ajoute_par: string;
};
