import type { CategorieDocument, CategorieSignataire, Chiffre, Jalon, Lang, TypeActualite, TypeMarqueur } from "./types";

const LOCALES: Record<Lang, string> = { fr: "fr-FR", en: "en-GB", es: "es-ES" };

/** Nombre avec espaces insécables pour les milliers (jamais coupé en fin de ligne). */
export function nombre(valeur: number, lang: Lang, decimales = 0): string {
  return valeur
    .toLocaleString(LOCALES[lang], { minimumFractionDigits: decimales, maximumFractionDigits: decimales })
    .replace(/[  ]/g, " ");
}

function dateUtc(iso: string): Date {
  // Les dates « AAAA-MM-JJ » de l'API sont lues sans décalage horaire.
  return new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso);
}

export function date(iso: string | null | undefined, lang: Lang, format: "court" | "long" | "mois" | "annee" = "court"): string {
  if (!iso) return "";
  const options: Intl.DateTimeFormatOptions =
    format === "annee"
      ? { year: "numeric" }
      : format === "mois"
        ? { month: "long", year: "numeric" }
        : { day: "numeric", month: format === "court" ? "short" : "long", year: "numeric" };
  return dateUtc(iso).toLocaleDateString(LOCALES[lang], { ...options, timeZone: "Africa/Libreville" });
}

export function dateJalon(jalon: Jalon, lang: Lang): string {
  if (jalon.libelle_date) return jalon.libelle_date;
  const format = jalon.precision_date === "jour" ? "court" : jalon.precision_date === "mois" ? "mois" : "annee";
  const texte = date(jalon.date_jalon, lang, format);
  return texte.charAt(0).toUpperCase() + texte.slice(1);
}

export function prix(valeur: string | number, lang: Lang): string {
  const n = typeof valeur === "string" ? parseFloat(valeur) : valeur;
  return `${nombre(n, lang, Number.isInteger(n) ? 0 : 2)} €`;
}

/** Valeur d'un chiffre clé telle qu'affichée : préfixe, nombre, unité. */
export function valeurChiffre(c: Chiffre, lang: Lang) {
  const n = parseFloat(c.valeur);
  const decimales = Number.isInteger(n) ? 0 : (c.valeur.split(".")[1] ?? "").replace(/0+$/, "").length;
  const prefixe = c.prefixe === "≈" ? "≈ " : c.prefixe;
  const suffixe = c.unite ? ` ${c.unite}` : "";
  return { n, decimales, prefixe, suffixe, texte: `${prefixe}${nombre(n, lang, decimales)}${suffixe}` };
}

export function sourceChiffre(c: Chiffre, lang: Lang): string {
  // Le libellé de la source donne souvent déjà la période (« janvier 2025 – septembre 2026 »).
  const periode = c.source_libelle.includes(c.date_source.slice(0, 4)) ? "" : ` · ${date(c.date_source, lang, "mois")}`;
  return `Source : ${c.source_libelle}${periode}`;
}

// Pictogrammes du prototype, choisis pour chaque chiffre dans l'admin (champ « illustration »).
const ILLUSTRATIONS = new Set([
  "pieds",
  "fermes",
  "ruches",
  "villageois",
  "activites",
  "villages",
  "gabonais",
  "temples",
  "enfants",
  "associations",
  "nagoya",
  "vues",
  "brevets",
  "pratiquants",
]);

export function illustrationChiffre(c: Chiffre): string | null {
  return ILLUSTRATIONS.has(c.illustration) ? `/illustrations/${c.illustration}.png` : null;
}

export const TYPES_ACTUALITE: Record<Lang, Record<TypeActualite, string>> = {
  fr: { presse: "Revue de presse", evenement: "Événements", production: "Productions BOTF", actualite: "Actualités BOTF" },
  en: { presse: "Press review", evenement: "Events", production: "BOTF publications", actualite: "BOTF news" },
  es: { presse: "Prensa", evenement: "Eventos", production: "Publicaciones BOTF", actualite: "Noticias BOTF" },
};

export const CATEGORIES_SIGNATAIRE: Record<CategorieSignataire, string> = {
  chercheurs: "Chercheurs et universités",
  cliniques: "Cliniques et centres ibogaïne",
  entreprises: "Entreprises pharmaceutiques et biotech",
  institutions: "Institutions internationales",
  medias: "Médias",
  bailleurs: "Bailleurs",
  autre: "Autre",
};

export const CATEGORIES_DOCUMENT: Record<CategorieDocument, string> = {
  rapport: "Rapport d'activité",
  etude: "Étude",
  guide: "Guide",
  cadre_juridique: "Cadre juridique",
  position: "Document de position",
  charte: "Charte",
  kit_media: "Kit média",
};

export const LANGUES_DOCUMENT: Record<string, string> = { fr: "FR", en: "EN", es: "ES", multi: "MULTILINGUE" };

export const STATUTS_JALON: Record<Jalon["statut"], string> = { atteint: "Atteint", en_cours: "En cours", a_obtenir: "Reste à obtenir" };

/** Formes et couleurs des marqueurs de la carte (planche de style du prototype). */
export const MARQUEURS: Record<TypeMarqueur, { label: string; pluriel: string; couleur: string; forme: string }> = {
  association: { label: "Association", pluriel: "Associations", couleur: "#F3EFE4", forme: "M-7,0a7,7 0 1,0 14,0a7,7 0 1,0 -14,0Z" },
  temple: { label: "Temple", pluriel: "Temples", couleur: "#C9974A", forme: "M0,-9L9,0L0,9L-9,0Z" },
  plantation: { label: "Site de plantation", pluriel: "Sites de plantation", couleur: "#a2b970", forme: "M-6.5,-6.5H6.5V6.5H-6.5Z" },
  tournee: { label: "Étape de la tournée", pluriel: "Étapes de la tournée", couleur: "oklch(0.76 0.09 235)", forme: "M0,-9L8,6.5H-8Z" },
};

export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Numéro sur deux chiffres : 01, 02… */
export const n2 = (i: number) => String(i + 1).padStart(2, "0");
