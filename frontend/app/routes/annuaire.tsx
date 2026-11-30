// Annuaire public des acteurs de l'iboga : fiches filtrables, sans personne ni coordonnée, et demande de
// mise en relation transmise à BOTF.

import { useEffect, useRef, useState } from "react";
import { Form, Link, type ShouldRevalidateFunctionArgs, useNavigation, useSearchParams } from "react-router";

import type { Route } from "./+types/annuaire";
import { BlocTexte, ChampForm, EntetePage, ErreurGenerale } from "~/components/Membres";
import { REGISTRE } from "~/contenus/registre";
import { Sections, useContenu } from "~/contenus/rendu";
import { resoudrePage } from "~/contenus/resoudre";
import type { DocContenu } from "~/contenus/types";
import { api, chargerContenu, chargerOuRepli, erreursChamps } from "~/lib/api.server";
import { EMAIL } from "~/lib/format";
import { useLang } from "~/lib/i18n";
import { dateCourte, useTextesMembres } from "~/lib/membres";
import { lien } from "~/lib/navigation";
import type { Lang } from "~/lib/types";

type Acteur = {
  id: number;
  nom: string;
  sigle: string;
  categorie: string;
  zone: "gabon" | "international";
  pays: string;
  site: string;
  page_contact: string;
  mise_en_relation: boolean;
  a_confirmer: boolean;
  source: string;
  verifie_le: string | null;
  reference_le: string | null;
};

export async function loader({ request, params }: Route.LoaderArgs) {
  const lang = params.lang as Lang;
  const [contenu, acteurs] = await Promise.all([chargerContenu(request, lang, "annuaire"), chargerOuRepli<Acteur[]>(request, lang, "acteurs/", [])]);
  const { entete } = resoudrePage(REGISTRE.annuaire, contenu, lang).s;
  return { contenu, acteurs, titre: String(entete.titre ?? ""), seo: String(entete.seo ?? "") };
}

// Les filtres ne changent que l'affichage : inutile de réinterroger l'API.
export function shouldRevalidate({ currentUrl, nextUrl, formMethod, defaultShouldRevalidate }: ShouldRevalidateFunctionArgs) {
  if (!formMethod && currentUrl.pathname === nextUrl.pathname) return false;
  return defaultShouldRevalidate;
}

export async function action({ request, params }: Route.ActionArgs) {
  const lang = params.lang as Lang;
  const f = await request.formData();
  const champ = (k: string) => String(f.get(k) ?? "").trim();
  const acteur = Number(champ("acteur"));
  try {
    await api(request, lang, "plaidoyer/mises-en-relation/", {
      method: "POST",
      body: { acteur, nom: champ("nom"), organisation: champ("organisation"), email: champ("email"), qui: champ("qui"), motif: champ("motif"), langue: lang },
    });
    return { ok: true, acteur, erreurs: {} as Record<string, string> };
  } catch (erreur) {
    return { ok: false, acteur, erreurs: erreursChamps(erreur) };
  }
}

export const meta: Route.MetaFunction = ({ loaderData: d }) => [{ title: `${d?.titre ?? ""} · Blessings of the Forest` }, { name: "description", content: d?.seo ?? "" }];

const CHAMPS = ["nom", "organisation", "email", "qui", "motif"];

