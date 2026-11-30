// Onglets 2 à 6 de « L'iboga » (contenus fournis par BOTF le 30/11/2026, « Contenu des pages du site »).
// Chaque onglet : bandeau, chapitres (texte, photos, bloc interactif, parties repliables), sources, boutons de fin.

import { bouton, choix, elements, image, liste, markdown, photoSite, RAPPORT_2012, texte } from "../champs";
import type { Champ, ImageContenu, LienContenu, PageRegistre, Section } from "../types";
import { banniere } from "./iboga";

/** Blocs interactifs fournis par BOTF (public/blocs) et étude de l'équipe Data (components/tendances-iboga). */
export const VISUELS = [
  { valeur: "", libelle: "Aucun" },
  { valeur: "carte-repartition", libelle: "Carte de répartition de l'iboga" },
  { valeur: "types-iboga", libelle: "Types d'iboga selon les traditionnistes" },
  { valeur: "frise", libelle: "Frise « De la plante à la molécule »" },
  { valeur: "etude", libelle: "Étude « Intérêt mondial pour l'iboga » (pleine largeur)" },
];

const DISPOSITIONS = [
  { valeur: "apres", libelle: "Sous le texte" },
  { valeur: "cote", libelle: "À côté du texte" },
];

const booleen = (id: string, libelle: string, defaut: boolean, aide?: string): Champ => ({ id, libelle, type: "booleen", defaut, traduit: false, aide });

type Photo = { image: ImageContenu; legende: string };

type Chapitre = {
  /** Nom dans le sommaire ; vide : section sans titre ni numéro (introduction). */
  nav?: string;
  titre?: string;
  texte?: string;
  visuel?: string;
  photos?: Photo[];
  disposition?: "apres" | "cote";
  suite?: string;
  /** Partie « En savoir plus » : repliée par défaut. */
  replie?: boolean;
  bouton?: LienContenu;
};

function chapitre(id: string, libelle: string, c: Chapitre): Section {
  return {
    id,
    libelle,
    champs: [
      texte("nav", "Nom dans le sommaire (vide : hors sommaire)", c.nav ?? ""),
      texte("titre", "Titre", c.titre ?? ""),
      markdown("texte", "Texte", c.texte ?? ""),
      choix("visuel", "Bloc interactif", VISUELS, c.visuel ?? ""),
      liste("photos", "Photos", [image("image", "Photo"), markdown("legende", "Légende (crédit compris)")], elements(`${id}-photo`, c.photos ?? []), { max: 4 }),
      choix("disposition", "Place des photos", DISPOSITIONS, c.disposition ?? "apres"),
      markdown("suite", "Texte après les photos et le bloc", c.suite ?? ""),
      booleen("replie", "Partie « En savoir plus » (repliée par défaut)", c.replie ?? false),
      bouton("bouton", "Bouton", c.bouton ?? { libelle: "", url: "" }),
    ],
  };
}

const photo = (nom: string, alt: string, legende: string): Photo => ({ image: photoSite(nom, alt, "", [640, 1280]), legende });

function sources(defaut: string): Section {
  return { id: "sources", libelle: "Sources", champs: [markdown("texte", "Sources", defaut)] };
}

function fin(b1: LienContenu = { libelle: "", url: "" }, b2: LienContenu = { libelle: "", url: "" }): Section {
  return {
    id: "suite",
    libelle: "Boutons de fin de page",
    champs: [bouton("bouton1", "Bouton principal", b1), bouton("bouton2", "Bouton secondaire", b2)],
  };
}

type Bandeau = Parameters<typeof banniere>[0];

function onglet(cle: string, libelle: string, chemin: string, bandeau: Bandeau, chapitres: Section[], source: string, boutons: Section = fin()): PageRegistre {
  return {
    cle,
    libelle,
    chemin,
    groupe: "pages",
    aide: "Chaque chapitre peut être masqué ou déplacé ; le sommaire suit l'ordre choisi. Les chapitres « En savoir plus » s'affichent repliés.",
    sections: [banniere(bandeau), ...chapitres, sources(source), boutons],
  };
}

// ---------------------------------------------------------------------------------------------
// Onglet 2 · L'iboga dans la forêt

