import { textes } from "~/lib/i18n";

import { adresse, bouton, elements, image, liste, nombre, photoSite, texte, texteLong } from "../champs";
import type { PageRegistre } from "../types";

const SCENES = elements("scene", [
  {
    k: "01 · La plante",
    titre: "Un petit arbre du sous-bois, lent à grandir",
    texte:
      "Tabernanthe iboga pousse dans le sous-bois des forêts d'Afrique centrale. Sa racine est au cœur des traditions Bwete. Un pied met plusieurs années à atteindre sa maturité : chaque pied arraché trop tôt est une perte durable.",
    legende: "Delphine Angue Minko et une jeune fille, plantation de jeunes plants d'iboga, association Ebyeng Edzuameniene (A2E)",
    photo: photoSite("recit-plante", "Plantation de jeunes plants d'iboga avec l'association A2E", "", [640, 1280]),
    cadrage: "42% 60%",
    lien1: { libelle: "Guide de plantation", url: "document:guide" },
    lien2: { libelle: "Fiche A2E", url: "/projets/ebyeng-edzuameniene" },
    points: "",
    bouton1: { libelle: "", url: "" },
    bouton2: { libelle: "", url: "" },
  },
  {
    k: "02 · Les communautés Bwete",
    titre: "Des gardiens, des rites, une transmission",
    texte:
      "Le Bwete est une tradition spirituelle et initiatique transmise de génération en génération au Gabon. Missoko, Dissumba, Babongo, Benga/Myènè, Fang : chaque tradition garde ses lieux, ses savoirs et ses gardiens.",
    legende: "Maître Moubeyi Bouale, représentant l'ONG Maghanga Ma Nzambé, déclaration à Psychedelic Science 2025",
    photo: photoSite("recit-communautes", "Maître Moubeyi Bouale et des membres des communautés Bwete", "", [640, 1280]),
    cadrage: "50% 55%",
    lien1: { libelle: "Voir la déclaration", url: "/temoignages#maitre-moubeyi-bouale-psychedelic-science-2025" },
    lien2: { libelle: "Fiche Maghanga Ma Nzambé", url: "/projets/maghanga-ma-nzambe" },
    points: "",
    bouton1: { libelle: "", url: "" },
    bouton2: { libelle: "", url: "" },
  },
  {
    k: "03 · Les menaces",
    titre: "Une plante convoitée, des droits ignorés",
    texte: "La demande étrangère pèse sur la ressource et sur les savoirs qui l'entourent.",
    legende: "Petit arbre d'iboga portant des fruits, à hauteur d'un jeune garçon",
    photo: photoSite("recit-menaces", "Petit arbre d'iboga portant des fruits", "", [640, 1280]),
    cadrage: "38% 50%",
    lien1: { libelle: "", url: "" },
    lien2: { libelle: "", url: "" },
    points:
      "Surexploitation | Des pieds sauvages sont arrachés avant maturité.\nTrafic | La racine quitte le pays par des circuits illégaux.\nBiopiraterie | Des brevets sont déposés sans consentement ni partage des bénéfices.",
    bouton1: { libelle: "", url: "" },
    bouton2: { libelle: "", url: "" },
  },
  {
    k: "04 · Le plaidoyer de BOTF",
    titre: "Porter la voix des communautés là où se prennent les décisions",
    texte:
      "BOTF défend l'iboga, les savoirs traditionnels et les droits des communautés Bwete auprès des institutions gabonaises et internationales. Le décret n°0239 du 22 mai 2026 fait de l'iboga un patrimoine stratégique national.",
    legende: "Plaidoyer de Maître Moubeyi Bouale, président de Maghanga Ma Nzambé, conférence d'Aspen, novembre 2025",
    photo: photoSite("recit-plaidoyer", "Maître Moubeyi Bouale en conférence à Aspen", "", [640, 1280]),
    cadrage: "50% 25%",
    lien1: { libelle: "", url: "" },
    lien2: { libelle: "", url: "" },
    points: "",
    bouton1: { libelle: "Voir notre plaidoyer", url: "/plaidoyer" },
    bouton2: { libelle: "Les jalons du plaidoyer", url: "/plaidoyer#frise" },
  },
]);

