// Espace membre, commun aux « Questions ouvertes » et aux « Centres engagés ». Les e-mails du back y renvoient :
// ?confirmer=<jeton> (adresse à confirmer) et ?reinitialiser=<jeton> (nouveau mot de passe).

import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";

import type { Route } from "./+types/espace-membre";
import { ChampForm, EntetePage, ErreurGenerale, Piege, useEnvoi } from "~/components/Membres";
import { REGISTRE } from "~/contenus/registre";
import { TexteMd, useContenu } from "~/contenus/rendu";
import { resoudrePage } from "~/contenus/resoudre";
import type { DocContenu } from "~/contenus/types";
import { chargerContenu } from "~/lib/api.server";
import { LANGUES, useLang } from "~/lib/i18n";
import { appel, cheminFichier, dateCourte, erreursEnvoi, useSessionMembre, useTextesMembres, type MaContribution, type Membre, type Rubrique, type SessionMembre } from "~/lib/membres";
import { lien } from "~/lib/navigation";
import type { Lang, Page } from "~/lib/types";

export async function loader({ request, params }: Route.LoaderArgs) {
  const lang = params.lang as Lang;
  const contenu = await chargerContenu(request, lang, "espace-membre");
  const { entete } = resoudrePage(REGISTRE["espace-membre"], contenu, lang).s;
  return { contenu, titre: String(entete.titre ?? ""), seo: String(entete.seo ?? "") };
}

// Page personnelle : hors des moteurs de recherche, et le jeton des e-mails n'est transmis à aucun autre site.
export const meta: Route.MetaFunction = ({ loaderData: d }) => [
  { title: `${d?.titre ?? ""} · Blessings of the Forest` },
  { name: "description", content: d?.seo ?? "" },
  { name: "robots", content: "noindex, nofollow" },
  { name: "referrer", content: "same-origin" },
];

export const headers: Route.HeadersFunction = () => ({ "Cache-Control": "private, no-store", "Referrer-Policy": "same-origin" });

/** Pages vers lesquelles revenir après connexion (liste fermée : pas de redirection libre). */
const RETOURS: Record<string, string> = { questions: "plaidoyer/questions-ouvertes#discussions", centres: "plaidoyer/centres-engages#candidater" };

function Message({ titre, texte, children }: { titre: string; texte?: string; children?: React.ReactNode }) {
  return (
    <div role="status" className="pile carte" style={{ gap: 14 }}>
      <strong className="serif" style={{ fontSize: 28, fontWeight: 500 }}>
        {titre}
      </strong>
      {texte && <p className="texte-doux">{texte}</p>}
      {children}
    </div>
  );
}

function Connexion({ apres, oublier }: { apres: (s: SessionMembre) => void; oublier: () => void }) {
  const lang = useLang();
  const t = useTextesMembres();
  const { envoi, erreurs: e, envoyer } = useEnvoi();
  return (
    <form
      noValidate
      className="pile"
      style={{ gap: 14 }}
      onSubmit={(ev) =>
        envoyer(
          ev,
          async (f) => {
            apres(await appel<SessionMembre>("membres/connexion/", { methode: "POST", corps: { email: String(f.get("email")).trim(), mot_de_passe: f.get("mot_de_passe") }, langue: lang }));
          },
          ["email", "mot_de_passe"],
        )
      }
    >
      <ErreurGenerale erreurs={e} champs={["email", "mot_de_passe"]} />
      <ChampForm nom="email" libelle={t.email} type="email" requis autoComplete="username" erreur={e.email} />
      <ChampForm nom="mot_de_passe" libelle={t.motDePasse} type="password" requis autoComplete="current-password" erreur={e.mot_de_passe} />
      <div className="rangee" style={{ alignItems: "center" }}>
        <button type="submit" className="btn btn--orange btn--lg" disabled={envoi}>
          {envoi ? t.envoi : t.connexion}
        </button>
        <button type="button" className="lien-simple bouton-nu" onClick={oublier}>
          {t.oubli}
        </button>
      </div>
    </form>
  );
}