export const ibogaForet = onglet(
  "iboga-foret",
  "L'iboga : 2. L'iboga dans la forêt",
  "iboga/foret",
  {
    kicker: "L'iboga · 2 sur 7",
    titre: "L'iboga dans la forêt",
    texte: "Avant d'être une molécule étudiée dans le monde entier, l'iboga est un arbuste discret des lisières et des clairières d'Afrique centrale. Son nom même dit sa fonction : en langue membe, bôgaga signifie « soigner ».",
    photo: "banniere-iboga-foret",
    alt: "Un membre de BOTF, de dos, dans une plantation d'iboga en lisière de forêt",
    legende: "Elie Nloh dans la plantation d'iboga de l'association Ebyeng Edzuameniene (A2E), Ebyeng, mars 2026",
  },
  [
    chapitre("intro", "Introduction", {
      texte: "**Sur cette page :** la plante, ses différentes formes, ses liens avec la faune, et la raréfaction des vieux pieds à l'état sauvage.",
    }),
    chapitre("nom", "Chapitre : un nom, soixante-deux langues", {
      nav: "Un nom, soixante-deux langues",
      titre: "Un nom, soixante-deux langues",
      texte: `L'iboga est le nom commun de *Tabernanthe iboga* Baillon, une plante à fleurs de la famille des Apocynacées. Le mot vient des langues membe : *bôga* en gepinzi, *ebôgé* en getsogo (pluriel *mabôga*), dérivés du verbe *môbôgaga* ou *bôgaga*, « soigner ».

Le Gabon compte 62 parlers, répartis en 10 groupes ethnolinguistiques.

Le rapport *Iboga : État des lieux & perspectives au Gabon et à l'international* (Yann Guignon, Traits d'Union, 2012) recense les principales appellations de l'iboga dans 47 d'entre eux :

| Nom de l'iboga | Groupe ou sous-groupe | Parlers concernés |
| --- | --- | --- |
| ibôga | Myènè | adjumba, enenga, galoa, mpongwè, nkomi, orungu |
| ibôga | Kelé Mekona-Mangote | kôta, benga, shamayi (shamaye), makongwe (mahongwe), ndasa |
| libôga, lebôga | Kelé Mekana-Menaa (beseki) | kele, bungom, lisigu, mbangwè, metombolo, seki (sekiani), tumbidi, sake (shake), wumbu, ndambomo |
| ebôga | Membè (fang ou pôve) | okande, gesimba, gevôve, gekôta-kôta, geviya, gepinzi (gepindji), getsogo |
| dibuga, dibugi, libuyi, libuga, leboka, diboga | Meryè | gisira, varama, vungu, punu, lumbu (ngowe), sangu (sango), ngubi, vili (loango) |
| lebuga | Metyè (nzebi) | nzebi, tsengi, mwele (wele), ibili (ivili), duma, wanzi |
| libuga, obuka | Membere (ndumu) | mbede (obamba), kanigi (kaningi), ndumu, teke, latsitsege (tsayi) |

*Classification des parlers : Kwenzi-Mikala, 1997, cité dans le rapport de Yann Guignon, Traits d'Union, 2012.*`,
    }),
    chapitre("portrait", "Chapitre : portrait botanique", {
      nav: "Portrait botanique",
      titre: "Portrait botanique",
      texte: `| Caractère | Description |
| --- | --- |
| Port | Arbuste à latex, environ 1,5 m, jusqu'à 5 m |
| Fleurs | Petites, blanc-jaunâtre ou blanc-rosé, en groupes de 5 à 12 |
| Fruits | Jaune-orangé, de forme ovale ou ronde |
| Racine | Partie utilisée ; un pied adulte en porte au plus 1 kg |
| Écorce de racine | Environ 5 % du poids de la racine, elle concentre les alcaloïdes (jusqu'à 6 %) |
| Statut forestier | Produit forestier non ligneux (Code forestier gabonais, 2001) |
| Maturité | 5 à 10 ans avant une maturation optimale en plantation |`,
      photos: [
        photo(
          "iboga-centenaires",
          "Arbustes d'iboga centenaires dans la forêt de Saint-Martin-des-Apindji",
          "Au cœur de la forêt de la communauté de Saint-Martin-des-Apindji, ces arbustes d'iboga sacrés, âgés de plus d'un siècle, comptent parmi les plus anciens et les plus uniques du village. 9 août 2022. © Blessings Of The Forest.",
        ),
      ],
      disposition: "cote",
    }),
    chapitre("repartition", "Chapitre : où pousse-t-il ?", {
      nav: "Où pousse-t-il ?",
      titre: "Où pousse-t-il ?",
      texte: `L'iboga a été signalé dans les neuf provinces du Gabon, où il trouve ses conditions les plus favorables. On le rencontre aussi au Cameroun, en Guinée équatoriale, en Centrafrique, au Congo, en RDC et en Angola. Il pousse du littoral, comme sur les grandes étendues côtières du sud-ouest gabonais, jusqu'à 1 500 m d'altitude.

Il se développe pleinement en jachère, en clairière et en lisière de forêt. À l'ombre de la forêt dense, il reste souvent réduit à une ou deux tiges de moins de 1,5 m.`,
      visuel: "carte-repartition",
    }),
    chapitre("animaux", "Chapitre : les animaux, premiers jardiniers", {
      nav: "Les animaux, premiers jardiniers",
      titre: "Les animaux, premiers jardiniers",
      texte:
        "Phacochères, éléphants, mandrills, buffles et nombreux oiseaux consomment ses fruits et ses racines. En dispersant ses graines, ils ont répandu l'iboga à travers toute la forêt d'Afrique équatoriale. Quand les plantations villageoises sont délaissées, ce sont eux qui continuent de semer l'iboga, au cœur de la forêt, par leurs déjections. En brousse, les traditionnistes repèrent la plante en pistant ces animaux, ou en « écoutant l'écho d'une feuille frappée d'une prière particulière ».",
    }),
    chapitre("histoire", "Chapitre : une présence attestée depuis deux millénaires", {
      nav: "Deux millénaires de présence",
      titre: "Une présence attestée depuis deux millénaires",
      texte:
        "L'archéologue Richard Oslisly (IRD) a identifié des traces d'iboga dans des charbons de bois datés du Ier siècle après J.-C., près d'anciens campements de La Lopé. La science occidentale ne décrit la plante qu'en 1889, quand le botaniste Henri Baillon la nomme à partir d'échantillons rapportés du Gabon.",
    }),
    chapitre("formes", "Chapitre : plusieurs ibogas, et de faux ibogas", {
      nav: "Plusieurs ibogas",
      titre: "Plusieurs ibogas, et de faux ibogas",
      texte:
        "Les botanistes regroupent depuis 1989 (Vonk & Leeuwenberg) plusieurs espèces voisines sous le seul nom de *Tabernanthe iboga*. Les traditionnistes, eux, distinguent de deux à sept types selon le goût et les effets : un iboga « mâle » au fruit allongé et à l'action brutale, un iboga « femelle » au fruit rond et plus doux, l'iboga de brousse et l'iboga cultivé près des villages.",
      visuel: "types-iboga",
      suite: `Les appellations varient selon le nganga interrogé et son origine ethnique : il n'existe pas une classification traditionnelle unique, mais des savoirs propres à chaque peuple et à chaque branche du Bwete.

Des plantes proches, dites « faux iboga » (*Rauwolfia*, *Pterotaberna*), lui ressemblent. Une fois la racine râpée, il devient impossible de les distinguer, alors que certaines sont toxiques.`,
    }),
    chapitre("rarefaction", "Chapitre : la raréfaction des vieux pieds sauvages", {
      nav: "La raréfaction des vieux pieds",
      titre: "La raréfaction des vieux pieds sauvages",
      texte: `En plantation, l'iboga demande 5 à 10 ans pour atteindre sa maturité optimale. Au cœur de la forêt, l'iboga sauvage dépasse rarement 1,5 m. Les grands pieds de plus de 2 m, âgés de plus de 15 ans, sont devenus rares à l'état sauvage.

| Ce qui se passe | Conséquence pour les vieux pieds |
| --- | --- |
| La quasi-totalité des cueilleurs déracinent l'arbuste entier, sans replanter | Le pied est perdu, alors qu'on pourrait prélever un peu d'écorce sans le tuer |
| La quantité arrachée dépasse ce qui est planté et la capacité de régénération de la plante | Les peuplements n'ont pas le temps de vieillir |
| L'exode rural laisse les plantations villageoises à l'abandon et au pillage | Les pieds cultivés depuis des décennies sont prélevés |
| La demande pousse à récolter trop tôt (rapport 2026) | Racines immatures, qualité dégradée |

**Le cas de Mayumba.** Sur le littoral de la Nyanga, de Mayumba à Sette Cama, l'iboga poussait sur de larges étendues. Selon plusieurs témoins interrogés pour le rapport *Iboga : État des lieux & perspectives au Gabon et à l'international* (Yann Guignon, Traits d'Union, juin 2012), on y voyait dix ans plus tôt des centaines d'arbustes de plus de 2 m ; la plupart de ces zones étaient alors presque entièrement dépouillées.

Un pied de plus de 15 ans ne fournit pourtant qu'environ 1 kg de racine, dont 5 % d'écorce. Chaque vieux pied arraché représente donc plus de quinze ans de croissance pour une très petite quantité de principe actif.`,
      photos: [photo("iboga-pied-15-ans", "Pied d'iboga domestiqué âgé de 15 ans au village Mbeng Ntam", "Pied d'iboga domestiqué âgé de 15 ans, village Mbeng Ntam (PK12). © Blessings Of The Forest.")],
    }),
    chapitre("inconnu", "Chapitre : ce que la science ignore encore", {
      nav: "Ce que la science ignore",
      titre: "Ce que la science ignore encore",
      texte: `Un pied en sol aéré et lumineux pousse mieux qu'en terre compacte et ombragée.

Mais on ne sait toujours pas pourquoi certaines racines sont plus riches en principes actifs que d'autres.

Des traditionnistes évoquent l'influence d'arbres voisins comme l'okoumé.`,
    }),
  ],
  `${RAPPORT_2012} (chap. 1.1, 1.2, 1.5).`,
);

