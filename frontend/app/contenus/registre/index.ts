// Registre des contenus personnalisables : une entrée par page (et l'apparence).

import type { PageRegistre } from "../types";
import { accueil } from "./accueil";
import { apparence } from "./apparence";
import { apropos, faq } from "./apropos";
import { boutique, boutiqueArtisanat, boutiqueGoodies, boutiqueMusique } from "./boutique";
import { actualites, agir, projets, temoignages } from "./communautes";
import { iboga, plante, savoirs } from "./iboga";
import { plaidoyer, vision } from "./plaidoyer";
import { rites } from "./rites";

export const REGISTRE = {
  apparence,
  accueil,
  iboga,
  plante,
  savoirs,
  rites,
  plaidoyer,
  vision,
  projets,
  temoignages,
  actualites,
  agir,
  boutique,
  "boutique-musique": boutiqueMusique,
  "boutique-artisanat": boutiqueArtisanat,
  "boutique-goodies": boutiqueGoodies,
  "a-propos": apropos,
  faq,
} satisfies Record<string, PageRegistre>;

export type ClePage = keyof typeof REGISTRE;

export const PAGES: PageRegistre[] = Object.values(REGISTRE).filter((p) => p.groupe === "pages");
