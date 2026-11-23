// Médiathèque : dépôt d'images et de PDF, recherche, informations (texte alternatif, légende, crédit).
// Sert aussi de sélecteur d'image dans l'éditeur des pages.

import { useState } from "react";

import { envoyerFormulaire, messageErreur, requete, useDonnees, type Media } from "./api";
import { useGestion } from "./contexte";

type PageMedias = { count: number; results: Media[] };

export function apercuMedia(m: Media): string | null {
  if (m.type !== "image") return null;
  return m.variantes?.["480"] ?? m.url;
}

function taille(octets: number) {
  return octets > 1024 * 1024 ? `${(octets / 1024 / 1024).toFixed(1)} Mo` : `${Math.max(1, Math.round(octets / 1024))} Ko`;
}

function Depot({ apresEnvoi }: { apresEnvoi: (medias: Media[]) => void }) {
  const { notifier } = useGestion();
  const [actif, setActif] = useState(false);
  const [envoi, setEnvoi] = useState(0);
  const envoyer = async (fichiers: FileList | File[]) => {
    const liste = Array.from(fichiers);
    if (!liste.length) return;
    setEnvoi(liste.length);
    const recus: Media[] = [];
    for (const fichier of liste) {
      const f = new FormData();
      f.append("fichier", fichier);
      try {
        recus.push(await envoyerFormulaire<Media>("medias/", f));
      } catch (e) {
        notifier(`${fichier.name} : ${messageErreur(e)}`, "erreur");
      }
      setEnvoi((n) => n - 1);
    }
    if (recus.length) notifier(`${recus.length} fichier(s) ajouté(s) à la médiathèque.`);
    apresEnvoi(recus);
  };
  return (
    <div
      className={`g-depot ${actif ? "g-depot--actif" : ""}`}
      onDragOver={(e) => {
        e.preventDefault();
        setActif(true);
      }}
      onDragLeave={() => setActif(false)}
      onDrop={(e) => {
        e.preventDefault();
        setActif(false);
        void envoyer(e.dataTransfer.files);
      }}
    >
      {envoi > 0 ? (
        <span>Envoi en cours… ({envoi} restant(s))</span>
      ) : (
        <span className="g-rangee" style={{ justifyContent: "center" }}>
          Glissez des fichiers ici, ou
          <label className="g-btn g-btn--petit">
            choisissez-les
            <input type="file" multiple hidden accept="image/jpeg,image/png,image/webp,application/pdf" onChange={(e) => e.target.files && void envoyer(e.target.files)} />
          </label>
          <span className="g-aide">JPG, PNG, WebP ou PDF.</span>
        </span>
      )}
    </div>
  );
}

