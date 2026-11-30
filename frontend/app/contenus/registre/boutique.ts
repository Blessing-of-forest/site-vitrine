import { adresse, elements, image, liste, markdown, nombre, texte, texteLong } from "../champs";
import type { PageRegistre } from "../types";
import { banniere } from "./iboga";

export const boutique: PageRegistre = {
  cle: "boutique",
  libelle: "Boutique : accueil",
  chemin: "boutique",
  groupe: "pages",
  sections: [
    banniere(
      {
      kicker: "Boutique",
      titre: "Boutique",
      texte: "Musique, artisanat et goodies : des productions culturelles gabonaises et des objets BOTF. Les recettes de la musique reviennent entièrement aux artistes.",
      photo: "banniere-boutique",
      alt: "Un album, un pagne et l'équipe de BOTF en t-shirts",
      legende: "",
      },
      [
        texte("video", "Vidéo de couverture (lien YouTube ; vide : la photo)", "https://youtu.be/UXbjCr5JYyY", { traduit: false }),
        nombre("debut", "Début de la vidéo (secondes)", 0),
      ],
    ),
    {
      id: "rayons",
      libelle: "Rayons",
      champs: [
        liste(
          "rayons",
          "Rayons",
          [texte("titre", "Titre"), texteLong("texte", "Description"), image("photo", "Photo"), adresse("vers", "Page"), texte("lien", "Lien", "Découvrir →")],
          elements("rayon", [
            {
              titre: "Produits musicaux",
              texte: "Musiques traditionnelles et modernes d'artistes gabonais : extraits à écouter et liens d'achat.",
              photo: { url: "/photos/missambo-2-640.webp", alt: "" },
              vers: "/boutique/musique",
              lien: "Découvrir →",
            },
            {
              titre: "Produits artisanaux",
              texte: "Les pagnes traditionnels, leur histoire et leur symbolique. Bientôt disponibles à la vente.",
              photo: { url: "/photos/banniere-boutique-960.webp", alt: "" },
              vers: "/boutique/artisanat",
              lien: "Découvrir →",
            },
            {
              titre: "Goodies",
              texte: "T-shirts, sacs et objets aux couleurs de BOTF, au profit de ses programmes.",
              photo: { url: "/photos/banniere-goodies-960.webp", alt: "" },
              vers: "/boutique/goodies",
              lien: "Découvrir →",
            },
          ]),
          { max: 6 },
        ),
      ],
    },
    {
      id: "note",
      libelle: "Mention « Aucun produit à base d'iboga »",
      champs: [
        texte("titre", "Titre", "Aucun produit à base d'iboga."),
        texteLong("texte", "Texte", "Ni racine, ni écorce, ni extrait. Les ventes financent le travail des artistes et les programmes de BOTF."),
      ],
    },
  ],
};

export const boutiqueMusique: PageRegistre = {
  cle: "boutique-musique",
  libelle: "Boutique : produits musicaux",
  chemin: "boutique/musique",
  groupe: "pages",
  aide: "Les artistes, albums, extraits et liens d'achat se gèrent dans « Boutique ».",
  sections: [
    banniere({
      kicker: "Boutique",
      titre: "Produits musicaux",
      texte: "Musiques traditionnelles et modernes d'artistes gabonais, produites avec BOTF. Écoutez un extrait, puis achetez l'album sur la plateforme de votre choix.",
      photo: "banniere-musique",
      alt: "Visuel du projet musical Missambo",
      legende: "Visuel du projet Missambo, Yann Guignon",
    }),
    {
      id: "traditionnelles",
      libelle: "Musiques traditionnelles",
      champs: [
        texte("kicker", "Surtitre", "A · Musiques traditionnelles"),
        texte("titre", "Titre", "Les projets traditionnels"),
        texteLong("texte", "Texte", "Albums enregistrés avec des maîtres de la musique traditionnelle gabonaise. Les recettes de la musique reviennent entièrement aux artistes."),
      ],
    },
    {
      id: "modernes",
      libelle: "Musiques modernes",
      champs: [
        texte("kicker", "Surtitre", "B · Musiques modernes"),
        texte("titre", "Titre", "Les projets modernes"),
        texte("a_venir", "Artiste sans œuvre : mention", "Présentation, extraits et liens de vente bientôt disponibles."),
      ],
    },
  ],
};

