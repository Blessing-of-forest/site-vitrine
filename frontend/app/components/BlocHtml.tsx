// Blocs HTML interactifs fournis par BOTF (carte, frise, étude…), servis tels quels depuis public/ et
// affichés dans une iframe du même site : leurs styles et scripts restent isolés du reste de la page,
// et la hauteur suit leur contenu.

import { useEffect, useRef, useState } from "react";

type Proprietes = {
  src: string;
  titre: string;
  /** Hauteur avant chargement (et si la mesure échoue). */
  hauteur?: number;
  /** Fichier pas encore livré : rien n'est affiché tant qu'il est absent du serveur. */
  facultatif?: boolean;
  /** Lien « ouvrir en plein écran » sous le bloc. */
  pleinEcran?: string;
};

export function BlocHtml({ src, titre, hauteur = 600, facultatif, pleinEcran }: Proprietes) {
  const cadre = useRef<HTMLIFrameElement>(null);
  const [present, setPresent] = useState(!facultatif);

  useEffect(() => {
    if (!facultatif) return;
    let actif = true;
    fetch(src, { method: "HEAD" })
      .then((r) => actif && setPresent(r.ok && (r.headers.get("content-type") ?? "").includes("html")))
      .catch(() => {});
    return () => {
      actif = false;
    };
  }, [src, facultatif]);

  useEffect(() => {
    const iframe = cadre.current;
    if (!iframe || !present) return;
    let observateur: ResizeObserver | undefined;
    const ajuster = () => {
      try {
        const doc = iframe.contentDocument;
        if (!doc?.body) return;
        const h = Math.max(doc.body.scrollHeight, doc.documentElement.scrollHeight);
        if (h > 80) iframe.style.height = `${h}px`;
      } catch {
        // Autre origine : la hauteur par défaut reste.
      }
    };
    const charge = () => {
      ajuster();
      try {
        observateur?.disconnect();
        observateur = new ResizeObserver(ajuster);
        if (iframe.contentDocument?.body) observateur.observe(iframe.contentDocument.body);
      } catch {
        /* rien */
      }
    };
    iframe.addEventListener("load", charge);
    if (iframe.contentDocument?.readyState === "complete") charge();
    window.addEventListener("resize", ajuster);
    return () => {
      iframe.removeEventListener("load", charge);
      window.removeEventListener("resize", ajuster);
      observateur?.disconnect();
    };
  }, [present]);

  if (!present) return null;
  return (
    <figure className="bloc-html">
      <iframe ref={cadre} src={src} title={titre} loading="lazy" style={{ height: hauteur }} />
      {pleinEcran && (
        <figcaption className="source" style={{ textAlign: "right", marginTop: 8 }}>
          <a href={src} target="_blank" rel="noopener">
            {pleinEcran} ↗
          </a>
        </figcaption>
      )}
    </figure>
  );
}

/** Blocs proposés dans l'interface de gestion (champ « Bloc interactif » des onglets). */
export const BLOCS: Record<string, { src: string; titre: string; hauteur: number; facultatif?: boolean }> = {
  "carte-repartition": { src: "/blocs/carte-repartition-iboga.html", titre: "Carte de répartition de l'iboga", hauteur: 720 },
  "types-iboga": { src: "/blocs/types-iboga-traditionnistes.html", titre: "Types d'iboga selon les traditionnistes", hauteur: 760 },
  frise: { src: "/blocs/frise-plante-molecule.html", titre: "Frise chronologique : de la plante à la molécule", hauteur: 900 },
  etude: { src: "/assets/etude/iboga-tendances.html", titre: "Étude : intérêt mondial pour l'iboga, 2004–2026", hauteur: 2400, facultatif: true },
};
