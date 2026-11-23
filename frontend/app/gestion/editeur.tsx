// Éditeur des contenus d'une page (ou de l'apparence) : sections à afficher, masquer ou déplacer,
// textes par langue, images de la médiathèque, listes ; brouillon, aperçu, publication et historique.

import { useEffect, useMemo, useRef, useState } from "react";

import { REGISTRE, type ClePage } from "~/contenus/registre";
import { estTraduit, ordreSections, valeurChamp } from "~/contenus/resoudre";
import type { Champ, DocContenu, Element, ImageContenu, PageRegistre } from "~/contenus/types";

import { messageErreur, requete, useDonnees, type Media } from "./api";
import { LANGUES_GESTION } from "./champs";
import { useGestion } from "./contexte";
import { Modale } from "./fiche";
import { apercuMedia, Mediatheque } from "./medias";

type EtatServeur = { cle: string; publie: DocContenu; brouillon: DocContenu | null; publie_le: string | null; modifie_le: string; modifie_par: string };
type Valeurs = Partial<Record<string, Record<string, unknown>>>;

const cloner = <T,>(v: T): T => (v === undefined ? v : JSON.parse(JSON.stringify(v)));
const nouvelId = () => `e-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

function texteDefaut(champ: Champ, langue: string): string {
  const v = langue !== "fr" && champ.defauts?.[langue as "en"] !== undefined ? champ.defauts[langue as "en"] : champ.defaut;
  if (typeof v === "string") return v;
  if (v && typeof v === "object" && "libelle" in (v as object)) return `${(v as { libelle: string }).libelle} → ${(v as { url: string }).url}`;
  return "";
}

/** Champ simple d'une section (ou d'un élément de liste). */
function EditeurChamp({
  champ,
  valeur,
  defaut,
  changer,
  langue,
  lectureSeule,
  sansRetablir,
}: {
  champ: Champ;
  valeur: unknown;
  defaut: unknown;
  changer: (v: unknown) => void;
  langue: string;
  lectureSeule: boolean;
  /** Élément de liste en français : la valeur est celle de l'élément, sans texte d'origine distinct. */
  sansRetablir?: boolean;
}) {
  const [mediatheque, setMediatheque] = useState(false);
  const id = useMemo(() => `c-${Math.random().toString(36).slice(2, 9)}`, []);
  const modifie = valeur !== undefined && valeur !== null && valeur !== "";
  const placeholder = typeof defaut === "string" ? defaut : "";
  let saisie: React.ReactNode = null;
  switch (champ.type) {
    case "texte":
    case "url":
      saisie = <input id={id} type="text" value={(valeur as string) ?? ""} placeholder={placeholder} readOnly={lectureSeule} onChange={(e) => changer(e.target.value)} />;
      break;
    case "texte_long":
    case "markdown":
      saisie = (
        <textarea
          id={id}
          value={(valeur as string) ?? ""}
          placeholder={placeholder}
          readOnly={lectureSeule}
          rows={Math.min(14, Math.max(3, Math.ceil(String(valeur || placeholder).length / 90) + 1))}
          onChange={(e) => changer(e.target.value)}
        />
      );
      break;
    case "nombre":
      saisie = <input id={id} type="number" value={(valeur as number) ?? ""} placeholder={String(defaut ?? "")} readOnly={lectureSeule} onChange={(e) => changer(e.target.value === "" ? undefined : Number(e.target.value))} />;
      break;
    case "booleen":
      saisie = (
        <label className="g-case">
          <input type="checkbox" checked={Boolean(valeur ?? defaut)} disabled={lectureSeule} onChange={(e) => changer(e.target.checked)} />
          {champ.libelle}
        </label>
      );
      break;
    case "couleur": {
      const courante = (valeur as string) || (defaut as string) || "#000000";
      saisie = (
        <div className="g-couleur">
          <input type="color" value={/^#[0-9a-f]{6}$/i.test(courante) ? courante : "#000000"} disabled={lectureSeule} onChange={(e) => changer(e.target.value)} aria-label={champ.libelle} />
          <input id={id} type="text" value={(valeur as string) ?? ""} placeholder={String(defaut ?? "")} readOnly={lectureSeule} onChange={(e) => changer(e.target.value)} style={{ maxWidth: 140 }} />
        </div>
      );
      break;
    }
    case "choix":
    case "police":
      saisie = (
        <select id={id} value={(valeur as string) ?? (defaut as string) ?? ""} disabled={lectureSeule} onChange={(e) => changer(e.target.value)}>
          {champ.options?.map((o) => (
            <option key={o.valeur} value={o.valeur}>
              {o.libelle}
            </option>
          ))}
        </select>
      );
      break;
    case "lien": {
      const l = (valeur as { libelle?: string; url?: string }) ?? {};
      const d = (defaut as { libelle?: string; url?: string }) ?? {};
      saisie = (
        <div className="g-rangee" style={{ alignItems: "stretch" }}>
          <input type="text" aria-label={`${champ.libelle} : libellé`} value={l.libelle ?? ""} placeholder={d.libelle || "Libellé"} readOnly={lectureSeule} onChange={(e) => changer({ libelle: e.target.value, url: l.url ?? d.url ?? "" })} style={{ flex: "1 1 180px" }} />
          <input
            type="text"
            aria-label={`${champ.libelle} : adresse`}
            value={l.url ?? ""}
            placeholder={d.url || "/page-du-site ou https://…"}
            readOnly={lectureSeule}
            onChange={(e) => changer({ libelle: l.libelle ?? d.libelle ?? "", url: e.target.value })}
            style={{ flex: "1 1 220px" }}
          />
        </div>
      );
      break;
    }
    case "image": {
      const image = ((valeur as ImageContenu) ?? (defaut as ImageContenu)) || null;
      const apercu = image ? Object.values(image.variantes ?? {})[0] ?? image.url : null;
      saisie = (
        <div className="g-image">
          <div className="g-image__apercu" style={apercu ? { backgroundImage: `url("${apercu}")` } : undefined} />
          <div className="g-pile" style={{ ["--gap" as string]: "6px", flex: 1, minWidth: 0 }}>
            {!lectureSeule && (
              <div className="g-rangee">
                <button type="button" className="g-btn g-btn--petit" onClick={() => setMediatheque(true)}>
                  Choisir dans la médiathèque
                </button>
                {modifie && (
                  <button type="button" className="g-btn g-btn--petit g-btn--discret" onClick={() => changer(undefined)}>
                    Image par défaut
                  </button>
                )}
                {image && (
                  <button type="button" className="g-btn g-btn--petit g-btn--danger" onClick={() => changer({ url: "" })}>
                    Aucune image
                  </button>
                )}
              </div>
            )}
            {image?.url && (
              <input
                type="text"
                aria-label="Texte alternatif de l'image"
                value={image.alt ?? ""}
                placeholder="Texte alternatif (décrit l'image)"
                readOnly={lectureSeule}
                onChange={(e) => changer({ ...image, alt: e.target.value })}
              />
            )}
          </div>
          {mediatheque && (
            <Modale titre="Choisir une image" fermer={() => setMediatheque(false)}>
              <Mediatheque
                type="image"
                choisir={(m: Media) => {
                  changer({ url: m.url ?? "", variantes: m.variantes, alt: m.texte_alternatif, legende: m.legende, credit: m.credit });
                  setMediatheque(false);
                }}
              />
            </Modale>
          )}
        </div>
      );
      break;
    }
  }
  return (
    <div className="g-champ">
      {champ.type !== "booleen" && (
        <div className="g-rangee" style={{ justifyContent: "space-between" }}>
          <label htmlFor={id} className="g-libelle">
            {champ.libelle}
            {estTraduit(champ) && <span className="g-doux g-petit"> · {langue.toUpperCase()}</span>}
          </label>
          {modifie && !lectureSeule && !sansRetablir && champ.type !== "image" && (
            <button type="button" className="g-btn g-btn--petit g-btn--discret" onClick={() => changer(undefined)} title="Revenir au texte d'origine">
              Rétablir
            </button>
          )}
        </div>
      )}
      {saisie}
      {champ.aide && <span className="g-aide">{champ.aide}</span>}
      {(champ.type === "markdown" || champ.type === "texte_long") && !modifie && placeholder && <span className="g-aide">Texte d'origine affiché tant que le champ est vide.</span>}
    </div>
  );
}

/** Liste d'éléments (scènes, partenaires, questions…) : structure en français, traductions par élément. */
function EditeurListe({
  champ,
  valeurs,
  langue,
  changerValeurs,
  lectureSeule,
}: {
  champ: Champ;
  valeurs: Valeurs;
  langue: string;
  changerValeurs: (v: Valeurs) => void;
  lectureSeule: boolean;
}) {
  const enregistres = valeurs.fr?.[champ.id];
  const base = (Array.isArray(enregistres) ? enregistres : (champ.defaut as Element[]) ?? []) as Element[];
  const sousChamps = champ.champs ?? [];
  const francais = langue === "fr";
  const traductions = (valeurs[langue]?.[champ.id] as Record<string, Record<string, unknown>>) ?? {};
  const defautsLangue = (champ.defauts?.[langue as "en"] as Record<string, Record<string, unknown>>) ?? {};

  const ecrireListe = (liste: Element[]) => changerValeurs({ ...valeurs, fr: { ...(valeurs.fr ?? {}), [champ.id]: liste } });
  const ecrireTraduction = (idElement: string, sous: string, v: unknown) => {
    const suivant = cloner(traductions);
    suivant[idElement] = { ...(suivant[idElement] ?? {}), [sous]: v };
    if (v === undefined || v === "") delete suivant[idElement][sous];
    changerValeurs({ ...valeurs, [langue]: { ...(valeurs[langue] ?? {}), [champ.id]: suivant } });
  };
  const deplacer = (i: number, sens: -1 | 1) => {
    const liste = cloner(base);
    const [el] = liste.splice(i, 1);
    liste.splice(i + sens, 0, el);
    ecrireListe(liste);
  };
  const ajouter = () => {
    const vide: Element = { _id: nouvelId() };
    for (const s of sousChamps) vide[s.id] = s.type === "lien" ? { libelle: "", url: "" } : s.type === "image" ? null : s.defaut ?? "";
    ecrireListe([...cloner(base), vide]);
  };
  const resume = (el: Element) => {
    const premier = sousChamps.find((s) => s.type === "texte" || s.type === "texte_long");
    const v = premier ? (francais ? el[premier.id] : (traductions[el._id]?.[premier.id] as string) || el[premier.id]) : "";
    return String(v || "Élément sans titre").slice(0, 80);
  };

  return (
    <div className="g-champ">
      <div className="g-rangee" style={{ justifyContent: "space-between" }}>
        <span className="g-libelle">
          {champ.libelle} <span className="g-doux">({base.length})</span>
        </span>
        {francais && Array.isArray(enregistres) && !lectureSeule && (
          <button type="button" className="g-btn g-btn--petit g-btn--discret" onClick={() => changerValeurs({ ...valeurs, fr: Object.fromEntries(Object.entries(valeurs.fr ?? {}).filter(([k]) => k !== champ.id)) })}>
            Rétablir la liste d'origine
          </button>
        )}
      </div>
      {!francais && <p className="g-aide">Traduction des éléments. Pour en ajouter, en retirer ou les déplacer, passez en français.</p>}
      <div className="g-pile" style={{ ["--gap" as string]: "6px" }}>
        {base.map((el, i) => (
          <details key={el._id} className="g-element">
            <summary>
              <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {i + 1}. {resume(el)}
              </span>
              {francais && !lectureSeule && (
                <>
                  <button type="button" className="g-icone-btn" aria-label="Monter" disabled={i === 0} onClick={(e) => (e.preventDefault(), deplacer(i, -1))}>
                    ↑
                  </button>
                  <button type="button" className="g-icone-btn" aria-label="Descendre" disabled={i === base.length - 1} onClick={(e) => (e.preventDefault(), deplacer(i, 1))}>
                    ↓
                  </button>
                  <button
                    type="button"
                    className="g-icone-btn"
                    aria-label="Retirer"
                    onClick={(e) => {
                      e.preventDefault();
                      if (window.confirm("Retirer cet élément ?")) ecrireListe(base.filter((x) => x._id !== el._id));
                    }}
                  >
                    ✕
                  </button>
                </>
              )}
            </summary>
            <div className="g-element__corps">
              {sousChamps.map((s) => {
                const traduit = estTraduit(s);
                if (!francais && !traduit) return null;
                const valeur = francais ? el[s.id] : traductions[el._id]?.[s.id];
                const defaut = francais ? undefined : defautsLangue[el._id]?.[s.id] ?? el[s.id];
                return (
                  <EditeurChamp
                    key={s.id}
                    champ={s}
                    valeur={valeur}
                    defaut={defaut}
                    langue={langue}
                    lectureSeule={lectureSeule}
                    sansRetablir={francais}
                    changer={(v) => {
                      if (!francais) return ecrireTraduction(el._id, s.id, v);
                      ecrireListe(base.map((x) => (x._id === el._id ? { ...cloner(x), [s.id]: v === undefined ? (s.type === "lien" ? { libelle: "", url: "" } : "") : v } : x)));
                    }}
                  />
                );
              })}
            </div>
          </details>
        ))}
      </div>
      {francais && !lectureSeule && (!champ.max || base.length < champ.max) && (
        <button type="button" className="g-btn g-btn--petit" style={{ alignSelf: "flex-start" }} onClick={ajouter}>
          + Ajouter un élément
        </button>
      )}
    </div>
  );
}

function Historique({ cle, fermer, apresRestauration }: { cle: string; fermer: () => void; apresRestauration: (e: EtatServeur) => void }) {
  const { notifier } = useGestion();
  const { donnees } = useDonnees<{ id: number; cree_le: string; note: string; auteur: string }[]>(`contenus/${cle}/versions/`);
  const restaurer = async (id: number) => {
    if (!window.confirm("Remettre en ligne cette version ? La version actuelle sera gardée dans l'historique.")) return;
    try {
      apresRestauration(await requete<EtatServeur>(`contenus/${cle}/versions/${id}/restaurer/`, { methode: "POST" }));
      notifier("Version précédente remise en ligne.");
      fermer();
    } catch (e) {
      notifier(messageErreur(e), "erreur");
    }
  };
  return (
    <Modale titre="Versions précédentes" fermer={fermer} etroite>
      {!donnees && <p className="g-doux">Chargement…</p>}
      {donnees?.length === 0 && <p className="g-doux">Aucune version précédente : la page n'a encore été publiée qu'une fois, ou jamais.</p>}
      <ul className="g-activite">
        {donnees?.map((v) => (
          <li key={v.id} style={{ alignItems: "center" }}>
            <span style={{ flex: 1 }}>
              Version remplacée le {new Date(v.cree_le).toLocaleString("fr-FR")}
              {v.auteur && <span className="g-doux"> · {v.auteur}</span>}
              {v.note && <span className="g-doux g-petit"> · {v.note}</span>}
            </span>
            <button type="button" className="g-btn g-btn--petit" onClick={() => void restaurer(v.id)}>
              Restaurer
            </button>
          </li>
        ))}
      </ul>
    </Modale>
  );
}

export function EditeurContenu({ cle }: { cle: ClePage }) {
  const page: PageRegistre = REGISTRE[cle];
  const { notifier, peut } = useGestion();
  const lectureSeule = !peut("site_web.change_contenu");
  const [serveur, setServeur] = useState<EtatServeur | null>(null);
  const [doc, setDoc] = useState<DocContenu>({});
  const [selection, setSelection] = useState(page.sections[0]?.id);
  const [langue, setLangue] = useState("fr");
  const [modifie, setModifie] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const [apercu, setApercu] = useState(false);
  const [historique, setHistorique] = useState(false);
  const cadre = useRef<HTMLIFrameElement>(null);
  const [cleApercu, setCleApercu] = useState(0);

  const appliquer = (etat: EtatServeur) => {
    setServeur(etat);
    setDoc(cloner(etat.brouillon ?? etat.publie ?? {}));
    setModifie(false);
  };
  useEffect(() => {
    setSelection(page.sections[0]?.id);
    requete<EtatServeur>(`contenus/${cle}/`)
      .then(appliquer)
      .catch((e) => notifier(messageErreur(e), "erreur"));
  }, [cle]);
  useEffect(() => {
    if (!modifie) return;
    const avertir = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", avertir);
    return () => window.removeEventListener("beforeunload", avertir);
  }, [modifie]);

  if (!serveur) return <p className="g-doux">Chargement…</p>;

  const ordre = ordreSections(page, doc);
  const section = page.sections.find((s) => s.id === selection) ?? page.sections[0];
  const valeursSection: Valeurs = doc.sections?.[section.id]?.valeurs ?? {};
  const traduite = section.champs.some((c) => estTraduit(c));

  const modifierDoc = (f: (d: DocContenu) => void) => {
    setDoc((d) => {
      const suivant = cloner(d);
      f(suivant);
      return suivant;
    });
    setModifie(true);
  };
  const ecrireValeurs = (idSection: string, valeurs: Valeurs) =>
    modifierDoc((d) => {
      d.sections ??= {};
      d.sections[idSection] = { ...(d.sections[idSection] ?? {}), valeurs };
    });
  const ecrireChamp = (champ: Champ, v: unknown) => {
    const l = estTraduit(champ) ? langue : "fr";
    const valeurs = cloner(valeursSection);
    valeurs[l] = { ...(valeurs[l] ?? {}) };
    if (v === undefined) delete valeurs[l]![champ.id];
    else valeurs[l]![champ.id] = v;
    ecrireValeurs(section.id, valeurs);
  };
  const deplacer = (id: string, sens: -1 | 1) => {
    const mobiles = ordre.filter((x) => !page.sections.find((s) => s.id === x)?.fixe);
    const i = mobiles.indexOf(id);
    const j = i + sens;
    if (i < 0 || j < 0 || j >= mobiles.length) return;
    [mobiles[i], mobiles[j]] = [mobiles[j], mobiles[i]];
    modifierDoc((d) => {
      d.ordre = mobiles;
    });
  };
  const basculer = (id: string) =>
    modifierDoc((d) => {
      d.sections ??= {};
      d.sections[id] = { ...(d.sections[id] ?? {}), masque: !d.sections[id]?.masque };
    });

  const enregistrerBrouillon = async (silencieux = false) => {
    setEnvoi(true);
    try {
      const etat = await requete<EtatServeur>(`contenus/${cle}/`, { methode: "PUT", corps: { donnees: doc } });
      setServeur(etat);
      setModifie(false);
      if (!silencieux) notifier("Brouillon enregistré. Il n'est pas encore visible par les visiteurs.", "info");
      setCleApercu((k) => k + 1);
      return true;
    } catch (e) {
      notifier(messageErreur(e), "erreur");
      return false;
    } finally {
      setEnvoi(false);
    }
  };
  const publier = async () => {
    if (!window.confirm("Publier ces contenus ? Ils seront visibles aussitôt sur le site.")) return;
    setEnvoi(true);
    try {
      appliquer(await requete<EtatServeur>(`contenus/${cle}/publier/`, { methode: "POST", corps: { donnees: doc } }));
      notifier("Publié : les visiteurs voient maintenant cette version.");
      setCleApercu((k) => k + 1);
    } catch (e) {
      notifier(messageErreur(e), "erreur");
    } finally {
      setEnvoi(false);
    }
  };
  const abandonner = async () => {
    if (!window.confirm("Abandonner le brouillon et revenir à la version publiée ?")) return;
    try {
      appliquer(await requete<EtatServeur>(`contenus/${cle}/`, { methode: "DELETE" }));
      notifier("Brouillon abandonné.", "info");
      setCleApercu((k) => k + 1);
    } catch (e) {
      notifier(messageErreur(e), "erreur");
    }
  };
  const voir = async () => {
    if (modifie && !lectureSeule && !(await enregistrerBrouillon(true))) return;
    setApercu(true);
    setCleApercu((k) => k + 1);
  };
  const adresseApercu = `/${langue}${page.chemin ? `/${page.chemin}` : ""}?apercu=1&v=${cleApercu}`;

  return (
    <div className="g-pile" style={{ ["--gap" as string]: "12px" }}>
      <div className="g-barre-actions">
        <div className="g-entete__titre">
          <span className="g-fil">{page.groupe === "pages" ? "Pages ›" : "Site ›"}</span>
          <h1>{page.libelle}</h1>
        </div>
        <span style={{ flex: 1 }} />
        <span className="g-petit g-doux">
          {serveur.brouillon ? <span className="g-pastille g-pastille--attention">Brouillon en cours</span> : serveur.publie_le ? <span className="g-pastille g-pastille--ok">Publié</span> : <span className="g-pastille">Contenus d'origine</span>}
          {modifie && <span className="g-pastille" style={{ marginLeft: 6 }}>Modifications non enregistrées</span>}
        </span>
        <div className="g-onglets" role="group" aria-label="Langue">
          {LANGUES_GESTION.map((l) => (
            <button key={l.code} type="button" aria-pressed={langue === l.code} onClick={() => setLangue(l.code)} title={l.libelle}>
              {l.code.toUpperCase()}
            </button>
          ))}
        </div>
        <button type="button" className="g-btn" onClick={() => (apercu ? setApercu(false) : void voir())}>
          {apercu ? "Fermer l'aperçu" : "Aperçu"}
        </button>
        <button type="button" className="g-btn g-btn--discret" onClick={() => setHistorique(true)}>
          Historique
        </button>
        {!lectureSeule && serveur.brouillon && (
          <button type="button" className="g-btn g-btn--discret" onClick={() => void abandonner()}>
            Abandonner le brouillon
          </button>
        )}
        {!lectureSeule && (
          <>
            <button type="button" className="g-btn" disabled={envoi || !modifie} onClick={() => void enregistrerBrouillon()}>
              Enregistrer le brouillon
            </button>
            <button type="button" className="g-btn g-btn--principal" disabled={envoi} onClick={() => void publier()}>
              Publier
            </button>
          </>
        )}
      </div>
      {page.aide && <p className="g-message g-message--info">{page.aide}</p>}
      <div className={`g-editeur ${apercu ? "g-editeur--apercu" : ""}`}>
        <ol className="g-sections" aria-label="Sections de la page">
          {ordre.map((id) => {
            const s = page.sections.find((x) => x.id === id)!;
            const masquee = !s.fixe && doc.sections?.[id]?.masque;
            const mobiles = ordre.filter((x) => !page.sections.find((y) => y.id === x)?.fixe);
            const rang = mobiles.indexOf(id);
            return (
              <li key={id} aria-current={id === section.id ? "true" : undefined} className={masquee ? "g-masquee" : undefined}>
                <button type="button" className="g-sections__nom" onClick={() => setSelection(id)}>
                  {s.libelle}
                </button>
                {!s.fixe && !lectureSeule && (
                  <>
                    <button type="button" className="g-icone-btn" aria-label="Monter" disabled={rang <= 0} onClick={() => deplacer(id, -1)}>
                      ↑
                    </button>
                    <button type="button" className="g-icone-btn" aria-label="Descendre" disabled={rang === mobiles.length - 1} onClick={() => deplacer(id, 1)}>
                      ↓
                    </button>
                    <button type="button" className="g-icone-btn" aria-label={masquee ? "Afficher la section" : "Masquer la section"} title={masquee ? "Section masquée : cliquer pour l'afficher" : "Masquer la section"} onClick={() => basculer(id)}>
                      {masquee ? "◌" : "◉"}
                    </button>
                  </>
                )}
              </li>
            );
          })}
        </ol>
        <section className="g-carte g-pile" style={{ ["--gap" as string]: "16px" }}>
          <div className="g-rangee" style={{ justifyContent: "space-between" }}>
            <h2>{section.libelle}</h2>
            {!section.fixe && doc.sections?.[section.id]?.masque && <span className="g-pastille g-pastille--attention">Section masquée</span>}
          </div>
          {section.aide && <p className="g-aide">{section.aide}</p>}
          {traduite && langue !== "fr" && <p className="g-message g-message--info">Version {LANGUES_GESTION.find((l) => l.code === langue)?.libelle.toLowerCase()} : un champ laissé vide reprend la traduction d'origine, ou le texte français.</p>}
          {section.champs.length === 0 && <p className="g-doux">Cette section affiche des données gérées ailleurs. Elle peut être masquée ou déplacée.</p>}
          {section.champs.map((champ) => {
            if (champ.type === "liste")
              return <EditeurListe key={champ.id} champ={champ} valeurs={valeursSection} langue={langue} changerValeurs={(v) => ecrireValeurs(section.id, v)} lectureSeule={lectureSeule} />;
            if (langue !== "fr" && !estTraduit(champ)) return null;
            const l = estTraduit(champ) ? langue : "fr";
            const valeur = valeursSection[l]?.[champ.id];
            const parDefaut = langue === "fr" ? champ.defaut : valeurChamp(champ, { fr: valeursSection.fr }, langue as "en");
            return (
              <EditeurChamp
                key={champ.id}
                champ={champ}
                valeur={valeur}
                defaut={champ.type === "texte" || champ.type === "texte_long" || champ.type === "markdown" ? texteDefaut(champ, langue) || parDefaut : parDefaut}
                langue={langue}
                lectureSeule={lectureSeule}
                changer={(v) => ecrireChamp(champ, v)}
              />
            );
          })}
          {langue !== "fr" && section.champs.every((c) => !estTraduit(c) && c.type !== "liste") && <p className="g-doux">Rien à traduire dans cette section.</p>}
        </section>
        {apercu && (
          <div className="g-apercu">
            <iframe ref={cadre} key={cleApercu} src={adresseApercu} title="Aperçu de la page" />
          </div>
        )}
      </div>
      {historique && <Historique cle={cle} fermer={() => setHistorique(false)} apresRestauration={appliquer} />}
    </div>
  );
}

export { apercuMedia };
