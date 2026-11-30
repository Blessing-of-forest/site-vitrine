// Centres engagés : charte, candidature (membre connecté, adresse confirmée), pièces justificatives privées.

import { useCallback, useEffect, useState } from "react";

import type { Route } from "./+types/centres-engages";
import { Badges, BlocTexte, ChampForm, EntetePage, ErreurGenerale, InvitationConnexion, useEnvoi } from "~/components/Membres";
import { REGISTRE } from "~/contenus/registre";
import { LienContenu, Sections, TexteMd, useContenu } from "~/contenus/rendu";
import { resoudrePage } from "~/contenus/resoudre";
import type { DocContenu } from "~/contenus/types";
import { chargerContenu } from "~/lib/api.server";
import { useLang } from "~/lib/i18n";
import { appel, cheminFichier, dateCourte, useSessionMembre, useTextesMembres, type Candidature, type Membre } from "~/lib/membres";
import type { Lang } from "~/lib/types";

export async function loader({ request, params }: Route.LoaderArgs) {
  const lang = params.lang as Lang;
  const contenu = await chargerContenu(request, lang, "centres-engages");
  const { entete } = resoudrePage(REGISTRE["centres-engages"], contenu, lang).s;
  return { contenu, titre: String(entete.titre ?? ""), seo: String(entete.seo ?? "") };
}

export const meta: Route.MetaFunction = ({ loaderData: d }) => [{ title: `${d?.titre ?? ""} · Blessings of the Forest` }, { name: "description", content: d?.seo ?? "" }];

const CHAMPS = ["nom_centre", "pays", "responsables", "site", "cadre_legal", "origine", "partage_avantages", "encadrement_medical", "charte"];

