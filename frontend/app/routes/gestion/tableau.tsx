import { Link } from "react-router";

import { useDonnees } from "~/gestion/api";
import { useGestion } from "~/gestion/contexte";

type Ligne = { libelle: string; nombre: number; modele: string; filtres: Record<string, string> };
type Tableau = {
  indicateurs: Ligne[];
  a_traiter: Ligne[];
  activite: { quand: string; qui: string; action: string; quoi: string; type: string; modele: string | null; id: string | null }[];
  newsletter: number | null;
  medias: number;
};

const vers = (l: Ligne) => `/gestion/m/${l.modele}?${new URLSearchParams(l.filtres).toString()}`;

export default function TableauDeBord() {
  const { session, peut } = useGestion();
  const { donnees } = useDonnees<Tableau>("tableau-de-bord/");
  const raccourcis = [
    peut("actualites.add_actualite") && { vers: "/gestion/m/actualites.actualite/nouveau", libelle: "Écrire une actualité" },
    peut("site_web.change_contenu") && { vers: "/gestion/pages/accueil", libelle: "Modifier la page d'accueil" },
    peut("site_web.change_contenu") && { vers: "/gestion/apparence", libelle: "Couleurs, logo et menus" },
    peut("site_web.add_media") && { vers: "/gestion/medias", libelle: "Ajouter des images" },
    peut("projets.add_association") && { vers: "/gestion/m/projets.association/nouveau", libelle: "Ajouter une association" },
    peut("temoignages.add_declaration") && { vers: "/gestion/m/temoignages.declaration/nouveau", libelle: "Ajouter une déclaration vidéo" },
  ].filter(Boolean) as { vers: string; libelle: string }[];
  return (
    <div className="g-pile" style={{ ["--gap" as string]: "18px" }}>
      <div className="g-entete">
        <div className="g-entete__titre">
          <h1>Bonjour {session.utilisateur?.nom}</h1>
          <span className="g-doux">Tout le site se gère ici : pages, apparence, actualités, projets, boutique et contacts.</span>
        </div>
      </div>

      {raccourcis.length > 0 && (
        <section className="g-carte g-pile">
          <h2>Raccourcis</h2>
          <div className="g-rangee">
            {raccourcis.map((r, i) => (
              <Link key={r.vers} to={r.vers} className={`g-btn ${i === 0 ? "g-btn--principal" : ""}`}>
                {r.libelle}
              </Link>
            ))}
            <a className="g-btn g-btn--discret" href="/fr" target="_blank" rel="noopener">
              Voir le site ↗
            </a>
          </div>
        </section>
      )}

      {donnees && donnees.a_traiter.some((l) => l.nombre > 0) && (
        <section className="g-pile">
          <h2>À traiter</h2>
          <div className="g-grille" style={{ ["--min" as string]: "220px" }}>
            {donnees.a_traiter
              .filter((l) => l.nombre > 0)
              .map((l) => (
                <Link key={l.libelle} to={vers(l)} className="g-carte g-indicateur" style={{ borderLeft: "4px solid var(--g-orange)" }}>
                  <strong>{l.nombre}</strong>
                  <span>{l.libelle}</span>
                </Link>
              ))}
          </div>
        </section>
      )}

      {donnees && (
        <section className="g-pile">
          <h2>Le site en chiffres</h2>
          <div className="g-grille" style={{ ["--min" as string]: "180px" }}>
            {donnees.indicateurs.map((l) => (
              <Link key={l.libelle} to={vers(l)} className="g-carte g-indicateur">
                <strong>{l.nombre}</strong>
                <span className="g-doux">{l.libelle}</span>
              </Link>
            ))}
            {donnees.newsletter !== null && (
              <Link to="/gestion/m/contacts.inscriptionnewsletter" className="g-carte g-indicateur">
                <strong>{donnees.newsletter}</strong>
                <span className="g-doux">Abonnés confirmés à la newsletter</span>
              </Link>
            )}
            <Link to="/gestion/medias" className="g-carte g-indicateur">
              <strong>{donnees.medias}</strong>
              <span className="g-doux">Fichiers dans la médiathèque</span>
            </Link>
          </div>
        </section>
      )}

      <section className="g-carte g-pile">
        <h2>Activité récente</h2>
        {!donnees && <p className="g-doux">Chargement…</p>}
        {donnees?.activite.length === 0 && <p className="g-doux">Aucune modification pour l'instant.</p>}
        <ul className="g-activite">
          {donnees?.activite.map((a, i) => (
            <li key={i}>
              <span className={`g-pastille ${a.action === "suppression" ? "" : "g-pastille--ok"}`}>{a.action}</span>
              <span style={{ flex: 1 }}>
                {a.modele && a.id ? <Link to={`/gestion/m/${a.modele}/${a.id}`}>{a.quoi}</Link> : a.quoi}
                <span className="g-doux"> · {a.type}</span>
              </span>
              <span className="g-doux g-petit">
                {a.qui} · {new Date(a.quand).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
