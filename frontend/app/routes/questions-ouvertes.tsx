// « Questions ouvertes » : le forum. Les discussions sont publiques ; les contributions se lisent selon le
// réglage du back (membres connectés, ou tous) et seuls les membres validés contribuent.

import { useCallback, useEffect, useState } from "react";

import type { Route } from "./+types/questions-ouvertes";
import { BlocTexte, BoutonsCompte, ChampForm, EntetePage, ErreurGenerale, InvitationConnexion, Piege, useEnvoi } from "~/components/Membres";
import { REGISTRE } from "~/contenus/registre";
import { Sections, TexteMd, useContenu } from "~/contenus/rendu";
import { resoudrePage } from "~/contenus/resoudre";
import type { DocContenu } from "~/contenus/types";
import { chargerContenu, chargerOuRepli } from "~/lib/api.server";
import { useLang } from "~/lib/i18n";
import { appel, cheminFichier, dateCourte, useSessionMembre, useTextesMembres, type Contribution, type Rubrique, type SessionMembre } from "~/lib/membres";
import type { Lang, Page } from "~/lib/types";

export async function loader({ request, params }: Route.LoaderArgs) {
  const lang = params.lang as Lang;
  const [contenu, rubriques] = await Promise.all([chargerContenu(request, lang, "questions-ouvertes"), chargerOuRepli<Rubrique[]>(request, lang, "forum/rubriques/", [])]);
  const { entete } = resoudrePage(REGISTRE["questions-ouvertes"], contenu, lang).s;
  return { contenu, rubriques, titre: String(entete.titre ?? ""), seo: String(entete.seo ?? "") };
}

export const meta: Route.MetaFunction = ({ loaderData: d }) => [{ title: `${d?.titre ?? ""} · Blessings of the Forest` }, { name: "description", content: d?.seo ?? "" }];

function Contributions({ rubrique, session }: { rubrique: Rubrique; session: SessionMembre }) {
  const lang = useLang();
  const t = useTextesMembres();
  const [liste, setListe] = useState<Contribution[] | null>(null);
  const [suite, setSuite] = useState<number | null>(null);
  const [interdit, setInterdit] = useState(false);
  const charger = useCallback(
    async (page: number) => {
      try {
        const r = await appel<Page<Contribution>>(`forum/contributions/?rubrique=${encodeURIComponent(rubrique.slug)}&page=${page}`, { langue: lang });
        setListe((l) => (page === 1 ? r.results : [...(l ?? []), ...r.results]));
        setSuite(r.next ? page + 1 : null);
        setInterdit(false);
      } catch {
        setInterdit(true);
      }
    },
    [rubrique.slug, lang],
  );
  useEffect(() => {
    void charger(1);
  }, [charger, session.connecte]);

  if (interdit && !session.connecte) return <InvitationConnexion texte={t.connexionForum} retour="questions" />;
  return (
    <div className="pile" style={{ gap: 22 }}>
      {interdit ? (
        <p className="erreur-bloc">{t.indisponible}</p>
      ) : liste === null ? (
        <p className="texte-doux">{t.chargement}</p>
      ) : liste.length === 0 ? (
        <p className="texte-doux">{t.pasEncore}</p>
      ) : (
        <ul className="liste-filets">
          {liste.map((x) => (
            <li key={x.id} className="pile" style={{ gap: 8, padding: "18px 0" }}>
              <span style={{ fontSize: 14, color: "var(--gris)" }}>
                <strong style={{ color: "var(--encre)" }}>{x.auteur?.nom ?? t.ancienMembre}</strong>
                {x.auteur && ` · ${[x.auteur.profil, x.auteur.organisation, x.auteur.pays].filter(Boolean).join(" · ")}`}
                {x.publiee_le && ` · ${dateCourte(x.publiee_le, lang)}`}
              </span>
              {/* Texte saisi par un membre : affiché tel quel, sans mise en forme ni lien actif. */}
              <p style={{ whiteSpace: "pre-line", overflowWrap: "anywhere", fontSize: 16, lineHeight: 1.6 }}>{x.texte}</p>
              {x.document && (
                <a className="lien-simple" href={cheminFichier(x.document)} target="_blank" rel="noopener" style={{ alignSelf: "flex-start" }}>
                  {t.voirDocument} ↓
                </a>
              )}
            </li>
          ))}
        </ul>
      )}
      {suite && (
        <button type="button" className="btn btn--contour btn--sm" style={{ alignSelf: "flex-start" }} onClick={() => void charger(suite)}>
          {t.voirPlus}
        </button>
      )}
      {!rubrique.ouverte ? (
        <p className="texte-doux">{t.discussionFermee}</p>
      ) : !session.connecte ? (
        <InvitationConnexion texte={t.connexionContribuer} retour="questions" />
      ) : session.membre?.statut === "valide" ? (
        <NouvelleContribution rubrique={rubrique} />
      ) : (
        <p className="encadre">{t.attenteForum}</p>
      )}
    </div>
  );
}

