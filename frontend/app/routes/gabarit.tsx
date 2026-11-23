import { useEffect, useMemo, useRef } from "react";
import { data, isRouteErrorResponse, Outlet, useRevalidator, useRouteLoaderData } from "react-router";

import type { Route } from "./+types/gabarit";
import { Chrome } from "~/components/Chrome";
import { useMouvement } from "~/components/Mouvement";
import { SiteContexte } from "~/contenus/contexte";
import { resoudreApparence, Theme } from "~/contenus/site";
import { chargerContenu, configPublique } from "~/lib/api.server";
import { estLangue, useLang, useTextes } from "~/lib/i18n";
import type { Lang } from "~/lib/types";
import { lien } from "~/lib/navigation";

export async function loader({ request, params }: Route.LoaderArgs) {
  if (!estLangue(params.lang)) throw data(null, { status: 404 });
  return { config: configPublique, apparence: await chargerContenu(request, params.lang as Lang, "apparence") };
}

// Les contenus de l'admin changent sans prévenir : en revenant sur un onglet resté ouvert,
// la page recharge ses données (au plus une fois par minute).
function useRafraichissement() {
  const { revalidate, state } = useRevalidator();
  const dernier = useRef(Date.now());
  useEffect(() => {
    const auRetour = () => {
      if (document.visibilityState !== "visible" || state !== "idle") return;
      if (Date.now() - dernier.current < 60_000) return;
      dernier.current = Date.now();
      revalidate();
    };
    document.addEventListener("visibilitychange", auRetour);
    return () => document.removeEventListener("visibilitychange", auRetour);
  }, [revalidate, state]);
}

export default function Gabarit({ loaderData }: Route.ComponentProps) {
  const principal = useRef<HTMLElement>(null);
  const lang = useLang();
  useMouvement(principal);
  useRafraichissement();
  const apparence = useMemo(() => resoudreApparence(loaderData.apparence, lang), [loaderData.apparence, lang]);
  return (
    <SiteContexte.Provider value={apparence}>
      <Theme apparence={apparence} />
      <Chrome contact={apparence.s.pied?.email || loaderData.config.contact}>
        <main id="contenu" ref={principal}>
          <Outlet />
        </main>
      </Chrome>
    </SiteContexte.Provider>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const lang = useLang();
  const t = useTextes();
  const donnees = useRouteLoaderData<typeof loader>("routes/gabarit");
  const introuvable = isRouteErrorResponse(error) && error.status === 404;
  return (
    <Chrome contact={donnees?.config.contact ?? "info@blessingsoftheforest.org"}>
      <main id="contenu" className="sec sec--vert" style={{ minHeight: "60vh" }}>
        <div className="wrap pile" style={{ gap: 22 }}>
          <p className="kicker">{introuvable ? "404" : "503"}</p>
          <h1 className="h1">{introuvable ? t.introuvable : t.indisponible}</h1>
          {!introuvable && <p className="lead">Merci de réessayer dans quelques instants.</p>}
          {import.meta.env.DEV && error instanceof Error && <pre style={{ whiteSpace: "pre-wrap", fontSize: 12 }}>{error.stack}</pre>}
          <a className="btn btn--orange" style={{ alignSelf: "flex-start" }} href={lien(lang)}>
            {t.retourAccueil}
          </a>
        </div>
      </main>
    </Chrome>
  );
}
