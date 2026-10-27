// Rendu du Markdown simple saisi dans l'admin (titres ###, listes, gras, italique, liens).
// Construit des éléments React, sans HTML brut : aucun script ne peut passer par un contenu.

import type { ReactNode } from "react";

function enLigne(texte: string, cle: string): ReactNode[] {
  const morceaux: ReactNode[] = [];
  const motif = /\*\*(.+?)\*\*|\*(.+?)\*|\[([^\]]+)\]\((https?:\/\/[^)\s]+|\/[^)\s]*)\)/g;
  let dernier = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = motif.exec(texte))) {
    if (m.index > dernier) morceaux.push(texte.slice(dernier, m.index));
    const k = `${cle}-${i++}`;
    if (m[1] !== undefined) morceaux.push(<strong key={k}>{m[1]}</strong>);
    else if (m[2] !== undefined) morceaux.push(<em key={k}>{m[2]}</em>);
    else morceaux.push(<a key={k} href={m[4]}>{m[3]}</a>);
    dernier = motif.lastIndex;
  }
  if (dernier < texte.length) morceaux.push(texte.slice(dernier));
  return morceaux;
}

export function Markdown({ texte, className }: { texte: string; className?: string }) {
  const blocs: ReactNode[] = [];
  let liste: string[] = [];
  let paragraphe: string[] = [];
  const vider = () => {
    if (paragraphe.length) {
      const k = `p${blocs.length}`;
      blocs.push(<p key={k}>{enLigne(paragraphe.join(" "), k)}</p>);
      paragraphe = [];
    }
    if (liste.length) {
      const k = `l${blocs.length}`;
      blocs.push(
        <ul key={k}>
          {liste.map((item, i) => (
            <li key={i}>{enLigne(item, `${k}-${i}`)}</li>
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
      blocs.push(<h3 key={k}>{enLigne(titre[2], k)}</h3>);
    } else if (/^[-*]\s+/.test(propre)) {
      if (paragraphe.length) vider();
      liste.push(propre.replace(/^[-*]\s+/, ""));
    } else {
      if (liste.length) vider();
      paragraphe.push(propre);
    }
  }
  vider();
  return <div className={`prose ${className ?? ""}`}>{blocs}</div>;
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
