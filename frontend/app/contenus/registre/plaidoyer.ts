import { bouton, elements, image, liste, photoSite, texte, texteLong } from "../champs";
import type { PageRegistre } from "../types";
import { banniere } from "./iboga";

const RENCONTRES = elements("rencontre", [
  {
    photo: photoSite("plaidoyer-1", "Jonathan Dickinson, Yann Guignon et Guy Bertrand Mapangou au CESEC", "", [640, 1280]),
    titre: "Rencontre avec Ambio Life Sciences et le CESEC, octobre 2026",
    legende:
      "Jonathan Dickinson, directeur général d'Ambio Life Sciences, Yann Guignon, président de Blessings Of The Forest, et Guy Bertrand Mapangou, président du Conseil économique, social, environnemental et culturel (CESEC) du Gabon.",
    cadrage: "50% 50%",
  },
  {
    photo: photoSite("plaidoyer-2", "Visite de la zone économique spéciale de Nkok", "", [640, 1280]),
    titre: "Visite de la zone économique spéciale de Nkok, juillet 2026",
    legende:
      "Yann Guignon et Guy Bertrand Mapangou, président du CESEC, aux côtés des chercheurs américains Dr Joseph Peter Barsuglia et Tricia Eastman, lors de la visite d'une usine pharmaceutique.",
    cadrage: "50% 35%",
  },
  {
    photo: photoSite("plaidoyer-3", "Audience au CESEC du Gabon", "", [640, 1280]),
    titre: "Audience au CESEC du Gabon, juillet 2026",
    legende: "Guy Bertrand Mapangou, Yann Guignon, Dr Joseph Peter Barsuglia et Tricia Eastman lors d'une rencontre avec le CESEC, facilitée par Blessings Of The Forest.",
    cadrage: "50% 50%",
  },
  {
    photo: photoSite("plaidoyer-4", "Yann Guignon à la conférence d'Aspen", "", [640, 1280]),
    titre: "Conférence d'Aspen, novembre 2025",
    legende: "Yann Guignon, président de Blessings Of The Forest, lors de la conférence d'Aspen.",
    cadrage: "50% 50%",
  },
  {
    photo: photoSite("plaidoyer-5", "Maître Moubeyi Bouale et S.E. Noël Nelson Messone à Aspen", "", [640, 1280]),
    titre: "Rencontre diplomatique à Aspen, novembre 2025",
    legende: "Maître Moubeyi Bouale, président de Maghanga Ma Nzambé, aux côtés de S.E. Noël Nelson Messone, ambassadeur du Gabon aux États-Unis.",
    cadrage: "50% 25%",
  },
  {
    photo: photoSite("plaidoyer-6", "Yann Guignon et S.E. Zita Oligui Nguema", "", [640, 1280]),
    titre: "Rencontre avec la Première dame du Gabon, août 2025",
    legende: "Yann Guignon, président de Blessings Of The Forest, aux côtés de S.E. Zita Oligui Nguema, Première dame du Gabon, lors d'une audience.",
    cadrage: "50% 30%",
  },
]);

export const champsGalerie = [image("photo", "Photo"), texte("titre", "Titre"), texteLong("legende", "Légende"), texte("cadrage", "Cadrage (x% y%)", "50% 50%", { traduit: false })];

