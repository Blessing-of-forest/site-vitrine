import { DECRET_0239, PORTA_SOPHIA } from "~/lib/contenus";

import { adresse, bouton, choix, elements, image, liste, markdown, photoSite, texte, texteLong } from "../champs";
import type { Champ, PageRegistre, Section } from "../types";

/** En-tête de page sur photo. */
export function banniere(defauts: { kicker: string; titre: string; texte: string; photo: string; alt: string; legende: string; cadrage?: string }): Section {
  return {
    id: "banniere",
    libelle: "Bandeau d'en-tête",
    fixe: true,
    champs: [
      texte("kicker", "Surtitre", defauts.kicker),
      texte("titre", "Titre", defauts.titre),
      texteLong("texte", "Introduction", defauts.texte),
      image("photo", "Photo de fond", photoSite(defauts.photo, defauts.alt)),
      texte("legende", "Légende de la photo", defauts.legende),
      texte("cadrage", "Cadrage de la photo (x% y%)", defauts.cadrage ?? "50% 50%", { traduit: false }),
    ],
  };
}

const chapitre = (id: string, libelle: string, champs: Champ[]): Section => ({ id, libelle, champs });

const ETATS = [
  { valeur: "actif", libelle: "Actif (vert)" },
  { valeur: "en-cours", libelle: "En cours (orange)" },
  { valeur: "a-venir", libelle: "À venir (gris)" },
];