// ---------------------------------------------------------------------------------------------
// Onglet 3 · Peuples gardiens et savoirs

export const ibogaPeuples = onglet(
  "iboga-peuples",
  "L'iboga : 3. Peuples gardiens et savoirs",
  "iboga/peuples",
  {
    kicker: "L'iboga · 3 sur 7",
    titre: "Peuples gardiens et savoirs",
    texte: "Si l'iboga existe encore, c'est parce que des peuples l'ont planté, protégé et transmis depuis des siècles. Leur savoir n'est pas un décor folklorique : c'est un patrimoine vivant et un savoir-faire précis.",
    photo: "banniere-iboga-peuples",
    alt: "Initiés assis côte à côte lors d'une veillée nocturne, l'un d'eux joue de la harpe",
    legende: "Chant babongo, Mboka Na Nzambe, 2013",
  },
  [
    chapitre("bwete", "Chapitre : le Bwete, né de la forêt", {
      nav: "Le Bwete, né de la forêt",
      titre: "Le Bwete, né de la forêt",
      texte: `L'iboga est au cœur du Bwete (Bwiti), institution traditionnelle, sacrée et éducative.

Ses racines sont pygmées et membe (Okandè, Simba, Pove, Kota-Kota, Eviya, Pinzi, Tsogho), et il s'est diffusé notamment chez les Fang.

Une seconde société initiatique, féminine, l'Ombwiri, utilise aussi la plante.

Pour ses adeptes, l'iboga est le « Bois sacré », une plante qui fait naître en soi la présence du divin.`,
      photos: [photo("iboga-grosse-racine", "Bonaventure Sala tenant une grosse racine d'iboga", "Bonaventure Sala, Grosse racine d'iboga, association Ebyeng Edzuameniene (A2E), 23 mai 2025. © Blessings Of The Forest.")],
    }),
    chapitre("babongo", "Chapitre : la place des Babongo", {
      nav: "La place des Babongo",
      titre: "La place des Babongo",
      texte: `Avant le XXe siècle, l'iboga était déjà utilisé à des fins rituelles, spirituelles et thérapeutiques par plusieurs peuples du Gabon, notamment dans les traditions initiatiques du Bwete pratiquées par les Babongo, les Mitsogho et les communautés fang et bantu. La chronologie du rapport BOTF place d'ailleurs les Babongo et les Bantu à l'origine de l'usage rituel et médicinal de l'iboga.

Le rapport *Iboga : État des lieux & perspectives au Gabon et à l'international* (Yann Guignon, Traits d'Union, 2012) rattache de son côté le Bwete à une double origine, pygmée et membe.`,
      photos: [photo("iboga-femmes-babongo", "Femmes babongo, membres de Mabando, en forêt", "Femmes babongo, membres de Mabando, en forêt, 24 mai 2024. © Blessings Of The Forest.")],
    }),
    chapitre("maghanga", "Chapitre : les traditions des Maghanga", {
      nav: "Les traditions des Maghanga",
      titre: "Les traditions des Maghanga",
      texte: "Les traditions des Maghanga seront bientôt présentées par les communautés elles-mêmes.",
      bouton: { libelle: "La voix des communautés", url: "/temoignages" },
      photos: [photo("iboga-maghanga", "Membres de Maghanga Ma Nzambé et d'Issika à Okolassi", "Membres de Maghanga Ma Nzambé et d'Issika, Okolassi, 1er juin 2025.")],
    }),
    chapitre("usages", "Chapitre : trois façons de consommer l'iboga", {
      nav: "Trois façons de consommer l'iboga",
      titre: "Trois façons de consommer l'iboga",
      texte: `| Usage | Dose | But recherché |
| --- | --- | --- |
| Profane | Petite quantité de bois | Combattre la fatigue, veiller la nuit en restant lucide |
| Rituels publics et consultations | Petites doses | Veiller en chantant et dansant ; aiguiser la clairvoyance du nganga |
| Rite de passage (initiation) | Forte dose, fixée par les maîtres pour chaque initié | « Éclairer l'âme » : identifier soi-même l'origine de ses maux |`,
      photos: [photo("iboga-initiation-bwete", "Initiation au Bwete", "Initiation au Bwete (Bwiti). Source : extrait de *Le Souffle de la forêt*, J.-C. Cheyssial, 1997.")],
    }),
    chapitre("initiation", "Chapitre : ce que transmettent les tradipraticiens, l'initiation", {
      nav: "Ce que transmettent les tradipraticiens",
      titre: "Ce que transmettent les tradipraticiens",
      texte: `### L'initiation

- **Une préparation** : le candidat (banzi) est préparé par le jeûne et un nettoyage gastrique.
- **Une dose sur mesure** : la quantité est décidée par les maîtres initiateurs selon la physiologie de chaque postulant, la branche initiatique et la qualité de l'iboga. Elle est plus importante dans le Bwete Misoko et dans certains rituels du Disumba fang.
- **Des raisons multiples** : beaucoup se font initier pour un contact direct avec le divin, pour mieux se connaître (« Connais-toi toi-même ») ou pour s'intégrer à un groupe, une communauté, une famille, sans aucune démarche thérapeutique.
- **Des visions qui révèlent** : pour Maître Atome Ribenga, maître initiateur au Bwete Disumba fang, le mot « hallucinogène » est employé à tort ; les visions de l'initié sont « révélatrices de réalités », même symboliques.`,
      photos: [photo("iboga-initiation", "Initiation à l'iboga", "Initiation à l'iboga. Source : extrait de *Hamilton's Pharmacopeia* (VICE, 2016).")],
    }),
    chapitre("soin", "Chapitre : le soin", {
      texte: `### Le soin

- **Éclairer l'âme plutôt que traiter une maladie** : dans le cadre traditionnel, l'iboga n'est pas pris pour soigner une maladie précise. Il permet à la personne d'identifier elle-même la cause de ses maux et d'en déduire les moyens de s'en libérer : « Esprit sain, corps sain ».
- **La consultation du nganga** : lors des consultations, les ngangas prennent l'iboga à petite dose pour aiguiser leur clairvoyance.
- **Une pharmacopée** : en RDC, la décoction de racine soigne la conjonctivite et, lors des cérémonies Zebola, des maladies psychosomatiques ; au Congo, la racine soulage la toux et les infections urinaires, le latex sert de vermifuge, les feuilles chauffées calment les maux de dents.`,
      photos: [
        photo("iboga-douleurs-1", "Enterrer ses douleurs, première image", "Enterrer ses douleurs (1). Source : extrait VICE, 2016."),
        photo("iboga-douleurs-2", "Enterrer ses douleurs, seconde image", "Enterrer ses douleurs (2). Source : extrait VICE, 2016."),
      ],
    }),
    chapitre("accompagnement", "Chapitre : l'accompagnement", {
      texte: `### L'accompagnement

- **Une surveillance constante** : pendant le rite de passage, chaque postulant est méticuleusement surveillé par les maîtres initiateurs.
- **Une communauté qui veille** : lors des rituels publics, les initiés prennent de petites doses pour « faire le plein d'énergies positives » et veiller toute la nuit en chantant, dansant et jouant de la musique à l'unisson.
- **Une leçon reprise par la psychothérapie** : chez Claudio Naranjo, l'accompagnement du patient par le thérapeute est jugé indispensable dès les premières visions, pour le guider dans sa recherche intérieure.`,
    }),
    chapitre("botanique", "Chapitre : un savoir botanique fin", {
      nav: "Un savoir botanique fin",
      titre: "Un savoir botanique fin",
      texte: `Les ngangas (tradipraticiens) nomment les types d'iboga selon leurs effets.

Chez les Kelé-Simba, on cite par exemple le *Mbumba Kanza* (« qui rend solide », le plus rare), l'*Obinzo* (« qui fait marcher »), le *Manegha* (« cultivé ») ou le *Dèguèlè* (« qui pèse », le plus répandu). Les noms et leur sens varient d'un peuple à l'autre.

La récolte traditionnelle elle-même est un rituel, conduit par des initiés lors des cérémonies. Elle n'arrache pas la plante : on peut prélever un peu d'écorce sans déraciner l'arbuste.`,
    }),
    chapitre("pression", "Chapitre : un savoir sous pression", {
      nav: "Un savoir sous pression",
      titre: "Un savoir sous pression",
      texte: `L'exode rural a laissé de nombreuses plantations villageoises à l'abandon.

Une partie de la population se détourne de la tradition, parfois sous l'influence d'églises qui la jugent « diabolique ». Quand l'iboga manque lors des veillées, certains le remplacent par de l'alcool bon marché, ce qui dénature le rite.`,
      photos: [
        photo(
          "iboga-priere",
          "Delphine Minko en prière lors d'une cérémonie du Bwete",
          "Delphine Minko, prière lors d'une cérémonie du Bwete (Bwiti), association Ebyeng Edzuameniene (A2E). © Blessings Of The Forest.",
        ),
      ],
    }),
  ],
  "",
);

