// Sous-pages du Plaidoyer (contenus fournis par BOTF le 30/11/2026) : suivi des recommandations de 2012,
// « Questions ouvertes », annuaire des acteurs, centres engagés ; et l'espace membre commun.
// Les recommandations, les fiches de l'annuaire et les discussions se gèrent dans les rubriques de la gestion.

import { bouton, elements, liste, markdown, RAPPORT_2012, texte, texteLong } from "../champs";
import type { Champ, PageRegistre, Section } from "../types";

const booleen = (id: string, libelle: string, defaut: boolean, aide?: string): Champ => ({ id, libelle, type: "booleen", defaut, traduit: false, aide });

function entete(kicker: string, titre: string, accroche: string, seo: string, plus: Champ[] = []): Section {
  return {
    id: "entete",
    libelle: "En-tête",
    fixe: true,
    champs: [
      texte("kicker", "Surtitre", kicker),
      texte("titre", "Titre", titre),
      texteLong("texte", "Accroche", accroche),
      ...plus,
      texte("seo", "Description pour les moteurs de recherche", seo),
    ],
  };
}

function bloc(id: string, libelle: string, titre: string, contenu: string, plus: Champ[] = []): Section {
  return { id, libelle, champs: [texte("titre", "Titre", titre), markdown("texte", "Texte", contenu), ...plus] };
}

export const suivi: PageRegistre = {
  cle: "plaidoyer-suivi",
  libelle: "Plaidoyer : où en est-on depuis 2012 ?",
  chemin: "plaidoyer/depuis-2012",
  groupe: "pages",
  aide: "Les recommandations et leurs statuts se gèrent dans « Suivi des recommandations de 2012 ». Seules les recommandations publiées s'affichent ; la barre de progression est calculée automatiquement.",
  sections: [
    entete(
      "Plaidoyer",
      "De 2012 à 2026 : où en sont les recommandations pour l'iboga ?",
      "En juin 2012, le rapport « Iboga : État des lieux & perspectives au Gabon et à l'international », de Yann Guignon (Traits d'Union), fixait les chantiers à mener pour protéger l'iboga et organiser une filière durable et équitable. Quatorze ans plus tard, voici ce qui a avancé, ce qui est en cours et ce qui reste à faire.",
      "Le suivi des 15 recommandations du rapport de Yann Guignon (Traits d'Union, 2012) sur l'iboga : ce qui est réalisé, en cours et à faire en 2026, et l'action de Blessings of the Forest.",
    ),
    {
      id: "suivi",
      libelle: "Tableau de suivi",
      champs: [texteLong("attente", "Message tant qu'aucune recommandation n'est publiée", "Le suivi des 15 recommandations sera publié ici dès que Blessings of the Forest en aura validé les statuts.")],
    },
    {
      id: "sources",
      libelle: "Sources",
      champs: [
        markdown(
          "texte",
          "Sources",
          `${RAPPORT_2012} (chap. 2) ; rapport BOTF / Durabilis & Co Africa, mai 2026 ; étude « Intérêt mondial pour l'iboga », 2026 ; présentation « Ce que BOTF apporte au Gabon » au Comité interministériel, novembre 2026.`,
        ),
      ],
    },
  ],
};

export const questions: PageRegistre = {
  cle: "questions-ouvertes",
  libelle: "Plaidoyer : questions ouvertes (forum)",
  chemin: "plaidoyer/questions-ouvertes",
  groupe: "pages",
  aide: "Les quatre discussions et les contributions se gèrent dans « Espace membre ».",
  sections: [
    entete(
      "Plaidoyer · Espace de contribution",
      "Questions ouvertes : construisons ensemble l'avenir de l'iboga",
      "Le décret du 22 mai 2026 a posé un cadre. Reste à savoir comment il s'appliquera sur le terrain, pour les communautés qui plantent, récoltent et transmettent l'iboga. Ces questions n'ont pas encore de réponse : nous vous invitons à y contribuer.",
      "Ayants droit, quantités, culture, partage des avantages : contribuez aux questions ouvertes sur l'avenir de l'iboga au Gabon.",
    ),
    {
      id: "charte",
      libelle: "Charte de participation (en tête de page)",
      champs: [
        texte("titre", "Titre", "Charte de participation"),
        markdown("texte", "Texte", "- Respect des personnes, des traditions et des savoirs sacrés.\n- Aucune annonce de vente, d'achat ou de traitement."),
      ],
    },
    bloc(
      "pourquoi",
      "Pourquoi cet espace",
      "Pourquoi cet espace",
      "Pour que les communautés rurales participent vraiment à la filière, plusieurs points doivent être clarifiés. Traditionnistes, communautés, chercheurs, juristes, institutions et citoyens ont chacun une part de la réponse. Cet espace rassemble leurs contributions, que BOTF synthétise et porte dans les concertations.",
    ),
    { id: "discussions", libelle: "Les discussions", champs: [texte("titre", "Titre", "Les discussions")] },
    bloc(
      "comment",
      "Comment contribuer",
      "Comment contribuer",
      "1. Créez un compte (nom, organisation ou communauté, pays).\n2. Choisissez une discussion et partagez votre expérience, une proposition ou un document.\n3. Chaque contribution est relue par l'équipe de BOTF avant publication.",
    ),
    bloc("suites", "Ce que deviennent les contributions", "Ce que deviennent les contributions", "BOTF publie régulièrement une synthèse des échanges et la transmet aux acteurs concernés."),
  ],
};