export const iboga: PageRegistre = {
  cle: "iboga",
  libelle: "L'iboga : pourquoi l'iboga compte",
  chemin: "iboga",
  groupe: "pages",
  aide: "Chaque chapitre peut être masqué ou déplacé ; le sommaire suit l'ordre choisi.",
  sections: [
    banniere({
      kicker: "Récit · 12 min de lecture",
      titre: "Pourquoi l'iboga compte",
      texte: "Une plante, une tradition spirituelle, des communautés qui en assurent la garde depuis des générations. Survolez les termes soulignés pour leur définition.",
      photo: "banniere-iboga",
      alt: "Fruits d'iboga sur un petit arbre",
      legende: "Fruits d'iboga, association Ebyeng Edzuameniene (A2E), juin 2024",
      cadrage: "50% 45%",
    }),
    chapitre("plante", "Chapitre : la plante", [
      texte("nav", "Nom dans le sommaire", "La plante"),
      texte("titre", "Titre", "Un petit arbre du sous-bois gabonais"),
      markdown(
        "texte",
        "Texte",
        "L'iboga, de son nom botanique {{*Tabernanthe iboga*|Nom scientifique de l'iboga, petit arbre de la famille des Apocynacées.}}, pousse à l'ombre des grands arbres. Sa croissance est lente. Sa racine concentre ce que les communautés Bwete considèrent comme son essence.",
      ),
      image("photo", "Photo", {
        ...photoSite("iboga-plantation", "Claude Maganga Moussadji dans une plantation d'iboga de l'association CACUM, à Mandilou", "", [640, 1280]),
      }),
      markdown(
        "legende",
        "Légende de la photo",
        "Claude Maganga Moussadji lors du suivi des plantations d'iboga de l'association CACUM à Mandilou, en 2025. [Fiche de l'association CACUM →](/projets/cacum)",
      ),
    ]),
    chapitre("bwete", "Chapitre : le Bwete", [
      texte("nav", "Nom dans le sommaire", "Le Bwete"),
      texte("titre", "Titre", "Une tradition vivante"),
      markdown(
        "texte",
        "Texte",
        "Le {{Bwete|Tradition spirituelle et initiatique du Gabon, dans laquelle l'iboga occupe une place centrale. Aussi écrit Bwiti.}} structure la vie spirituelle de nombreuses communautés gabonaises. Il organise le rapport aux ancêtres, à la forêt et à la communauté. L'iboga en est indissociable.",
      ),
    ]),
    chapitre("transmission", "Chapitre : initiation et transmission", [
      texte("nav", "Nom dans le sommaire", "Initiation et transmission"),
      texte("titre", "Titre", "Un savoir qui se transmet de personne à personne"),
      markdown(
        "texte",
        "Texte",
        "Les savoirs liés à l'iboga se transmettent dans un cadre initiatique, d'aîné à cadet. Ils ne sont pas écrits. C'est pourquoi leur protection passe par celle des personnes et des lieux qui les portent. BOTF ne décrit pas le contenu des rites et n'en publie aucune image.",
      ),
    ]),
    chapitre("rites", "Chapitre : les traditions", [
      texte("nav", "Nom dans le sommaire", "Les traditions"),
      texte("titre", "Titre", "Plusieurs rites Bwete, une même plante"),
      markdown("texte", "Texte", "Missoko, Dissumba, Babongo, Benga/Myènè, Fang : chaque tradition garde ses lieux, ses savoirs et ses gardiens."),
      liste(
        "rites",
        "Traditions",
        [
          texte("nom", "Nom"),
          texte("statut", "Statut affiché"),
          choix("etat", "Couleur du statut", ETATS, "a-venir"),
          texte("slug", "Rite lié dans la base (identifiant, pour « Associations liées »)", "", { traduit: false }),
        ],
        elements("rite", [
          { nom: "Missoko", slug: "bwete-missoko", statut: "Depuis 2023", etat: "actif" },
          { nom: "Dissumba", slug: "bwete-dissumba", statut: "En cours · 2026", etat: "en-cours" },
          { nom: "Babongo", slug: "babongo", statut: "À venir", etat: "a-venir" },
          { nom: "Benga/Myènè", slug: "", statut: "À venir", etat: "a-venir" },
          { nom: "Fang", slug: "mimbiri-ziliang", statut: "À venir", etat: "a-venir" },
        ]),
      ),
      texte("lien_associations", "Lien de chaque carte", "Associations liées →"),
    ]),
    chapitre("nzimbets", "Chapitre : le rôle des Nzimbets", [
      texte("nav", "Nom dans le sommaire", "Le rôle des Nzimbets"),
      texte("titre", "Titre", "Les gardiens des savoirs"),
      markdown(
        "texte",
        "Texte avant la photo",
        "L'iboga constitue avant tout un patrimoine culturel et spirituel gabonais, et non une simple molécule destinée à être brevetée. Les intérêts pharmaceutiques ont multiplié les brevets portant sur des traitements à base d'ibogaïne, souvent sans contrepartie ni consentement des gardiens traditionnels de ces savoirs. Les analyses disponibles soulignent notamment que les connaissances traditionnelles gabonaises restent insuffisamment protégées par le droit de la propriété intellectuelle.",
      ),
      image("photo", "Photo", photoSite("iboga-nzimbets", "Un membre de la communauté Y'Azo devant une case", "", [640, 1086])),
      markdown("legende", "Légende de la photo", "Photo d’un membre de la communauté Y’Azo par Yann Guignon Missambo"),
      markdown(
        "suite",
        "Texte après la photo",
        `Un modèle collaboratif entre science moderne et savoirs endogènes est ainsi défendu, fondé sur le partage équitable des ressources et la reconnaissance des communautés détentrices de ces connaissances. La guérison ne saurait se réduire à une extraction clinique : elle s'inscrit également dans les rituels, les pratiques traditionnelles et la transmission intergénérationnelle. Les chercheurs et décideurs internationaux sont appelés à considérer les gardiens de ces savoirs comme des partenaires de premier rang.\n\nCe plaidoyer trouve aujourd'hui un appui juridique avec le [décret n° 0239 du 22 mai 2026](${DECRET_0239}), qui soumet l'accès à l'iboga et aux savoirs associés à une autorisation préalable et à un partage des avantages, dans le cadre du {{Protocole de Nagoya|Accord international de 2010 sur l'accès aux ressources génétiques et le partage juste et équitable des avantages découlant de leur utilisation.}}. L'enjeu n'est donc plus seulement de consulter les communautés, mais de garantir que leur consentement soit effectivement recueilli et vérifié.`,
      ),
    ]),
    chapitre("ibogaine", "Chapitre : iboga ou ibogaïne ?", [
      texte("nav", "Nom dans le sommaire", "Iboga ou ibogaïne ?"),
      texte("titre", "Titre", "Iboga ou ibogaïne ?"),
      texte("iboga_kicker", "Carte 1 : surtitre", "L'iboga"),
      texte("iboga_titre", "Carte 1 : titre", "La plante et le patrimoine"),
      markdown("iboga_texte", "Carte 1 : texte", "Un petit arbre, des savoirs, des rites et des communautés. Patrimoine stratégique national depuis le décret n°0239 du 22 mai 2026."),
      texte("ibogaine_kicker", "Carte 2 : surtitre", "L'ibogaïne"),
      markdown("ibogaine_titre", "Carte 2 : titre", "Une {{molécule|Alcaloïde présent dans la racine de l'iboga.}} étudiée à l'étranger"),
      markdown(
        "ibogaine_texte",
        "Carte 2 : texte",
        "Extraite de la racine, elle fait l'objet de recherches hors du Gabon. Son étude ne peut se faire sans le consentement des détenteurs des savoirs ni sans partage des bénéfices. Toute appropriation sans accord relève de la {{biopiraterie|Appropriation de ressources biologiques ou de savoirs traditionnels sans consentement ni partage des bénéfices.}}.",
      ),
      markdown("avertissement", "Avertissement", "BOTF ne donne aucune information sur la consommation, le dosage ou l'achat. [Consulter la FAQ](/faq)"),
    ]),
    {
      id: "suite",
      libelle: "Boutons de fin de page",
      champs: [
        bouton("bouton1", "Bouton principal", { libelle: "Notre plaidoyer", url: "/plaidoyer" }),
        bouton("bouton2", "Bouton secondaire", { libelle: "La voix des communautés", url: "/temoignages" }),
      ],
    },
  ],
};

