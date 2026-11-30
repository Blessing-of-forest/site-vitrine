// Raccourcis pour décrire les champs du registre.

import type { Lang } from "~/lib/types";

import { photo } from "./resoudre";
import type { Champ, Element, ImageContenu, LienContenu } from "./types";

type Options = Partial<Omit<Champ, "id" | "libelle" | "type" | "defaut">>;

export const texte = (id: string, libelle: string, defaut = "", o: Options = {}): Champ => ({ id, libelle, type: "texte", defaut, ...o });
export const texteLong = (id: string, libelle: string, defaut = "", o: Options = {}): Champ => ({ id, libelle, type: "texte_long", defaut, ...o });
export const markdown = (id: string, libelle: string, defaut = "", o: Options = {}): Champ => ({
  id,
  libelle,
  type: "markdown",
  defaut,
  aide: o.aide ?? "**gras**, *italique*, [lien](https://…), listes avec « - », {{mot|définition}} pour un terme expliqué au survol.",
  ...o,
});
export const image = (id: string, libelle: string, defaut: ImageContenu | null = null, o: Options = {}): Champ => ({ id, libelle, type: "image", defaut, ...o });
export const bouton = (id: string, libelle: string, defaut: LienContenu = { libelle: "", url: "" }, o: Options = {}): Champ => ({ id, libelle, type: "lien", defaut, ...o });
export const adresse = (id: string, libelle: string, defaut = "", o: Options = {}): Champ => ({ id, libelle, type: "url", defaut, traduit: false, ...o });
export const nombre = (id: string, libelle: string, defaut = 0, o: Options = {}): Champ => ({ id, libelle, type: "nombre", defaut, traduit: false, ...o });
export const couleur = (id: string, libelle: string, defaut: string, o: Options = {}): Champ => ({ id, libelle, type: "couleur", defaut, traduit: false, ...o });
export const choix = (id: string, libelle: string, options: { valeur: string; libelle: string }[], defaut: string, o: Options = {}): Champ => ({
  id,
  libelle,
  type: "choix",
  options,
  defaut,
  traduit: false,
  ...o,
});
export const liste = (id: string, libelle: string, champs: Champ[], defaut: Element[] = [], o: Options = {}): Champ => ({ id, libelle, type: "liste", champs, defaut, ...o });

/** Photo du site avec sa légende. */
export const photoSite = photo;

/** Éléments par défaut d'une liste : un identifiant stable est ajouté à chacun. */
export function elements<T extends Record<string, unknown>>(prefixe: string, valeurs: T[]): Element[] {
  return valeurs.map((v, i) => ({ _id: `${prefixe}-${i + 1}`, ...v }));
}

/** Traductions par défaut d'une liste, rangées par identifiant d'élément (même préfixe que `elements`). */
export function traductions(prefixe: string, valeurs: Record<string, unknown>[]): Record<string, Record<string, unknown>> {
  return Object.fromEntries(valeurs.map((v, i) => [`${prefixe}-${i + 1}`, v]));
}

export const enTroisLangues = (fr: unknown, en?: unknown, es?: unknown): { defaut: unknown; defauts: Partial<Record<Lang, unknown>> } => ({
  defaut: fr,
  defauts: { ...(en !== undefined ? { en } : {}), ...(es !== undefined ? { es } : {}) },
});

/** Référence unique du rapport de 2012, à reprendre partout où il est cité. */
export const RAPPORT_2012 =
  "Iboga : État des lieux & perspectives au Gabon et à l'international, Yann Guignon, Traits d'Union / Fondation Sylvia Bongo Ondimba, 2012";
