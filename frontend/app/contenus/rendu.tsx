// Affichage des contenus saisis par l'équipe : liens, images, textes mis en forme.

import { Fragment, useMemo } from "react";
import { Link } from "react-router";

import { estInterne, Markdown, MarkdownEnLigne, remplacerAccolades, useContactSite } from "~/components/Markdown";
import { useLang } from "~/lib/i18n";
import { lien } from "~/lib/navigation";

import { REGISTRE, type ClePage } from "./registre";
import { adresseSure, resoudrePage, srcset, type PageResolue } from "./resoudre";
import type { DocContenu, ImageContenu, LienContenu } from "./types";

/** Contenus d'une page pour la langue courante : valeurs par défaut et modifications de l'équipe. */
export function useContenu(cle: ClePage, doc: DocContenu | null | undefined): PageResolue {
  const lang = useLang();
  return useMemo(() => resoudrePage(REGISTRE[cle], doc, lang), [cle, doc, lang]);
}

/** Liens spéciaux résolus par la page : « document:guide » (dernier guide publié), etc. */
export type Resolveur = Record<string, string | null | undefined>;

export function adresse(url: unknown, lang: string, resolveur: Resolveur = {}): string | null {
  if (typeof url !== "string" || !url.trim()) return null;
  const propre = url.trim();
  if (propre in resolveur) return resolveur[propre] ?? null;
  const sure = adresseSure(propre);
  if (sure === "#") return null;
  return estInterne(sure) ? lien(lang as never, sure) : sure;
}

type ProprietesLien = {
  valeur: LienContenu | null | undefined;
  className?: string;
  style?: React.CSSProperties;
  resolveur?: Resolveur;
  suffixe?: string;
  children?: React.ReactNode;
};

/** Bouton ou lien saisi dans l'interface de gestion ; rien s'il manque le libellé ou l'adresse. */
export function LienContenu({ valeur, className, style, resolveur, suffixe = "", children }: ProprietesLien) {
  const lang = useLang();
  const href = adresse(valeur?.url, lang, resolveur);
  const libelle = valeur?.libelle?.trim();
  if (!href || (!libelle && !children)) return null;
  const contenu = children ?? `${libelle}${suffixe}`;
  if (href.startsWith(`/${lang}`) || href.startsWith("#")) {
    return (
      <Link to={href} className={className} style={style}>
        {contenu}
      </Link>
    );
  }
  const fichier = /\.(pdf|zip|mp3)(\?|$)/i.test(href) || href.startsWith("/media/");
  return (
    <a href={href} className={className} style={style} {...(/^https?:/.test(href) || fichier ? { target: "_blank", rel: "noopener" } : {})}>
      {contenu}
    </a>
  );
}

type ProprietesImage = {
  image: ImageContenu | null | undefined;
  tailles?: string;
  className?: string;
  style?: React.CSSProperties;
  prioritaire?: boolean;
  alt?: string;
};

/** Image de la médiathèque ou du site, avec ses versions allégées. */
export function ImageContenu({ image, tailles = "100vw", className, style, prioritaire, alt }: ProprietesImage) {
  if (!image?.url) return null;
  const versions = srcset(image);
  return (
    <img
      src={image.url}
      srcSet={versions}
      sizes={versions ? tailles : undefined}
      alt={alt ?? image.alt ?? ""}
      loading={prioritaire ? "eager" : "lazy"}
      decoding="async"
      className={className}
      style={style}
      {...(prioritaire ? { fetchPriority: "high" as const } : {})}
    />
  );
}

/**
 * Texte Markdown saisi par l'équipe : « {contact} » est remplacé par l'e-mail de contact, et une adresse
 * écrite entre accolades (« {info@exemple.org} ») est lue comme l'adresse elle-même.
 */
export function TexteMd({ texte, contact, enLigne, simple, className }: { texte: unknown; contact?: string; enLigne?: boolean; simple?: boolean; className?: string }) {
  if (typeof texte !== "string" || !texte.trim()) return null;
  // Markdown remplace lui-même les accolades ; un e-mail de contact propre à la page passe en premier.
  const propre = contact ? remplacerAccolades(texte, contact) : texte;
  return enLigne ? <MarkdownEnLigne texte={propre} /> : <Markdown texte={propre} simple={simple} className={className} />;
}

/** Texte brut en paragraphes (ligne vide entre deux). */
export function Paragraphes({ texte, className, style }: { texte: unknown; className?: string; style?: React.CSSProperties }) {
  const contact = useContactSite();
  if (typeof texte !== "string" || !texte.trim()) return null;
  return (
    <>
      {remplacerAccolades(texte, contact)
        .split(/\n\s*\n/)
        .filter((p) => p.trim())
        .map((p, i) => (
          <p key={i} className={className} style={style}>
            {p.trim()}
          </p>
        ))}
    </>
  );
}

/** Lignes d'un texte (une consigne, une attente… par ligne). */
export function lignes(texte: unknown): string[] {
  return typeof texte === "string" ? texte.split("\n").map((l) => l.trim()).filter(Boolean) : [];
}

/** Rend les sections visibles dans l'ordre choisi par l'équipe. */
export function Sections({ page, rendus }: { page: PageResolue; rendus: Record<string, (() => React.ReactNode) | undefined> }) {
  return (
    <>
      {page.ordre.map((id) => {
        const rendu = rendus[id];
        return rendu ? <Fragment key={id}>{rendu()}</Fragment> : null;
      })}
    </>
  );
}
