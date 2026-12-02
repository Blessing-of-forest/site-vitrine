// Contenus éditoriaux fixes, absents de l'API : repris du prototype et de l'ancien site
// (blessingsoftheforest.org, pages d'accueil et « About us »).

// Partenaires de la page « Our partners » de l'ancien site. Ordre demandé par BOTF : IMCF, Ancestral Heart
// et Terragnosis en tête, puis l'ordre de l'ancienne page. Logos dans public/partenaires/<logo>.webp.
// Un partenaire qui a une fiche sur le site (association) y renvoie : `interne` est alors un chemin du site.
export const PARTENAIRES: { nom: string; logo: string; url?: string; interne?: string }[] = [
  { nom: "IMCF", logo: "imcf", url: "https://imc.fund/" },
  { nom: "Ancestral Heart", logo: "ancestral-heart", url: "https://www.ancestralheart.com/" },
  { nom: "Terragnosis", logo: "terragnosis", url: "https://www.terragnosis.net/" },
  { nom: "Conservation Justice", logo: "conservation-justice", url: "http://www.conservation-justice.org/fr/" },
  { nom: "Ebando", logo: "ebando", url: "https://www.ebando.org/" },
  { nom: "Maghanga Ma Nzambé", logo: "maghanga", interne: "projets/maghanga-ma-nzambe" },
  { nom: "Space for Giants", logo: "space-for-giants", url: "https://www.spaceforgiants.org/" },
  { nom: "Ministère des Eaux et Forêts", logo: "ministere-eaux-forets", url: "https://www.eaux-forets.gouv.ga/" },
  { nom: "Mbolo Tours", logo: "mbolo-tours", url: "https://www.facebook.com/MBOLOTOURS.afi" },
  { nom: "Fondation Ma Bannière", logo: "ma-banniere", url: "https://www.facebook.com/fondationmabanniereONZ" },
  { nom: "Dr. Bronner's", logo: "dr-bronner", url: "https://www.drbronner.com/" },
  { nom: "Legacy Global", logo: "legacy-global", url: "https://legacyprograms.org/" },
  { nom: "ICEERS", logo: "iceers", url: "https://www.iceers.org/" },
  { nom: "ANPN, Parcs nationaux du Gabon", logo: "anpn", url: "https://parcsgabon.com/" },
  { nom: "One Song One Earth", logo: "one-song-one-earth", url: "https://www.onesong1earth.org/" },
  { nom: "Gabon Untouched", logo: "gabon-untouched", url: "https://gabonuntouched.org/" },
  { nom: "Maison de l'Artemisia", logo: "maison-artemisia", url: "https://maison-artemisia.org/" },
  { nom: "AGATOUR", logo: "agatour", url: "https://agatour.mebodorichard.com/" },
  { nom: "Durabilis & Co Africa", logo: "durabilis", url: "https://durabilisandco.com/" },
];