export const plante: PageRegistre = {
  cle: "plante",
  libelle: "L'iboga : protéger la plante",
  chemin: "iboga/plante",
  groupe: "pages",
  sections: [
    banniere({
      kicker: "L'iboga",
      titre: "Protéger la plante",
      texte: "Domestiquer, replanter, tracer : BOTF réduit la pression sur les pieds sauvages avec les villages partenaires.",
      photo: "banniere-plante",
      alt: "Jeunes plants d'iboga dans une plantation",
      legende: "Plantation d'iboga de l'association Opango Motsi, Saint-Martin, avril 2022",
    }),
    {
      id: "domestication",
      libelle: "Domestication",
      champs: [
        texte("kicker", "Surtitre", "01 · Domestication"),
        texte("titre", "Titre", "Des pieds domestiqués pour soulager la forêt"),
        texteLong("texte", "Texte", "Les villages partenaires cultivent l'iboga en pépinière. Chaque pied domestiqué est un pied sauvage qui reste en terre jusqu'à maturité."),
      ],
    },
    { id: "chiffres", libelle: "Chiffres de la rubrique « Plante »", aide: "Les chiffres se gèrent dans « Contenus › Chiffres clés ».", champs: [] },
    {
      id: "sites",
      libelle: "Sites de plantation (carte)",
      champs: [
        texte("kicker", "Surtitre", "02 · Sites de plantation"),
        texte("titre", "Titre", "Où poussent les pieds domestiqués"),
        texte("note", "Note sous la liste", "Positions publiées à l'échelle du village."),
        bouton("bouton", "Bouton", { libelle: "Ouvrir la carte complète →", url: "/projets?domaine=agroforesterie-iboga" }),
      ],
    },
    {
      id: "menaces",
      libelle: "Les menaces",
      champs: [
        texte("kicker", "Surtitre", "03 · Fiche"),
        texte("titre", "Titre", "Les menaces en 5 points"),
        liste(
          "menaces",
          "Menaces",
          [texte("titre", "Titre"), texteLong("texte", "Explication")],
          elements("menace", [
            { titre: "Surexploitation", texte: "Des pieds sauvages sont arrachés avant maturité, plus vite que la plante ne se renouvelle." },
            { titre: "Trafic", texte: "La racine quitte le pays par des circuits illégaux, sans traçabilité." },
            { titre: "Biopiraterie", texte: "Des brevets sont déposés sans consentement ni partage des bénéfices." },
            { titre: "Perte d'habitat", texte: "Le recul de la forêt réduit les zones où l'iboga pousse naturellement." },
            { titre: "Rupture de la transmission", texte: "Quand la ressource disparaît, les rites et les savoirs qui en dépendent sont fragilisés." },
          ]),
        ),
        bouton("bouton1", "Bouton principal", { libelle: "Protéger les savoirs →", url: "/iboga/savoirs" }),
        bouton("bouton2", "Bouton secondaire", { libelle: "Financer une pépinière", url: "/agir" }),
      ],
    },
  ],
};