const PORTES = elements("porte", [
  { qui: "Institutions gabonaises", quoi: "Le décret, les notes de position, les Assises nationales.", vers: "/plaidoyer" },
  { qui: "Communautés", quoi: "Les associations partenaires et la parole des communautés.", vers: "/temoignages" },
  { qui: "Chercheurs et cliniques", quoi: "Ce que BOTF attend de la recherche et des cliniques.", vers: "/plaidoyer/vision?acteur=chercheurs#acteurs" },
  { qui: "Organisations partenaires", quoi: "Rejoindre le réseau et signer la charte.", vers: "/agir?onglet=partenaire" },
  { qui: "Bailleurs", quoi: "Les priorités à financer en 2026-2027.", vers: "/plaidoyer/vision?acteur=bailleurs#acteurs" },
  { qui: "Médias", quoi: "Revue de presse, kit média, contacts.", vers: "/actualites?type=presse" },
  { qui: "Jeunesse", quoi: "Transmission des savoirs, bourses, engagement.", vers: "/iboga/protection" },
]);

const logo = (nom: string) => ({ url: `/partenaires/${nom}.webp`, alt: "" });
const PARTENAIRES = elements("partenaire", [
  { nom: "IMCF", logo: logo("imcf"), url: "https://imc.fund/" },
  { nom: "Ancestral Heart", logo: logo("ancestral-heart"), url: "https://www.ancestralheart.com/" },
  { nom: "Terragnosis", logo: logo("terragnosis"), url: "https://www.terragnosis.net/" },
  { nom: "Conservation Justice", logo: logo("conservation-justice"), url: "http://www.conservation-justice.org/fr/" },
  { nom: "Ebando", logo: logo("ebando"), url: "https://www.ebando.org/" },
  { nom: "Maghanga Ma Nzambé", logo: logo("maghanga"), url: "/projets/maghanga-ma-nzambe" },
  { nom: "Space for Giants", logo: logo("space-for-giants"), url: "https://www.spaceforgiants.org/" },
  { nom: "Ministère des Eaux et Forêts", logo: logo("ministere-eaux-forets"), url: "https://www.eaux-forets.gouv.ga/" },
  { nom: "Mbolo Tours", logo: logo("mbolo-tours"), url: "https://www.facebook.com/MBOLOTOURS.afi" },
  { nom: "Fondation Ma Bannière", logo: logo("ma-banniere"), url: "https://www.facebook.com/fondationmabanniereONZ" },
  { nom: "Dr. Bronner's", logo: logo("dr-bronner"), url: "https://www.drbronner.com/" },
  { nom: "Legacy Global", logo: logo("legacy-global"), url: "https://legacyprograms.org/" },
  { nom: "ICEERS", logo: logo("iceers"), url: "https://www.iceers.org/" },
  { nom: "ANPN, Parcs nationaux du Gabon", logo: logo("anpn"), url: "https://parcsgabon.com/" },
  { nom: "One Song One Earth", logo: logo("one-song-one-earth"), url: "https://www.onesong1earth.org/" },
  { nom: "Gabon Untouched", logo: logo("gabon-untouched"), url: "https://gabonuntouched.org/" },
  { nom: "Maison de l'Artemisia", logo: logo("maison-artemisia"), url: "https://maison-artemisia.org/" },
  { nom: "AGATOUR", logo: logo("agatour"), url: "https://agatour.mebodorichard.com/" },
  { nom: "Durabilis & Co Africa", logo: logo("durabilis"), url: "https://durabilisandco.com/" },
]);

const lienAide = "Adresse d'une page du site (« /plaidoyer ») ou d'un autre site (« https://… »). « document:guide » : le dernier guide de la bibliothèque.";