export const boutiqueArtisanat: PageRegistre = {
  cle: "boutique-artisanat",
  libelle: "Boutique : produits artisanaux",
  chemin: "boutique/artisanat",
  groupe: "pages",
  aide: "Les pagnes (photos, prix, liens d'achat) se gèrent dans « Boutique › Produits artisanaux ».",
  sections: [
    {
      id: "banniere",
      libelle: "Bandeau vidéo",
      fixe: true,
      champs: [
        texte("kicker", "Surtitre", "Boutique"),
        texte("titre", "Titre", "Produits artisanaux"),
        texteLong(
          "texte",
          "Introduction",
          "Le pagne traditionnel ne se réduit pas à une simple pièce d'étoffe : au Gabon, il est un support d'expression culturelle, spirituelle et identitaire.",
        ),
        texte("video", "Vidéo de fond (lien ou identifiant YouTube)", "UXbjCr5JYyY", { traduit: false }),
        nombre("debut", "Début de la vidéo (secondes)", 190),
        texte("credit", "Lien vers la vidéo", "Vidéo : la confection des pagnes"),
      ],
    },
    {
      id: "histoire",
      libelle: "Histoire et savoir-faire",
      champs: [
        texte("histoire_kicker", "Histoire : surtitre", "01 · Histoire"),
        texte("histoire_titre", "Histoire : titre", "De la fibre végétale aux textiles modernes"),
        markdown(
          "histoire_texte",
          "Histoire : texte",
          "Avant l'introduction du tissu wax contemporain au Gabon, les coutumes imposaient l'usage exclusif de matériaux d'origine végétale ou animale pour confectionner les vêtements. Les habits traditionnels étaient façonnés avec soin à partir de feuilles de raphia tissées à la main.\n\nAvec le temps et l'arrivée de nouvelles étoffes, la fabrication des pagnes a conservé ses méthodes artisanales et la transmission de ses codes visuels.",
        ),
        texte("savoir_kicker", "Savoir-faire : surtitre", "02 · Savoir-faire"),
        texte("savoir_titre", "Savoir-faire : titre", "Artisanat et autonomie des femmes"),
        markdown(
          "savoir_texte",
          "Savoir-faire : texte",
          "Des artisanes, à l'image d'Habibetu Condo (nom de baptême Nando), sélectionnent leurs étoffes au marché de Baseline avant de les façonner et de les ajuster en atelier.\n\nGrâce à des initiatives soutenues par Blessings Of The Forest et le village d'Abando, la fabrication des pagnes est une activité génératrice de revenus. Ces programmes permettent aux femmes d'acquérir divers savoir-faire artisanaux (confection de tissus traditionnels, tricot de chapeaux), renforçant leur autonomie tout en préservant l'héritage culturel.",
        ),
      ],
    },
    {
      id: "symbolique",
      libelle: "Symbolique",
      champs: [
        texte("kicker", "Surtitre", "03 · Symbolique"),
        texte("titre", "Titre", "Symbolisme spirituel et tradition Bwiti"),
        texteLong(
          "texte",
          "Texte",
          "Dans la confection du pagne traditionnel, le choix des motifs et des couleurs n'est jamais le fruit du hasard. Chaque élément graphique porte une charge symbolique liée aux croyances et aux rites locaux, en particulier dans la tradition Bwiti.",
        ),
        texte("motif_etiquette", "Étiquette des motifs", "Motif sacré"),
        liste(
          "motifs",
          "Motifs",
          [texte("titre", "Motif"), texteLong("texte", "Signification")],
          elements("motif", [
            { titre: "Les feuilles", texte: "Elles symbolisent la médecine et les propriétés thérapeutiques." },
            { titre: "La lune", texte: "Un symbole majeur dans le Bwiti." },
            { titre: "Le soleil", texte: "Un motif qui évoque la lumière et l'énergie spirituelle." },
            { titre: "La queue d'oiseau", texte: "Un motif complexe et figuratif." },
          ]),
        ),
        texte("triade_titre", "Couleurs : titre", "La triade sacrée"),
        texteLong("triade_texte", "Couleurs : texte", "Une combinaison visuelle marquante réunit le rouge, le blanc et le noir, couleurs fondamentales de la tradition."),
        texte("identite_titre", "Identité : titre", "L'identité nationale"),
        texteLong(
          "identite_texte",
          "Identité : texte",
          "Ces couleurs traditionnelles sont parfois associées aux teintes du drapeau gabonais, liant ainsi le patrimoine spirituel à l'identité nationale.",
        ),
      ],
    },
    {
      id: "galerie",
      libelle: "Galerie des pagnes",
      champs: [
        texte("kicker", "Surtitre", "Galerie"),
        texte("titre", "Titre", "Les pagnes"),
        texte("mention", "Mention avant l'ouverture de la vente", "Bientôt disponibles à la vente"),
        texte("bientot", "Mention de chaque pagne", "Bientôt disponible"),
        texte("vide", "Sans pagne publié", "La galerie des pagnes sera bientôt en ligne."),
      ],
    },
  ],
};

export const boutiqueGoodies: PageRegistre = {
  cle: "boutique-goodies",
  libelle: "Boutique : goodies",
  chemin: "boutique/goodies",
  groupe: "pages",
  sections: [
    banniere({
      kicker: "Boutique",
      titre: "Goodies",
      texte: "T-shirts, sacs et objets aux couleurs de Blessings of the Forest. Chaque achat soutient les programmes de BOTF.",
      photo: "banniere-goodies",
      alt: "Membres et partenaires de BOTF en t-shirts de l'association",
      legende: "L'équipe de BOTF et ses partenaires, en t-shirts de l'association",
      cadrage: "50% 60%",
    }),
    {
      id: "boutique",
      libelle: "Boutique Spreadshop",
      fixe: true,
      champs: [
        texteLong("texte", "Texte", "Commande, paiement et livraison sont assurés par Spreadshop. Aucun produit à base d'iboga."),
        adresse("url", "Adresse de la boutique intégrée", "https://blessingsoftheforest.org/spreadshop/"),
        texte("lien", "Lien vers la boutique", "Ouvrir la boutique dans un nouvel onglet ↗"),
        markdown(
          "note",
          "Note si la boutique ne s'affiche pas",
          "La boutique ne s'affiche pas ? Spreadshop ne propose pas ses services dans tous les pays : dans certains, la page reste vide. Pour commander un goodie depuis un pays non desservi, écrivez à [info@blessingsoftheforest.org](mailto:info@blessingsoftheforest.org).",
        ),
      ],
    },
  ],
};