function NouvelleContribution({ rubrique }: { rubrique: Rubrique }) {
  const lang = useLang();
  const t = useTextesMembres();
  const [ok, setOk] = useState(false);
  const { envoi, erreurs: e, envoyer } = useEnvoi();
  return (
    <form
      noValidate
      className="pile carte"
      style={{ gap: 14, position: "relative" }}
      onSubmit={(ev) =>
        envoyer(
          ev,
          async (f, formulaire) => {
            setOk(false);
            f.set("rubrique", rubrique.slug);
            f.set("langue", lang);
            const doc = f.get("document");
            if (doc instanceof File && doc.size === 0) f.delete("document");
            await appel("forum/contributions/", { methode: "POST", formulaire: f, langue: lang });
            formulaire.reset();
            setOk(true);
          },
          ["texte"],
        )
      }
    >
      <ErreurGenerale erreurs={e} champs={["texte", "document"]} />
      {ok && (
        <p role="status" className="message-ok">
          {t.contributionOk}
        </p>
      )}
      <ChampForm nom="texte" libelle={t.votreContribution} lignes={5} requis max={5000} erreur={e.texte} />
      <ChampForm nom="document" libelle={t.documentPdf} type="file" accept="application/pdf,.pdf" erreur={e.document} />
      <Piege />
      <button type="submit" className="btn btn--orange" style={{ alignSelf: "flex-start" }} disabled={envoi}>
        {envoi ? t.envoi : t.envoyerContribution}
      </button>
    </form>
  );
}

function Discussion({ rubrique, numero, session }: { rubrique: Rubrique; numero: number; session: SessionMembre | null }) {
  const t = useTextesMembres();
  const [ouvert, setOuvert] = useState(false);
  return (
    <details id={rubrique.slug} className="accordeon" onToggle={(e) => setOuvert(e.currentTarget.open)}>
      <summary>
        <span className="pile" style={{ gap: 8 }}>
          <span className="serif">
            {numero}. {rubrique.titre}
          </span>
          <span className="texte-doux" style={{ fontSize: 16 }}>
            {rubrique.question}
          </span>
          <span className="mono" style={{ color: "var(--vert)" }}>
            {t.contributions(rubrique.contributions)}
          </span>
        </span>
      </summary>
      <div className="accordeon__corps">{ouvert && (session ? <Contributions rubrique={rubrique} session={session} /> : <p className="texte-doux">{t.chargement}</p>)}</div>
    </details>
  );
}

export default function QuestionsOuvertes({ loaderData: d }: Route.ComponentProps) {
  const c = useContenu("questions-ouvertes", d.contenu as DocContenu);
  const { session } = useSessionMembre();
  const bloc = (id: string) => () => (
    <section className="sec--papier section-texte">
      <div className="wrap">
        <BlocTexte v={c.s[id]} />
      </div>
    </section>
  );
  const rendus = {
    entete: () => <EntetePage v={c.s.entete} />,
    charte: () => (
      <section className="sec--papier section-texte">
        <div className="wrap">
          <aside className="encadre" style={{ maxWidth: 820 }}>
            <strong className="serif" style={{ fontSize: 24, fontWeight: 500 }}>
              {c.s.charte.titre}
            </strong>
            <TexteMd texte={c.s.charte.texte} className="prose" />
          </aside>
        </div>
      </section>
    ),
    pourquoi: bloc("pourquoi"),
    discussions: () => (
      <section id="discussions" className="sec--papier section-texte" style={{ scrollMarginTop: 120 }}>
        <div className="wrap pile" style={{ gap: 20, maxWidth: 1280 }}>
          <h2 className="h2 onglet-titre">{c.s.discussions.titre}</h2>
          <div className="discussions">
            {d.rubriques.map((r, i) => (
              <Discussion key={r.id} rubrique={r} numero={i + 1} session={session} />
            ))}
          </div>
        </div>
      </section>
    ),
    comment: () => (
      <section className="sec--papier section-texte">
        <div className="wrap">
          <BlocTexte v={c.s.comment}>{!session?.connecte && <BoutonsCompte />}</BlocTexte>
        </div>
      </section>
    ),
    suites: bloc("suites"),
  };
  return <Sections page={c} rendus={rendus} />;
}
