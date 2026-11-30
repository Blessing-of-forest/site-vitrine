// « Où en est-on depuis 2012 ? » : suivi des recommandations (barre de progression, filtre, une carte par recommandation).
// Les recommandations ne s'affichent qu'une fois publiées par BOTF dans la gestion.

import { useState } from "react";

import type { Route } from "./+types/suivi";
import { BlocTexte, EntetePage } from "~/components/Membres";
import { REGISTRE } from "~/contenus/registre";
import { Sections, TexteMd, useContenu } from "~/contenus/rendu";
import { resoudrePage } from "~/contenus/resoudre";
import type { DocContenu } from "~/contenus/types";
import { chargerContenu, chargerOuRepli } from "~/lib/api.server";
import { useTextes } from "~/lib/i18n";
import { useTextesMembres } from "~/lib/membres";
import type { Lang } from "~/lib/types";

type Statut = "realise" | "en_cours" | "a_faire";

type Recommandation = { id: number; partie: string; intitule: string; situation: string; action: string; statut: Statut; precision_statut: string };

type Suivi = { total: number; compte: Record<Statut, number>; parties: Record<string, string>; recommandations: Recommandation[] };

const STATUTS: Statut[] = ["realise", "en_cours", "a_faire"];

export async function loader({ request, params }: Route.LoaderArgs) {
  const lang = params.lang as Lang;
  const [contenu, suivi] = await Promise.all([
    chargerContenu(request, lang, "plaidoyer-suivi"),
    chargerOuRepli<Suivi>(request, lang, "plaidoyer/suivi/", { total: 0, compte: { realise: 0, en_cours: 0, a_faire: 0 }, parties: {}, recommandations: [] }),
  ]);
  const { entete } = resoudrePage(REGISTRE["plaidoyer-suivi"], contenu, lang).s;
  return { contenu, suivi, titre: String(entete.titre ?? ""), seo: String(entete.seo ?? "") };
}

export const meta: Route.MetaFunction = ({ loaderData: d }) => [{ title: `${d?.titre ?? ""} · Blessings of the Forest` }, { name: "description", content: d?.seo ?? "" }];

function Tableau({ suivi }: { suivi: Suivi }) {
  const t = useTextesMembres();
  const [filtre, setFiltre] = useState<Statut | null>(null);
  const visibles = suivi.recommandations.filter((r) => !filtre || r.statut === filtre);
  const parties = Object.keys(suivi.parties).filter((p) => visibles.some((r) => r.partie === p));
  return (
    <div className="pile" style={{ gap: "clamp(28px,4vw,48px)" }}>
      <div className="pile" style={{ gap: 14 }}>
        <div className="suivi-barre" role="img" aria-label={`${t.progression} : ${STATUTS.map((s) => `${t.statutsSuivi[s]} ${suivi.compte[s]}`).join(", ")}`}>
          {STATUTS.filter((s) => suivi.compte[s] > 0).map((s) => (
            <span key={s} className={`suivi-barre__part suivi--${s}`} style={{ flexGrow: suivi.compte[s] }}>
              {suivi.compte[s]}
            </span>
          ))}
        </div>
        <div className="rangee" role="group" aria-label={t.filtrerStatut} style={{ gap: 8 }}>
          <button type="button" className="puce" aria-pressed={filtre === null} onClick={() => setFiltre(null)}>
            {t.toutes} ({suivi.total})
          </button>
          {STATUTS.map((s) => (
            <button key={s} type="button" className="puce" aria-pressed={filtre === s} onClick={() => setFiltre(filtre === s ? null : s)}>
              <span aria-hidden="true" className={`suivi-pastille suivi--${s}`} />
              {t.statutsSuivi[s]} ({suivi.compte[s]})
            </button>
          ))}
        </div>
        <p className="source" role="status">
          {t.total(visibles.length)}
        </p>
      </div>
      {parties.map((p) => (
        <section key={p} className="pile" style={{ gap: 18 }}>
          <h2 className="h2 onglet-titre">{suivi.parties[p]}</h2>
          <ul className="grille grille--fill" style={{ ["--min" as string]: "360px", gap: 14, listStyle: "none", padding: 0 }}>
            {visibles
              .filter((r) => r.partie === p)
              .map((r) => (
                <li key={r.id} className={`carte pile suivi-carte suivi-carte--${r.statut}`}>
                  <span className="suivi-statut">
                    <span aria-hidden="true" className={`suivi-pastille suivi--${r.statut}`} />
                    {t.statutsSuivi[r.statut]}
                    {r.precision_statut && ` (${r.precision_statut})`}
                  </span>
                  <h3 className="serif" style={{ fontSize: 23, fontWeight: 500, lineHeight: 1.18 }}>
                    {r.intitule}
                  </h3>
                  {r.situation && (
                    <div className="pile" style={{ gap: 4 }}>
                      <strong className="suivi-titre">{t.situation}</strong>
                      <TexteMd texte={r.situation} simple />
                    </div>
                  )}
                  {r.action && (
                    <div className="pile" style={{ gap: 4 }}>
                      <strong className="suivi-titre">{t.actionBotf}</strong>
                      <TexteMd texte={r.action} simple />
                    </div>
                  )}
                </li>
              ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

export default function PageSuivi({ loaderData: d }: Route.ComponentProps) {
  const ti = useTextes();
  const c = useContenu("plaidoyer-suivi", d.contenu as DocContenu);
  const rendus = {
    entete: () => <EntetePage v={c.s.entete} />,
    suivi: () => (
      <section className="sec--court sec--papier">
        <div className="wrap">{d.suivi.total > 0 ? <Tableau suivi={d.suivi} /> : <BlocTexte v={{ texte: c.s.suivi.attente }} />}</div>
      </section>
    ),
    sources: () =>
      c.s.sources.texte ? (
        <section className="sec--papier" style={{ padding: "0 var(--gouttiere) clamp(48px,6vw,88px)" }}>
          <div className="wrap onglet-sources">
            <strong>{ti.sources} : </strong>
            <TexteMd texte={c.s.sources.texte} enLigne />
          </div>
        </section>
      ) : null,
  };
  return <Sections page={c} rendus={rendus} />;
}