function Demande({ acteur, resultat, fermer }: { acteur: Acteur; resultat?: { ok: boolean; acteur: number; erreurs: Record<string, string> }; fermer: () => void }) {
  const t = useTextesMembres();
  const envoi = useNavigation().state === "submitting";
  const [locales, setLocales] = useState<Record<string, string>>({});
  const corps = useRef<HTMLDivElement>(null);
  const fermeture = useRef(fermer);
  fermeture.current = fermer;
  const mien = resultat?.acteur === acteur.id ? resultat : undefined;
  const e = { ...(mien?.erreurs ?? {}), ...locales };
  useEffect(() => {
    const avant = document.activeElement as HTMLElement | null;
    const clavier = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") fermeture.current();
      if (ev.key !== "Tab" || !corps.current) return;
      const cibles = [...corps.current.querySelectorAll<HTMLElement>("button, input, textarea, a[href]")].filter((x) => x.tabIndex >= 0);
      const [premier, dernier] = [cibles[0], cibles[cibles.length - 1]];
      if (ev.shiftKey && document.activeElement === premier) {
        ev.preventDefault();
        dernier?.focus();
      } else if (!ev.shiftKey && document.activeElement === dernier) {
        ev.preventDefault();
        premier?.focus();
      }
    };
    document.addEventListener("keydown", clavier);
    document.body.style.overflow = "hidden";
    corps.current?.querySelector<HTMLElement>("input, button")?.focus();
    return () => {
      document.removeEventListener("keydown", clavier);
      document.body.style.overflow = "";
      avant?.focus?.();
    };
  }, []);
  const verifier = (ev: React.FormEvent<HTMLFormElement>) => {
    const f = new FormData(ev.currentTarget);
    const er: Record<string, string> = {};
    for (const k of ["nom", "email", "qui", "motif"]) if (!String(f.get(k) ?? "").trim()) er[k] = t.obligatoire;
    if (!er.email && !EMAIL.test(String(f.get("email")))) er.email = t.emailInvalide;
    setLocales(er);
    if (Object.keys(er).length) ev.preventDefault();
  };
  return (
    <div className="panneau">
      <button type="button" className="panneau__fond" aria-label={t.fermer} tabIndex={-1} onClick={fermer} />
      <div ref={corps} role="dialog" aria-modal="true" aria-label={`${t.demandePour} : ${acteur.nom}`} className="panneau__corps">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16 }}>
          <div className="pile" style={{ gap: 6 }}>
            <p className="kicker" style={{ fontSize: 11 }}>
              {t.demandePour}
            </p>
            <h2 className="serif" style={{ fontSize: 27, fontWeight: 500, lineHeight: 1.12 }}>
              {acteur.nom}
            </h2>
          </div>
          <button type="button" className="rond-fermer rond-fermer--clair" aria-label={t.fermer} onClick={fermer}>
            ×
          </button>
        </div>
        {mien?.ok ? (
          <p role="status" className="message-ok">
            {t.demandeOk}
          </p>
        ) : (
          <Form method="post" preventScrollReset noValidate onSubmit={verifier} className="pile" style={{ gap: 14 }}>
            <p className="source">{t.demandeAide}</p>
            <ErreurGenerale erreurs={e} champs={CHAMPS} />
            <input type="hidden" name="acteur" value={acteur.id} />
            <ChampForm nom="nom" libelle={t.nom} requis max={150} autoComplete="name" erreur={e.nom} />
            <ChampForm nom="organisation" libelle={t.organisationVous} max={200} autoComplete="organization" erreur={e.organisation} />
            <ChampForm nom="email" libelle={t.email} type="email" requis autoComplete="email" erreur={e.email} />
            <ChampForm nom="qui" libelle={t.quiEtesVous} lignes={3} requis max={1000} erreur={e.qui} />
            <ChampForm nom="motif" libelle={t.motif} lignes={4} requis max={3000} erreur={e.motif} />
            <button type="submit" className="btn btn--orange btn--lg" style={{ alignSelf: "flex-start" }} disabled={envoi}>
              {envoi ? t.envoi : t.envoyerDemande}
            </button>
          </Form>
        )}
      </div>
    </div>
  );
}

