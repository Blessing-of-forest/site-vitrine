import { useCallback, useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router";

import type { Route } from "./+types/gabarit";
import { messageErreur, requete, type Rubrique, type Session } from "~/gestion/api";
import { GestionContexte, useNotifications } from "~/gestion/contexte";
import "~/gestion/gestion.css";

export const meta: Route.MetaFunction = () => [{ title: "Gestion du site · Blessings of the Forest" }, { name: "robots", content: "noindex, nofollow" }];

const ICONES: Record<string, string> = {
  contenus: "✎",
  projets: "◉",
  boutique: "♫",
  contacts: "✉",
  dons: "♥",
  referentiels: "☰",
};

// Pages internes vers lesquelles revenir après connexion (liste fermée : pas de redirection libre).
const RETOURS_AUTORISES = new Set(["/fr/interne/carte-brevets"]);

function Connexion({ apres, doubleAuth }: { apres: (s: Session) => void; doubleAuth: boolean }) {
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const envoyer = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setEnvoi(true);
    setErreur(null);
    try {
      apres(await requete<Session>("connexion/", { methode: "POST", corps: { identifiant: f.get("identifiant"), mot_de_passe: f.get("mot_de_passe"), code: f.get("code") ?? "" } }));
    } catch (err) {
      setErreur(messageErreur(err));
    } finally {
      setEnvoi(false);
    }
  };
  return (
    <div className="g g-connexion" style={{ display: "flex" }}>
      <form onSubmit={envoyer} className="g-carte g-pile" style={{ ["--gap" as string]: "14px" }}>
        <img src="/logo/botf-noir-320.webp" alt="Blessings of the Forest" className="g-connexion__logo" />
        <h1 style={{ textAlign: "center" }}>Gestion du site</h1>
        {erreur && <p className="g-message g-message--erreur">{erreur}</p>}
        <div className="g-champ">
          <label htmlFor="identifiant">Identifiant</label>
          <input id="identifiant" name="identifiant" type="text" autoComplete="username" required />
        </div>
        <div className="g-champ">
          <label htmlFor="mot_de_passe">Mot de passe</label>
          <input id="mot_de_passe" name="mot_de_passe" type="password" autoComplete="current-password" required />
        </div>
        {doubleAuth && (
          <div className="g-champ">
            <label htmlFor="code">Code de l'application d'authentification</label>
            <input id="code" name="code" type="text" inputMode="numeric" autoComplete="one-time-code" placeholder="6 chiffres, ou un code de secours" />
          </div>
        )}
        <button type="submit" className="g-btn g-btn--principal" disabled={envoi}>
          {envoi ? "Connexion…" : "Se connecter"}
        </button>
        <a href="/" className="g-petit" style={{ textAlign: "center" }}>
          ← Retour au site
        </a>
      </form>
    </div>
  );
}