function Details({ media, apresModification, apresSuppression }: { media: Media; apresModification: (m: Media) => void; apresSuppression: () => void }) {
  const { notifier, peut } = useGestion();
  const [v, setV] = useState({ titre: media.titre, texte_alternatif: media.texte_alternatif, legende: media.legende, credit: media.credit });
  const enregistrer = async () => {
    try {
      apresModification(await requete<Media>(`medias/${media.id}/`, { methode: "PATCH", corps: v }));
      notifier("Informations enregistrées.");
    } catch (e) {
      notifier(messageErreur(e), "erreur");
    }
  };
  const supprimer = async () => {
    if (!window.confirm("Supprimer ce fichier de la médiathèque ? Les pages qui l'utilisent ne l'afficheront plus.")) return;
    try {
      await requete(`medias/${media.id}/`, { methode: "DELETE" });
      notifier("Fichier supprimé.");
      apresSuppression();
    } catch (e) {
      notifier(messageErreur(e), "erreur");
    }
  };
  const apercu = apercuMedia(media);
  return (
    <div className="g-carte g-pile" style={{ position: "sticky", top: 64 }}>
      {apercu ? <img src={apercu} alt="" style={{ width: "100%", borderRadius: 4, maxHeight: 260, objectFit: "contain", background: "#e3e7e0" }} /> : <p>📄 Document PDF</p>}
      <p className="g-petit g-doux">
        {media.type === "image" && media.largeur ? `${media.largeur} × ${media.hauteur} px · ` : ""}
        {taille(media.taille)} · ajouté le {new Date(media.cree_le).toLocaleDateString("fr-FR")}
        {media.ajoute_par ? ` par ${media.ajoute_par}` : ""}
      </p>
      {media.url && (
        <a href={media.url} target="_blank" rel="noopener" className="g-petit">
          Ouvrir le fichier ↗
        </a>
      )}
      {(["titre", "texte_alternatif", "legende", "credit"] as const).map((cle) => (
        <div key={cle} className="g-champ">
          <label htmlFor={`m-${cle}`}>{{ titre: "Titre", texte_alternatif: "Texte alternatif", legende: "Légende", credit: "Crédit" }[cle]}</label>
          <input id={`m-${cle}`} type="text" value={v[cle]} onChange={(e) => setV({ ...v, [cle]: e.target.value })} readOnly={!peut("site_web.change_media")} />
          {cle === "texte_alternatif" && <span className="g-aide">Décrit l'image pour les personnes qui ne la voient pas.</span>}
        </div>
      ))}
      <div className="g-rangee">
        {peut("site_web.change_media") && (
          <button type="button" className="g-btn g-btn--principal" onClick={() => void enregistrer()}>
            Enregistrer
          </button>
        )}
        {peut("site_web.delete_media") && (
          <button type="button" className="g-btn g-btn--danger" onClick={() => void supprimer()}>
            Supprimer
          </button>
        )}
      </div>
    </div>
  );
}

/** Grille de la médiathèque ; avec `choisir`, un clic sur « Utiliser » renvoie le média. */
export function Mediatheque({ choisir, type }: { choisir?: (m: Media) => void; type?: "image" | "document" }) {
  const { peut } = useGestion();
  const [recherche, setRecherche] = useState("");
  const [terme, setTerme] = useState("");
  const [numero, setNumero] = useState(1);
  const { donnees, recharger, setDonnees } = useDonnees<PageMedias>("medias/", { recherche: terme, type, page: numero, par_page: 48 });
  const [selection, setSelection] = useState<Media | null>(null);
  const pages = donnees ? Math.max(1, Math.ceil(donnees.count / 48)) : 1;
  return (
    <div className="g-pile" style={{ ["--gap" as string]: "14px" }}>
      {peut("site_web.add_media") && (
        <Depot
          apresEnvoi={(recus) => {
            void recharger();
            if (recus[0]) setSelection(recus[0]);
          }}
        />
      )}
      <form
        className="g-rangee"
        onSubmit={(e) => {
          e.preventDefault();
          setNumero(1);
          setTerme(recherche.trim());
        }}
      >
        <input type="search" value={recherche} onChange={(e) => setRecherche(e.target.value)} placeholder="Rechercher un média" style={{ maxWidth: 320 }} aria-label="Rechercher un média" />
        <button type="submit" className="g-btn">
          Rechercher
        </button>
        {donnees && <span className="g-doux">{donnees.count} fichier(s)</span>}
      </form>
      <div style={{ display: "grid", gridTemplateColumns: selection ? "minmax(0,1fr) 300px" : "1fr", gap: 16, alignItems: "start" }}>
        <div className="g-pile">
          {donnees?.results.length === 0 && <p className="g-doux">Aucun média.</p>}
          <div className="g-medias">
            {donnees?.results.map((m) => {
              const apercu = apercuMedia(m);
              return (
                <button key={m.id} type="button" className="g-media" aria-pressed={selection?.id === m.id} title={m.titre} onClick={() => setSelection(m)}>
                  {apercu ? (
                    <img src={apercu} alt={m.texte_alternatif || m.titre} loading="lazy" />
                  ) : (
                    <span className="g-media__doc">
                      <span aria-hidden="true">📄</span>
                      <span>{m.titre}</span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          {pages > 1 && (
            <div className="g-pagination">
              <button type="button" className="g-btn g-btn--petit" disabled={numero <= 1} onClick={() => setNumero(numero - 1)}>
                ← Précédents
              </button>
              <span className="g-doux">
                Page {numero} sur {pages}
              </span>
              <button type="button" className="g-btn g-btn--petit" disabled={numero >= pages} onClick={() => setNumero(numero + 1)}>
                Suivants →
              </button>
            </div>
          )}
        </div>
        {selection && (
          <div className="g-pile">
            {choisir && (
              <button type="button" className="g-btn g-btn--principal" onClick={() => choisir(selection)}>
                Utiliser ce média
              </button>
            )}
            <Details
              key={selection.id}
              media={selection}
              apresModification={(m) => {
                setSelection(m);
                setDonnees((d) => (d ? { ...d, results: d.results.map((x) => (x.id === m.id ? m : x)) } : d));
              }}
              apresSuppression={() => {
                setSelection(null);
                void recharger();
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
