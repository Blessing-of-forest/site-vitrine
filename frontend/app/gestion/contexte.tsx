import { createContext, useCallback, useContext, useState } from "react";

import type { Rubrique, Session } from "./api";

type Notification = { id: number; texte: string; type: "ok" | "erreur" | "info" };

type Gestion = {
  session: Session;
  rubriques: Rubrique[];
  rafraichir: () => Promise<void>;
  notifier: (texte: string, type?: Notification["type"]) => void;
  peut: (permission: string) => boolean;
};

export const GestionContexte = createContext<Gestion | null>(null);

export function useGestion(): Gestion {
  const valeur = useContext(GestionContexte);
  if (!valeur) throw new Error("useGestion hors de l'interface de gestion");
  return valeur;
}

/** Notifications éphémères en bas à droite (enregistrement réussi, erreur…). */
export function useNotifications() {
  const [liste, setListe] = useState<Notification[]>([]);
  const notifier = useCallback((texte: string, type: Notification["type"] = "ok") => {
    const id = Date.now() + Math.random();
    setListe((l) => [...l, { id, texte, type }]);
    setTimeout(() => setListe((l) => l.filter((n) => n.id !== id)), type === "erreur" ? 9000 : 4500);
  }, []);
  const rendu = (
    <div className="g-toasts" role="status" aria-live="polite">
      {liste.map((n) => (
        <div key={n.id} className={`g-message ${n.type === "erreur" ? "g-message--erreur" : n.type === "info" ? "g-message--info" : ""}`}>
          {n.texte}
        </div>
      ))}
    </div>
  );
  return { notifier, rendu };
}
