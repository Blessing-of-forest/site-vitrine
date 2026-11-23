import { Link } from "react-router";

import { PAGES } from "~/contenus/registre";
import { useDonnees } from "~/gestion/api";

type Etat = { cle: string; publie_le: string | null; modifie_le: string; brouillon: boolean };

export default function ListePages() {
  const { donnees } = useDonnees<Etat[]>("contenus/");
  const etats = Object.fromEntries((donnees ?? []).map((e) => [e.cle, e]));
  return (
    <div className="g-pile" style={{ ["--gap" as string]: "14px" }}>
      <div className="g-entete">
        <div className="g-entete__titre">
          <h1>Pages</h1>
          <span className="g-doux">Textes, images et sections de chaque page. Les contenus des listes (actualités, associations…) se gèrent dans leur rubrique.</span>
        </div>
      </div>
      <div className="g-tableau-cadre">
        <table className="g-tableau">
          <thead>
            <tr>
              <th>Page</th>
              <th>Adresse</th>
              <th>État</th>
              <th>Dernière publication</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {PAGES.map((p) => {
              const e = etats[p.cle];
              return (
                <tr key={p.cle}>
                  <td className="g-titre-ligne">
                    <Link to={`/gestion/pages/${p.cle}`}>{p.libelle}</Link>
                  </td>
                  <td className="g-doux">/{p.chemin}</td>
                  <td>
                    {e?.brouillon ? (
                      <span className="g-pastille g-pastille--attention">Brouillon en cours</span>
                    ) : e?.publie_le ? (
                      <span className="g-pastille g-pastille--ok">Modifiée</span>
                    ) : (
                      <span className="g-pastille">Contenus d'origine</span>
                    )}
                  </td>
                  <td className="g-doux">{e?.publie_le ? new Date(e.publie_le).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" }) : "Jamais"}</td>
                  <td>
                    <a href={`/fr/${p.chemin}`} target="_blank" rel="noopener" className="g-petit">
                      Voir ↗
                    </a>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