function Oubli({ retour }: { retour: () => void }) {
  const lang = useLang();
  const t = useTextesMembres();
  const [ok, setOk] = useState<string | null>(null);
  const { envoi, erreurs: e, envoyer } = useEnvoi();
  return (
    <div className="pile" style={{ gap: 16 }}>
      <h2 className="serif" style={{ fontSize: 30, fontWeight: 500 }}>
        {t.oubliTitre}
      </h2>
      {ok ? (
        <p role="status" className="message-ok">
          {ok}
        </p>
      ) : (
        <form
          noValidate
          className="pile"
          style={{ gap: 14 }}
          onSubmit={(ev) =>
            envoyer(
              ev,
              async (f) => {
                const r = await appel<{ detail: string }>("membres/mot-de-passe/oubli/", { methode: "POST", corps: { email: String(f.get("email")).trim(), langue: lang }, langue: lang });
                setOk(r.detail);
              },
              ["email"],
            )
          }
        >
          <p className="texte-doux">{t.oubliAide}</p>
          <ErreurGenerale erreurs={e} champs={["email"]} />
          <ChampForm nom="email" libelle={t.email} type="email" requis autoComplete="username" erreur={e.email} />
          <button type="submit" className="btn btn--orange" style={{ alignSelf: "flex-start" }} disabled={envoi}>
            {envoi ? t.envoi : t.envoyerLien}
          </button>
        </form>
      )}
      <button type="button" className="lien-simple bouton-nu" onClick={retour}>
        ← {t.retourConnexion}
      </button>
    </div>
  );
}

const CHAMPS_INSCRIPTION = ["nom", "organisation", "pays", "profil", "email", "mot_de_passe", "consentement"];

function Inscription({ donnees }: { donnees: string }) {
  const lang = useLang();
  const t = useTextesMembres();
  const [ok, setOk] = useState(false);
  const [accord, setAccord] = useState(false);
  const { envoi, erreurs: e, setErreurs, envoyer } = useEnvoi();
  if (ok) return <Message titre={t.inscriptionOk} texte={t.inscriptionOkTexte} />;
  return (
    <form
      noValidate
      className="pile"
      style={{ gap: 14, position: "relative" }}
      onSubmit={(ev) => {
        if (!accord) {
          ev.preventDefault();
          setErreurs({ consentement: t.consentementRequis });
          return;
        }
        void envoyer(
          ev,
          async (f) => {
            const v = (k: string) => String(f.get(k) ?? "").trim();
            await appel("membres/inscription/", {
              methode: "POST",
              corps: { nom: v("nom"), organisation: v("organisation"), pays: v("pays"), profil: v("profil"), email: v("email"), mot_de_passe: f.get("mot_de_passe"), consentement: true, langue: lang, site_web: v("site_web") },
              langue: lang,
            });
            setOk(true);
          },
          ["nom", "pays", "profil", "email", "mot_de_passe"],
        );
      }}
    >
      <ErreurGenerale erreurs={e} champs={CHAMPS_INSCRIPTION} />
      <ChampForm nom="nom" libelle={t.nom} requis max={150} autoComplete="name" erreur={e.nom} />
      <ChampForm nom="organisation" libelle={t.organisation} max={200} autoComplete="organization" erreur={e.organisation} />
      <ChampForm nom="pays" libelle={t.pays} requis max={100} autoComplete="country-name" erreur={e.pays} />
      <ChampForm nom="profil" libelle={t.profil} options={t.profils} requis erreur={e.profil} />
      <ChampForm nom="email" libelle={t.email} type="email" requis max={150} autoComplete="email" erreur={e.email} />
      <ChampForm nom="mot_de_passe" libelle={t.motDePasse} type="password" requis max={256} autoComplete="new-password" aide={t.motDePasseAide} erreur={e.mot_de_passe} />
      <Piege />
      <label className="case">
        <input type="checkbox" name="consentement" checked={accord} onChange={(ev) => setAccord(ev.target.checked)} aria-invalid={e.consentement ? true : undefined} />
        {t.consentement}
      </label>
      {e.consentement && (
        <p role="alert" className="erreur">
          {e.consentement}
        </p>
      )}
      {donnees && (
        <p className="source">
          <TexteMd texte={donnees} enLigne />
        </p>
      )}
      <button type="submit" className="btn btn--orange btn--lg" style={{ alignSelf: "flex-start" }} disabled={envoi}>
        {envoi ? t.envoi : t.inscription}
      </button>
    </form>
  );
}