// ---------------------------------------------------------------------------------------------
// Onglet 4 · De l'iboga à l'ibogaïne

export const ibogaIbogaine = onglet(
  "iboga-ibogaine",
  "L'iboga : 4. De l'iboga à l'ibogaïne",
  "iboga/ibogaine",
  {
    kicker: "L'iboga · 4 sur 7",
    titre: "De l'iboga à l'ibogaïne",
    texte: "En 1901, des chimistes isolent de la racine d'iboga un alcaloïde, l'ibogaïne. Un siècle plus tard, c'est la molécule, bien plus que la plante, qui capte l'attention mondiale. Vingt-deux ans de recherches Google, de 2004 à 2026, permettent de mesurer ce basculement.",
    photo: "banniere-iboga-ibogaine",
    alt: "Mains du Pr Jean-Noël Gassita tenant une racine d'iboga, un flacon de teinture de Tabernanthe iboga et de la racine râpée",
    legende: "Pr Jean-Noël Gassita tenant une racine, de la teinture et de l'iboga pilé, mars 2000. © Laurent Sazy",
  },
  [
    chapitre("etude", "Étude interactive « Intérêt mondial pour l'iboga »", { visuel: "etude" }),
    chapitre("origine", "Chapitre : d'où vient cet intérêt", {
      nav: "D'où vient cet intérêt",
      titre: "D'où vient cet intérêt",
      texte:
        "L'étude montre où va aujourd'hui l'attention mondiale. L'histoire rappelle d'où elle vient : du Gabon, dont sont venus les échantillons, les savoirs et les racines qui ont rendu possible un siècle de recherche, sans qu'il en tire de bénéfice.",
    }),
    chapitre("contexte", "Chapitre : le contexte en bref", {
      nav: "Le contexte en bref",
      titre: "Le contexte en bref",
      visuel: "frise",
      suite: `**Les apports du Gabon.** Les premiers usages décrits par les Européens, les échantillons de la description botanique et le savoir rituel transmis à Lotsof viennent du Gabon.

En 1987, le Gabon a remis 40 kg de racines pour la recherche.

Tous les [brevets](/plaidoyer/brevets) recensés ont pourtant été déposés aux États-Unis.

> **Recherches et risques.** Les recherches explorent des pistes contre les addictions, les maladies neurodégénératives ou le diabète, surtout sur l'animal et sur des cellules : ce ne sont pas des traitements validés. L'ibogaïne présente des risques cardiaques, et des décès ont été associés à sa prise. Sa consommation hors encadrement médical est dangereuse.`,
    }),
    chapitre("en-savoir-plus", "Titre « En savoir plus »", { nav: "En savoir plus", titre: "En savoir plus" }),
    chapitre("naranjo", "En savoir plus : Claudio Naranjo", {
      titre: "Claudio Naranjo : quand la science rejoint la tradition",
      replie: true,
      photos: [photo("claudio-naranjo", "Portrait de Claudio Naranjo", "Claudio Naranjo. Source : [gestaltsalut.com](https://gestaltsalut.com/muerte-claudio-naranjo/).")],
      disposition: "cote",
      texte: `De 1967 à 1970, le psychiatre chilien Claudio Naranjo et le psychologue Leo Zeff traitent plus de 700 patients à l'ibogaïne. Ils concluent que c'est la substance la plus efficace qu'ils aient jamais utilisée dans le traitement des maladies psychiatriques.

- **Un « rêve sans perte de conscience »** : Naranjo décrit un état de rêve éveillé, sans changement de la perception de l'environnement ni dépersonnalisation. Les visions, très personnelles, font revivre des souvenirs chargés d'émotion et peuvent être analysées ensuite avec le thérapeute.
- **Un accompagnement indispensable** : le thérapeute guide le patient dès les premières visions. Environ la moitié des patients souffrent de nausées, de vomissements et de troubles de la coordination.
- **Un brevet, puis une interdiction** : en juillet 1969, Naranjo obtient avec Bocher, sur la base de 54 cas cliniques, un [brevet](/plaidoyer/brevets) français pour un médicament associant une amphétamine et un extrait d'iboga. À peine délivré, il est retiré : la France applique la nouvelle convention des Nations unies qui classe l'ibogaïne au même rang que le LSD.

Naranjo rejoint l'opinion des adeptes du Bwete : l'iboga ne révèle que ce que la personne porte déjà en elle. Selon sa formule, si l'ibogaïne ne peut pas ouvrir une porte par elle-même, elle est « l'huile de ses gonds ».`,
    }),
    chapitre("recherches", "En savoir plus : les recherches thérapeutiques", {
      titre: "Les recherches thérapeutiques",
      replie: true,
      texte: `L'iboga contient une trentaine d'alcaloïdes, concentrés dans l'écorce de la racine, qui peut en renfermer jusqu'à 6 %. Les plus étudiés sont l'ibogaïne, son métabolite la noribogaïne, et un dérivé de synthèse, la 18-méthoxycoronaridine (18-MC).

La plupart des résultats viennent d'expériences sur l'animal ou sur des cellules humaines, ce qui explique des résultats parfois contradictoires. Ce sont des pistes, pas des traitements validés.

| Piste de recherche | Molécules étudiées |
| --- | --- |
| Addictions : opiacés, cocaïne, alcool, nicotine, cannabis, rechutes et symptômes de sevrage | Ibogaïne, noribogaïne, 18-MC |
| Douleur (effet analgésique) | Ibogaïne, noribogaïne, extrait total |
| Maladies neurodégénératives : Alzheimer, Parkinson | Ibogaïne, noribogaïne |
| Dépression | Ibogaïne, noribogaïne |
| Diabète non insulino-dépendant (sécrétion d'insuline) | Ibogaïne |
| Fatigue (effet défatigant) | Ibogaïne, noribogaïne, extrait total |
| Paludisme résistant à la chloroquine | Fragment de l'ibogaïne, 18-MC |
| Hépatite C et VIH (thérapie d'appoint) | 18-MC |
| Tuberculose, mycoses (avec l'amphotéricine B) | Ibogaïne |

**Chez l'humain, des observations plutôt que des essais complets :**

- **Lotsof (1962)** : après une seule prise, de nombreux usagers d'héroïne et de cocaïne arrêtent sans sensation de manque, pendant plus de six mois.
- **Slovénie (Institut OMI, 2006)** : les personnes traitées décrivent une amélioration de l'humeur plusieurs semaines, voire plusieurs mois, après une prise unique.
- **Stanford (janvier 2024)** : étude publiée dans *Nature Medicine* sur 30 vétérans traités au Mexique (traumatisme crânien, stress post-traumatique).
- **Texas (mai 2025)** : 50 M$ de fonds publics votés pour des essais cliniques.`,
    }),
    chapitre("risques", "En savoir plus : les risques connus", {
      titre: "Les risques connus",
      replie: true,
      texte: `- **Le cœur** : les travaux recensés soupçonnent une toxicité cardiaque de l'ibogaïne. La bibliographie du rapport de 2012 (Yann Guignon, Traits d'Union) cite un syndrome du QT long induit par l'ibogaïne (2009) et des morts subites d'origine cardiaque lors de traitements des addictions (2006).
- **Des décès** : une étude de 2012 recense des décès survenus après l'ingestion d'ibogaïne. En France, la mort d'un toxicomane lors d'un séminaire d'« initiation » a conduit à son classement comme stupéfiant en 2007.
- **Le cerveau** : chez le rat, des travaux ont observé une dégénérescence de cellules du cervelet à forte dose.
- **Les effets immédiats** : chez Naranjo, environ la moitié des patients ont souffert de nausées, de vomissements et de troubles de la coordination.
- **Les pratiques clandestines** : en 2009, deux organismes français (MIVILUDES et OFDT) alertent sur des prises d'iboga dans des circuits clandestins, sans contrôle médical.
- **Les faux ibogas** : des produits vendus comme iboga contiennent d'autres plantes, parfois toxiques, ou de la sciure.

Une étude de 1971 jugeait pourtant l'ibogaïne peu toxique par voie orale chez le rat : aucun dommage au foie, aux reins, au cœur ni au cerveau après 30 jours. Les avis restent donc partagés, ce qui rend l'encadrement médical indispensable.`,
    }),
  ],
  `étude « Intérêt mondial pour l'iboga », BOTF, 2026 ; ${RAPPORT_2012} (chap. 1.3, 1.4) ; rapport BOTF, mai 2026.`,
);