export const annuaire: PageRegistre = {
  cle: "annuaire",
  libelle: "Plaidoyer : annuaire des acteurs",
  chemin: "plaidoyer/annuaire",
  groupe: "pages",
  aide: "Les fiches (site officiel, page de contact, date de vérification) se gèrent dans « Annuaire des acteurs ». Aucune personne, aucun numéro ni e-mail n'est publié.",
  sections: [
    entete(
      "Plaidoyer",
      "Annuaire des acteurs de l'iboga",
      "Institutions publiques, centres de recherche, associations et partenaires : voici les organisations ressources pour la recherche scientifique et la gouvernance de l'iboga, au Gabon et à l'international.",
      "Institutions, centres de recherche, associations et partenaires : l'annuaire des acteurs de l'iboga au Gabon et à l'international.",
    ),
    { id: "fiches", libelle: "Fiches et filtres", fixe: true, champs: [] },
    bloc(
      "regles",
      "Règles d'accès",
      "Règles d'accès",
      `- **Une vitrine publique** : pour chaque institution ou organisation, son nom, sa catégorie, son pays et un lien vers son site officiel s'il en a un. L'annuaire ne liste pas de personnes : les fonctions changent, les institutions restent.
- **Aucun numéro ni e-mail personnel affiché**, pour personne, même pour des membres connectés.
- **Institutions publiques et internationales** : un lien vers leur propre page de contact officielle.
- **Associations et organisations** : un bouton « Demander une mise en relation ». Le formulaire (qui êtes-vous, qui souhaitez-vous joindre, pourquoi) est envoyé à BOTF, qui transmet la demande si la personne est d'accord.
- Chaque fiche indique sa source et sa date de vérification.`,
    ),
  ],
};

export const centres: PageRegistre = {
  cle: "centres-engages",
  libelle: "Plaidoyer : centres engagés (charte et candidature)",
  chemin: "plaidoyer/centres-engages",
  groupe: "pages",
  aide: "Les candidatures se gèrent dans « Espace membre ». Un centre accepté apparaît automatiquement dans l'annuaire.",
  sections: [
    entete(
      "Plaidoyer · Charte et candidature",
      "Centres de soin engagés pour un iboga équitable",
      "L'intérêt mondial pour l'ibogaïne profite aujourd'hui surtout à des acteurs situés hors du Gabon. Les centres qui souhaitent agir autrement peuvent s'engager sur cette charte et demander à être référencés.",
      "La charte des centres de soin engagés pour un iboga équitable : engagements, conditions et candidature auprès de Blessings of the Forest.",
      [
        markdown(
          "avertissement",
          "Avertissement (en tête de page)",
          "Blessings Of The Forest ne vend pas d'iboga et ne recommande aucun traitement. Le référencement atteste d'un engagement envers les communautés gabonaises et leurs savoirs, pas de la qualité médicale des soins. Chaque centre reste responsable du respect de la loi de son pays.",
        ),
      ],
    ),
    bloc(
      "pourquoi",
      "Pourquoi BOTF examine ces candidatures",
      "Pourquoi BOTF examine ces candidatures",
      `- **Initiateur et facilitateur de la mise en œuvre pilote du Protocole de Nagoya au Gabon** : projet pilote A2E / TerraGnosis (2020 à 2023), avec le ministère des Eaux et Forêts et l'ANPN. En février 2023, le Gabon a autorisé la première exportation légale d'iboga dans ce cadre ([National Geographic, mars 2023](https://www.nationalgeographic.com/animals/article/ibogaine-pschedelic-drug-root-fair-trade-gabon)).
- **Observateur accrédité auprès du Comité intergouvernemental de l'OMPI** sur les ressources génétiques, les savoirs traditionnels et le folklore (décision du 6 décembre 2024).
- **Appui technique et financier aux associations traditionalistes nationales du Gabon** : 15 associations soutenues, 151 villages, plus de 12 500 traditionalistes réunis.`,
    ),
    bloc(
      "charte",
      "La charte",
      "La charte",
      `En candidatant, le centre s'engage à :

1. **Reconnaître l'origine gabonaise** de l'iboga et des savoirs traditionnels associés, et la souveraineté du Gabon affirmée par le décret n° 0239/PR/MJSRCAVA du 22 mai 2026.
2. **S'approvisionner légalement et de façon traçable**, dans le respect du cadre gabonais et du Protocole de Nagoya : origine, fournisseur et autorisations documentés.
3. **Partager les avantages** avec les communautés détentrices des savoirs, selon un mécanisme décrit et vérifiable.
4. **Respecter les savoirs et les rites** : ne pas s'approprier ni imiter les rites du Bwete sans le consentement préalable, libre et éclairé de leurs détenteurs.
5. **Ne jamais acheter d'iboga issu du braconnage** ni de racines arrachées dans les aires protégées.
6. **Encadrer médicalement les soins**, compte tenu des risques connus de l'ibogaïne, notamment cardiaques.
7. **Rendre compte chaque année** de ses engagements à BOTF.`,
    ),
    bloc(
      "candidater",
      "Comment candidater (formulaire)",
      "Comment candidater",
      `Le formulaire demande :

- l'identité du centre (nom, pays, responsables, site) ;
- son cadre légal et ses autorisations dans son pays ;
- l'origine de l'iboga ou de l'ibogaïne utilisé et les justificatifs de traçabilité ;
- le mécanisme de partage des avantages prévu ou en place ;
- l'encadrement médical des soins ;
- la signature de la charte.`,
      [
        booleen("ouvert", "Candidatures ouvertes", false, "Décoché : la charte reste affichée, le formulaire laisse place au message ci-dessous."),
        texteLong("ferme", "Message quand les candidatures sont fermées", "Les candidatures ouvriront prochainement."),
      ],
    ),
    bloc(
      "examen",
      "L'examen des candidatures",
      "L'examen des candidatures",
      "BOTF examine chaque dossier, en lien avec les communautés partenaires. Le référencement est revu chaque année et peut être retiré si un engagement n'est pas tenu.",
      [bouton("bouton", "Bouton", { libelle: "Voir les centres engagés dans l'annuaire", url: "/plaidoyer/annuaire?categorie=centre" })],
    ),
  ],
};

