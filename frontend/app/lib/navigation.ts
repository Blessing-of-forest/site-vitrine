// Arborescence du site (prototype : NAV, SEC, SUBS).

import type { Textes } from "./i18n";
import type { Lang } from "./types";

type Section = keyof Textes["nav"];
type SousPage = keyof Textes["sous"];

export const SECTIONS: { id: Section; chemin: string }[] = [
  { id: "bienvenue", chemin: "" },
  { id: "iboga", chemin: "iboga" },
  { id: "plaidoyer", chemin: "plaidoyer" },
  { id: "projets", chemin: "projets" },
  { id: "actualites", chemin: "actualites" },
  { id: "boutique", chemin: "boutique" },
  { id: "apropos", chemin: "a-propos" },
];

/** « langues » : entrée absente du menu dans les autres langues (page pas encore traduite). */
export const SOUS_PAGES: Partial<Record<Section, { id: SousPage; chemin: string; langues?: Lang[] }[]>> = {
  iboga: [
    { id: "iboga", chemin: "iboga" },
    { id: "foret", chemin: "iboga/foret" },
    { id: "peuples", chemin: "iboga/peuples" },
    { id: "ibogaine", chemin: "iboga/ibogaine" },
    { id: "commerce", chemin: "iboga/commerce" },
    { id: "protection", chemin: "iboga/protection" },
    { id: "rites", chemin: "iboga/rites" },
  ],
  plaidoyer: [
    { id: "plaidoyer", chemin: "plaidoyer" },
    { id: "vision", chemin: "plaidoyer/vision" },
    { id: "brevets", chemin: "plaidoyer/brevets" },
    { id: "tendances", chemin: "plaidoyer/tendances", langues: ["fr"] },
    { id: "suivi", chemin: "plaidoyer/depuis-2012" },
    { id: "questions", chemin: "plaidoyer/questions-ouvertes" },
    { id: "annuaire", chemin: "plaidoyer/annuaire" },
    { id: "centres", chemin: "plaidoyer/centres-engages" },
  ],
  projets: [
    { id: "projets", chemin: "projets" },
    { id: "temoignages", chemin: "temoignages" },
  ],
  boutique: [
    { id: "musique", chemin: "boutique/musique" },
    { id: "artisanat", chemin: "boutique/artisanat" },
    { id: "goodies", chemin: "boutique/goodies" },
  ],
  apropos: [
    { id: "apropos", chemin: "a-propos" },
    { id: "faq", chemin: "faq" },
  ],
};

/** Chemin de la page sans le préfixe de langue : « /fr/projets/ebando » → « projets/ebando ». */
export function cheminSansLangue(pathname: string): string {
  return pathname.split("/").slice(2).join("/").replace(/\/$/, "");
}

export function sectionCourante(chemin: string): Section | null {
  const tete = chemin.split("/")[0];
  if (!tete) return "bienvenue";
  if (tete === "temoignages") return "projets";
  if (tete === "faq") return "apropos";
  // Espace membre : commun aux « Questions ouvertes » et aux « Centres engagés ».
  if (tete === "espace-membre") return "plaidoyer";
  return SECTIONS.find((s) => s.chemin === tete)?.id ?? null;
}

export function sousPageActive(chemin: string, sous: { chemin: string }): boolean {
  if (sous.chemin === "iboga" || sous.chemin === "plaidoyer") return chemin === sous.chemin;
  return chemin === sous.chemin || chemin.startsWith(`${sous.chemin}/`);
}

export const lien = (lang: Lang, chemin = "") => `/${lang}${chemin ? `/${chemin.replace(/^\//, "")}` : ""}`;
