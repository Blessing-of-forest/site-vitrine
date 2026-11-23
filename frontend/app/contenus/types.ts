// Contenus personnalisables du site : structure décrite ici (registre), modifications enregistrées
// par l'équipe dans l'API (document JSON par page), fusionnées au rendu avec les valeurs par défaut.

import type { Lang } from "~/lib/types";

export type TypeChamp =
  | "texte" // une ligne
  | "texte_long" // plusieurs paragraphes (ligne vide entre deux)
  | "markdown" // gras, italique, liens, listes, intertitres
  | "image" // photo de la médiathèque ou du site, avec texte alternatif et légende
  | "lien" // libellé et adresse d'un bouton
  | "url"
  | "booleen"
  | "nombre"
  | "couleur"
  | "police"
  | "choix"
  | "liste"; // éléments répétés (scènes, partenaires, questions…), chacun avec ses champs

export type ImageContenu = {
  url: string;
  /** Versions WebP allégées : {"480": url, "1200": url} (médiathèque) ou {"960", "1600"} (photos du site). */
  variantes?: Record<string, string> | null;
  alt?: string;
  legende?: string;
  credit?: string;
};

export type LienContenu = { libelle: string; url: string };

/** Élément d'une liste : identifiant stable pour garder les traductions alignées même après déplacement. */
export type Element = { _id: string } & Record<string, unknown>;

export type Champ = {
  id: string;
  libelle: string;
  type: TypeChamp;
  aide?: string;
  /** Valeur par défaut, en français (ou pour toutes les langues si le champ n'est pas traduit). */
  defaut?: unknown;
  /** Valeurs par défaut des autres langues, quand elles existent déjà sur le site. */
  defauts?: Partial<Record<Lang, unknown>>;
  /** Traduit par langue ; par défaut oui pour les textes et liens, non pour le reste. */
  traduit?: boolean;
  /** Champs de chaque élément d'une liste. */
  champs?: Champ[];
  /** Choix proposés (type « choix »). */
  options?: { valeur: string; libelle: string }[];
  /** Nombre d'éléments maximal d'une liste, longueur conseillée d'un texte. */
  max?: number;
};

export type Section = {
  id: string;
  libelle: string;
  aide?: string;
  champs: Champ[];
  /** Section toujours affichée à sa place (bandeau d'en-tête, données de l'API…). */
  fixe?: boolean;
};

export type PageRegistre = {
  cle: string;
  libelle: string;
  /** Adresse publique (sans langue) pour l'aperçu ; vide pour l'apparence. */
  chemin: string;
  groupe: "pages" | "apparence";
  aide?: string;
  sections: Section[];
};

/** Modifications enregistrées pour une page (format stocké dans l'API). */
export type DocContenu = {
  ordre?: string[];
  sections?: Record<
    string,
    {
      masque?: boolean;
      /** Valeurs par langue ; les champs non traduits et la structure des listes sont dans « fr ». */
      valeurs?: Partial<Record<Lang, Record<string, unknown>>>;
    }
  >;
};