export default function GabaritGestion() {
  const [session, setSession] = useState<Session | null>(null);
  const [rubriques, setRubriques] = useState<Rubrique[]>([]);
  const [erreur, setErreur] = useState<string | null>(null);
  const [menuOuvert, setMenuOuvert] = useState(false);
  const { notifier, rendu: notifications } = useNotifications();
  const { pathname, search } = useLocation();

  const rafraichir = useCallback(async () => {
    try {
      const s = await requete<Session>("session/");
      setSession(s);
      setRubriques(s.connecte ? (await requete<{ rubriques: Rubrique[] }>("menu/")).rubriques : []);
      setErreur(null);
    } catch (e) {
      setErreur(messageErreur(e));
    }
  }, []);

  useEffect(() => {
    void rafraichir();
  }, [rafraichir]);
  useEffect(() => setMenuOuvert(false), [pathname]);

  if (erreur && !session) {
    return (
      <div className="g g-connexion" style={{ display: "flex" }}>
        <div className="g-carte g-pile">
          <h1>Gestion du site</h1>
          <p className="g-message g-message--erreur">{erreur}</p>
          <button type="button" className="g-btn" onClick={() => void rafraichir()}>
            Réessayer
          </button>
        </div>
      </div>
    );
  }
  if (!session) return <div className="g g-connexion" style={{ display: "flex", color: "#e6ece4" }}>Chargement…</div>;
  if (!session.connecte) {
    const suite = new URLSearchParams(search).get("suite");
    const apres = (s: Session) => {
      if (s.connecte && suite && RETOURS_AUTORISES.has(suite)) window.location.assign(suite);
      else void rafraichir();
    };
    return <Connexion doubleAuth={session.double_auth} apres={apres} />;
  }

  const utilisateur = session.utilisateur!;
  const peut = (permission: string) => utilisateur.administrateur || utilisateur.permissions.includes(permission);
  const deconnecter = async () => {
    await requete("deconnexion/", { methode: "POST" }).catch(() => null);
    await rafraichir();
  };
  const lienMenu = (vers: string, libelle: string, icone: string, fin = false) => (
    <NavLink to={vers} end={fin}>
      <span className="g-menu__icone" aria-hidden="true">
        {icone}
      </span>
      {libelle}
    </NavLink>
  );

  return (
    <GestionContexte.Provider value={{ session, rubriques, rafraichir, notifier, peut }}>
      <div className="g">
        <header className="g-barre">
          <button type="button" className="g-burger" aria-label="Menu" aria-expanded={menuOuvert} onClick={() => setMenuOuvert((o) => !o)}>
            ☰
          </button>
          <Link to="/gestion" className="g-barre__marque">
            <img src="/logo/botf-blanc-120.webp" alt="" />
            <span>Gestion BOTF</span>
          </Link>
          <a href="/fr" target="_blank" rel="noopener" className="g-barre__lien">
            ⌂ Voir le site ↗
          </a>
          <span className="g-barre__espace" />
          <Link to="/gestion/compte" className="g-barre__lien">
            {utilisateur.nom}
          </Link>
          <button type="button" className="g-btn g-btn--petit g-btn--discret" style={{ color: "#e6ece4" }} onClick={() => void deconnecter()}>
            Se déconnecter
          </button>
        </header>
        <nav className={`g-menu ${menuOuvert ? "g-menu--ouvert" : ""}`} aria-label="Menu de gestion">
          {lienMenu("/gestion", "Tableau de bord", "▦", true)}
          {peut("site_web.view_contenu") && (
            <>
              <p className="g-menu__titre">Site</p>
              {lienMenu("/gestion/pages", "Pages", "▤")}
              {lienMenu("/gestion/apparence", "Apparence", "◐")}
            </>
          )}
          {peut("site_web.view_media") && lienMenu("/gestion/medias", "Médiathèque", "▣")}
          {/* Page interne, non publique tant que le juriste ne l'a pas validée. */}
          <a href="/fr/interne/carte-brevets" target="_blank" rel="noopener">
            <span className="g-menu__icone" aria-hidden="true">
              ◎
            </span>
            Carte des brevets ↗
          </a>
          {rubriques.map((r) => (
            <div key={r.id}>
              <p className="g-menu__titre">{r.titre}</p>
              {r.modeles.map((m) => (
                <div key={m.cle}>{lienMenu(`/gestion/m/${m.cle}`, m.libelle, ICONES[r.id] ?? "•")}</div>
              ))}
            </div>
          ))}
          <p className="g-menu__titre">Compte</p>
          <a href="/fr" target="_blank" rel="noopener">
            <span className="g-menu__icone" aria-hidden="true">
              ⌂
            </span>
            Voir le site ↗
          </a>
          {utilisateur.administrateur && lienMenu("/gestion/comptes", "Comptes de l'équipe", "☺")}
          {lienMenu("/gestion/compte", "Mon compte", "⚙")}
        </nav>
        <main className="g-contenu">
          <Outlet />
        </main>
        {notifications}
      </div>
    </GestionContexte.Provider>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  return (
    <div className="g g-connexion" style={{ display: "flex" }}>
      <div className="g-carte g-pile">
        <h1>Gestion du site</h1>
        <p className="g-message g-message--erreur">Une erreur est survenue dans l'interface. Rechargez la page.</p>
        {import.meta.env.DEV && error instanceof Error && <pre style={{ whiteSpace: "pre-wrap", fontSize: 12 }}>{error.stack}</pre>}
        <a className="g-btn" href="/gestion">
          Recharger
        </a>
      </div>
    </div>
  );
}