// ---------------------------------------------------------------------------------------------
// Onglet 5 · Commerce et menaces

export const ibogaCommerce = onglet(
  "iboga-commerce",
  "L'iboga : 5. Commerce et menaces",
  "iboga/commerce",
  {
    kicker: "L'iboga · 5 sur 7",
    titre: "Commerce et menaces",
    texte: "Depuis le décret américain d'avril 2026, la demande mondiale d'iboga et d'ibogaïne s'emballe, et la valeur créée est de plus en plus captée par des acteurs situés hors du Gabon.",
    photo: "banniere-iboga-commerce",
    alt: "Jeune plantation d'iboga dans une clairière en lisière de forêt",
    legende: "Plantation d'iboga, association Ebyeng Edzuameniene (A2E), Ebyeng, mars 2026",
  },
  [
    chapitre("demande", "Chapitre : la demande internationale", {
      nav: "La demande internationale",
      titre: "La demande internationale",
      texte: `- **+145 %** d'intentions d'achat liées à l'iboga et à l'ibogaïne après le décret américain d'avril 2026
- **+200 %** de recherches « ibogaine for sale »
- **+198 %** de hausse boursière pour des biotechs psychédéliques dans les 48 heures suivant le décret

La demande se professionnalise : les recherches portent de plus en plus sur des cliniques (Mexique, Royaume-Uni), des fournisseurs de racines et d'écorce, et des cultures hors du Gabon, en serre notamment.`,
    }),
    chapitre("braconnage", "Chapitre : le braconnage", {
      nav: "Le braconnage",
      titre: "Le braconnage",
      texte: `Le littoral de la Nyanga, de Mayumba à Sette Cama, abritait la plus grande réserve d'iboga sauvage du pays. En 2012, la conservatrice du parc national de Mayumba alertait : cette réserve diminuait si vite qu'elle était menacée d'extinction. Faute d'iboga hors du parc, les cueilleurs y pénétraient, avec des saisies de 2 à 19 sacs de 50 kg de racines.

Les procès-verbaux de l'Agence nationale des parcs nationaux font état de braconniers parfois armés, qui invoquent le manque de travail et la disparition de la plante hors du parc. Des enfants ou des adultes naïfs y sont aussi envoyés récolter les racines, payées 5 000 FCFA le sac d'environ 50 kg. En 2026, le rapport BOTF constate une intensification du braconnage sur les terres publiques.`,
    }),
    chapitre("speculation", "Chapitre : la spéculation", {
      nav: "La spéculation",
      titre: "La spéculation",
      texte: `La valeur de l'iboga se crée de plus en plus loin du Gabon.

- **Sur les marchés financiers** : les cours de biotechs spécialisées dans les psychédéliques ont bondi jusqu'à +198 % dans les 48 heures suivant le décret américain d'avril 2026.
- **Dans les investissements** : capitaux privés, levées de fonds en biotechnologie et programmes publics, comme les 50 M$ du Texas, se multiplient hors du Gabon.
- **Dans la chimie** : la production semi-synthétique d'ibogaïne à partir de la voacangine, une autre plante, menace de rendre le Gabon inutile comme fournisseur.

Dès 2012, le prix final dépassait de 300 à 4 500 fois le prix payé au village. Les producteurs ne captaient presque rien, et l'État aucune taxe à l'export. En 2026, la même logique se joue à l'échelle des marchés financiers et des investissements privés.`,
    }),
    chapitre("communautes", "Chapitre : les communautés gabonaises privées d'iboga", {
      nav: "Les communautés privées d'iboga",
      titre: "Les communautés gabonaises privées d'iboga",
      texte: `Les premières victimes de cette ruée sont celles qui ont toujours protégé la plante.

- **Un marché local délaissé** : les acheteurs internationaux payant davantage, les vendeurs se détournent du marché gabonais, où l'iboga devient plus cher, plus rare et de moins bonne qualité.
- **Des prix qui flambent** : à Libreville, le sac de 50 kg est passé de 25 000 FCFA en 2002 à 150 000 à 250 000 FCFA en 2012. Le rapport de 2026 constate une nouvelle forte hausse.
- **Une dépendance aux négociants** : les traditionnistes de Libreville qui n'ont pas planté dépendent de négociants venus surtout de Mayumba, qui passent trois à cinq fois par an.
- **Des rites appauvris** : quand l'iboga manque lors des cérémonies, certains le remplacent par de l'alcool bon marché, ce qui pervertit le déroulement des veillées.
- **Une qualité dégradée** : les récoltes trop précoces mettent sur le marché local des racines immatures.
- **Une tradition détournée** : le rapport de 2026 signale la multiplication de pseudo-tradipraticiens commerciaux et de rites altérés pour des clients étrangers.`,
    }),
    chapitre("en-savoir-plus", "Titre « En savoir plus »", { nav: "En savoir plus", titre: "En savoir plus" }),
    chapitre("racine-arbre", "En savoir plus : pourquoi une racine, c'est un arbre", {
      titre: "Pourquoi une racine, c'est un arbre",
      replie: true,
      texte: `Le calcul est simple, et il n'a pas changé :

1. Un pied adulte, âgé de plus de 15 ans, porte au plus 1 kg de racine.
2. L'écorce, qui concentre les principes actifs, ne représente que 5 % de ce poids : il faut 20 kg de racines pour 1 kg d'écorce.
3. Pour gagner du temps, la quasi-totalité des cueilleurs déracinent l'arbuste entier, sans replanter.
4. Un praticien sud-africain estimait en 2012 qu'il fallait en moyenne un arbre par patient traité.

Une offre en ligne de 2 tonnes d'écorce « origine Mayumba » repérée en 2012 aurait ainsi exigé l'arrachage d'environ 40 000 arbres.`,
    }),
    chapitre("menaces", "En savoir plus : les menaces identifiées en 2026", {
      titre: "Les menaces identifiées en 2026",
      replie: true,
      texte: `| Menace | Ce qu'elle produit |
| --- | --- |
| Braconnage | Pillage de l'iboga sur les terres publiques et dans les aires protégées |
| Récolte précoce | Racines immatures, qualité dégradée sur le marché local |
| Flambée des prix | Les traditionnistes peinent à se procurer la plante pour les rites |
| Falsification | Faux iboga ou sciure vendus comme iboga, avec des risques pour la santé |
| Faux guérisseurs | Pseudo-tradipraticiens commerciaux, rites détournés pour des clients étrangers |
| Synthèse chimique | Production semi-synthétique à partir de la voacangine, qui marginalise le Gabon comme fournisseur |
| Biopiraterie | [Brevets](/plaidoyer/brevets) et savoirs exploités sans consentement ni partage des avantages |

> **La « dépossession silencieuse ».** C'est la perte de contrôle d'une ressource nationale par l'effet cumulé du braconnage, de la biopiraterie et de l'appropriation des droits de propriété intellectuelle par des tiers. Elle n'est pas inévitable.`,
    }),
  ],
  `rapport BOTF / Durabilis & Co Africa, « Strategic Implications of the United States Decision on Ibogaine », mai 2026 ; ${RAPPORT_2012} (introduction, chap. 1.5).`,
);

