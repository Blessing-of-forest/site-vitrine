import { bouton, elements, image, liste, markdown, photoSite, texte, texteLong } from "../champs";
import type { PageRegistre } from "../types";

export const projets: PageRegistre = {
  cle: "projets",
  libelle: "Projets à impact et associations accompagnées",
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
        texte("titre", "Titre", "Projets à impact et associations accompagnées"),
        texteLong(
          "texte",
          "Note sur les localisations",
          "Les localisations sont publiées à l'échelle du village seulement, arrondies à environ un kilomètre. Celles des temples restent volontairement approximatives.",
        ),
      ],
    },
    {
      id: "intro",
      libelle: "Texte d'introduction (avant les axes)",
      champs: [
        markdown(
          "texte",
          "Texte",
          "Blessings of the Forest accompagne les communautés traditionnelles gabonaises autour de l'iboga : filière durable en permaculture, autonomisation économique, défense des droits fonciers et culturels, valorisation du patrimoine, et dialogue entre savoirs traditionnels, science et institutions.",
        ),
      ],
    },
    {
      id: "axes",
      libelle: "Les cinq axes d'action",
      aide: "Le bloc « Domestication » (chiffres et courbe) s'affiche sous le premier axe.",
      champs: [
        liste(
          "axes",
          "Axes",
          [texte("titre", "Titre"), markdown("texte", "Actions"), image("photo", "Photo"), texte("legende", "Légende de la photo")],
          elements("axe", [
            {
              titre: "Filière durable de l'iboga",
              texte:
                `- **Champs associatifs d'iboga en permaculture** : créer et accompagner des plantations communautaires selon des principes permacoles, pour une ressource préservée et cultivée durablement.
- **Amélioration du cadre de mise en œuvre du Protocole de Nagoya** : contribuer à un accès à l'iboga et un partage des avantages (APA) justes et équitables au profit des communautés détentrices des savoirs.`,
              photo: photoSite("projets-axe-1", "Une cultivatrice souriante présente un pied d'iboga dans une parcelle en forêt", "", [640, 1280]),
              legende: "",
            },
            {
              titre: "Autonomisation économique des communautés",
              texte:
                `- **Financement d'activités génératrices de revenus (AGR)** : soutenir des initiatives économiques portées par les communautés.
- **Valorisation de l'artisanat** : promouvoir et ouvrir des débouchés aux savoir-faire artisanaux locaux.
- **Transfert et renforcement de compétences** : former et outiller les membres des communautés (gestion, techniques agricoles, structuration de projets).`,
              photo: photoSite("projets-axe-2", "Deux membres d'une association partenaire filtrent du miel", "", [640, 1280]),
              legende: "",
            },
            {
              titre: "Structuration, droits et gouvernance",
              texte:
                `- **Regroupement des communautés en associations** : accompagner leur constitution en structures reconnues à l'échelle nationale et internationale.
- **Réappropriation foncière** : appuyer les communautés dans la sécurisation de leurs droits sur leurs terres.
- **Plaidoyer auprès des autorités gabonaises** : agir auprès de l'État et de l'administration pour faire progresser les droits des communautés autour de l'iboga.`,
              photo: photoSite("projets-axe-3", "Poignée de main officielle devant les drapeaux du Gabon", "", [640, 1280]),
              legende: "",
            },
            {
              titre: "Patrimoine culturel et traditions",
              texte:
                `- **Conservation et valorisation du patrimoine culturel** : préserver et transmettre les savoirs, pratiques et traditions liés à l'iboga.
- **Valorisation du patrimoine musical traditionnel gabonais** : documenter, diffuser et faire rayonner les musiques traditionnelles.
- **Soutien aux actions culturelles et sociales** : accompagner les initiatives menées au sein des communautés traditionnelles.`,
              photo: photoSite("projets-axe-4", "Enfants au visage peint de kaolin dansant lors d'une cérémonie traditionnelle", "", [640, 1280]),
              legende: "",
            },
            {
              titre: "Dialogue, savoirs et sensibilisation",
              texte:
                `- **Médiation interculturelle** : servir de passerelle entre les communautés traditionnelles, les pouvoirs publics et les réseaux internationaux.
- **Partenariats scientifiques** : collaborer avec des chercheurs et institutions dans le respect des savoirs traditionnels.
- **Communication, éducation et vulgarisation** : conférences, contenus pédagogiques et sensibilisation du grand public.`,
              photo: photoSite("projets-axe-5", "Table ronde de la conférence Americans for Ibogaine, un intervenant de BOTF au micro", "", [640, 1280]),
              legende: "",
            },
          ]),
          { max: 8 },
        ),
      ],
    },
    {
      id: "domestication",
      libelle: "Domestication (sous le premier axe)",
      aide: "Les chiffres (pieds domestiqués, progression, pictogrammes) se gèrent dans « Contenus › Chiffres clés », rubrique « Plante ».",
      champs: [
        texte("kicker", "Surtitre", "01 · Domestication"),
        texte("titre", "Titre", "Des pieds domestiqués pour :"),
        markdown(
          "texte",
          "Texte",
          `- préserver la biodiversité dans le domaine public ;
- permettre aux animaux de continuer à utiliser la ressource à leurs propres fins ;
- offrir une alternative au braconnage et structurer la filière aux profits des communautés ;
- garantir la continuité des rites initiatiques et des pratiques traditionnelles liées à l'iboga.`,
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
