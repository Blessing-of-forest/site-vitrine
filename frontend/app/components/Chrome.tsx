// En-tête, pied de page, menu mobile et panneau « Agir » (prototype : header, footer, sheet).

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { Link, useFetcher, useLocation } from "react-router";

import { FormulaireNewsletter } from "~/components/Newsletter";
import { LANGUES, useLang, useTextes } from "~/lib/i18n";
import { cheminSansLangue, lien, SECTIONS, sectionCourante, SOUS_PAGES, sousPageActive } from "~/lib/navigation";

export const RESEAUX = [
  { nom: "Facebook", url: "https://www.facebook.com/BlessingsOfTheForest" },
  { nom: "Facebook · IboGuardians", url: "https://www.facebook.com/groups/iboga/" },
  { nom: "Instagram", url: "https://www.instagram.com/blessingsoftheforest/" },
  { nom: "TikTok", url: "https://www.tiktok.com/@botfgabon" },
  { nom: "YouTube", url: "https://www.youtube.com/@blessingsoftheforest" },
  { nom: "LinkedIn", url: "https://www.linkedin.com/company/blessings-of-the-forest-gabon/" },
];

const AgirContexte = createContext<{ ouvrir: () => void }>({ ouvrir: () => {} });
export const useAgir = () => useContext(AgirContexte);

/** Ferme avec Échap et rend le focus à l'élément qui a ouvert. */
function useModale(ouvert: boolean, fermer: () => void) {
  const corps = useRef<HTMLDivElement>(null);
  const fermeture = useRef(fermer);
  fermeture.current = fermer;
  useEffect(() => {
    if (!ouvert) return;
    const avant = document.activeElement as HTMLElement | null;
    const echap = (e: KeyboardEvent) => e.key === "Escape" && fermeture.current();
    document.addEventListener("keydown", echap);
    document.body.style.overflow = "hidden";
    corps.current?.querySelector<HTMLElement>("button, a")?.focus();
    return () => {
      document.removeEventListener("keydown", echap);
      document.body.style.overflow = "";
      avant?.focus?.();
    };
  }, [ouvert]);
  return corps;
}

function SelecteurLangue() {
  const lang = useLang();
  const t = useTextes();
  const { pathname, search } = useLocation();
  const chemin = cheminSansLangue(pathname);
  return (
    <div role="group" aria-label={t.langue} className="langues">
      {LANGUES.map((l) => (
        <Link key={l} to={`${lien(l, chemin)}${search}`} aria-current={l === lang ? "true" : undefined} hrefLang={l} lang={l}>
          {l.toUpperCase()}
        </Link>
      ))}
    </div>
  );
}

function Entete({ ouvrirMenu, ouvrirAgir }: { ouvrirMenu: () => void; ouvrirAgir: () => void }) {
  const lang = useLang();
  const t = useTextes();
  const chemin = cheminSansLangue(useLocation().pathname);
  const section = sectionCourante(chemin);
  const sous = section ? SOUS_PAGES[section] : undefined;
  return (
    <>
      <Link className="bandeau" to={lien(lang, "faq")}>
        <span>{t.bandeau}</span>
        <span aria-hidden="true" style={{ fontWeight: 400 }}>
          · FAQ →
        </span>
      </Link>
      <header className="entete">
        <div className="entete__barre">
          <Link to={lien(lang)} className="logo" aria-label={t.accueil}>
            <img className="logo__image" src="/logo/botf-blanc-120.webp" srcSet="/logo/botf-blanc-120.webp 1x, /logo/botf-blanc-320.webp 2.6x" width={34} height={55} alt="" />
            <span style={{ minWidth: 0 }}>
              <span className="logo__nom">Blessings of the Forest</span>
              <span className="logo__sous">BOTF · GABON</span>
            </span>
          </Link>
          <nav aria-label={t.navPrincipale} className="nav-principale desk">
            {SECTIONS.map((s) => (
              <Link key={s.id} to={lien(lang, s.chemin)} aria-current={section === s.id ? "page" : undefined}>
                {t.nav[s.id]}
              </Link>
            ))}
          </nav>
          <div className="desk">
            <SelecteurLangue />
          </div>
          <button type="button" className="btn btn--orange btn-agir desk" onClick={ouvrirAgir}>
            {t.agir}
          </button>
          <button type="button" className="btn btn--orange mob" style={{ marginLeft: "auto", minHeight: 44, padding: "0 18px" }} onClick={ouvrirAgir}>
            {t.agir}
          </button>
          <button type="button" className="burger mob" aria-label={t.ouvrirMenu} onClick={ouvrirMenu}>
            <span />
            <span />
            <span />
          </button>
        </div>
        {sous && (
          <div className="sous-nav">
            <nav className="sous-nav__liste" aria-label={t.nav[section!]}>
              {sous.map((p) => (
                <Link key={p.id} to={lien(lang, p.chemin)} aria-current={sousPageActive(chemin, p) ? "page" : undefined}>
                  {t.sous[p.id]}
                </Link>
              ))}
            </nav>
          </div>
        )}
      </header>
    </>
  );
}