const TEXTES_JURIDIQUES = elements("texte-juridique", [
  {
    niveau: "INTERNATIONAL · ONU",
    date: "2007",
    nom: "Déclaration des Nations unies sur les droits des peuples autochtones (UNDRIP)",
    objet: "Affirme le droit des peuples autochtones à l'autodétermination, à leurs cultures, à leurs médecines traditionnelles et au consentement libre, préalable et éclairé.",
    iboga: "Les communautés ne sont pas de simples parties prenantes : elles ont autorité sur les savoirs, les rites et les remèdes sacrés liés à l'iboga.",
    lien1: { libelle: "Texte officiel (FR)", url: "https://www.un.org/esa/socdev/unpfii/documents/DRIPS_fr.pdf" },
    lien2: { libelle: "Official text (EN)", url: "https://www.un.org/development/desa/indigenouspeoples/wp-content/uploads/sites/19/2018/11/UNDRIP_E_web.pdf" },
  },
  {
    niveau: "INTERNATIONAL · CDB",
    date: "2010",
    nom: "Convention sur la diversité biologique : Protocole de Nagoya",
    objet: "Accès aux ressources génétiques et partage juste et équitable des avantages découlant de leur utilisation.",
    iboga: "Toute utilisation de l'iboga ou des savoirs associés exige le consentement préalable des détenteurs et un accord de partage des avantages.",
    lien1: { libelle: "Texte officiel (FR)", url: "https://www.cbd.int/abs/doc/protocol/nagoya-protocol-fr.pdf" },
    lien2: { libelle: "Official text (EN)", url: "https://www.cbd.int/abs/doc/protocol/nagoya-protocol-en.pdf" },
  },
  {
    niveau: "INTERNATIONAL · OMPI",
    date: "Mai 2024",
    nom: "Traité de l'OMPI sur la propriété intellectuelle, les ressources génétiques et les savoirs traditionnels associés",
    objet: "Oblige les demandeurs de brevet à déclarer l'origine des ressources génétiques et des savoirs traditionnels associés.",
    iboga: "Un outil de plus pour surveiller ou contester les brevets fondés sur l'iboga ou sur des savoirs Bwete.",
    lien1: { libelle: "Présentation du traité (OMPI)", url: "https://www.wipo.int/publications/en/details.jsp?id=4504" },
    lien2: { libelle: "", url: "" },
  },
  {
    niveau: "INTERNATIONAL · DROIT ÉMERGENT",
    date: "Depuis 2008",
    nom: "Lois sur les droits de la nature",
    objet: "Reconnaissent aux écosystèmes des droits ou une qualité pour agir en justice (Équateur, Bolivie, collectivités locales aux États-Unis).",
    iboga: "Peuvent appuyer la protection des espèces, des forêts et des territoires d'importance culturelle contre l'exploitation.",
    lien1: { libelle: "", url: "" },
    lien2: { libelle: "", url: "" },
  },
  {
    niveau: "NATIONAL · GABON",
    date: "22 mai 2026",
    nom: "Décret n° 0239/PR/MJSRCAVA",
    objet: "L'iboga est reconnu patrimoine stratégique national.",
    iboga: "L'accès à l'iboga et aux savoirs associés est soumis à une autorisation préalable et à un partage des avantages.",
    lien1: { libelle: "Journal officiel de la République gabonaise", url: DECRET_0239 },
    lien2: { libelle: "", url: "" },
  },
]);

