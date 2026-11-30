import { bouton, texte, texteLong } from "../champs";
import type { PageRegistre } from "../types";

export const projets: PageRegistre = {
  cle: "projets",
  libelle: "Projets : carte des projets",
  chemin: "projets",
  groupe: "pages",
  aide: "Les associations et leurs fiches se gèrent dans « Projets et communautés › Associations ».",
  sections: [
    {
      id: "entete",
      libelle: "En-tête",
      fixe: true,
      champs: [
        texte("kicker", "Surtitre (suivi du nombre de provinces)", "Annuaire"),
        texte("titre", "Titre", "Projets et associations"),
        texteLong(
          "texte",
          "Note sur les localisations",
          "Les localisations sont publiées à l'échelle du village seulement, arrondies à environ un kilomètre. Celles des temples restent volontairement approximatives.",
        ),
      ],
    },
  ],
};

export const temoignages: PageRegistre = {
  cle: "temoignages",
  libelle: "Projets : la voix des communautés",
  chemin: "temoignages",
  groupe: "pages",
  aide: "Les vidéos se gèrent dans « Projets et communautés › Déclarations » ; les témoignages recueillis, dans « Témoignages ».",
  sections: [
    {
      id: "declarations",
      libelle: "Déclarations vidéo",
      fixe: true,
      champs: [
        texte("kicker", "Surtitre", "Déclarations vidéo"),
        texte("titre", "Titre", "La voix des communautés"),
        texteLong(
          "texte",
          "Introduction",
          "Représentants des communautés gabonaises, praticiens traditionnels et acteurs engagés dans la préservation du patrimoine culturel lié à l'iboga prennent la parole.",
        ),
        texte("voir", "Bouton de chaque vidéo", "Voir la déclaration ↗"),
        texte("version_fr", "Bouton version française", "Version française ↗"),
        bouton("chaine", "Lien vers la chaîne", { libelle: "Toutes les vidéos sur la chaîne YouTube de BOTF ↗", url: "https://www.youtube.com/@blessingsoftheforest/videos" }),
      ],
    },
    {
      id: "recueillis",
      libelle: "Témoignages recueillis",
      champs: [
        texte("kicker", "Surtitre", "Témoignages · Version originale et traduction"),
        texte("titre", "Titre", "Témoignages recueillis par BOTF"),
        texteLong("texte", "Introduction", "Chaque témoignage est recueilli avec consentement, publié dans sa langue d'origine, traduit et vérifié."),
      ],
    },
  ],
};

export const actualites: PageRegistre = {
  cle: "actualites",
  libelle: "Actualités",
  chemin: "actualites",
  groupe: "pages",
  aide: "Les articles se gèrent dans « Contenus › Actualités ».",
  sections: [
    {
      id: "entete",
      libelle: "En-tête",
      fixe: true,
      champs: [texte("titre", "Titre", "Actualités"), texteLong("texte", "Introduction (facultative)", "")],
    },
  ],
};

export const agir: PageRegistre = {
  cle: "agir",
  libelle: "Agir : dons et partenariats",
  chemin: "agir",
  groupe: "pages",
  aide: "Les montants proposés se gèrent dans « Dons › Montants suggérés ».",
  sections: [
    {
      id: "entete",
      libelle: "En-tête",
      fixe: true,
      champs: [
        texte("kicker", "Surtitre", "Agir"),
        texte("titre", "Titre", "Soutenir la protection de l'iboga"),
        texte("onglet_don", "Onglet du don", "Soutenir"),
        texte("onglet_partenaire", "Onglet du partenariat", "Devenir partenaire"),
      ],
    },
    {
      id: "don",
      libelle: "Onglet « Soutenir »",
      fixe: true,
      champs: [
        texte("titre", "Titre", "Votre don finance le plaidoyer et le terrain"),
        texteLong(
          "texte",
          "Texte",
          "Priorités 2026 : tenue des Assises nationales, création de la Fédération nationale Bwete Mombe, mission officielle aux États-Unis, poursuite des pépinières et des bourses.",
        ),
      ],
    },
    {
      id: "partenaire",
      libelle: "Onglet « Devenir partenaire »",
      fixe: true,
      champs: [
        texte("titre", "Titre", "Devenir partenaire"),
        texteLong("texte", "Texte", "Institutions, ONG, fondations, recherche et médias : construisons des partenariats qui respectent l'origine gabonaise des savoirs."),
        bouton("bouton", "Bouton", { libelle: "Signer d'abord la charte →", url: "/plaidoyer/vision#charte" }),
      ],
    },
  ],
};
