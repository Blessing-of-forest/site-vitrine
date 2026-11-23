// Apparence commune à toutes les pages (logo, couleurs, polices, menus, pied de page), lue une fois
// par le gabarit et partagée par contexte.

import { useContext } from "react";

import type { Lang } from "~/lib/types";

import { COULEURS, POLICES_TEXTE, POLICES_TITRES } from "./registre/apparence";
import { REGISTRE } from "./registre";
import { resoudrePage, type PageResolue } from "./resoudre";
import type { DocContenu } from "./types";
import { SiteContexte } from "./contexte";

export { SiteContexte };

/** Valeurs de l'apparence (celles par défaut hors du gabarit, par exemple sur une page d'erreur). */
export function useApparence(): PageResolue["s"] {
  const contexte = useContext(SiteContexte);
  return contexte?.s ?? resoudrePage(REGISTRE.apparence, null, "fr").s;
}

export function resoudreApparence(doc: DocContenu | null | undefined, lang: Lang): PageResolue {
  return resoudrePage(REGISTRE.apparence, doc, lang);
}

const HEX = /^#[0-9a-f]{6}$/i;
const LOCALES = new Set(["Newsreader", "Public Sans"]);

/** Variables CSS de la charte et polices choisies par l'équipe. */
export function Theme({ apparence }: { apparence: PageResolue }) {
  const couleurs = apparence.s.couleurs ?? {};
  const polices = apparence.s.polices ?? {};
  const titres = POLICES_TITRES.some((p) => p.valeur === polices.titres) ? (polices.titres as string) : "Newsreader";
  const texte = POLICES_TEXTE.some((p) => p.valeur === polices.texte) ? (polices.texte as string) : "Public Sans";
  const variables = COULEURS.filter((c) => typeof couleurs[c.id] === "string" && HEX.test(couleurs[c.id]) && couleurs[c.id].toLowerCase() !== c.defaut)
    .map((c) => `${c.variable}:${couleurs[c.id]}`)
    .concat(titres !== "Newsreader" ? [`--serif:"${titres}",Georgia,serif`] : [], texte !== "Public Sans" ? [`--sans:"${texte}",system-ui,sans-serif`] : []);
  const distantes = [titres, texte].filter((p) => !LOCALES.has(p));
  const favicon = apparence.s.identite?.favicon?.url;
  return (
    <>
      {variables.length > 0 && <style>{`:root{${variables.join(";")}}`}</style>}
      {distantes.length > 0 && (
        <link
          rel="stylesheet"
          href={`https://fonts.googleapis.com/css2?${distantes.map((p) => `family=${encodeURIComponent(p).replace(/%20/g, "+")}:wght@400;500;600;700`).join("&")}&display=swap`}
        />
      )}
      {favicon && favicon !== "/favicon.png" && <link rel="icon" href={favicon} />}
    </>
  );
}