export default function Annuaire({ loaderData: d, actionData }: Route.ComponentProps) {
  const lang = useLang();
  const t = useTextesMembres();
  const c = useContenu("annuaire", d.contenu as DocContenu);
  const [params, setParams] = useSearchParams();
  const [demande, setDemande] = useState<number | null>(null);
  const zone = params.get("zone") ?? "";
  const categorie = params.get("categorie") ?? "";
  const filtrer = (cle: string, valeur: string) =>
    setParams(
      (p) => {
        if (valeur) p.set(cle, valeur);
        else p.delete(cle);
        return p;
      },
      { preventScrollReset: true, replace: true },
    );
  const visibles = d.acteurs.filter((a) => (!zone || a.zone === zone) && (!categorie || a.categorie === categorie));
  const groupes = ["gabon", "international"].flatMap((z) =>
    Object.keys(t.categories).map((cat) => ({ z, cat, fiches: visibles.filter((a) => a.zone === z && a.categorie === cat) })),
  );
  const acteur = d.acteurs.find((a) => a.id === demande);
  const aucunCentre = !d.acteurs.some((a) => a.categorie === "centre") && zone !== "gabon" && (!categorie || categorie === "centre");
  const rendus = {
    entete: () => <EntetePage v={c.s.entete} />,
    fiches: () => (
      <section className="sec--court sec--papier">
        <div className="wrap pile" style={{ gap: 36 }}>
          <div className="pile" style={{ gap: 12 }}>
            <div className="filtres filtres--clair">
              <label>
                {t.zone}
                <select value={zone} onChange={(e) => filtrer("zone", e.target.value)}>
                  <option value="">{t.tous}</option>
                  {Object.entries(t.zones).map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {t.categorie}
                <select value={categorie} onChange={(e) => filtrer("categorie", e.target.value)}>
                  <option value="">{t.toutes}</option>
                  {Object.entries(t.categories).map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <p className="source" role="status">
              {t.fiches(visibles.length)}
            </p>
          </div>
          {["gabon", "international"].map((z) => {
            const deZone = groupes.filter((g) => g.z === z && g.fiches.length > 0);
            const centreVide = z === "international" && aucunCentre;
            if (!deZone.length && !centreVide) return null;
            return (
              <section key={z} className="pile" style={{ gap: 26 }}>
                <h2 className="h2 onglet-titre">{t.zonesTitres[z]}</h2>
                {deZone.map(({ cat, fiches }) => (
                  <div key={cat} className="pile" style={{ gap: 12 }}>
                    <h3 className="serif" style={{ fontSize: 25, fontWeight: 500 }}>
                      {t.categories[cat]}
                    </h3>
                    <ul className="grille grille--fill" style={{ ["--min" as string]: "290px", gap: 12, listStyle: "none", padding: 0 }}>
                      {fiches.map((a) => (
                        <li key={a.id} className="carte pile" style={{ gap: 10, padding: 20 }}>
                          <strong style={{ fontSize: 16, fontWeight: 600, lineHeight: 1.35 }}>
                            {a.nom}
                            {a.sigle && ` (${a.sigle})`}
                          </strong>
                          {a.pays && <span className="texte-doux" style={{ fontSize: 14 }}>{a.pays}</span>}
                          {a.reference_le && <span className="statut statut--actif">{t.charteSignee}</span>}
                          {a.a_confirmer && <span className="statut statut--en-cours">{t.aConfirmer}</span>}
                          {(a.site || a.page_contact) && (
                            <span className="rangee" style={{ gap: "4px 16px" }}>
                              {a.site && (
                                <a className="lien-simple" href={a.site} target="_blank" rel="noopener">
                                  {t.site} ↗
                                </a>
                              )}
                              {a.page_contact && (
                                <a className="lien-simple" href={a.page_contact} target="_blank" rel="noopener">
                                  {t.pageContact} ↗
                                </a>
                              )}
                            </span>
                          )}
                          {a.mise_en_relation && (
                            <button type="button" className="btn btn--contour btn--sm" style={{ alignSelf: "flex-start", whiteSpace: "normal" }} aria-label={`${t.miseEnRelation} : ${a.nom}`} onClick={() => setDemande(a.id)}>
                              {t.miseEnRelation}
                            </button>
                          )}
                          <span className="source" style={{ marginTop: "auto", fontSize: 12 }}>
                            {[
                              a.source && `${t.source} : ${a.source}`,
                              a.reference_le && `${t.referenceLe} ${dateCourte(a.reference_le, lang)}`,
                              a.verifie_le && `${t.verifieLe} ${dateCourte(a.verifie_le, lang)}`,
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </span>
                        </li>
                      ))}
                    </ul>
                    {cat === "centre" && (
                      <p className="source">
                        {t.noteCentres}{" "}
                        <Link className="lien-simple" to={lien(lang, "plaidoyer/centres-engages")}>
                          {t.decouvrirCharte} →
                        </Link>
                      </p>
                    )}
                  </div>
                ))}
                {centreVide && (
                  <div className="pile" style={{ gap: 8 }}>
                    <h3 className="serif" style={{ fontSize: 25, fontWeight: 500 }}>
                      {t.categories.centre}
                    </h3>
                    <p className="texte-doux">{t.aucunCentre}</p>
                    <Link className="lien-simple" to={lien(lang, "plaidoyer/centres-engages")} style={{ alignSelf: "flex-start" }}>
                      {t.decouvrirCharte} →
                    </Link>
                  </div>
                )}
              </section>
            );
          })}
          {visibles.length === 0 && !aucunCentre && <p className="vide">{t.aucuneFiche}</p>}
        </div>
        {acteur && <Demande key={acteur.id} acteur={acteur} resultat={actionData} fermer={() => setDemande(null)} />}
      </section>
    ),
    regles: () => (
      <section className="sec--papier" style={{ padding: "0 var(--gouttiere) clamp(48px,6vw,88px)" }}>
        <div className="wrap">
          <BlocTexte v={c.s.regles} />
        </div>
      </section>
    ),
  };
  return <Sections page={c} rendus={rendus} />;
}