// Deux rangées de cinq (BOTF, 02/12/2026).
export const EQUIPE = [
  { nom: "Marie-Lou Miboka Aboghé", photo: "marie-lou-miboka", role: "Présidente de BOTF Gabon, membre fondatrice, parité et solidarité" },
  { nom: "Yann Guignon", photo: "yann-guignon", role: "Vice-président, fondateur et codirecteur de BOTF CIC, coordination de BOTF Gabon" },
  { nom: "David Nassim", photo: "david-nassim", role: "Codirecteur de BOTF CIC, levée de fonds et relations internationales" },
  { nom: "Rudy Declercq", photo: "rudy-declercq", role: "Membre fondateur, trésorerie, comptabilité et ressources générales" },
  { nom: "Judicaël Mboulou Mossala", photo: "judicael-mboulou", role: "Secrétaire technique, outils de communication" },
  { nom: "Me Moubeyi Bouale", photo: "moubeyi-bouale", role: "Grand maître du rite Bwiti Missoko, conseiller spécial" },
  { nom: "Hugues Obiang Poitevin", photo: "hugues-obiang", role: "Fondateur de l'ONG Ebando, conseiller spécial" },
  { nom: "Ladislas Ndembet", photo: "ladislas-ndembet", role: "Président de Muyissi Environnement, suivi des projets du sud du Gabon" },
  { nom: "Claude Maganga Moussadji", photo: "claude-maganga", role: "Climat et parité dans les projets du sud du Gabon" },
  { nom: "Muriel Bitome", photo: "muriel-bitome", role: "Communication numérique de BOTF CIC France (Durabilis & CO Africa)" },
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

// Liens officiels des textes de référence (adresses vérifiées le 30/10/2026).
export const DECRET_0239 = "https://journal-officiel.ga/22510-0239-pr-mjsrcava/";
export const PORTA_SOPHIA = "https://www.portasophia.org/";

// Cadres juridiques présentés dans la note d'information du fonds IMCF (UNDRIP, CDB et Protocole de Nagoya,
// traité de l'OMPI, droits de la nature), puis le décret gabonais. `motif` retrouve dans la bibliothèque
// un PDF déposé par BOTF quand le texte n'a pas de lien officiel.
export const TEXTES_JURIDIQUES: {
  niveau: string;
  date: string;
  nom: string;
  objet: string;
  iboga: string;
  liens: { texte: string; url: string }[];
  motif?: RegExp;
}[] = [
  {
    niveau: "INTERNATIONAL · ONU",
    date: "2007",
    nom: "Déclaration des Nations unies sur les droits des peuples autochtones (UNDRIP)",
    objet:
      "Affirme le droit des peuples autochtones à l'autodétermination, à leurs cultures, à leurs médecines traditionnelles et au consentement libre, préalable et éclairé.",
    iboga: "Les communautés ne sont pas de simples parties prenantes : elles ont autorité sur les savoirs, les rites et les remèdes sacrés liés à l'iboga.",
    liens: [
      { texte: "Texte officiel (FR)", url: "https://www.un.org/esa/socdev/unpfii/documents/DRIPS_fr.pdf" },
      { texte: "Official text (EN)", url: "https://www.un.org/development/desa/indigenouspeoples/wp-content/uploads/sites/19/2018/11/UNDRIP_E_web.pdf" },
    ],
  },
  {
    niveau: "INTERNATIONAL · CDB",
    date: "2010",
    nom: "Convention sur la diversité biologique : Protocole de Nagoya",
    objet: "Accès aux ressources génétiques et partage juste et équitable des avantages découlant de leur utilisation.",
    iboga: "Toute utilisation de l'iboga ou des savoirs associés exige le consentement préalable des détenteurs et un accord de partage des avantages.",
    liens: [
      { texte: "Texte officiel (FR)", url: "https://www.cbd.int/abs/doc/protocol/nagoya-protocol-fr.pdf" },
      { texte: "Official text (EN)", url: "https://www.cbd.int/abs/doc/protocol/nagoya-protocol-en.pdf" },
    ],
  },
  {
    niveau: "INTERNATIONAL · OMPI",
    date: "Mai 2024",
    nom: "Traité de l'OMPI sur la propriété intellectuelle, les ressources génétiques et les savoirs traditionnels associés",
    objet: "Oblige les demandeurs de brevet à déclarer l'origine des ressources génétiques et des savoirs traditionnels associés.",
    iboga: "Un outil de plus pour surveiller ou contester les brevets fondés sur l'iboga ou sur des savoirs Bwete.",
    liens: [{ texte: "Présentation du traité (OMPI)", url: "https://www.wipo.int/publications/en/details.jsp?id=4504" }],
  },
  {
    niveau: "INTERNATIONAL · DROIT ÉMERGENT",
    date: "Depuis 2008",
    nom: "Lois sur les droits de la nature",
    objet:
      "Reconnaissent aux écosystèmes des droits ou une qualité pour agir en justice (Équateur, Bolivie, collectivités locales aux États-Unis).",
    iboga: "Peuvent appuyer la protection des espèces, des forêts et des territoires d'importance culturelle contre l'exploitation.",
    liens: [],
  },
  {
    niveau: "NATIONAL · GABON",
    date: "22 mai 2026",
    nom: "Décret n° 0239/PR/MJSRCAVA",
    objet: "L'iboga est reconnu patrimoine stratégique national.",
    iboga: "L'accès à l'iboga et aux savoirs associés est soumis à une autorisation préalable et à un partage des avantages.",
    liens: [{ texte: "Journal officiel de la République gabonaise", url: DECRET_0239 }],
    motif: /0239/,
  },
];

// Membres d'honneur, avant l'équipe (page « About us » et fiches de l'ancien site).
export const MEMBRES_HONNEUR = [
  {
    nom: "Pr Jean Noël Gassita",
    dates: "1933 à 2022",
    photo: "gassita",
    role: "Président d'honneur de BOTF Gabon",
    texte: [
      "Docteur en pharmacologie et en pharmacognosie, il fut le premier Africain subsaharien membre associé de l'Académie nationale de médecine de Paris. Fondateur de l'Institut de pharmacopée et de médecine traditionnelle (IPHAMETRA) et conservateur de l'arboretum Raponda Walker, il collabore dès 1987 avec le chercheur américain Howard Lotsof sur l'ibogaïne.",
      "En 2009, il devient le parrain gabonais de Yann Guignon. En 2011, il parraine auprès des plus hautes autorités l'étude « État de l'iboga au Gabon et à l'international », qui a nourri la décision du Gabon de ratifier le Protocole de Nagoya. Il s'éteint en mars 2022, quelques jours après l'engagement du fonds IMCF aux côtés de BOTF.",
    ],
  },
  {
    nom: "Maître Atome Ribenga",
    dates: "1940 à 2022",
    photo: "atome-ribenga",
    role: "Maître initiateur du rite Bwiti Dissumba fang (« Biyeyem »)",
    texte: [
      "De son nom civil Marcelin Eyéné Abaga, il présidait le Cercle initiatique traditionnel du Bwiti (CITRAB). Ancien adjudant-chef de la Gendarmerie nationale et auteur de plusieurs ouvrages, il a consacré sa vie à faire reconnaître le Bwiti, notamment lors de débats télévisés à une heure de grande écoute.",
      "Père spirituel de Yann Guignon, qu'il initie en 2006 et nomme « Mwana Maghanga » (« fils des sciences »), il lui confie la mission de préserver les rites ancestraux du Gabon et de protéger l'iboga face aux intérêts des laboratoires internationaux. Il a soutenu BOTF jusqu'à sa disparition.",
    ],
  },
];

// Histoire de BOTF, résumée de la page « Our story » de l'ancien site.
// Frise « Notre histoire » fournie par BOTF (02/12/2026).
export const HISTOIRE = [
  { annee: "2004", texte: "Yann Guignon découvre le Gabon lors d'un projet de technologies éducatives, et entend parler pour la première fois de l'iboga et du Bwiti." },
  { annee: "2006", texte: "Il est initié au Bwiti par Maître Atome Ribenga, l'un des maîtres initiateurs les plus respectés du pays." },
  { annee: "2007", texte: "La France classe l'iboga comme stupéfiant. Invité sur RTG1, Yann Guignon explique cette interdiction au public gabonais et rencontre Hugues Obiang Poitevin, fondateur de l'ONG Ebando." },
  { annee: "2009", texte: "Installé à Libreville, il constitue pendant deux ans avec le Pr Jean Noël Gassita la plus grande base documentaire internationale sur l'iboga." },
  { annee: "2011", texte: "Une fondation gabonaise finance l'inventaire « État de l'iboga au Gabon et à l'international ». La même année, le Gabon est le premier pays au monde à ratifier le Protocole de Nagoya." },
  { annee: "2012", texte: "Le rapport est remis aux autorités : sans action rapide, l'iboga risque de disparaître du domaine public, pillé par des réseaux de braconnage au profit de laboratoires étrangers." },
  { annee: "2013", texte: "Le rapport devient le programme télévisé « Iboga : ça s'explique ». Le ministère de la Culture reconnaît officiellement le travail mené pour la sauvegarde de l'usage traditionnel de l'iboga." },
  { annee: "2014", texte: "À la conférence internationale de Durban, Yann Guignon défend pour la première fois la place du Gabon face aux chercheurs et aux cliniques. Il est reconnu « gardien de la tradition » par Maître Atome Ribenga." },
  { annee: "2015", texte: "Création de Blessings of the Forest CIC au Royaume-Uni, le 8 octobre. David Nassim en devient codirecteur." },
  { annee: "2016", texte: "À la conférence de Tepoztlán (Mexique), BOTF plaide pour l'application du Protocole de Nagoya à l'iboga et réunit son premier budget." },
  { annee: "2017", texte: "Avec l'ONG Conservation Justice, Yann Guignon rencontre plus d'une centaine de communautés villageoises : l'idée de plantations d'iboga génératrices de revenus prend forme." },
  { annee: "2018", texte: "Premier financement (20 000 €) et première plantation pilote avec l'association A2E, en Ogooué-Ivindo. Création de l'ONG Blessings of the Forest Gabon le 11 avril, présidée par Marie-Lou Miboka Aboghé." },
  { annee: "2019", texte: "BOTF obtient du ministre des Eaux et Forêts un décret suspendant l'exportation de l'iboga, premier texte qui protège la plante en la nommant. Mission conjointe avec ICEERS." },
  { annee: "2020", texte: "Soutien de David Bronner et convention de partenariat de cinq ans avec le ministère des Eaux et Forêts, signée le 16 septembre." },
  { annee: "2021", texte: "Partenariats avec Far Away Project et Muyissi Environnement. Fin 2021, dix associations villageoises soutenues ont planté plus de 10 000 pieds d'iboga." },
  { annee: "2022", texte: "Première mission conjointe avec les équipes du ministère sur le site pilote A2E. Création du fonds IMCF, dont BOTF devient un projet phare, avec un engagement de 500 000 dollars par an." },
  { annee: "2023", texte: "Aboutissement du projet pilote A2E / TerraGnosis (2020 à 2023), mené avec le ministère des Eaux et Forêts et l'ANPN : en février, le Gabon autorise la première exportation légale d'iboga dans le cadre du Protocole de Nagoya." },
  { annee: "2024", texte: "BOTF est accréditée comme observateur ad hoc au comité de l'OMPI dédié aux ressources génétiques, aux savoirs traditionnels et au folklore (décision du 6 décembre 2024)." },
  { annee: "2025", texte: "En août, Yann Guignon est reçu en audience par la Première Dame, Zita Oligui Nguema. En novembre, à la conférence d'Aspen (États-Unis), il intervient sous la conduite de S.E. Noel Nelson Messone, ambassadeur du Gabon, aux côtés de l'ONG Maghanga Ma Nzambé." },
  { annee: "2026", texte: "BOTF publie un rapport sur les conséquences de la décision américaine sur l'ibogaïne et présente son bilan au Comité interministériel chargé de l'iboga : 15 associations soutenues, 151 villages, plus de 12 500 traditionalistes réunis, 23 plantations communautaires et près de 90 000 pieds d'iboga conservés." },
];

export const CHAPITRES_HISTOIRE = [
  { titre: "La rencontre", de: 2004, a: 2008 },
  { titre: "L'état des lieux", de: 2009, a: 2013 },
  { titre: "Porter la voix du Gabon", de: 2014, a: 2017 },
  { titre: "Planter et protéger", de: 2018, a: 2022 },
  { titre: "Défendre les savoirs", de: 2023, a: 2026 },
];