/** Lien de confirmation reçu par e-mail. */
function Confirmation({ jeton, fin }: { jeton: string; fin: () => void }) {
  const lang = useLang();
  const t = useTextesMembres();
  const lance = useRef(false);
  const [etat, setEtat] = useState<{ statut?: string; erreur?: string } | null>(null);
  useEffect(() => {
    if (lance.current) return;
    lance.current = true;
    appel<Membre>("membres/confirmer/", { methode: "POST", corps: { jeton }, langue: lang })
      .then((m) => setEtat({ statut: m.statut }))
      .catch((e) => setEtat({ erreur: Object.values(erreursEnvoi(e, t))[0] }));
  }, [jeton, lang, t]);
  if (!etat) return <p className="texte-doux">{t.confirmationEnCours}</p>;
  const bouton = (
    <button type="button" className="btn btn--encre" style={{ alignSelf: "flex-start" }} onClick={fin}>
      {t.connexion}
    </button>
  );
  if (etat.erreur) return <Message titre={etat.erreur}>{bouton}</Message>;
  return (
    <Message titre={t.confirmationOk} texte={etat.statut === "valide" ? t.confirmationDeja : t.confirmationOkTexte}>
      {bouton}
    </Message>
  );
}

/** Lien « nouveau mot de passe » reçu par e-mail. */
function Reinitialisation({ jeton, fin }: { jeton: string; fin: () => void }) {
  const lang = useLang();
  const t = useTextesMembres();
  const [ok, setOk] = useState<string | null>(null);
  const { envoi, erreurs: e, envoyer } = useEnvoi();
  if (ok)
    return (
      <Message titre={ok}>
        <button type="button" className="btn btn--encre" style={{ alignSelf: "flex-start" }} onClick={fin}>
          {t.connexion}
        </button>
      </Message>
    );
  return (
    <form
      noValidate
      className="pile"
      style={{ gap: 14 }}
      onSubmit={(ev) =>
        envoyer(
          ev,
          async (f) => {
            const r = await appel<{ detail: string }>("membres/mot-de-passe/reinitialiser/", { methode: "POST", corps: { jeton, nouveau: f.get("nouveau") }, langue: lang });
            setOk(r.detail);
          },
          ["nouveau"],
        )
      }
    >
      <h2 className="serif" style={{ fontSize: 30, fontWeight: 500 }}>
        {t.choisirMotDePasse}
      </h2>
      <ErreurGenerale erreurs={e} champs={["nouveau"]} />
      <ChampForm nom="nouveau" libelle={t.nouveauMotDePasse} type="password" requis max={256} autoComplete="new-password" aide={t.motDePasseAide} erreur={e.nouveau} />
      <button type="submit" className="btn btn--orange" style={{ alignSelf: "flex-start" }} disabled={envoi}>
        {envoi ? t.envoi : t.enregistrer}
      </button>
    </form>
  );
}

function Profil({ membre, apres }: { membre: Membre; apres: (m: Membre) => void }) {
  const lang = useLang();
  const t = useTextesMembres();
  const [ok, setOk] = useState(false);
  const { envoi, erreurs: e, envoyer } = useEnvoi();
  return (
    <form
      noValidate
      className="pile accordeon__corps"
      style={{ gap: 14 }}
      onSubmit={(ev) =>
        envoyer(
          ev,
          async (f) => {
            setOk(false);
            apres(await appel<Membre>("membres/moi/", { methode: "PATCH", corps: Object.fromEntries(["nom", "organisation", "pays", "profil", "langue"].map((k) => [k, String(f.get(k) ?? "").trim()])), langue: lang }));
            setOk(true);
          },
          ["nom", "pays", "profil"],
        )
      }
    >
      <ErreurGenerale erreurs={e} champs={["nom", "organisation", "pays", "profil", "langue"]} />
      {ok && (
        <p role="status" className="message-ok">
          {t.enregistre}
        </p>
      )}
      <ChampForm nom="nom" libelle={t.nom} requis max={150} defaut={membre.nom} autoComplete="name" erreur={e.nom} />
      <ChampForm nom="organisation" libelle={t.organisation} max={200} defaut={membre.organisation} autoComplete="organization" erreur={e.organisation} />
      <ChampForm nom="pays" libelle={t.pays} requis max={100} defaut={membre.pays} autoComplete="country-name" erreur={e.pays} />
      <ChampForm nom="profil" libelle={t.profil} options={t.profils} requis defaut={membre.profil} erreur={e.profil} />
      <ChampForm nom="langue" libelle={t.langueEmails} options={Object.fromEntries(LANGUES.map((l) => [l, l.toUpperCase()]))} requis defaut={membre.langue} erreur={e.langue} />
      <button type="submit" className="btn btn--encre" style={{ alignSelf: "flex-start" }} disabled={envoi}>
        {envoi ? t.envoi : t.enregistrer}
      </button>
    </form>
  );
}

