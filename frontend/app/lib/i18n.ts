// Langues du site et textes de l'interface commune (en-tête, pied de page, panneau « Agir »).
// Les contenus éditoriaux viennent de l'API, déjà traduits selon Accept-Language.

import { useContext, useMemo } from "react";
import { useParams } from "react-router";

import { SiteContexte } from "~/contenus/contexte";

import type { Lang } from "./types";

export const LANGUES: Lang[] = ["fr", "en", "es"];

export function estLangue(valeur: string | undefined): valeur is Lang {
  return LANGUES.includes(valeur as Lang);
}

/** Langue préférée du navigateur parmi fr, en, es ; français par défaut. */
export function langueDepuisEntete(entete: string | null): Lang {
  for (const morceau of (entete ?? "").split(",")) {
    const code = morceau.trim().slice(0, 2).toLowerCase();
    if (estLangue(code)) return code;
  }
  return "fr";
}

const TEXTES = {
  fr: {
    bandeau: "Nous ne vendons pas d'iboga",
    agir: "Agir",
    accueil: "Blessings of the Forest, accueil",
    navPrincipale: "Navigation principale",
    langue: "Langue",
    ouvrirMenu: "Ouvrir le menu",
    fermerMenu: "Fermer le menu",
    menu: "Menu",
    nav: { bienvenue: "Bienvenue", iboga: "L'iboga", plaidoyer: "Plaidoyer", projets: "Projets", actualites: "Actualités", boutique: "Boutique", apropos: "À propos" },
    sous: {
      iboga: "Pourquoi préserver l'iboga",
      foret: "L'iboga dans la forêt",
      peuples: "Peuples gardiens et savoirs",
      ibogaine: "De l'iboga à l'ibogaïne",
      commerce: "Commerce et menaces",
      protection: "Protection et droits des communautés",
      plante: "Protéger la plante",
      savoirs: "Protéger les savoirs",
      plaidoyer: "Notre plaidoyer",
      vision: "Vision et appel international",
      brevets: "Carte des brevets",
      projets: "Carte des projets",
      temoignages: "La voix des communautés",
      apropos: "À propos et ressources",
      faq: "FAQ",
      musique: "Produits musicaux",
      artisanat: "Produits artisanaux",
      goodies: "Goodies",
      rites: "Rites et traditions",
    },
    explorerCarte: "Explorer la carte des brevets",
    pagePrecedente: "Page précédente",
    pageSuivante: "Page suivante",
    retourHaut: "Retour en haut",
    sommaire: "Sommaire",
    sources: "Sources",
    pleinEcran: "Ouvrir en plein écran",
    carteEnFrancais: "",
    devise: "L'iboga est sacré. Les droits de ses gardiens aussi.",
    contact: "Contact",
    reseaux: "Réseaux",
    rubriques: "Rubriques",
    mentions: "Mentions légales",
    confidentialite: "Confidentialité",
    accessibilite: "Accessibilité",
    agirKicker: "AGIR",
    agirTitre: "Quatre façons de nous rejoindre",
    fermer: "Fermer",
    fermerPanneau: "Fermer le panneau",
    choix: [
      { titre: "Soutenir", desc: "Faire un don ponctuel ou mensuel." },
      { titre: "Devenir partenaire", desc: "Institutions, ONG, fondations, recherche." },
      { titre: "Signer la charte", desc: "Engager votre organisation pour une protection juste de l'iboga." },
      { titre: "Newsletter", desc: "Recevoir les avancées du plaidoyer." },
    ],
    newsletterEmail: "Adresse e-mail",
    newsletterBouton: "S'inscrire",
    newsletterEnvoye: "Presque fini.",
    newsletterVerifier: "Cliquez sur le lien de confirmation que nous venons de vous envoyer par e-mail.",
    newsletterAide: "Une lettre de temps en temps, un lien de désinscription dans chacune.",
    indisponible: "Contenu momentanément indisponible",
    introuvable: "Page introuvable",
    retourAccueil: "Retour à l'accueil",
  },
  en: {
    bandeau: "We do not sell iboga",
    agir: "Act",
    accueil: "Blessings of the Forest, home",
    navPrincipale: "Main navigation",
    langue: "Language",
    ouvrirMenu: "Open menu",
    fermerMenu: "Close menu",
    menu: "Menu",
    nav: { bienvenue: "Welcome", iboga: "Iboga", plaidoyer: "Advocacy", projets: "Projects", actualites: "News", boutique: "Shop", apropos: "About" },
    sous: {
      iboga: "Why preserve iboga",
      foret: "Iboga in the forest",
      peuples: "Guardian peoples and knowledge",
      ibogaine: "From iboga to ibogaine",
      commerce: "Trade and threats",
      protection: "Protection and community rights",
      plante: "Protecting the plant",
      savoirs: "Protecting knowledge",
      plaidoyer: "Our advocacy",
      vision: "Vision and international call",
      brevets: "Patent map",
      projets: "Project map",
      temoignages: "Community voices",
      apropos: "About and resources",
      faq: "FAQ",
      musique: "Music",
      artisanat: "Crafts",
      goodies: "Merchandise",
      rites: "Rites and traditions",
    },
    explorerCarte: "Explore the patent map",
    pagePrecedente: "Previous page",
    pageSuivante: "Next page",
    retourHaut: "Back to top",
    sommaire: "Contents",
    sources: "Sources",
    pleinEcran: "Open full screen",
    carteEnFrancais: "This map is currently available in French only.",
    devise: "Iboga is sacred. So are the rights of its guardians.",
    contact: "Contact",
    reseaux: "Social media",
    rubriques: "Sections",
    mentions: "Legal notice",
    confidentialite: "Privacy",
    accessibilite: "Accessibility",
    agirKicker: "ACT",
    agirTitre: "Four ways to join us",
    fermer: "Close",
    fermerPanneau: "Close panel",
    choix: [
      { titre: "Donate", desc: "Make a one-off or monthly donation." },
      { titre: "Become a partner", desc: "Institutions, NGOs, foundations, research." },
      { titre: "Sign the charter", desc: "Commit your organisation to a fair protection of iboga." },
      { titre: "Newsletter", desc: "Follow the progress of our advocacy." },
    ],
    newsletterEmail: "E-mail address",
    newsletterBouton: "Subscribe",
    newsletterEnvoye: "Almost done.",
    newsletterVerifier: "Click the confirmation link we have just sent you by e-mail.",
    newsletterAide: "An occasional letter, with an unsubscribe link in each one.",
    indisponible: "Content temporarily unavailable",
    introuvable: "Page not found",
    retourAccueil: "Back to home",
  },
  es: {
    bandeau: "No vendemos iboga",
    agir: "Actuar",
    accueil: "Blessings of the Forest, inicio",
    navPrincipale: "Navegación principal",
    langue: "Idioma",
    ouvrirMenu: "Abrir el menú",
    fermerMenu: "Cerrar el menú",
    menu: "Menú",
    nav: { bienvenue: "Bienvenida", iboga: "El iboga", plaidoyer: "Incidencia", projets: "Proyectos", actualites: "Noticias", boutique: "Tienda", apropos: "Quiénes somos" },
    sous: {
      iboga: "Por qué preservar el iboga",
      foret: "El iboga en el bosque",
      peuples: "Pueblos guardianes y saberes",
      ibogaine: "Del iboga a la ibogaína",
      commerce: "Comercio y amenazas",
      protection: "Protección y derechos de las comunidades",
      plante: "Proteger la planta",
      savoirs: "Proteger los saberes",
      plaidoyer: "Nuestra incidencia",
      vision: "Visión y llamamiento internacional",
      brevets: "Mapa de patentes",
      projets: "Mapa de proyectos",
      temoignages: "La voz de las comunidades",
      apropos: "Quiénes somos y recursos",
      faq: "Preguntas frecuentes",
      musique: "Música",
      artisanat: "Artesanía",
      goodies: "Productos BOTF",
      rites: "Ritos y tradiciones",
    },
    explorerCarte: "Explorar el mapa de patentes",
    pagePrecedente: "Página anterior",
    pageSuivante: "Página siguiente",
    retourHaut: "Volver arriba",
    sommaire: "Índice",
    sources: "Fuentes",
    pleinEcran: "Abrir en pantalla completa",
    carteEnFrancais: "Por ahora, este mapa solo está disponible en francés.",
    devise: "El iboga es sagrado. Los derechos de sus guardianes también.",
    contact: "Contacto",
    reseaux: "Redes",
    rubriques: "Secciones",
    mentions: "Aviso legal",
    confidentialite: "Privacidad",
    accessibilite: "Accesibilidad",
    agirKicker: "ACTUAR",
    agirTitre: "Cuatro maneras de unirse",
    fermer: "Cerrar",
    fermerPanneau: "Cerrar el panel",
    choix: [
      { titre: "Apoyar", desc: "Hacer una donación puntual o mensual." },
      { titre: "Ser socio", desc: "Instituciones, ONG, fundaciones, investigación." },
      { titre: "Firmar la carta", desc: "Comprometer a su organización con una protección justa del iboga." },
      { titre: "Boletín", desc: "Recibir los avances de la incidencia." },
    ],
    newsletterEmail: "Correo electrónico",
    newsletterBouton: "Suscribirse",
    newsletterEnvoye: "Casi listo.",
    newsletterVerifier: "Haga clic en el enlace de confirmación que acabamos de enviarle por correo.",
    newsletterAide: "Un boletín de vez en cuando, con un enlace de baja en cada envío.",
    indisponible: "Contenido temporalmente no disponible",
    introuvable: "Página no encontrada",
    retourAccueil: "Volver al inicio",
  },
} satisfies Record<Lang, unknown>;