export const savoirs: PageRegistre = {
  cle: "savoirs",
  libelle: "L'iboga : protéger les savoirs",
  chemin: "iboga/savoirs",
  groupe: "pages",
  sections: [
    banniere({
      kicker: "L'iboga",
      titre: "Protéger les savoirs",
      texte: "Les savoirs liés à l'iboga appartiennent aux communautés qui les transmettent. BOTF veille à ce qu'ils ne soient ni captés ni brevetés sans consentement.",
      photo: "banniere-savoirs",
      alt: "Deux membres de la communauté A2E en prière dans la forêt",
      legende: "Anicet Angoué et Joseph Esso Nang, membres de la communauté A2E de Minkouala, moment de prière avant prélèvement de l'iboga",
      cadrage: "50% 40%",
    }),
    {
      id: "cadres",
      libelle: "Cadres juridiques",
      champs: [
        texte("kicker", "Surtitre", "01 · Cadres juridiques"),
        texte("titre", "Titre", "Les textes qui fondent la protection"),
        texteLong("texte", "Introduction", "BOTF s'appuie sur le droit international et sur le droit gabonais pour défendre les savoirs liés à l'iboga."),
        liste(
          "textes",
          "Textes de référence",
          [
            texte("niveau", "Niveau (ex. INTERNATIONAL · ONU)"),
            texte("date", "Date"),
            texte("nom", "Nom du texte"),
            texteLong("objet", "Objet"),
            texteLong("iboga", "Pour l'iboga"),
            bouton("lien1", "Lien 1"),
            bouton("lien2", "Lien 2"),
          ],
          TEXTES_JURIDIQUES,
        ),
        texte("imcf_kicker", "Note IMCF : surtitre", "Note d'information · Fonds IMCF"),
        texte("imcf_titre", "Note IMCF : titre", "Cadres juridiques internationaux soutenant les peuples autochtones et les savoirs traditionnels"),
        markdown("imcf_texte", "Note IMCF : texte", "Analyse des quatre piliers présentés ci-dessus par l'[Indigenous Medicine Conservation Fund](https://imc.fund/)."),
      ],
    },
    {
      id: "actions",
      libelle: "Transmission, veille brevets, bourses",
      champs: [
        texte("transmission_titre", "Transmission : titre", "Transmission"),
        texteLong("transmission_texte", "Transmission : texte", "Soutien aux temples et aux gardiens dans la transmission aux jeunes générations."),
        texte("brevets_titre", "Veille brevets : titre", "Veille brevets"),
        markdown("brevets_texte", "Veille brevets : texte (après le nombre de brevets)", `Panorama mondial des brevets établi par [Porta Sophia](${PORTA_SOPHIA}) pour BOTF et le fonds IMCF.`),
        texte("brevets_rapport", "Veille brevets : lien du rapport", "Lire le rapport sur les brevets (PDF, FR et EN)"),
        texte("bourses_titre", "Bourses : titre", "Bourses et soutien social"),
        texteLong("bourses_texte", "Bourses : texte sans chiffre publié", "Bourses scolaires et soutien aux familles des communautés partenaires."),
      ],
    },
    {
      id: "signalement",
      libelle: "Signaler une exploitation illégale",
      champs: [
        texte("kicker", "Surtitre", "02 · Alerte"),
        texte("titre", "Titre", "Signaler une exploitation illégale"),
        texteLong(
          "texte",
          "Texte",
          "Trafic de racines, brevet suspect, recherche sans consentement, vente en ligne : chaque signalement est examiné par l'équipe de veille de BOTF et, si nécessaire, transmis aux autorités compétentes.",
        ),
        texteLong("consignes", "Consignes (une par ligne)", "Le signalement peut être anonyme.\nNe vous mettez pas en danger pour recueillir une preuve.\nN'envoyez aucune image de rite sacré."),
      ],
    },
    {
      id: "suite",
      libelle: "Boutons de fin de page",
      champs: [
        bouton("bouton1", "Bouton principal", { libelle: "Notre plaidoyer →", url: "/plaidoyer" }),
        bouton("bouton2", "Bouton secondaire", { libelle: "Signer la charte", url: "/plaidoyer/vision#charte" }),
      ],
    },
  ],
};

