// Blocs HTML interactifs fournis par BOTF (carte, frise…), servis tels quels depuis public/ et
// affichés dans une iframe du même site : leurs styles et scripts restent isolés du reste de la page,
// et la hauteur suit leur contenu.

import { useEffect, useRef } from "react";

type Proprietes = {
  src: string;
  titre: string;
  /** Hauteur avant chargement (et si la mesure échoue). */
  hauteur?: number;
};

export function BlocHtml({ src, titre, hauteur = 600 }: Proprietes) {
  const cadre = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    const iframe = cadre.current;
    if (!iframe) return;
    let observateur: ResizeObserver | undefined;
    const ajuster = () => {
      try {
        const doc = iframe.contentDocument;
        if (!doc?.body) return;
        // Hauteur du contenu seul : celle du document vaut au moins celle du cadre, qui ne rétrécirait jamais.
        const h = Math.ceil(doc.body.getBoundingClientRect().height) + 8;
        if (h > 80 && Math.abs(h - iframe.offsetHeight) > 4) iframe.style.height = `${h}px`;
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
  }, []);

  return (
    <figure className="bloc-html">
      <iframe ref={cadre} src={src} title={titre} loading="lazy" scrolling="no" style={{ height: hauteur }} />
    </figure>
  );
}

/** Blocs proposés dans l'interface de gestion (champ « Bloc interactif » des onglets). */
export const BLOCS: Record<string, { src: string; titre: string; hauteur: number }> = {
  "carte-repartition": { src: "/blocs/carte-repartition-iboga.html", titre: "Carte de répartition de l'iboga", hauteur: 720 },
  "types-iboga": { src: "/blocs/types-iboga-traditionnistes.html", titre: "Types d'iboga selon les traditionnistes", hauteur: 760 },
  frise: { src: "/blocs/frise-plante-molecule.html", titre: "Frise chronologique : de la plante à la molécule", hauteur: 900 },
};