// ---------------------------------------------------------------------------------------------
// Onglet 6 · Protection et droits des communautés

export const ibogaProtection = onglet(
  "iboga-protection",
  "L'iboga : 6. Protection et droits des communautés",
  "iboga/protection",
  {
    kicker: "L'iboga · 6 sur 7",
    titre: "Protéger l'iboga, c'est reconnaître ses gardiens",
    texte: "Le 22 mai 2026, le Gabon a affirmé sa pleine souveraineté sur l'iboga, ses dérivés et les savoirs qui l'accompagnent. Les savoirs traditionnels associés sont désormais reconnus comme patrimoine national.",
    photo: "banniere-iboga-droits",
    alt: "Membres de la communauté babongo de Mabando réunis dans une salle de classe",
    legende: "Réunion de la communauté babongo, Georges Massala et des membres de Mabando, Mabando René (Muyiku), août 2024",
  },
  [
    chapitre("principe", "Chapitre : le principe", {
      nav: "Pas d'usage sans consentement",
      titre: "Le principe : pas d'usage sans consentement ni partage",
      texte:
        "Le Protocole de Nagoya, ratifié par le Gabon en novembre 2011, impose deux règles à quiconque utilise une ressource génétique ou un savoir traditionnel : obtenir le consentement préalable et éclairé de ses détenteurs, et partager de façon juste et équitable les avantages qui en découlent.",
    }),
    chapitre("cadre", "Chapitre : de 2000 à 2026, un cadre qui se construit", {
      nav: "Un cadre qui se construit",
      titre: "De 2000 à 2026 : un cadre qui se construit",
      texte: `| Date | Décision |
| --- | --- |
| 6 juin 2000 | Le Conseil des ministres déclare l'iboga « Patrimoine national et réserve stratégique », sans décret d'application |
| Novembre 2011 | Ratification du Protocole de Nagoya |
| Février 2019 | Arrêté suspendant l'exportation de l'iboga hors du cadre de Nagoya |
| 22 mai 2026 | Décret n° 0239/PR/MJSRCAVA sur l'accès, l'usage, l'exploitation, la recherche, la transformation et le commerce de l'iboga |
| Automne 2026 | Nouveau gel des exportations le temps d'un cadre national |`,
    }),
    chapitre("decret", "Chapitre : ce que change le décret de 2026", {
      nav: "Ce que change le décret",
      titre: "Ce que change le décret de 2026",
      texte: `- Les savoirs traditionnels liés à l'iboga sont reconnus comme patrimoine national.
- L'exploitation de l'iboga et de l'ibogaïne entre dans un cadre légal.
- Des mécanismes de partage des avantages sont institués.
- Une Commission technique interministérielle est créée.
- Un Fonds souverain de l'iboga soutiendra la filière, la recherche nationale et la valorisation culturelle.`,
    }),
    chapitre("conserver", "Chapitre : conserver en forêt, planter en communauté", {
      nav: "Conserver et planter",
      titre: "Conserver en forêt, planter en communauté",
      texte: `- **Protéger les peuplements sauvages** : dans le parc national de Mayumba, les agents de l'Agence nationale des parcs nationaux font face depuis 2009 à une recrudescence d'arrestations de braconniers. La protection passe par une cartographie de l'iboga sur tout le territoire, avec une différenciation botanique des espèces, et par l'étude des sols où il pousse.
- **Planter en communauté** : Blessings of the Forest crée et accompagne des champs associatifs d'iboga en permaculture, pour une ressource préservée et cultivée durablement. Il faut 5 à 10 ans avant qu'une plantation atteigne sa maturité.
- **Encourager les traditionnistes à planter** : pour couvrir leurs propres besoins rituels sans dépendre des négociants ni puiser dans la forêt.`,
    }),
    chapitre("questions", "Chapitre : les questions encore ouvertes", {
      nav: "Les questions encore ouvertes",
      titre: "Les questions encore ouvertes",
      texte: `Pour que les communautés rurales participent vraiment à la filière, trois points doivent être clarifiés :

1. **Qui sont les ayants droit coutumiers**, et sur quels territoires s'exercent leurs droits ?
2. **Quelles quantités** peuvent être prélevées ou vendues au titre des droits coutumiers et des droits économiques ?
3. **Quel statut pour la culture** de l'iboga, du jardin villageois à la plantation commerciale ?

Aucun quota de récolte ne peut être fixé sérieusement sans un inventaire national de la ressource sauvage et cultivée.`,
      bouton: { libelle: "Contribuer au débat", url: "/plaidoyer/questions-ouvertes" },
    }),
    chapitre("fronts", "Chapitre : agir sur deux fronts", {
      nav: "Agir sur deux fronts",
      titre: "Agir sur deux fronts",
      texte: `- **Protéger le patrimoine** : combattre le braconnage, la prolifération des faux guérisseurs et les marchés prédateurs ; accélérer l'inventaire national de la ressource ; documenter de façon sécurisée les savoirs traditionnels, avec le consentement préalable de leurs détenteurs et un partage équitable des avantages.
- **Se positionner et affirmer sa souveraineté** : faire de la protection de la propriété intellectuelle, de la reconnaissance des détenteurs de savoirs et de la valorisation durable de la biodiversité les bases d'une diplomatie scientifique, culturelle et économique.
- **Prendre place dans les débats internationaux** : aucun pays producteur n'était associé aux premières conférences internationales des fournisseurs d'ibogaïne, en 2009 et 2010.

> **Le message.** Le Gabon ne rivalisera pas demain avec les capacités industrielles des grands laboratoires. Mais il détient ce qu'aucun laboratoire ne peut synthétiser : l'origine biologique, culturelle et historique de l'iboga, et l'authenticité des savoirs qui l'entourent.`,
      bouton: { libelle: "Agir avec nous", url: "/agir" },
    }),
  ],
  `rapport BOTF, mai 2026 (sections 6 et 10, conclusion) ; ${RAPPORT_2012} (chap. 1.3, 1.7.1, 2.1) ; étude « Intérêt mondial pour l'iboga », 2026 (repères 2019 et automne 2026).`,
  fin({ libelle: "Soutenir les communautés gardiennes", url: "/agir" }, { libelle: "Nous contacter", url: "/a-propos#contact" }),
);

/** Onglets de « L'iboga » rendus par le gabarit commun (routes/onglet.tsx). */
export const ONGLETS = {
  "iboga-foret": ibogaForet,
  "iboga-peuples": ibogaPeuples,
  "iboga-ibogaine": ibogaIbogaine,
  "iboga-commerce": ibogaCommerce,
  "iboga-protection": ibogaProtection,
};

export type CleOnglet = keyof typeof ONGLETS;