function MotDePasse() {
  const lang = useLang();
  const t = useTextesMembres();
  const [ok, setOk] = useState(false);
  const { envoi, erreurs: e, envoyer } = useEnvoi();
  return (
    <form
      noValidate
      className="pile accordeon__corps"
      style={{ gap: 14 }}
      onSubmit={(ev) =>
        envoyer(
          ev,
          async (f, formulaire) => {
            setOk(false);
            await appel("membres/mot-de-passe/", { methode: "POST", corps: { actuel: f.get("actuel"), nouveau: f.get("nouveau") }, langue: lang });
            formulaire.reset();
            setOk(true);
          },
          ["actuel", "nouveau"],
        )
      }
    >
      <ErreurGenerale erreurs={e} champs={["actuel", "nouveau"]} />
      {ok && (
        <p role="status" className="message-ok">
          {t.enregistre}
        </p>
      )}
      <ChampForm nom="actuel" libelle={t.motDePasseActuel} type="password" requis autoComplete="current-password" erreur={e.actuel} />
      <ChampForm nom="nouveau" libelle={t.nouveauMotDePasse} type="password" requis max={256} autoComplete="new-password" aide={t.motDePasseAide} erreur={e.nouveau} />
      <button type="submit" className="btn btn--encre" style={{ alignSelf: "flex-start" }} disabled={envoi}>
        {envoi ? t.envoi : t.enregistrer}
      </button>
    </form>
  );
}

function Suppression({ apres }: { apres: () => void }) {
  const lang = useLang();
  const t = useTextesMembres();
  const { envoi, erreurs: e, envoyer } = useEnvoi();
  return (
    <form
      noValidate
      className="pile accordeon__corps"
      style={{ gap: 14 }}
      onSubmit={(ev) =>
        envoyer(
          ev,
          async (f) => {
            await appel("membres/moi/", { methode: "DELETE", corps: { mot_de_passe: f.get("mot_de_passe") }, langue: lang });
            apres();
          },
          ["mot_de_passe"],
        )
      }
    >
      <p className="texte-doux">{t.supprimerAide}</p>
      <ErreurGenerale erreurs={e} champs={["mot_de_passe"]} />
      <ChampForm nom="mot_de_passe" libelle={t.motDePasse} type="password" requis autoComplete="current-password" erreur={e.mot_de_passe} />
      <button type="submit" className="btn btn--contour" style={{ alignSelf: "flex-start" }} disabled={envoi}>
        {envoi ? t.envoi : t.supprimerConfirmer}
      </button>
    </form>
  );
}

function MesContributions() {
  const lang = useLang();
  const t = useTextesMembres();
  const [liste, setListe] = useState<MaContribution[] | null>(null);
  const [titres, setTitres] = useState<Record<string, string>>({});
  useEffect(() => {
    appel<Page<MaContribution>>("forum/contributions/miennes/", { langue: lang })
      .then((r) => setListe(r.results))
      .catch(() => setListe([]));
    appel<Rubrique[]>("forum/rubriques/", { langue: lang })
      .then((r) => setTitres(Object.fromEntries(r.map((x) => [x.slug, x.titre]))))
      .catch(() => {});
  }, [lang]);
  if (!liste) return <p className="texte-doux">{t.chargement}</p>;
  if (!liste.length) return <p className="texte-doux accordeon__corps">{t.aucuneContribution}</p>;
  return (
    <ul className="liste-filets accordeon__corps">
      {liste.map((x) => (
        <li key={x.id} className="pile" style={{ gap: 8, padding: "16px 0" }}>
          <span className="rangee" style={{ gap: 12, alignItems: "center" }}>
            <strong style={{ fontSize: 15 }}>{titres[x.rubrique] ?? x.rubrique}</strong>
            <span className={`statut statut--${x.statut === "publiee" ? "actif" : x.statut === "refusee" ? "a-venir" : "en-cours"}`}>{t.statutsContribution[x.statut] ?? x.statut}</span>
            <span className="source">{dateCourte(x.cree_le, lang)}</span>
          </span>
          <p style={{ whiteSpace: "pre-line", overflowWrap: "anywhere", fontSize: 15, lineHeight: 1.55 }}>{x.texte}</p>
          {x.message && (
            <p className="source">
              {t.messageEquipe} : {x.message}
            </p>
          )}
          {x.document && (
            <a className="lien-simple" href={cheminFichier(x.document)} target="_blank" rel="noopener" style={{ alignSelf: "flex-start" }}>
              {t.voirDocument} ↓
            </a>
          )}
        </li>
      ))}
    </ul>
  );
}

