// Contenus éditoriaux fixes, absents de l'API : repris du prototype et de l'ancien site
// (blessingsoftheforest.org, pages d'accueil et « About us »).

export const PARTENAIRES = [
  { nom: "IMCF", url: "https://www.imc.fund/" },
  { nom: "Ministère des Eaux et Forêts", url: "https://www.eaux-forets.gouv.ga/" },
  { nom: "Dr. Bronner's", url: "https://www.drbronner.com/blogs/our-community/all-one-international" },
  { nom: "Legacy Global", url: "https://legacyprograms.org/" },
  { nom: "Fondation Ma Bannière", url: "https://www.facebook.com/fondationmabanniereONZ" },
  { nom: "Terragnosis", url: "https://www.terragnosis.net/" },
  { nom: "ICEERS", url: "https://www.iceers.org/" },
  { nom: "Ebando", url: "https://www.ebando.org/index_en.php" },
  { nom: "Maison de l'Artemisia", url: "https://maison-artemisia.org/" },
  { nom: "AGATOUR", url: "https://www.facebook.com/agatour.gabon/about/" },
  { nom: "Space for Giants", url: "https://www.spaceforgiants.org/" },
  { nom: "Durabilis & Co Africa", url: "https://durabilisandco.com/" },
];

export const EQUIPE = [
  { nom: "Marie-Lou Miboka Aboghé", role: "Présidente de BOTF Gabon, membre fondatrice, parité et solidarité" },
  { nom: "Yann Guignon", role: "Vice-président, fondateur et codirecteur de BOTF CIC, coordination de BOTF Gabon" },
  { nom: "David Nassim", role: "Codirecteur de BOTF CIC, levée de fonds et relations internationales" },
  { nom: "Rudy Declercq", role: "Membre fondateur, trésorerie, comptabilité et ressources générales" },
  { nom: "Me Moubeyi Bouale", role: "Grand maître du rite Bwiti Missoko, conseiller spécial" },
  { nom: "Hugues Obiang Poitevin", role: "Fondateur de l'ONG Ebando, conseiller spécial" },
  { nom: "Ladislas Ndembet", role: "Président de Muyissi Environnement, suivi des projets du sud du Gabon" },
  { nom: "Claude Maganga Moussadji", role: "Climat et parité dans les projets du sud du Gabon" },
  { nom: "Judicaël Mboulou Mossala", role: "Secrétaire technique, outils de communication" },
  { nom: "Muriel Bitome", role: "Communication numérique, BOTF CIC France" },
];

export const ACTEURS = [
  {
    id: "chercheurs",
    label: "Chercheurs",
    attentes: [
      "Citer l'origine gabonaise des savoirs dans chaque publication.",
      "Obtenir le consentement préalable, libre et éclairé des communautés.",
      "Restituer les résultats aux communautés concernées.",
    ],
  },
  {
    id: "cliniques",
    label: "Cliniques ibogaïne",
    attentes: [
      "Refuser toute racine issue du trafic.",
      "Exiger une traçabilité complète des approvisionnements.",
      "Contribuer au retour de bénéfices vers les communautés gardiennes.",
    ],
  },
  {
    id: "entreprises",
    label: "Pharma et biotech",
    attentes: [
      "Déclarer l'origine des ressources et des savoirs dans les demandes de brevet.",
      "Appliquer les règles d'accès et de partage des avantages.",
      "Négocier avec les détenteurs des savoirs avant toute exploitation.",
    ],
  },
  {
    id: "institutions",
    label: "Institutions internationales",
    attentes: [
      "Reconnaître l'iboga comme patrimoine du Gabon.",
      "Soutenir la protection des savoirs traditionnels à l'OMPI.",
      "Associer les communautés Bwete aux instances de décision.",
    ],
  },
  {
    id: "medias",
    label: "Médias",
    attentes: ["Distinguer l'iboga, plante et patrimoine, de l'ibogaïne, molécule.", "Ne publier aucune image de rite sacré.", "Donner la parole aux communautés."],
  },
  {
    id: "bailleurs",
    label: "Bailleurs",
    attentes: [
      "Financer la tenue des Assises nationales.",
      "Soutenir la création de la Fédération nationale Bwete Mombe.",
      "Financer les programmes de terrain sur plusieurs années.",
    ],
  },
];

export const MENACES = [
  ["Surexploitation", "Des pieds sauvages sont arrachés avant maturité, plus vite que la plante ne se renouvelle."],
  ["Trafic", "La racine quitte le pays par des circuits illégaux, sans traçabilité."],
  ["Biopiraterie", "Des brevets sont déposés sans consentement ni partage des bénéfices."],
  ["Perte d'habitat", "Le recul de la forêt réduit les zones où l'iboga pousse naturellement."],
  ["Rupture de la transmission", "Quand la ressource disparaît, les rites et les savoirs qui en dépendent sont fragilisés."],
];

export const TEXTES_JURIDIQUES = [
  {
    niveau: "INTERNATIONAL · CDB",
    date: "2010",
    nom: "Protocole de Nagoya",
    objet: "Protocole à la Convention sur la diversité biologique sur l'accès aux ressources génétiques et le partage juste et équitable des avantages.",
    iboga: "Toute utilisation de l'iboga ou des savoirs associés exige le consentement préalable des détenteurs et un accord de partage des avantages.",
    motif: /nagoya/i,
  },
  {
    niveau: "INTERNATIONAL · OMPI",
    date: "Mai 2024",
    nom: "Traité GRATK",
    objet: "Traité de l'OMPI sur la propriété intellectuelle, les ressources génétiques et les savoirs traditionnels associés.",
    iboga: "Les demandes de brevet fondées sur l'iboga ou sur des savoirs Bwete doivent en déclarer l'origine.",
    motif: /gratk|ompi|wipo/i,
  },
  {
    niveau: "NATIONAL · GABON",
    date: "22 mai 2026",
    nom: "Décret n°0239",
    objet: "L'iboga est reconnu patrimoine stratégique national.",
    iboga: "Base juridique nationale pour encadrer la récolte, la circulation et l'exportation de la plante.",
    motif: /0239|décret|decret/i,
  },
];
