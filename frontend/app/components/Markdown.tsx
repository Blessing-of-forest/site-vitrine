// Rendu du Markdown simple saisi dans l'admin (titres ###, listes, gras, italique, liens).
// Construit des éléments React, sans HTML brut : aucun script ne peut passer par un contenu.

import type { ReactNode } from "react";
import { Link } from "react-router";

import { Terme } from "~/components/Ui";
import { useLang } from "~/lib/i18n";
import { lien } from "~/lib/navigation";
import type { Lang } from "~/lib/types";

/** Chemin du site sans langue (« /plaidoyer ») : préfixé par la langue de la page. */
export function estInterne(url: string): boolean {
  return url.startsWith("/") && !/^\/(fr|en|es)(\/|$)|^\/(media|photos|logo|equipe|partenaires|illustrations|fonts)\//.test(url) && !url.startsWith("//");
}

function lienMarkdown(texte: ReactNode, url: string, lang: Lang, k: string) {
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
  // {{terme|définition}}, **gras**, *italique*, [lien](adresse) : web, courriel, téléphone ou page du site.
  const motif = /\{\{([^|{}]+)\|([^{}]+)\}\}|\*\*(.+?)\*\*|\*(.+?)\*|\[([^\]]+)\]\((https?:\/\/[^)\s]+|mailto:[^)\s]+|tel:[^)\s]+|\/[^)\s]*)\)/g;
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
    } else if (m[3] !== undefined) morceaux.push(<strong key={k}>{m[3]}</strong>);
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
  return <>{enLigne(texte, "l", lang)}</>;
}

export function Markdown({ texte, className, simple }: { texte: string; className?: string; simple?: boolean }) {
  const lang = useLang();
  const blocs: ReactNode[] = [];
  let liste: string[] = [];
  let paragraphe: string[] = [];
  const vider = () => {
    if (paragraphe.length) {
      const k = `p${blocs.length}`;
      blocs.push(<p key={k}>{enLigne(paragraphe.join(" "), k, lang)}</p>);
      paragraphe = [];
    }
    if (liste.length) {
      const k = `l${blocs.length}`;
      blocs.push(
        <ul key={k}>
          {liste.map((item, i) => (
            <li key={i}>{enLigne(item, `${k}-${i}`, lang)}</li>
          ))}
        </ul>,
      );
      liste = [];
    }
  };
  for (const ligne of texte.replace(/\r/g, "").split("\n")) {
    const propre = ligne.trim();
    const titre = propre.match(/^(#{2,4})\s+(.*)$/);
    if (!propre) vider();
    else if (titre) {
      vider();
      const k = `h${blocs.length}`;
      blocs.push(<h3 key={k}>{enLigne(titre[2], k, lang)}</h3>);
    } else if (/^[-*]\s+/.test(propre)) {
      if (paragraphe.length) vider();
      liste.push(propre.replace(/^[-*]\s+/, ""));
    } else {
      if (liste.length) vider();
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
