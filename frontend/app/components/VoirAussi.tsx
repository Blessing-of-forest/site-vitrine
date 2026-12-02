import { Link } from "react-router";

import { useLang, useTextes } from "~/lib/i18n";
import { lien } from "~/lib/navigation";

/** Renvoi en bas de page vers une page liée. */
export function VoirAussi({ chemin, libelle }: { chemin: string; libelle: string }) {
  const lang = useLang();
  const t = useTextes();
  return (
    <aside className="sec--papier" style={{ padding: "28px var(--gouttiere)" }}>
      <p className="wrap rangee" style={{ alignItems: "center" }}>
        <span className="texte-doux">{t.voirAussi} :</span>
        <Link to={lien(lang, chemin)} className="btn btn--contour">
          {libelle} →
        </Link>
      </p>
    </aside>
  );
}
