// Carte des dépôts de brevets. Module et données sont chargés à la demande, pour ne pas alourdir le site.

import { useEffect, useRef, useState } from "react";

import "./carte-brevets.css";

const DONNEES = "/api/carte-brevets/";

export function CarteBrevets() {
  const racine = useRef<HTMLDivElement>(null);
  const [etat, setEtat] = useState<"chargement" | "pret" | "erreur">("chargement");

  useEffect(() => {
    let annule = false;
    let demonter: undefined | (() => void);

    (async () => {
      try {
        const reponse = await fetch(DONNEES);
        if (!reponse.ok) throw new Error(String(reponse.status));
        // Import dynamique : le module manipule le document et ne doit pas s'exécuter côté serveur.
        const [data, { mountCarteBrevets }] = await Promise.all([reponse.json(), import("./carte-brevets.js")]);
        if (annule || !racine.current) return;
        demonter = mountCarteBrevets(racine.current, { data, apercuInterne: false });
        setEtat("pret");
      } catch {
        if (!annule) setEtat("erreur");
      }
    })();

    return () => {
      annule = true;
      demonter?.();
    };
  }, []);

  return (
    <>
      {etat !== "pret" && (
        <p role="status" style={{ margin: 0, padding: "72px clamp(20px, 4vw, 64px)", background: "var(--vert)", color: "var(--papier)" }}>
          {etat === "chargement" ? "Chargement de la carte…" : "La carte n'a pas pu être chargée."}
        </p>
      )}
      {/* Ce conteneur est géré par le module, dont les textes sont en français : pas d'enfants React. */}
      <div ref={racine} lang="fr" />
    </>
  );
}