export type Textes = (typeof TEXTES)["fr"];

export function textes(lang: Lang): Textes {
  return TEXTES[lang];
}

/** Langue de la page courante (segment :lang de l'adresse). */
export function useLang(): Lang {
  const { lang } = useParams();
  return estLangue(lang) ? lang : "fr";
}

type Valeurs = Record<string, Record<string, any>>;

/** Textes de l'interface, avec les libellés modifiés par l'équipe dans « Apparence ». */
export function textesPersonnalises(base: Textes, s: Valeurs | undefined): Textes {
  if (!s) return base;
  const choisir = (valeur: unknown, defaut: string) => (typeof valeur === "string" && valeur.trim() ? valeur : defaut);
  const menus = s.menus ?? {};
  const agir = s.agir ?? {};
  return {
    ...base,
    bandeau: choisir(s.bandeau?.texte, base.bandeau),
    devise: choisir(s.identite?.devise, base.devise),
    agir: choisir(menus.agir, base.agir),
    nav: Object.fromEntries(Object.entries(base.nav).map(([k, v]) => [k, choisir(menus[`nav_${k}`], v)])) as Textes["nav"],
    sous: Object.fromEntries(Object.entries(base.sous).map(([k, v]) => [k, choisir(menus[`sous_${k}`], v)])) as Textes["sous"],
    agirKicker: choisir(agir.kicker, base.agirKicker),
    agirTitre: choisir(agir.titre, base.agirTitre),
    choix: base.choix.map((c, i) => ({ titre: choisir(agir[`choix_${i}_titre`], c.titre), desc: choisir(agir[`choix_${i}_texte`], c.desc) })),
  };
}

export function useTextes(): Textes {
  const lang = useLang();
  const apparence = useContext(SiteContexte);
  return useMemo(() => textesPersonnalises(textes(lang), apparence?.s), [lang, apparence]);
}
