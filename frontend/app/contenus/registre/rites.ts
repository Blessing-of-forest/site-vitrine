import { elements, liste, texte, texteLong } from "../champs";
import type { PageRegistre } from "../types";

// Branches et rites associés à l'iboga, dans les graphies transmises par BOTF (document du 06/11/2026).
const RITES = [
  "Bwiti/Bwete",
  "Disumba/Dissumba",
  "Ndéa",
  "Misoko/Missoko",
  "Myobe/Miobè",
  "Ngonde/Ngondé",
  "Sengedya/Sengedia",
  "Mabundi/Maboundi",
  "Bwiti fang",
  "Ndeya Kanga",
  "Ndeya na Dissanga/Ndea Narizanga",
  "Assumgha Ening",
  "Ombudi/Omboudi",
  "Ombwiri",
  "Abandji",
  "Mabandji",
  "Mabanji",
  "Elombo/Elumbo",
  "Mbiri",
  "Membiri",
  "Mimbiri",
  "Mbuti",
  "Mimbalé",
  "Bwanga",
  "Ndéndé",
  "Ologo",
  "Ndjembè/Nyembe",
  "Mboumba Eyano",
  "Mimbara",
  "Byeri/Bieri",
  "Melan/Malan",
  "Mudimu/Modimu",
  "Buluma/Boluma",
];

export const rites: PageRegistre = {
  cle: "rites",
  libelle: "L'iboga : rites et connaissances associés",
  chemin: "iboga/rites",
  groupe: "pages",
  sections: [
    {
      id: "entete",
      libelle: "En-tête",
      fixe: true,
      champs: [
        texte("kicker", "Surtitre", "L'iboga"),
        texte("titre", "Titre", "Rites et connaissances associés", { defauts: { en: "Associated rites and knowledge", es: "Ritos y conocimientos asociados" } }),
        texteLong("texte", "Introduction", "Voici la liste des branches et rites associés à l'iboga."),
      ],
    },
    {
      id: "liste",
      libelle: "Branches et rites",
      champs: [
        texteLong("note", "Note sous la liste", "Les contenus présentés sur cette page seront progressivement enrichis et ajustés en collaboration avec les communautés concernées, dans le respect de leurs connaissances, de leurs pratiques et de leurs choix."),
        liste("rites", "Branches et rites", [texte("nom", "Nom (graphies séparées par « / »)", "", { traduit: false })], elements("rite-associe", RITES.map((nom) => ({ nom }))), { max: 120 }),
      ],
    },
  ],
};