function MenuMobile({ fermer, ouvrirAgir }: { fermer: () => void; ouvrirAgir: () => void }) {
  const lang = useLang();
  const t = useTextes();
  const corps = useModale(true, fermer);
  return (
    <div ref={corps} role="dialog" aria-modal="true" aria-label={t.menu} className="menu-mobile">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span className="serif" style={{ fontSize: 20 }}>
          {t.menu}
        </span>
        <button type="button" className="rond-fermer" aria-label={t.fermerMenu} onClick={fermer}>
          ×
        </button>
      </div>
      <nav aria-label={t.navPrincipale}>
        {SECTIONS.map((s) => (
          <Link key={s.id} to={lien(lang, s.chemin)} onClick={fermer}>
            {t.nav[s.id]}
          </Link>
        ))}
      </nav>
      <SelecteurLangue />
      <button type="button" className="btn btn--orange btn--lg" onClick={ouvrirAgir}>
        {t.agir}
      </button>
    </div>
  );
}

function PanneauAgir({ fermer }: { fermer: () => void }) {
  const lang = useLang();
  const t = useTextes();
  const corps = useModale(true, fermer);
  const [newsletter, setNewsletter] = useState(false);
  // Inscription sans quitter le panneau ni la page en cours.
  const inscription = useFetcher<{ ok: boolean; erreurs: Record<string, string> }>();
  const cibles = [lien(lang, "agir"), lien(lang, "agir?onglet=partenaire"), lien(lang, "plaidoyer/vision#charte")];
  return (
    <div className="panneau">
      <button type="button" className="panneau__fond" aria-label={t.fermer} tabIndex={-1} onClick={fermer} />
      <div ref={corps} role="dialog" aria-modal="true" aria-label={t.agir} className="panneau__corps">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16 }}>
          <div>
            <p className="kicker" style={{ fontSize: 11 }}>
              {t.agirKicker}
            </p>
            <h2 className="serif" style={{ fontSize: 34, fontWeight: 500, lineHeight: 1.05, marginTop: 6 }}>
              {t.agirTitre}
            </h2>
          </div>
          <button type="button" className="rond-fermer rond-fermer--clair" aria-label={t.fermerPanneau} onClick={fermer}>
            ×
          </button>
        </div>
        <div className="pile" style={{ gap: 10 }}>
          {t.choix.map((c, i) => {
            const contenu = (
              <>
                <span className="mono" style={{ fontSize: 12, color: "var(--vert)" }}>
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="pile" style={{ flex: 1, gap: 4 }}>
                  <strong style={{ fontSize: 17, fontWeight: 600 }}>{c.titre}</strong>
                  <span style={{ fontSize: 14, color: "var(--gris)", lineHeight: 1.4 }}>{c.desc}</span>
                </span>
                <span aria-hidden="true" style={{ fontSize: 20 }}>
                  →
                </span>
              </>
            );
            return i < 3 ? (
              <Link key={i} to={cibles[i]} className="choix-agir" onClick={fermer}>
                {contenu}
              </Link>
            ) : (
              <button key={i} type="button" className="choix-agir" aria-expanded={newsletter} onClick={() => setNewsletter(true)}>
                {contenu}
              </button>
            );
          })}
        </div>
        {newsletter && (
          <div style={{ padding: 18, borderRadius: 10, background: "var(--papier-2)" }}>
            <FormulaireNewsletter resultat={inscription.data} envoi={inscription.state !== "idle"} Composant={inscription.Form} />
          </div>
        )}
      </div>
    </div>
  );
}

