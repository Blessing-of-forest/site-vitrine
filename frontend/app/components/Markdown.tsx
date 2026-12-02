// Rendu du Markdown simple saisi dans l'admin (titres ###, listes, gras, italique, liens).
// Construit des éléments React, sans HTML brut : aucun script ne peut passer par un contenu.

import type { ReactNode } from "react";
import { Link, useRouteLoaderData } from "react-router";

import { Terme } from "~/components/Ui";
import { useApparence } from "~/contenus/site";
import { useLang } from "~/lib/i18n";
import { lien } from "~/lib/navigation";
import type { Lang } from "~/lib/types";

/** Chemin du site sans langue (« /plaidoyer ») : préfixé par la langue de la page. */
export function estInterne(url: string): boolean {
  return url.startsWith("/") && !/^\/(fr|en|es)(\/|$)|^\/(media|photos|logo|equipe|partenaires|illustrations|fonts)\//.test(url) && !url.startsWith("//");
}

const CONTACT_PAR_DEFAUT = "info@blessingsoftheforest.org";

/** E-mail de contact du site : celui du pied de page (back-office), sinon celui réglé sur le serveur. */
export function useContactSite(): string {
  const pied = useApparence().pied as { email?: unknown } | undefined;
  const gabarit = useRouteLoaderData("routes/gabarit") as { config?: { contact?: string } } | undefined;
  const email = typeof pied?.email === "string" ? pied.email.trim() : "";
  return email || gabarit?.config?.contact || CONTACT_PAR_DEFAUT;
}

/**
 * Accolades saisies dans le back-office : « {contact} » (ou {mail}, {email}, {courriel}) devient l'e-mail
 * de contact, et « {info@exemple.org} » l'adresse elle-même, qui devient ensuite un lien.
 * Les définitions « {{terme|définition}} » ne sont pas touchées.
 */
export function remplacerAccolades(texte: string, contact: string): string {
  return texte
    .replace(/(?<!\{)\{\s*(?:contact|e-?mail|mail|courriel)\s*\}(?!\})/gi, contact)
    .replace(/(?<!\{)\{\s*(?:mailto:)?([\w.+-]+@[\w-]+(?:\.[\w-]+)+)\s*\}(?!\})/gi, "$1");
}

function lienMarkdown(texte: ReactNode, url: string, lang: Lang, k: string) {
  if (/^[\w.+-]+@/.test(url)) url = `mailto:${url}`;
  if (estInterne(url)) return <Link key={k} to={lien(lang, url)}>{texte}</Link>;
  const externe = /^https?:\/\//.test(url);
  return (
    <a key={k} href={url} {...(externe ? { target: "_blank", rel: "noopener" } : {})}>
      {texte}
    </a>
  );
}

function enLigne(texte: string, cle: string, lang: Lang): ReactNode[] {
  const morceaux: ReactNode[] = [];
  // {{terme|définition}}, **gras**, *italique*, [lien](adresse) : web, courriel, téléphone ou page du site,
  // et adresse e-mail écrite telle quelle, qui devient un lien.
  const motif =
    /\{\{([^|{}]+)\|([^{}]+)\}\}|\*\*(.+?)\*\*|\*(.+?)\*|\[([^\]]+)\]\((https?:\/\/[^)\s]+|mailto:[^)\s]+|tel:[^)\s]+|\/[^)\s]*|[\w.+-]+@[\w-]+(?:\.[\w-]+)+)\)|([\w.+-]+@[\w-]+(?:\.[\w-]+)+)/g;
  let dernier = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = motif.exec(texte))) {
    if (m.index > dernier) morceaux.push(texte.slice(dernier, m.index));
    const k = `${cle}-${i++}`;
    if (m[1] !== undefined) {
      const italique = /^\*.+\*$/.test(m[1].trim());
      morceaux.push(
        <Terme key={k} definition={m[2].trim()} italique={italique}>
          {italique ? m[1].trim().slice(1, -1) : m[1].trim()}
        </Terme>,
      );
    } else if (m[7] !== undefined) morceaux.push(lienMarkdown(m[7], `mailto:${m[7]}`, lang, k));
    else if (m[3] !== undefined) morceaux.push(<strong key={k}>{m[3]}</strong>);
    else if (m[4] !== undefined) morceaux.push(<em key={k}>{m[4]}</em>);
    else morceaux.push(lienMarkdown(m[5], m[6], lang, k));
    dernier = motif.lastIndex;
  }
  if (dernier < texte.length) morceaux.push(texte.slice(dernier));
  return morceaux;
}

