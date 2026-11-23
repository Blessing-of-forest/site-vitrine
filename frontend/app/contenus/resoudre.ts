// Fusion des modifications de l'équipe avec les valeurs par défaut du registre, pour une langue.
// Ordre de repli d'un texte : la langue demandée, son texte par défaut, puis le français.

import type { Lang } from "~/lib/types";

import type { Champ, DocContenu, Element, ImageContenu, PageRegistre, Section } from "./types";

export const TYPES_TRADUITS = new Set(["texte", "texte_long", "markdown", "lien", "liste", "image"]);

export function estTraduit(champ: Champ): boolean {
  if (champ.traduit !== undefined) return champ.traduit;
  return TYPES_TRADUITS.has(champ.type) && champ.type !== "image";
}

function vide(valeur: unknown): boolean {
  return valeur === undefined || valeur === null || (typeof valeur === "string" && valeur.trim() === "");
}

function defautPour(champ: Champ, lang: Lang): unknown {
  if (lang !== "fr" && champ.defauts?.[lang] !== undefined) return champ.defauts[lang];
  return champ.defaut;
}

/** Éléments d'une liste : structure en français, sous-champs traduits superposés par identifiant. */
function resoudreListe(champ: Champ, valeurs: Partial<Record<Lang, Record<string, unknown>>>, lang: Lang): Element[] {
  const enregistres = valeurs.fr?.[champ.id];
  const base = (Array.isArray(enregistres) ? enregistres : (champ.defaut as Element[] | undefined) ?? []) as Element[];
  const defautsLangue = (champ.defauts?.[lang] as Record<string, Record<string, unknown>> | undefined) ?? {};
  const traductions = (lang !== "fr" ? (valeurs[lang]?.[champ.id] as Record<string, Record<string, unknown>> | undefined) : undefined) ?? {};
  const sousChamps = champ.champs ?? [];
  return base.map((element) => {
    const resultat: Element = { ...element };
    for (const sous of sousChamps) {
      if (lang === "fr" || !estTraduit(sous)) continue;
      const traduit = traductions[element._id]?.[sous.id];
      const parDefaut = defautsLangue[element._id]?.[sous.id];
      if (!vide(traduit)) resultat[sous.id] = traduit;
      else if (!vide(parDefaut)) resultat[sous.id] = parDefaut;
    }
    return resultat;
  });
}

export function valeurChamp(champ: Champ, valeurs: Partial<Record<Lang, Record<string, unknown>>>, lang: Lang): unknown {
  if (champ.type === "liste") return resoudreListe(champ, valeurs, lang);
  if (!estTraduit(champ)) {
    const v = valeurs.fr?.[champ.id];
    return vide(v) ? champ.defaut : v;
  }
  const propre = valeurs[lang]?.[champ.id];
  if (!vide(propre)) return propre;
  const parDefaut = defautPour(champ, lang);
  if (lang !== "fr" && !vide(parDefaut) && champ.defauts?.[lang] !== undefined) return parDefaut;
  const francais = valeurs.fr?.[champ.id];
  return vide(francais) ? champ.defaut : francais;
}

export type SectionResolue = Record<string, any>;

export type PageResolue = {
  /** Sections visibles, dans l'ordre choisi par l'équipe. */
  ordre: string[];
  /** Valeurs de chaque section (y compris masquée). */
  s: Record<string, SectionResolue>;
  visible: (id: string) => boolean;
};

export function resoudrePage(page: PageRegistre, doc: DocContenu | null | undefined, lang: Lang): PageResolue {
  const enregistre = doc?.sections ?? {};
  const s: Record<string, SectionResolue> = {};
  for (const section of page.sections) {
    const valeurs = enregistre[section.id]?.valeurs ?? {};
    s[section.id] = Object.fromEntries(section.champs.map((c) => [c.id, valeurChamp(c, valeurs, lang)]));
  }
  const masquees = new Set(page.sections.filter((x) => !x.fixe && enregistre[x.id]?.masque).map((x) => x.id));
  const ordre = ordreSections(page, doc).filter((id) => !masquees.has(id));
  return { ordre, s, visible: (id) => !masquees.has(id) };
}

/** Ordre des sections : celui enregistré, les sections fixes restant à leur place d'origine. */
export function ordreSections(page: PageRegistre, doc: DocContenu | null | undefined): string[] {
  const ids = page.sections.map((x) => x.id);
  const choisi = (doc?.ordre ?? []).filter((id) => ids.includes(id));
  const mobiles = [...choisi, ...ids.filter((id) => !choisi.includes(id))].filter((id) => !page.sections.find((x) => x.id === id)?.fixe);
  const resultat: string[] = [];
  let i = 0;
  for (const section of page.sections) {
    if (section.fixe) resultat.push(section.id);
    else resultat.push(mobiles[i++]);
  }
  return resultat;
}

export function trouverSection(page: PageRegistre, id: string): Section | undefined {
  return page.sections.find((x) => x.id === id);
}

/** Photo du site (/photos/<nom>-960.webp…) décrite comme une image de la médiathèque. */
export function photo(nom: string, alt = "", legende = "", largeurs: [number, number] = [960, 1600]): ImageContenu {
  return {
    url: `/photos/${nom}-${largeurs[1]}.webp`,
    variantes: { [String(largeurs[0])]: `/photos/${nom}-${largeurs[0]}.webp`, [String(largeurs[1])]: `/photos/${nom}-${largeurs[1]}.webp` },
    alt,
    legende,
  };
}

/** srcset d'une image de contenu (photo du site ou de la médiathèque). */
export function srcset(image: ImageContenu | null | undefined): string | undefined {
  if (!image?.variantes) return undefined;
  return Object.entries(image.variantes)
    .map(([largeur, url]) => `${url} ${largeur}w`)
    .join(", ");
}

/** Adresse sûre pour un lien saisi par l'équipe : web, courriel, téléphone ou chemin du site. */
export function adresseSure(url: unknown): string {
  if (typeof url !== "string") return "#";
  const propre = url.trim();
  if (/^(https?:\/\/|mailto:|tel:|\/|#)/i.test(propre)) return propre;
  return "#";
}
