import { CHAPITRES_HISTOIRE, EQUIPE, HISTOIRE, MEMBRES_HONNEUR } from "~/lib/contenus";

import { bouton, elements, image, liste, markdown, nombre, texte, texteLong } from "../champs";
import type { PageRegistre } from "../types";

const portrait = (nom: string, personne: string) => ({ url: `/equipe/${nom}.webp`, alt: `Portrait de ${personne}` });

export const apropos: PageRegistre = {
  cle: "a-propos",
  libelle: "À propos",
  chemin: "a-propos",
  groupe: "pages",
  aide: "Pour un e-mail, écrivez simplement l'adresse : elle devient un lien. « {contact} » insère l'e-mail de contact du site. La bibliothèque de documents a sa page : « Ressources ».",
  sections: [
    {
      id: "entete",
      libelle: "En-tête",
      fixe: true,
      champs: [
        texte("kicker", "Surtitre", "À propos"),
        texte("titre", "Titre", "À propos"),
        texteLong("texte", "Introduction", "Blessings of the Forest est une ONG gabonaise de plaidoyer pour l'iboga, les savoirs traditionnels et les droits des communautés Bwete."),
      ],
    },
    {
      id: "mission",
      libelle: "Mission et gouvernance",
      champs: [
        texte("titre", "Titre", "Mission et gouvernance"),
        markdown(
          "texte",
          "Texte",
          "BOTF agit d'abord par le plaidoyer : faire reconnaître et protéger l'iboga, les savoirs traditionnels et les droits des communautés Bwete. Les plantations, les bourses et le soutien social ancrent ce plaidoyer sur le terrain, au service de la conservation et de la valorisation durable et équitable du patrimoine naturel et culturel des peuples autochtones du Gabon.",
        ),
      ],
    },
    {
      id: "histoire",
      libelle: "Notre histoire",
      champs: [
        texte("titre", "Titre", "Notre histoire"),
        texteLong(
          "texte",
          "Introduction",
          "Blessings of the Forest est né du parcours de Yann Guignon, consultant franco-gabonais en médiation interculturelle et développement durable, et de rencontres avec les gardiens de la tradition gabonaise. L'organisation repose sur deux structures : Blessings of the Forest CIC au Royaume-Uni, chargée de la levée de fonds et de la gestion des projets, et l'ONG Blessings of the Forest Gabon, qui les met en œuvre avec les associations villageoises et les administrations.",
        ),
        liste("etapes", "Étapes de la frise", [texte("annee", "Année", "", { traduit: false }), texteLong("texte", "Texte")], elements("etape", HISTOIRE), {
          aide: "Classées par année à l'affichage.",
        }),
        liste(
          "chapitres",
          "Chapitres de la frise",
          [texte("titre", "Titre"), nombre("de", "De (année)", 2004), nombre("a", "À (année)", 2026)],
          elements("chapitre", CHAPITRES_HISTOIRE),
          { aide: "Chaque étape est rangée dans le chapitre qui couvre son année." },
        ),
      ],
    },
    {
      id: "honneur",
      libelle: "Membres d'honneur",
      champs: [
        texte("titre", "Titre", "Membres d'honneur"),
        texte("sous_titre", "Sous-titre", "Les esprits fondateurs de BOTF."),
        liste(
          "membres",
          "Membres d'honneur",
          [texte("nom", "Nom", "", { traduit: false }), texte("dates", "Dates", "", { traduit: false }), image("photo", "Portrait"), texte("role", "Rôle"), texteLong("texte", "Présentation")],
          elements(
            "honneur",
            MEMBRES_HONNEUR.map((m) => ({ nom: m.nom, dates: m.dates, photo: portrait(m.photo, m.nom), role: m.role, texte: m.texte.join("\n\n") })),
          ),
        ),
      ],
    },
    {
      id: "equipe",
      libelle: "Équipe",
      champs: [
        texte("titre", "Titre", "Équipe"),
        liste(
          "membres",
          "Membres de l'équipe",
          [texte("nom", "Nom", "", { traduit: false }), image("photo", "Portrait"), texte("role", "Rôle")],
          elements("membre", EQUIPE.map((m) => ({ nom: m.nom, photo: portrait(m.photo, m.nom), role: m.role }))),
        ),
      ],
    },
    {
      id: "contact",
      libelle: "Encart de contact",
      champs: [
        texte("titre", "Titre", "Contact"),
        bouton("bouton1", "Bouton 1", { libelle: "FAQ", url: "/faq" }),
        bouton("bouton2", "Bouton 2", { libelle: "Devenir partenaire", url: "/agir?onglet=partenaire" }),
      ],
    },
    {
      id: "mentions",
      libelle: "Mentions légales",
      champs: [
        texte("titre", "Titre", "Mentions légales"),
        markdown(
          "texte",
          "Texte",
          "Site édité par Blessings Of The Forest C.I.C (Royaume-Uni), The Wain House, Stretfordbury, Leominster, Herefordshire, HR6 0LP, et par l'ONG Blessings Of The Forest Gabon, B.P. 1122, Libreville. Contact : info@blessingsoftheforest.org.\n\nNuméro d'enregistrement, directeur de la publication : DURABILIS & CO.\n\nHébergement : Hostinger.",
        ),
      ],
    },
    {
      id: "confidentialite",
      libelle: "Confidentialité",
      champs: [
        texte("titre", "Titre", "Confidentialité"),
        markdown(
          "texte",
          "Texte",
          "Les paiements (dons et achats de musique) sont traités par Stripe : BOTF ne voit ni ne conserve aucune donnée de carte bancaire. Votre nom et votre e-mail servent à vous adresser le reçu et, pour un achat, le lien de téléchargement.\n\nUn don ou un achat jamais payé est effacé au bout de 180 jours. Une fois payés, le nom et l'e-mail sont effacés après 7 ans, durée de conservation comptable ; seuls les montants et les dates restent. L'e-mail d'une organisation signataire de la charte n'est jamais affiché ; une signature refusée est effacée 90 jours après le refus.\n\nEspace membre : un compte dont l'adresse n'est jamais confirmée est effacé au bout de 30 jours, un compte refusé au bout de 90 jours. Vous pouvez supprimer votre compte à tout moment : vos contributions publiées restent, sans votre nom. Une demande de mise en relation traitée est effacée au bout d'un an, la candidature d'un centre refusée ou retirée, avec ses pièces, au bout de deux ans.\n\nPour consulter, corriger ou effacer vos données : {contact}.",
        ),
      ],
    },
    {
      id: "accessibilite",
      libelle: "Accessibilité",
      champs: [
        texte("titre", "Titre", "Accessibilité"),
        markdown(
          "texte",
          "Texte",
          "Le site vise le niveau AA des règles d'accessibilité : contrastes suffisants, focus visible au clavier, cibles tactiles d'au moins 44 pixels, textes alternatifs pour les images, transcriptions et traductions pour les témoignages. Les animations s'arrêtent si votre système demande de réduire les mouvements.\n\nUn obstacle ? Écrivez-nous : {contact}.",
        ),
      ],
    },
  ],
};