export const espaceMembre: PageRegistre = {
  cle: "espace-membre",
  libelle: "Espace membre",
  chemin: "espace-membre",
  groupe: "pages",
  aide: "Les comptes se valident dans « Espace membre › Membres ».",
  sections: [
    entete(
      "Plaidoyer",
      "Espace membre",
      "Un même compte pour contribuer aux Questions ouvertes et déposer la candidature d'un centre de soin.",
      "Espace membre de Blessings of the Forest : compte commun aux Questions ouvertes et aux candidatures des centres engagés.",
    ),
    {
      id: "donnees",
      libelle: "Données personnelles",
      champs: [
        markdown(
          "texte",
          "Texte sous le formulaire d'inscription",
          "Vos données servent à gérer votre compte et vos contributions. Votre nom, votre organisation, votre pays et votre profil accompagnent vos contributions publiées ; votre e-mail n'est jamais affiché. Vous pouvez supprimer votre compte à tout moment. [En savoir plus](/a-propos#confidentialite)",
        ),
      ],
    },
  ],
};

/** Trois statuts de BOTF, affichés dans le pied de page, « À propos » et « Centres engagés » (registre de l'apparence). */
export const BADGES: Section = {
  id: "badges",
  libelle: "Statuts de BOTF (badges)",
  aide: "Affichés dans le pied de page, sur « À propos » et sur « Centres engagés ».",
  champs: [
    liste(
      "badges",
      "Badges",
      [texte("texte", "Texte"), texte("lien_libelle", "Libellé du lien (facultatif)"), texte("url", "Adresse du lien (facultatif)", "", { traduit: false })],
      elements("badge", [
        {
          texte: "Initiateur et facilitateur de la mise en œuvre pilote du Protocole de Nagoya au Gabon",
          lien_libelle: "National Geographic, mars 2023",
          url: "https://www.nationalgeographic.com/animals/article/ibogaine-pschedelic-drug-root-fair-trade-gabon",
        },
        { texte: "Observateur accrédité auprès du Comité intergouvernemental de l'OMPI (WIPO IGC)", lien_libelle: "", url: "" },
        { texte: "Appui technique et financier aux associations traditionalistes nationales du Gabon", lien_libelle: "", url: "" },
      ]),
      {
        max: 4,
        defauts: {
          en: {
            "badge-1": { texte: "Initiator and facilitator of the pilot implementation of the Nagoya Protocol in Gabon", lien_libelle: "National Geographic, March 2023" },
            "badge-2": { texte: "Accredited observer to the WIPO Intergovernmental Committee (WIPO IGC)" },
            "badge-3": { texte: "Technical and financial support to Gabon's national traditionalist associations" },
          },
          es: {
            "badge-1": { texte: "Iniciador y facilitador de la aplicación piloto del Protocolo de Nagoya en Gabón", lien_libelle: "National Geographic, marzo de 2023" },
            "badge-2": { texte: "Observador acreditado ante el Comité Intergubernamental de la OMPI (WIPO IGC)" },
            "badge-3": { texte: "Apoyo técnico y financiero a las asociaciones tradicionalistas nacionales de Gabón" },
          },
        },
      },
    ),
  ],
};