function Pied({ contact }: { contact: string }) {
  const lang = useLang();
  const t = useTextes();
  const { ouvrir } = useAgir();
  return (
    <footer className="pied">
      <div className="wrap grille" style={{ ["--min" as string]: "220px", gap: 40 }}>
        <div className="pile" style={{ gap: 14 }}>
          <img src="/logo/botf-blanc-320.webp" width={98} height={160} alt="Blessings of the Forest" loading="lazy" style={{ alignSelf: "flex-start" }} />
          <p className="serif" style={{ fontSize: 26, lineHeight: 1.15, color: "var(--papier)" }}>
            {t.devise}
          </p>
          <button type="button" className="btn btn--orange btn--sm" style={{ alignSelf: "flex-start" }} onClick={ouvrir}>
            {t.agir}
          </button>
        </div>
        <div className="pile" style={{ gap: 10 }}>
          <p className="mono" style={{ letterSpacing: ".12em" }}>
            {t.contact.toUpperCase()}
          </p>
          <p>
            <strong style={{ color: "var(--papier)", fontWeight: 600 }}>Royaume-Uni</strong>
            <br />
            Blessings Of The Forest C.I.C, The Wain House, Stretfordbury, Leominster, Herefordshire, HR6 0LP
          </p>
          <p>
            <strong style={{ color: "var(--papier)", fontWeight: 600 }}>Gabon</strong>
            <br />
            ONG Blessings Of The Forest Gabon, B.P. 1122, Résidence Jeanne et Blanche, Quartier Louis, Libreville
          </p>
          <p>
            <a href={`mailto:${contact}`}>{contact}</a>
          </p>
        </div>
        <div className="pile" style={{ gap: 10 }}>
          <p className="mono" style={{ letterSpacing: ".12em" }}>
            {t.reseaux.toUpperCase()}
          </p>
          {RESEAUX.map((r) => (
            <a key={r.url} href={r.url} rel="noopener" target="_blank">
              {r.nom}
            </a>
          ))}
          <p className="mono" style={{ letterSpacing: ".12em", marginTop: 12 }}>
            {t.rubriques.toUpperCase()}
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 14px" }}>
            {SECTIONS.map((s) => (
              <Link key={s.id} to={lien(lang, s.chemin)} style={{ color: "var(--clair)", textDecoration: "none" }}>
                {t.nav[s.id]}
              </Link>
            ))}
          </div>
        </div>
      </div>
      <div className="pied__bas">
        <span>© {new Date().getFullYear()} Blessings of the Forest</span>
        <Link to={lien(lang, "a-propos#mentions")}>{t.mentions}</Link>
        <Link to={lien(lang, "a-propos#confidentialite")}>{t.confidentialite}</Link>
        <Link to={lien(lang, "a-propos#accessibilite")}>{t.accessibilite}</Link>
        <Link to={lien(lang, "faq")}>{t.bandeau}</Link>
      </div>
    </footer>
  );
}

/** Cadre commun à toutes les pages. */
export function Chrome({ children, contact }: { children: React.ReactNode; contact: string }) {
  const [agir, setAgir] = useState(false);
  const [menu, setMenu] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => {
    setAgir(false);
    setMenu(false);
  }, [pathname]);
  const ouvrirAgir = () => {
    setMenu(false);
    setAgir(true);
  };
  return (
    <AgirContexte.Provider value={{ ouvrir: ouvrirAgir }}>
      <a className="lien-evitement" href="#contenu">
        Aller au contenu
      </a>
      <Entete ouvrirMenu={() => setMenu(true)} ouvrirAgir={ouvrirAgir} />
      {children}
      <Pied contact={contact} />
      {menu && <MenuMobile fermer={() => setMenu(false)} ouvrirAgir={ouvrirAgir} />}
      {agir && <PanneauAgir fermer={() => setAgir(false)} />}
    </AgirContexte.Provider>
  );
}