export const plaidoyer: PageRegistre = {
  cle: "plaidoyer",
  libelle: "Plaidoyer : notre plaidoyer",
  chemin: "plaidoyer",
  groupe: "pages",
  sections: [
    banniere({
      kicker: "Notre plaidoyer",
      titre: "Faire de la protection de l'iboga une politique publique",
      texte: "BOTF agit auprès des institutions gabonaises et internationales pour que la plante, les savoirs et les droits des communautés Bwete soient reconnus et protégés par la loi.",
      photo: "banniere-plaidoyer",
      alt: "Yann Guignon et S.E. Zita Oligui Nguema se serrent la main",
      legende: "Yann Guignon, président de Blessings Of The Forest, aux côtés de S.E. Zita Oligui Nguema, Première dame du Gabon",
      cadrage: "70% 30%",
    }),
    {
      id: "axes",
      libelle: "Axes d'action",
      champs: [
        texte("titre", "Titre", "Cinq axes d'action"),
        liste(
          "axes",
          "Axes",
          [texte("titre", "Titre"), texteLong("texte", "Texte", "", { aide: "« {temples} » est remplacé par le nombre de temples de la coalition (chiffres clés)." })],
          elements("axe", [
            { titre: "Sensibilisation", texte: "Informer le public gabonais et international sur les enjeux de l'iboga. Tournée nationale, réseaux sociaux, médias." },
            { titre: "Lobbying et protection", texte: "Obtenir des textes de loi, des contrôles et des moyens. Veille sur les brevets et lutte contre la biopiraterie." },
            { titre: "Transfert de connaissances", texte: "Soutenir la transmission entre générations et documenter, avec consentement, ce qui peut l'être." },
            { titre: "Médiation", texte: "Réunir temples, communautés et autorités. Coalition nationale de {temples} temples." },
            { titre: "Construction de ponts", texte: "Relier les communautés gabonaises aux chercheurs, cliniques et institutions à l'étranger, sur des bases équitables." },
          ]),
        ),
      ],
    },
    {
      id: "rencontres",
      libelle: "Galerie des rencontres",
      champs: [
        texte("titre", "Titre", "Rencontres et partenaires"),
        texteLong(
          "texte",
          "Introduction",
          "Institutions gabonaises, représentants diplomatiques, chercheurs et partenaires internationaux : BOTF porte la voix des communautés là où se prennent les décisions.",
        ),
        liste("photos", "Photos", champsGalerie, RENCONTRES, { max: 24 }),
      ],
    },
    { id: "frise", libelle: "Frise des jalons", aide: "Les jalons se gèrent dans « Contenus › Jalons du plaidoyer ».", champs: [texte("titre", "Titre", "Les jalons du plaidoyer")] },
    {
      id: "chantiers",
      libelle: "Ce qui reste à obtenir",
      champs: [
        texte("titre", "Titre", "Ce qui reste à obtenir"),
        texte("texte", "Phrase de soutien", "Chacun peut être soutenu."),
        bouton("bouton", "Bouton", { libelle: "Soutenir ces chantiers", url: "/agir" }),
      ],
    },
    { id: "international", libelle: "Interventions internationales", champs: [texte("titre", "Titre", "Interventions internationales")] },
    {
      id: "documents",
      libelle: "Documents de position",
      champs: [
        texte("titre", "Titre", "Documents de position"),
        texte("vide", "Texte sans document", "Les documents de position seront publiés ici."),
        bouton("bouton", "Bouton", { libelle: "Vision et appel international →", url: "/plaidoyer/vision" }),
      ],
    },
  ],
};

const ACTEURS = elements("acteur", [
  {
    id: "chercheurs",
    label: "Chercheurs",
    attentes:
      "Citer l'origine gabonaise des savoirs dans chaque publication.\nObtenir le consentement préalable, libre et éclairé des communautés.\nRestituer les résultats aux communautés concernées.",
  },
  {
    id: "cliniques",
    label: "Cliniques ibogaïne",
    attentes: "Refuser toute racine issue du trafic.\nExiger une traçabilité complète des approvisionnements.\nContribuer au retour de bénéfices vers les communautés gardiennes.",
  },
  {
    id: "entreprises",
    label: "Pharma et biotech",
    attentes:
      "Déclarer l'origine des ressources et des savoirs dans les demandes de brevet.\nAppliquer les règles d'accès et de partage des avantages.\nNégocier avec les détenteurs des savoirs avant toute exploitation.",
  },
  {
    id: "institutions",
    label: "Institutions internationales",
    attentes: "Reconnaître l'iboga comme patrimoine du Gabon.\nSoutenir la protection des savoirs traditionnels à l'OMPI.\nAssocier les communautés Bwete aux instances de décision.",
  },
  {
    id: "medias",
    label: "Médias",
    attentes: "Distinguer l'iboga, plante et patrimoine, de l'ibogaïne, molécule.\nNe publier aucune image de rite sacré.\nDonner la parole aux communautés.",
  },
  {
    id: "bailleurs",
    label: "Bailleurs",
    attentes: "Financer la tenue des Assises nationales.\nSoutenir la création de la Fédération nationale Bwete Mombe.\nFinancer les programmes de terrain sur plusieurs années.",
  },
]);

