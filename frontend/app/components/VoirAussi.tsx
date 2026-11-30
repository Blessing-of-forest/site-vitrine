import { Link } from "react-router";

import { useLang, useTextes } from "~/lib/i18n";
import { lien, SOUS_PAGES } from "~/lib/navigation";

/** Renvoi vers une autre page du Plaidoyer, masqué dans les langues où elle n'est pas au menu. */
export function VoirAussi({ page }: { page: "brevets" | "tendances" }) {
  const lang = useLang();
  const t = useTextes();
  const cible = SOUS_PAGES.plaidoyer?.find((s) => s.id === page);
  if (!cible || (cible.langues && !cible.langues.includes(lang))) return null;
  return (
    <aside className="sec--papier" style={{ padding: "28px var(--gouttiere)" }}>
      <p className="wrap rangee" style={{ alignItems: "center" }}>
        <span className="texte-doux">{t.voirAussi} :</span>
        <Link to={lien(lang, cible.chemin)} className="btn btn--contour">
          {t.sous[page]} →
        </Link>
      </p>
    </aside>
  );
}