function FicheCandidature({ x, recharger }: { x: Candidature; recharger: () => Promise<void> }) {
  const lang = useLang();
  const t = useTextesMembres();
  const [retrait, setRetrait] = useState(false);
  const [erreurRetrait, setErreurRetrait] = useState(false);
  const { envoi, erreurs: e, envoyer } = useEnvoi();
  const ouverte = x.statut === "recue" || x.statut === "en_examen";
  const active = ouverte || x.statut === "acceptee";
  const retirer = async () => {
    try {
      await appel(`centres/candidatures/${x.id}/retirer/`, { methode: "POST", langue: lang });
      setRetrait(false);
      await recharger();
    } catch {
      setErreurRetrait(true);
    }
  };
  return (
    <li className="carte pile" style={{ gap: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        <strong className="serif" style={{ fontSize: 24, fontWeight: 500 }}>
          {x.nom_centre} ({x.pays})
        </strong>
        <span className={`statut statut--${x.statut === "acceptee" ? "actif" : ouverte ? "en-cours" : "a-venir"}`}>{t.statutsCandidature[x.statut]}</span>
      </div>
      <span className="source">
        {dateCourte(x.cree_le, lang)}
        {x.acceptee_le && ` · ${t.referenceLe} ${dateCourte(x.acceptee_le, lang)}`}
        {x.renouvellement_le && x.statut === "acceptee" && ` · ${t.revueLe} ${dateCourte(x.renouvellement_le, lang)}`}
      </span>
      {x.message && (
        <p className="encadre">
          <span>
            <strong>{t.messageEquipe} : </strong>
            {x.message}
          </span>
        </p>
      )}
      <div className="pile" style={{ gap: 8 }}>
        <strong style={{ fontSize: 15 }}>{t.pieces}</strong>
        {x.pieces.length === 0 ? (
          <span className="texte-doux">{t.aucunePiece}</span>
        ) : (
          <ul className="pile" style={{ gap: 6, listStyle: "none", padding: 0 }}>
            {x.pieces.map((p) => (
              <li key={p.id}>
                <a className="lien-simple" href={cheminFichier(p.telechargement)} target="_blank" rel="noopener">
                  {t.typesPiece[p.type_piece] ?? p.type_piece} : {p.nom} ↓
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
      {ouverte && (
        <form
          noValidate
          className="pile"
          style={{ gap: 12 }}
          onSubmit={(ev) =>
            envoyer(
              ev,
              async (f, formulaire) => {
                await appel(`centres/candidatures/${x.id}/pieces/`, { methode: "POST", formulaire: f, langue: lang });
                formulaire.reset();
                await recharger();
              },
              ["type_piece"],
            )
          }
        >
          <ErreurGenerale erreurs={e} champs={["type_piece", "fichier"]} />
          <div className="grille" style={{ ["--min" as string]: "240px", gap: 12, alignItems: "start" }}>
            <ChampForm nom="type_piece" libelle={t.typePiece} options={t.typesPiece} requis erreur={e.type_piece} />
            <ChampForm nom="fichier" libelle={t.fichier} type="file" accept=".pdf,.jpg,.jpeg,.png" requis erreur={e.fichier} />
          </div>
          <button type="submit" className="btn btn--encre btn--sm" style={{ alignSelf: "flex-start" }} disabled={envoi}>
            {envoi ? t.envoi : t.joindre}
          </button>
        </form>
      )}
      {active &&
        (retrait ? (
          <div className="rangee">
            <button type="button" className="btn btn--orange btn--sm" onClick={() => void retirer()}>
              {t.retirerConfirmer}
            </button>
            <button type="button" className="btn btn--contour btn--sm" onClick={() => setRetrait(false)}>
              {t.annuler}
            </button>
          </div>
        ) : (
          <button type="button" className="lien-simple bouton-nu" onClick={() => setRetrait(true)}>
            {t.retirer}
          </button>
        ))}
      {erreurRetrait && <p className="erreur-bloc">{t.indisponible}</p>}
    </li>
  );
}

function Candidatures({ membre, fermees }: { membre: Membre; fermees?: boolean }) {
  const lang = useLang();
  const t = useTextesMembres();
  const [liste, setListe] = useState<Candidature[] | null>(null);
  const [ok, setOk] = useState(false);
  const [charte, setCharte] = useState(false);
  const { envoi, erreurs: e, setErreurs, envoyer } = useEnvoi();
  const recharger = useCallback(async () => {
    try {
      setListe(await appel<Candidature[]>("centres/candidatures/", { langue: lang }));
    } catch {
      setListe([]);
    }
  }, [lang]);
  useEffect(() => {
    void recharger();
  }, [recharger]);
  return (
    <div className="pile" style={{ gap: 28 }}>
      {ok && (
        <p role="status" className="message-ok">
          {t.candidatureOk}
        </p>
      )}
      {liste && liste.length > 0 && (
        <div className="pile" style={{ gap: 14 }}>
          <h3 className="serif" style={{ fontSize: 27, fontWeight: 500 }}>
            {t.mesCandidatures}
          </h3>
          <ul className="pile" style={{ gap: 14, listStyle: "none", padding: 0 }}>
            {liste.map((x) => (
              <FicheCandidature key={x.id} x={x} recharger={recharger} />
            ))}
          </ul>
        </div>
      )}
      {liste && !fermees && (
        <details className="accordeon" open={liste.length === 0}>
          <summary>
            <span className="serif">{t.nouvelleCandidature}</span>
          </summary>
          <form
            noValidate
            className="pile accordeon__corps"
            style={{ gap: 14 }}
            onSubmit={(ev) => {
              if (!charte) {
                ev.preventDefault();
                setErreurs({ charte: t.signerRequis });
                return;
              }
              void envoyer(
                ev,
                async (f, formulaire) => {
                  const corps = Object.fromEntries(CHAMPS.filter((k) => k !== "charte").map((k) => [k, String(f.get(k) ?? "").trim()]));
                  await appel("centres/candidatures/", { methode: "POST", corps: { ...corps, charte: true, langue: lang }, langue: lang });
                  formulaire.reset();
                  setCharte(false);
                  setOk(true);
                  await recharger();
                },
                ["nom_centre", "pays", "responsables", "cadre_legal", "origine", "partage_avantages", "encadrement_medical"],
              );
            }}
          >
            <ErreurGenerale erreurs={e} champs={CHAMPS} />
            <div className="grille" style={{ ["--min" as string]: "260px", gap: 14, alignItems: "start" }}>
              <ChampForm nom="nom_centre" libelle={t.nomCentre} requis max={200} defaut={membre.profil === "centre" ? membre.organisation : ""} erreur={e.nom_centre} />
              <ChampForm nom="pays" libelle={t.pays} requis max={100} defaut={membre.pays} autoComplete="country-name" erreur={e.pays} />
              <ChampForm nom="site" libelle={t.siteCentre} type="url" erreur={e.site} aide="https://" />
            </div>
            <ChampForm nom="responsables" libelle={t.responsables} lignes={2} requis max={1000} erreur={e.responsables} />
            <ChampForm nom="cadre_legal" libelle={t.cadreLegal} lignes={4} requis max={5000} erreur={e.cadre_legal} />
            <ChampForm nom="origine" libelle={t.origine} lignes={4} requis max={5000} erreur={e.origine} />
            <ChampForm nom="partage_avantages" libelle={t.partage} lignes={4} requis max={5000} erreur={e.partage_avantages} />
            <ChampForm nom="encadrement_medical" libelle={t.medical} lignes={4} requis max={5000} erreur={e.encadrement_medical} />
            <label className="case">
              <input type="checkbox" name="charte" checked={charte} onChange={(ev) => setCharte(ev.target.checked)} aria-invalid={e.charte ? true : undefined} />
              {t.signer}
            </label>
            {e.charte && (
              <p role="alert" className="erreur">
                {e.charte}
              </p>
            )}
            <button type="submit" className="btn btn--orange btn--lg" style={{ alignSelf: "flex-start" }} disabled={envoi}>
              {envoi ? t.envoi : t.envoyerCandidature}
            </button>
          </form>
        </details>
      )}
    </div>
  );
}

export default function CentresEngages({ loaderData: d }: Route.ComponentProps) {
  const t = useTextesMembres();
  const c = useContenu("centres-engages", d.contenu as DocContenu);
  const { session } = useSessionMembre();
  const { entete, candidater, examen } = c.s;
  const section = (id: string, enfants?: React.ReactNode) => (
    <section id={id} className="sec--papier section-texte" style={{ scrollMarginTop: 120 }}>
      <div className="wrap">
        <BlocTexte v={c.s[id]}>{enfants}</BlocTexte>
      </div>
    </section>
  );
  const rendus = {
    entete: () => (
      <>
        <EntetePage v={entete} />
        {entete.avertissement && (
          <section className="sec--papier section-texte">
            <div className="wrap">
              <aside className="encadre avertissement" role="note">
                <TexteMd texte={entete.avertissement} simple />
              </aside>
            </div>
          </section>
        )}
      </>
    ),
    pourquoi: () => section("pourquoi", <Badges style={{ marginTop: 8 }} />),
    charte: () => section("charte"),
    candidater: () =>
      section(
        "candidater",
        candidater.ouvert === false ? (
          <>
            <p className="encadre">{candidater.ferme}</p>
            {/* Les dossiers déjà déposés restent visibles et modifiables. */}
            {session?.membre && <Candidatures membre={session.membre} fermees />}
          </>
        ) : !session ? (
          <p className="texte-doux">{t.chargement}</p>
        ) : session.connecte && session.membre ? (
          <Candidatures membre={session.membre} />
        ) : (
          <InvitationConnexion texte={t.connexionCentre} retour="centres" />
        ),
      ),
    examen: () => section("examen", <LienContenu valeur={examen.bouton} className="btn btn--contour" style={{ alignSelf: "flex-start" }} suffixe=" →" />),
  };
  return <Sections page={c} rendus={rendus} />;
}
