// Étude « Tendances de recherche » de l'équipe Data (module, styles et données livrés, à ne pas modifier).
// Module et données sont chargés à la demande, pour ne pas alourdir le site.

import { useEffect, useRef, useState } from "react";

import "./tendances.css";

type Proprietes = {
  /** Affichée dans une page qui a déjà son titre : le titre de l'étude passe au niveau 2. */
  integree?: boolean;
};

export default function TendancesIboga({ integree }: Proprietes) {
  const racine = useRef<HTMLDivElement>(null);
  const [etat, setEtat] = useState<"chargement" | "pret" | "erreur">("chargement");

  useEffect(() => {
    let annule = false;
    let demonter: undefined | (() => void);

    (async () => {
      try {
        // Imports dynamiques : le module manipule le document et ne doit pas s'exécuter côté serveur.
        const [{ mountTendances }, { default: data }] = await Promise.all([import("./tendances.js"), import("./tendances-data.json")]);
        if (annule || !racine.current) return;
        demonter = mountTendances(racine.current, { data });
        if (integree) racine.current.querySelector("h1")?.setAttribute("aria-level", "2");
        setEtat("pret");
      } catch {
        if (!annule) setEtat("erreur");
      }
    })();

    return () => {
      annule = true;
      demonter?.();
    };
  }, [integree]);

  return (
    <>
      {etat !== "pret" && (
        <p role="status" style={{ margin: 0, padding: "72px clamp(20px, 4vw, 64px)", background: "var(--vert)", color: "var(--papier)" }}>
          {etat === "chargement" ? "Chargement des tendances…" : "La page n'a pas pu être chargée."}
        </p>
      )}
      {/* Ce conteneur est géré par le module, dont les textes sont en français : pas d'enfants React. */}
      <div ref={racine} lang="fr" />
    </>
  );
}