export const faq: PageRegistre = {
  cle: "faq",
  libelle: "Questions fréquentes",
  chemin: "faq",
  groupe: "pages",
  sections: [
    {
      id: "entete",
      libelle: "En-tête et avertissement",
      fixe: true,
      champs: [
        texte("titre", "Titre", "Questions fréquentes"),
        texte("kicker", "Avertissement : surtitre", "À lire en premier"),
        texte("encart_titre", "Avertissement : titre", "Nous ne vendons pas d'iboga."),
        texteLong(
          "encart_texte",
          "Avertissement : texte",
          "BOTF ne vend ni racine, ni écorce, ni extrait, ni ibogaïne. BOTF ne fournit aucune information sur la consommation, le dosage ou l'achat, et ne recommande aucun prestataire.",
        ),
      ],
    },
    {
      id: "questions",
      libelle: "Questions",
      champs: [
        liste(
          "questions",
          "Questions",
          [texte("question", "Question"), markdown("reponse", "Réponse")],
          elements("question", [
            { question: "Que propose la boutique ?", reponse: "Des albums d'artistes gabonais partenaires, traditionnels et contemporains, et des goodies. Aucun produit à base d'iboga. [Voir la boutique](/boutique)" },
            { question: "Quelle différence entre iboga et ibogaïne ?", reponse: "L'iboga est la plante et le patrimoine. L'ibogaïne est une molécule extraite de sa racine. [En savoir plus](/iboga#ibogaine)" },
            { question: "Comment soutenir BOTF ?", reponse: "Par un don, un partenariat ou la signature de la charte. [Agir](/agir)" },
            { question: "Où va l'argent de la musique ?", reponse: "Les recettes des albums reviennent entièrement aux artistes. Les reversements ont lieu tous les deux mois." },
            {
              question: "Comment signaler un trafic ou un brevet suspect ?",
              reponse: "Par le formulaire de signalement de l'onglet [Protection et droits des communautés](/iboga/protection#signaler). Ne vous mettez jamais en danger pour recueillir une preuve.",
            },
          ]),
          { max: 40 },
        ),
      ],
    },
  ],
};

export const ressources: PageRegistre = {
  cle: "ressources",
  libelle: "Ressources",
  chemin: "ressources",
  groupe: "pages",
  aide: "Les documents se gèrent dans « Contenus › Documents ».",
  sections: [
    {
      id: "entete",
      libelle: "En-tête",
      fixe: true,
      champs: [
        texte("kicker", "Surtitre", "Bibliothèque"),
        texte("titre", "Titre", "Rapports et ressources"),
        texteLong(
          "texte",
          "Introduction",
          "Rapports d'activité, études, notes de position, guides et textes juridiques : des documents publics pour les chercheurs, les partenaires institutionnels, les journalistes et toutes les parties prenantes.",
        ),
      ],
    },
  ],
};
