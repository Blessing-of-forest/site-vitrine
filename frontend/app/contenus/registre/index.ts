// Registre des contenus personnalisables : une entrée par page (et l'apparence).

import type { PageRegistre } from "../types";
import { accueil } from "./accueil";
import { apparence } from "./apparence";
import { apropos, faq, ressources } from "./apropos";
import { boutique, boutiqueArtisanat, boutiqueGoodies, boutiqueMusique } from "./boutique";
import { actualites, agir, projets, temoignages } from "./communautes";
import { iboga, savoirs } from "./iboga";
import { ONGLETS } from "./onglets";
import { plaidoyer, vision } from "./plaidoyer";
import { annuaire, centres, espaceMembre, questions, suivi } from "./plaidoyer-pages";
import { rites } from "./rites";

export const REGISTRE = {
  apparence,
  accueil,
  iboga,
  ...ONGLETS,
  rites,
  savoirs,
  plaidoyer,
  vision,
  "plaidoyer-suivi": suivi,
  "questions-ouvertes": questions,
  annuaire,
  "centres-engages": centres,
  "espace-membre": espaceMembre,
  projets,
  temoignages,
  actualites,
  agir,
  boutique,
  "boutique-musique": boutiqueMusique,
  "boutique-artisanat": boutiqueArtisanat,
  "boutique-goodies": boutiqueGoodies,
  "a-propos": apropos,
  ressources,
  faq,
} satisfies Record<string, PageRegistre>;

export type ClePage = keyof typeof REGISTRE;

export const PAGES: PageRegistre[] = Object.values(REGISTRE).filter((p) => p.groupe === "pages");
