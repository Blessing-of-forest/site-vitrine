import { textes } from "~/lib/i18n";

import { adresse, bouton, choix, couleur, elements, image, liste, texte, texteLong } from "../champs";
import type { Champ, PageRegistre } from "../types";
import { BADGES } from "./plaidoyer-pages";

const fr = textes("fr");
const en = textes("en");
const es = textes("es");

/** Texte de l'interface déjà traduit sur le site : ses trois versions servent de valeurs par défaut. */
function traduitSite(id: string, libelle: string, lire: (t: typeof fr) => string, o: Partial<Champ> = {}): Champ {
  return texte(id, libelle, lire(fr), { defauts: { en: lire(en), es: lire(es) }, ...o });
}

export const POLICES_TITRES = [
  { valeur: "Newsreader", libelle: "Newsreader (charte BOTF)" },
  { valeur: "Fraunces", libelle: "Fraunces" },
  { valeur: "Playfair Display", libelle: "Playfair Display" },
  { valeur: "Lora", libelle: "Lora" },
  { valeur: "Cormorant Garamond", libelle: "Cormorant Garamond" },
  { valeur: "DM Serif Display", libelle: "DM Serif Display" },
];

export const POLICES_TEXTE = [
  { valeur: "Public Sans", libelle: "Public Sans (charte BOTF)" },
  { valeur: "Inter", libelle: "Inter" },
  { valeur: "Source Sans 3", libelle: "Source Sans 3" },
  { valeur: "Work Sans", libelle: "Work Sans" },
  { valeur: "Nunito Sans", libelle: "Nunito Sans" },
  { valeur: "Montserrat", libelle: "Montserrat" },
];

/** Variables CSS de la charte que l'équipe peut changer (app.css, :root). */
export const COULEURS = [
  { id: "foret", variable: "--foret", libelle: "Vert forêt (pied de page, fonds sombres)", defaut: "#1b3313" },
  { id: "vert", variable: "--vert", libelle: "Vert principal (en-tête, sections vertes)", defaut: "#356c24" },
  { id: "vert_clair", variable: "--vert-clair", libelle: "Vert clair (cartes, pictogrammes)", defaut: "#a2b970" },
  { id: "vert_pale", variable: "--vert-pale", libelle: "Vert pâle (surtitres sur fond vert)", defaut: "#e4edcc" },
  { id: "orange", variable: "--orange", libelle: "Orange (boutons d'action, accents)", defaut: "#e8742a" },
  { id: "papier", variable: "--papier", libelle: "Crème (texte sur fond vert)", defaut: "#f3efe4" },
  { id: "fond", variable: "--fond", libelle: "Fond des pages", defaut: "#ffffff" },
  { id: "encre", variable: "--encre", libelle: "Texte principal", defaut: "#17201a" },
];

