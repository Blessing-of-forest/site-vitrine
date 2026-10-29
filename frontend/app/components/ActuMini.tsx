import { Link } from "react-router";

import { Image } from "~/components/Ui";
import { date, TYPES_ACTUALITE } from "~/lib/format";
import { useLang } from "~/lib/i18n";
import { lien } from "~/lib/navigation";
import type { Actualite } from "~/lib/types";

/** Actualité en liste compacte (actualités liées, « À lire aussi ») : vignette, type, date, titre. */
export function ActuMini({ actualite: x }: { actualite: Actualite }) {
  const lang = useLang();
  return (
    <Link to={lien(lang, `actualites/${x.slug}`)} className="carte actu-mini">
      <span className="actu-mini__vignette" aria-hidden="true">
        <Image src={x.image} variantes={x.image_variantes} alt="" tailles="88px" />
      </span>
      <span className="pile" style={{ gap: 4, minWidth: 0 }}>
        <span className="mono" style={{ color: "var(--vert)" }}>
          {TYPES_ACTUALITE[lang][x.type]} · {date(x.date_publication, lang)}
        </span>
        <strong style={{ fontSize: 15, fontWeight: 600, lineHeight: 1.3 }}>{x.titre}</strong>
      </span>
    </Link>
  );
}
