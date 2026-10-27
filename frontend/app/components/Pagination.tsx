import { Link, useLocation } from "react-router";

import type { Page } from "~/lib/types";

/** Liens « précédent / suivant » d'une liste paginée par l'API (20 éléments par page). */
export function Pagination({ page }: { page: Page<unknown> }) {
  const { pathname, search } = useLocation();
  if (!page.next && !page.previous) return null;
  const numero = Number(new URLSearchParams(search).get("page") ?? 1);
  const vers = (n: number) => {
    const p = new URLSearchParams(search);
    if (n <= 1) p.delete("page");
    else p.set("page", String(n));
    const q = p.toString();
    return `${pathname}${q ? `?${q}` : ""}`;
  };
  return (
    <nav aria-label="Pagination" className="pagination">
      {page.previous ? (
        <Link className="btn btn--contour btn--sm" to={vers(numero - 1)}>
          ← Plus récents
        </Link>
      ) : (
        <span />
      )}
      <span className="etat">
        Page {numero} sur {Math.ceil(page.count / 20)}
      </span>
      {page.next ? (
        <Link className="btn btn--contour btn--sm" to={vers(numero + 1)}>
          Plus anciens →
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