/** Texte d'une ligne avec la mise en forme Markdown (titres, légendes), sans paragraphe autour. */
export function MarkdownEnLigne({ texte }: { texte: string }) {
  const lang = useLang();
  const contact = useContactSite();
  return <>{enLigne(remplacerAccolades(texte, contact), "l", lang)}</>;
}

/** Cellules d'une ligne de tableau « | a | b | ». */
const cellules = (ligne: string) =>
  ligne
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((c) => c.trim());

export function Markdown({ texte, className, simple }: { texte: string; className?: string; simple?: boolean }) {
  const lang = useLang();
  const contact = useContactSite();
  const blocs: ReactNode[] = [];
  let liste: string[] = [];
  let numerotee = false;
  let paragraphe: string[] = [];
  let tableau: string[][] = [];
  let encadre: string[] = [];
  const vider = () => {
    if (paragraphe.length) {
      const k = `p${blocs.length}`;
      blocs.push(<p key={k}>{enLigne(paragraphe.join(" "), k, lang)}</p>);
      paragraphe = [];
    }
    if (liste.length) {
      const k = `l${blocs.length}`;
      const items = liste.map((item, i) => <li key={i}>{enLigne(item, `${k}-${i}`, lang)}</li>);
      blocs.push(numerotee ? <ol key={k}>{items}</ol> : <ul key={k}>{items}</ul>);
      liste = [];
    }
    if (tableau.length) {
      // « | --- | --- | » sépare l'en-tête du corps ; sans séparateur, tout est corps.
      const sep = tableau.findIndex((l) => l.every((c) => /^:?-{2,}:?$/.test(c)));
      const tete = sep > 0 ? tableau.slice(0, sep) : [];
      const corps = sep >= 0 ? tableau.slice(sep + 1) : tableau;
      const k = `t${blocs.length}`;
      blocs.push(
        <div key={k} className="tableau-defile" role="region" aria-label="Tableau" tabIndex={0}>
          <table className="tableau">
            {tete.length > 0 && (
              <thead>
                {tete.map((l, i) => (
                  <tr key={i}>
                    {l.map((c, j) => (
                      <th key={j} scope="col">
                        {enLigne(c, `${k}-h${i}-${j}`, lang)}
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
            )}
            <tbody>
              {corps.map((l, i) => (
                <tr key={i}>
                  {l.map((c, j) => (
                    <td key={j}>{enLigne(c, `${k}-${i}-${j}`, lang)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      tableau = [];
    }
    if (encadre.length) {
      const k = `e${blocs.length}`;
      blocs.push(
        <aside key={k} className="encadre">
          <Markdown texte={encadre.join("\n")} simple />
        </aside>,
      );
      encadre = [];
    }
  };
  for (const ligne of remplacerAccolades(texte, contact).replace(/\r/g, "").split("\n")) {
    const propre = ligne.trim();
    const titre = propre.match(/^(#{2,4})\s+(.*)$/);
    const ordonne = propre.match(/^\d+[.)]\s+(.*)$/);
    if (/^>/.test(propre)) {
      if (!encadre.length) vider();
      encadre.push(propre.replace(/^>\s?/, ""));
    } else if (!propre) vider();
    else if (encadre.length) {
      vider();
      paragraphe.push(propre);
    } else if (/^\|.*\|$/.test(propre)) {
      if (!tableau.length) vider();
      tableau.push(cellules(propre));
    } else if (titre) {
      vider();
      const k = `h${blocs.length}`;
      blocs.push(<h3 key={k}>{enLigne(titre[2], k, lang)}</h3>);
    } else if (/^[-*]\s+/.test(propre) || ordonne) {
      const estOrdonne = Boolean(ordonne);
      if (paragraphe.length || tableau.length || (liste.length && numerotee !== estOrdonne)) vider();
      numerotee = estOrdonne;
      liste.push(ordonne ? ordonne[1] : propre.replace(/^[-*]\s+/, ""));
    } else {
      if (liste.length || tableau.length) vider();
      paragraphe.push(propre);
    }
  }
  vider();
  // « simple » : les paragraphes sont rendus tels quels, sans le cadre de mise en page des articles.
  return simple ? <>{blocs}</> : <div className={`prose ${className ?? ""}`}>{blocs}</div>;
}

/** Texte brut sur plusieurs paragraphes (lignes vides) : témoignages, descriptions. */
export function Paragraphes({ texte, className }: { texte: string; className?: string }) {
  return (
    <>
      {texte
        .split(/\n\s*\n/)
        .filter((p) => p.trim())
        .map((p, i) => (
          <p key={i} className={className}>
            {p.trim()}
          </p>
        ))}
    </>
  );
}
