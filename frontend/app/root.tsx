import { isRouteErrorResponse, Links, Meta, Outlet, Scripts, ScrollRestoration, useParams } from "react-router";

import type { Route } from "./+types/root";
import "./fonts.css";
import "./app.css";
import { estLangue, textes } from "./lib/i18n";

export const links: Route.LinksFunction = () => [
  { rel: "icon", href: "/favicon.png", type: "image/png" },
  { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
  { rel: "preload", href: "/fonts/newsreader-normal-latin.woff2", as: "font", type: "font/woff2", crossOrigin: "anonymous" },
  { rel: "preload", href: "/fonts/public-sans-normal-latin.woff2", as: "font", type: "font/woff2", crossOrigin: "anonymous" },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const { lang } = useParams();
  return (
    <html lang={estLangue(lang) ? lang : "fr"}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#356c24" />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return <Outlet />;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const { lang } = useParams();
  const t = textes(estLangue(lang) ? lang : "fr");
  const introuvable = isRouteErrorResponse(error) && error.status === 404;
  return (
    <main className="sec sec--vert" style={{ minHeight: "100vh" }}>
      <div className="wrap pile" style={{ gap: 20 }}>
        <p className="kicker">Blessings of the Forest</p>
        <h1 className="h1">{introuvable ? t.introuvable : t.indisponible}</h1>
        {import.meta.env.DEV && error instanceof Error && <pre style={{ whiteSpace: "pre-wrap" }}>{error.stack}</pre>}
        <a className="btn btn--orange" style={{ alignSelf: "flex-start" }} href={`/${estLangue(lang) ? lang : "fr"}`}>
          {t.retourAccueil}
        </a>
      </div>
    </main>
  );
}