function Tableau({ membre, setSession }: { membre: Membre; setSession: (s: SessionMembre) => void }) {
  const lang = useLang();
  const t = useTextesMembres();
  const deconnecter = async () => {
    try {
      await appel("membres/deconnexion/", { methode: "POST" });
      setSession({ connecte: false });
    } catch {
      window.location.reload();
    }
  };
  const bloc = (titre: string, corps: React.ReactNode) => (
    <details className="accordeon">
      <summary>
        <span className="serif">{titre}</span>
      </summary>
      {corps}
    </details>
  );
  return (
    <div className="pile" style={{ gap: 28 }}>
      <div className="carte pile" style={{ gap: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
          <strong className="serif" style={{ fontSize: 28, fontWeight: 500 }}>
            {t.bonjour} {membre.nom}
          </strong>
          <span className={`statut statut--${membre.statut === "valide" ? "actif" : "en-cours"}`}>{t.statuts[membre.statut] ?? membre.statut}</span>
        </div>
        <p className="texte-doux">{membre.statut === "valide" ? t.valideTexte : t.attenteTexte}</p>
        <div className="rangee">
          <Link className="btn btn--orange" to={lien(lang, RETOURS.questions)}>
            {t.versQuestions}
          </Link>
          <Link className="btn btn--contour" to={lien(lang, RETOURS.centres)}>
            {t.versCentres}
          </Link>
          <button type="button" className="btn btn--contour" onClick={() => void deconnecter()}>
            {t.deconnexion}
          </button>
        </div>
      </div>
      <div className="discussions">
        {bloc(t.mesContributions, <MesContributions />)}
        {bloc(t.monProfil, <Profil membre={membre} apres={(m) => setSession({ connecte: true, membre: m })} />)}
        {bloc(t.changerMotDePasse, <MotDePasse />)}
        {bloc(t.supprimerCompte, <Suppression apres={() => setSession({ connecte: false })} />)}
      </div>
    </div>
  );
}

export default function EspaceMembre({ loaderData: d }: Route.ComponentProps) {
  const lang = useLang();
  const t = useTextesMembres();
  const navigate = useNavigate();
  const c = useContenu("espace-membre", d.contenu as DocContenu);
  const { session, setSession } = useSessionMembre();
  const [params, setParams] = useSearchParams();
  // Les jetons des e-mails sont gardés en mémoire puis retirés de l'adresse (historique, partage).
  const [confirmer, setConfirmer] = useState<string | null>(null);
  const [reinitialiser, setReinitialiser] = useState<string | null>(null);
  const [mode, setMode] = useState<"connexion" | "inscription" | "oubli">("connexion");
  useEffect(() => {
    const [jc, jr] = [params.get("confirmer"), params.get("reinitialiser")];
    if (params.get("inscription")) setMode("inscription");
    if (!jc && !jr) return;
    setConfirmer(jc);
    setReinitialiser(jc ? null : jr);
    setParams(
      (p) => {
        p.delete("confirmer");
        p.delete("reinitialiser");
        return p;
      },
      { replace: true, preventScrollReset: true },
    );
  }, [params, setParams]);
  const fin = () => {
    setConfirmer(null);
    setReinitialiser(null);
    setMode("connexion");
  };
  const connecte = (s: SessionMembre) => {
    setSession(s);
    const retour = RETOURS[params.get("retour") ?? ""];
    if (retour) void navigate(lien(lang, retour));
  };

  let corps: React.ReactNode;
  if (confirmer) corps = <Confirmation jeton={confirmer} fin={fin} />;
  else if (reinitialiser) corps = <Reinitialisation jeton={reinitialiser} fin={fin} />;
  else if (!session) corps = <p className="texte-doux">{t.chargement}</p>;
  else if (session.connecte && session.membre) corps = <Tableau membre={session.membre} setSession={setSession} />;
  else if (mode === "oubli") corps = <Oubli retour={() => setMode("connexion")} />;
  else
    corps = (
      <div className="pile" style={{ gap: 22 }}>
        <div className="rangee" role="group" aria-label={d.titre} style={{ gap: 8 }}>
          {(["connexion", "inscription"] as const).map((m) => (
            <button key={m} type="button" className="puce" aria-pressed={mode === m} onClick={() => setMode(m)}>
              {t[m]}
            </button>
          ))}
        </div>
        {mode === "connexion" ? <Connexion apres={connecte} oublier={() => setMode("oubli")} /> : <Inscription donnees={c.visible("donnees") ? String(c.s.donnees.texte ?? "") : ""} />}
      </div>
    );
  return (
    <>
      <EntetePage v={c.s.entete} />
      <section className="sec--court sec--papier">
        <div className="wrap">
          <div style={{ maxWidth: session?.connecte ? 820 : 560 }}>{corps}</div>
        </div>
      </section>
    </>
  );
}