export const vision: PageRegistre = {
  cle: "vision",
  libelle: "Plaidoyer : vision et appel international",
  chemin: "plaidoyer/vision",
  groupe: "pages",
  sections: [
    banniere({
      kicker: "Vision et appel international",
      titre: "Ce qui doit changer",
      texte: "Quatre axes d'action pour que l'iboga reste une ressource protégée, et ses gardiens des partenaires à part entière.",
      photo: "banniere-vision",
      alt: "Fruits d'iboga sur un petit arbre",
      legende: "Fruits d'iboga, association Ebyeng Edzuameniene (A2E), septembre 2024",
      cadrage: "50% 55%",
    }),
    {
      id: "axes",
      libelle: "Aujourd'hui et demain (axes illustrés)",
      champs: [
        texte("aujourdhui", "Étiquette « Aujourd'hui »", "Aujourd'hui"),
        texte("demain", "Étiquette « Demain »", "Demain"),
        liste(
          "axes",
          "Axes",
          [image("photo", "Photo"), texte("cadrage", "Cadrage (x% y%)", "50% 50%", { traduit: false }), texteLong("avant", "Aujourd'hui"), texteLong("apres", "Demain")],
          elements("axe-vision", [
            {
              photo: photoSite("vision-1", "Une planteuse d'iboga forme un cœur avec ses mains au milieu des plants", "", [640, 1280]),
              cadrage: "50% 35%",
              avant: "L'iboga quitte le Gabon sans traçabilité.",
              apres: "Chaque filière est légale, suivie et contrôlée.",
            },
            {
              photo: photoSite("vision-2", "Portrait d'une personne au visage peint, parée de colliers de cauris", "", [640, 1280]),
              cadrage: "50% 30%",
              avant: "Des savoirs sont brevetés sans consentement.",
              apres: "Les détenteurs des savoirs consentent et partagent les bénéfices.",
            },
            {
              photo: photoSite("vision-3", "Un membre d'une communauté Bwete en forêt", "", [640, 1280]),
              cadrage: "50% 25%",
              avant: "Les communautés Bwete sont absentes des décisions.",
              apres: "Elles siègent là où se décide l'avenir de l'iboga.",
            },
            {
              photo: photoSite("vision-4", "Jeune pied d'iboga au sol, en forêt", "", [640, 1280]),
              cadrage: "50% 50%",
              avant: "La plante est récoltée avant maturité.",
              apres: "Les pieds domestiqués remplacent la cueillette sauvage.",
            },
          ]),
          { max: 8 },
        ),
      ],
    },
    {
      id: "acteurs",
      libelle: "Ce que BOTF attend de chacun",
      champs: [
        texte("titre", "Titre", "Ce que BOTF attend de chacun"),
        liste(
          "acteurs",
          "Acteurs",
          [
            texte("label", "Nom de l'onglet"),
            texte("id", "Identifiant (liens « ?acteur=… »)", "", { traduit: false }),
            texteLong("attentes", "Attentes (une par ligne)"),
          ],
          ACTEURS,
        ),
      ],
    },
    {
      id: "charte",
      libelle: "Signer la charte",
      champs: [
        texte("titre", "Titre", "Signer la charte"),
        texteLong(
          "texte",
          "Texte",
          "La charte engage votre organisation à respecter l'origine gabonaise de l'iboga, le consentement des communautés et le partage des bénéfices.",
        ),
        texte("signataires", "Titre de la liste", "Signataires"),
        texte("vide", "Sans signataire", "Aucune signature validée pour l'instant. Soyez la première organisation à s'engager."),
      ],
    },
  ],
};