export const apparence: PageRegistre = {
  cle: "apparence",
  libelle: "Apparence",
  chemin: "",
  groupe: "apparence",
  aide: "Identité, couleurs, polices, menus et pied de page, communs à toutes les pages.",
  sections: [
    {
      id: "identite",
      libelle: "Identité du site",
      fixe: true,
      champs: [
        texte("nom", "Nom du site", "Blessings of the Forest", { traduit: false }),
        texte("sous_titre", "Sous-titre à côté du logo", "BOTF · GABON", { traduit: false }),
        image("logo", "Logo (version claire, pour l'en-tête et le pied de page verts)", {
          url: "/logo/botf-blanc-320.webp",
          variantes: { "120": "/logo/botf-blanc-120.webp", "320": "/logo/botf-blanc-320.webp" },
          alt: "Blessings of the Forest",
        }),
        image("favicon", "Icône de l'onglet (carrée, PNG)", { url: "/favicon.png", alt: "" }),
        traduitSite("devise", "Devise", (t) => t.devise, { aide: "Reprise en grand dans le pied de page." }),
      ],
    },
    {
      id: "couleurs",
      libelle: "Couleurs",
      fixe: true,
      aide: "Gardez un bon contraste entre le texte et le fond : le site doit rester lisible par tous.",
      champs: COULEURS.map((c) => couleur(c.id, c.libelle, c.defaut)),
    },
    {
      id: "polices",
      libelle: "Polices",
      fixe: true,
      aide: "Les polices de la charte sont servies par le site ; les autres sont chargées depuis Google Fonts.",
      champs: [
        choix("titres", "Titres", POLICES_TITRES, "Newsreader"),
        choix("texte", "Texte courant", POLICES_TEXTE, "Public Sans"),
      ],
    },
    {
      id: "bandeau",
      libelle: "Bandeau d'information (haut de page)",
      champs: [traduitSite("texte", "Texte du bandeau", (t) => t.bandeau), adresse("lien", "Lien du bandeau", "/faq")],
    },
    {
      id: "menus",
      libelle: "Menus",
      fixe: true,
      aide: "Libellés du menu principal et des sous-menus. Les pages restent à la même adresse.",
      champs: [
        ...(Object.keys(fr.nav) as (keyof typeof fr.nav)[]).map((cle) => traduitSite(`nav_${cle}`, `Menu : ${fr.nav[cle]}`, (t) => t.nav[cle])),
        ...(Object.keys(fr.sous) as (keyof typeof fr.sous)[]).map((cle) => traduitSite(`sous_${cle}`, `Sous-menu : ${fr.sous[cle]}`, (t) => t.sous[cle])),
        traduitSite("agir", "Bouton « Agir »", (t) => t.agir),
      ],
    },
    {
      id: "agir",
      libelle: "Panneau « Agir »",
      fixe: true,
      champs: [
        traduitSite("kicker", "Surtitre", (t) => t.agirKicker),
        traduitSite("titre", "Titre", (t) => t.agirTitre),
        ...[0, 1, 2, 3].flatMap((i) => [
          traduitSite(`choix_${i}_titre`, `Choix ${i + 1} : titre`, (t) => t.choix[i].titre),
          traduitSite(`choix_${i}_texte`, `Choix ${i + 1} : description`, (t) => t.choix[i].desc),
        ]),
      ],
    },
    BADGES,
    {
      id: "pied",
      libelle: "Pied de page",
      fixe: true,
      champs: [
        texte("adresse_1_titre", "Adresse 1 : pays", "Royaume-Uni", { defauts: { en: "United Kingdom", es: "Reino Unido" } }),
        texteLong("adresse_1", "Adresse 1", "Blessings Of The Forest C.I.C, The Wain House, Stretfordbury, Leominster, Herefordshire, HR6 0LP", { traduit: false }),
        texte("adresse_2_titre", "Adresse 2 : pays", "Gabon"),
        texteLong("adresse_2", "Adresse 2", "ONG Blessings Of The Forest Gabon, B.P. 1122, Résidence Jeanne et Blanche, Quartier Louis, Libreville", { traduit: false }),
        texte("email", "E-mail de contact", "", { traduit: false, aide: "Vide : l'adresse de contact réglée sur le serveur." }),
        liste(
          "reseaux",
          "Réseaux sociaux",
          [texte("nom", "Nom", "", { traduit: false }), adresse("url", "Adresse")],
          elements("reseau", [
            { nom: "Facebook", url: "https://www.facebook.com/BlessingsOfTheForest" },
            { nom: "Facebook · IboGuardians", url: "https://www.facebook.com/groups/iboga/" },
            { nom: "Instagram", url: "https://www.instagram.com/blessingsoftheforest/" },
            { nom: "TikTok", url: "https://www.tiktok.com/@botfgabon" },
            { nom: "YouTube", url: "https://www.youtube.com/@blessingsoftheforest" },
            { nom: "LinkedIn", url: "https://www.linkedin.com/company/blessings-of-the-forest-gabon/" },
          ]),
        ),
        bouton("lien_bas", "Dernier lien du bas de page", { libelle: fr.bandeau, url: "/faq" }, { defauts: { en: { libelle: en.bandeau, url: "/faq" }, es: { libelle: es.bandeau, url: "/faq" } } }),
      ],
    },
  ],
};