export const accueil: PageRegistre = {
  cle: "accueil",
  libelle: "Accueil",
  chemin: "",
  groupe: "pages",
  sections: [
    {
      id: "hero",
      libelle: "Bandeau d'accueil (vidéo)",
      fixe: true,
      champs: [
        texte("kicker", "Surtitre", "ONG gabonaise de plaidoyer · Iboga · Savoirs · Droits"),
        texte("titre", "Titre", textes("fr").devise, { defauts: { en: textes("en").devise, es: textes("es").devise } }),
        texteLong(
          "texte",
          "Sous-titre",
          "Conserver, Préserver, Valoriser Durablement et Équitablement le Patrimoine Culturel/Naturel des Peuples du Gabon",
          {
            defauts: {
              en: "Conserving, Preserving and Sustainably and Equitably Promoting the Cultural and Natural Heritage of the Peoples of Gabon",
              es: "Conservar, Preservar y Valorizar de forma Sostenible y Equitativa el Patrimonio Cultural y Natural de los Pueblos de Gabón",
            },
          },
        ),
        bouton("bouton1", "Bouton principal", { libelle: "Comprendre l'enjeu", url: "/iboga" }, { aide: lienAide }),
        bouton("bouton2", "Bouton secondaire", { libelle: "Notre plaidoyer", url: "/plaidoyer" }),
        texte("video", "Vidéo de fond (lien ou identifiant YouTube)", "GSs-BVy2MC0", { traduit: false }),
        nombre("debut", "Début de la vidéo (secondes)", 0),
        texte("credit", "Crédit de la vidéo", "Vidéo : Maître Moubeyi Bouale, Psychedelic Science 2025"),
        texte("defilement", "Invitation à faire défiler", "↓ Faire défiler · 4 scènes"),
      ],
    },
    {
      id: "recit",
      libelle: "Récit en scènes (photos qui défilent)",
      champs: [
        liste(
          "scenes",
          "Scènes",
          [
            texte("k", "Numéro et thème"),
            texte("titre", "Titre"),
            texteLong("texte", "Texte"),
            image("photo", "Photo"),
            texte("cadrage", "Cadrage de la photo (x% y%)", "50% 50%", { traduit: false }),
            texte("legende", "Légende de la photo"),
            bouton("lien1", "Lien sous la légende", undefined, { aide: lienAide }),
            bouton("lien2", "Second lien sous la légende"),
            texteLong("points", "Points clés (un par ligne : « Titre | explication »)"),
            bouton("bouton1", "Bouton principal"),
            bouton("bouton2", "Bouton secondaire"),
          ],
          SCENES,
          { max: 8 },
        ),
      ],
    },
    {
      id: "decret",
      libelle: "Encart du décret",
      champs: [
        texte("kicker", "Surtitre", "Décret n°0239 du 22 mai 2026"),
        texte("titre", "Titre", "L'iboga, patrimoine stratégique national."),
        texteLong("texte", "Texte", "", { aide: "Vide : le texte du jalon du décret dans la frise du plaidoyer." }),
        texte("bouton_pdf", "Bouton de téléchargement", "Télécharger le décret (PDF)"),
        bouton("bouton", "Second bouton", { libelle: "Voir la frise du plaidoyer", url: "/plaidoyer#frise" }),
      ],
    },
    {
      id: "chiffres",
      libelle: "Chiffres clés",
      aide: "Les chiffres eux-mêmes se gèrent dans « Contenus › Chiffres clés ».",
      champs: [texte("titre", "Titre", "L'ancrage terrain, en chiffres"), texte("rapports", "Dernière case (sans rapport publié)", "Rapports et ressources de BOTF")],
    },
    {
      id: "actualite_carte",
      libelle: "Événement et carte des projets",
      champs: [
        texte("evenement", "Surtitre : événement à venir", "Prochain événement"),
        texte("derniere", "Surtitre : sinon, dernière actualité", "Dernière actualité"),
        texte("bouton_evenement", "Bouton : événement", "Suivre l'événement"),
        texte("bouton_actualite", "Bouton : actualité", "Lire l'actualité"),
        bouton("soutenir", "Bouton de soutien", { libelle: "Soutenir BOTF", url: "/agir" }),
        texte("carte", "Surtitre de la carte", "Annuaire des projets"),
        texte("carte_lien", "Lien de la carte", "Explorer la carte →"),
      ],
    },
    {
      id: "portes",
      libelle: "« Vous êtes… » (accès par public)",
      champs: [
        texte("titre", "Titre", "Vous êtes…"),
        liste("portes", "Publics", [texte("qui", "Public"), texte("quoi", "Description"), adresse("vers", "Page de destination")], PORTES, { max: 12 }),
      ],
    },
    {
      id: "video",
      libelle: "BOTF en vidéo",
      champs: [
        texte("titre", "Titre", "BOTF en vidéo"),
        adresse("url", "Lien de la vidéo (YouTube ou Vimeo)", "https://www.youtube.com/watch?v=tAc2LCcZ4cU"),
        texte("titre_video", "Titre de la vidéo", "Conservation au Gabon : l'action de Blessings of the Forest pour l'iboga et la biodiversité"),
        texte("mention", "Mention sur la vignette", "Vidéo sous-titrée · YouTube · chargement au clic"),
        bouton("tous", "Lien vers toutes les vidéos", { libelle: "Toutes les vidéos de BOTF", url: "https://www.youtube.com/@blessingsoftheforest/videos" }),
      ],
    },
    {
      id: "partenaires",
      libelle: "Partenaires",
      champs: [
        texte("titre", "Titre", "Ils nous accompagnent"),
        liste(
          "partenaires",
          "Partenaires",
          [texte("nom", "Nom", "", { traduit: false }), image("logo", "Logo (carré, fond blanc)"), adresse("url", "Site ou page du partenaire")],
          PARTENAIRES,
          { max: 40 },
        ),
      ],
    },
  ],
};

export const AIDE_LIEN = lienAide;
