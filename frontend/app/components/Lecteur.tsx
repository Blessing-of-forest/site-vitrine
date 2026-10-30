// Lecteurs du prototype (bouton orange, barre de progression) autour des éléments audio natifs.

import { useEffect, useRef, useState } from "react";

const duree = (s: number) => (Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}` : "");

export function LecteurAudio({ src, titre, sousTitre, compact }: { src: string; titre: string; sousTitre?: string; compact?: boolean }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [lecture, setLecture] = useState(false);
  const [position, setPosition] = useState(0);
  const [total, setTotal] = useState(NaN);
  useEffect(() => {
    const a = audio.current;
    if (!a) return;
    const maj = () => setPosition(a.currentTime);
    const fin = () => setLecture(false);
    const charge = () => setTotal(a.duration);
    a.addEventListener("timeupdate", maj);
    a.addEventListener("ended", fin);
    a.addEventListener("pause", fin);
    a.addEventListener("loadedmetadata", charge);
    if (a.readyState >= 1) charge();
    return () => {
      a.removeEventListener("timeupdate", maj);
      a.removeEventListener("ended", fin);
      a.removeEventListener("pause", fin);
      a.removeEventListener("loadedmetadata", charge);
    };
  }, []);
  const basculer = () => {
    const a = audio.current!;
    if (a.paused) {
      // Un seul extrait à la fois sur la page.
      document.querySelectorAll("audio").forEach((x) => x !== a && x.pause());
      void a.play();
      setLecture(true);
    } else a.pause();
  };
  const aller = (t: number) => {
    const a = audio.current!;
    if (Number.isFinite(a.duration)) a.currentTime = Math.max(0, Math.min(a.duration, t));
  };
  const pct = Number.isFinite(total) && total > 0 ? (position / total) * 100 : 0;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: compact ? 12 : 16, flexWrap: "wrap" }}>
      <audio ref={audio} src={src} preload="metadata" />
      <button type="button" className="lecteur__bouton" style={compact ? { width: 44, height: 44, fontSize: 15 } : undefined} aria-label={lecture ? `Pause : ${titre}` : `Écouter : ${titre}`} onClick={basculer}>
        {lecture ? "❚❚" : "▶"}
      </button>
      <div className="pile" style={{ flex: "1 1 160px", gap: 8 }}>
        {!compact && <span style={{ fontSize: 15, fontWeight: 600 }}>{sousTitre ?? titre}</span>}
        <div
          role="slider"
          tabIndex={0}
          aria-label="Position de lecture"
          aria-valuemin={0}
          aria-valuemax={Math.round(total) || 0}
          aria-valuenow={Math.round(position)}
          aria-valuetext={duree(position)}
          className="barre-lecture"
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            aller(((e.clientX - r.left) / r.width) * total);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") aller(position + 5);
            if (e.key === "ArrowLeft") aller(position - 5);
          }}
        >
          <div className="barre-lecture__fond">
            <div className="barre-lecture__plein" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </div>
      <span className="mono" style={{ fontSize: 12, color: compact ? undefined : "var(--clair)", minWidth: 40 }}>
        {duree(position)}
        {Number.isFinite(total) && ` / ${duree(total)}`}
      </span>
    </div>
  );
}

/** Identifiant d'une vidéo YouTube d'après son lien (watch, youtu.be, embed, shorts). */
export function idYoutube(url: string): string | null {
  return url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/)?.[1] ?? null;
}

/** Lien YouTube ou Vimeo converti en lecteur intégré. */
export function urlIntegration(url: string, options = ""): string | null {
  const yt = idYoutube(url);
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&rel=0${options}`;
  const vimeo = url.match(/vimeo\.com\/(\d+)/);
  if (vimeo) return `https://player.vimeo.com/video/${vimeo[1]}?autoplay=1`;
  return null;
}

/**
 * Vidéo hébergée ailleurs, chargée seulement au clic (bas débit) : en attendant, sa vignette, son titre
 * et un grand bouton de lecture montrent clairement qu'il y a une vidéo à regarder.
 */
export function VideoDistante({
  url,
  titre,
  options = "",
  mention = "Vidéo · chargement au clic",
  compacte,
}: {
  url: string;
  titre: string;
  options?: string;
  mention?: string;
  /** Vignette et bouton de lecture seuls, le titre étant affiché à côté (cartes). */
  compacte?: boolean;
}) {
  const [ouverte, setOuverte] = useState(false);
  const vignette = useRef<HTMLImageElement>(null);
  const yt0 = idYoutube(url);
  // Certaines vidéos n'ont pas de vignette haute définition : YouTube renvoie alors une image grise
  // de 120 px de large, remplacée par la vignette standard.
  useEffect(() => {
    const img = vignette.current;
    if (!img || !yt0) return;
    const verifier = () => {
      if (img.naturalWidth > 0 && img.naturalWidth <= 120) {
        img.srcset = "";
        img.src = `https://i.ytimg.com/vi/${yt0}/hqdefault.jpg`;
      }
    };
    if (img.complete) verifier();
    img.addEventListener("load", verifier);
    return () => img.removeEventListener("load", verifier);
  }, [yt0, ouverte]);
  const integration = urlIntegration(url, options);
  const yt = idYoutube(url);
  if (!integration)
    return (
      <a className="btn btn--orange" href={url} target="_blank" rel="noopener">
        Voir la vidéo
      </a>
    );
  return (
    <div className="video" style={{ aspectRatio: "16/9" }}>
      {ouverte ? (
        <iframe src={integration} title={titre} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen className="video__cadre" />
      ) : (
        <button type="button" className="video__apercu" onClick={() => setOuverte(true)} aria-label={`Lire la vidéo : ${titre}`}>
          {yt && (
            <img
              ref={vignette}
              src={`https://i.ytimg.com/vi/${yt}/hqdefault.jpg`}
              srcSet={`https://i.ytimg.com/vi/${yt}/hqdefault.jpg 480w, https://i.ytimg.com/vi/${yt}/sddefault.jpg 640w, https://i.ytimg.com/vi/${yt}/maxresdefault.jpg 1280w`}
              sizes={compacte ? "(min-width: 1120px) 600px, 100vw" : "(max-width: 1280px) 100vw, 1280px"}
              alt=""
              loading="lazy"
              decoding="async"
            />
          )}
          <span className="video__voile" aria-hidden="true" />
          <span className="video__lecture" aria-hidden="true">
            ▶
          </span>
          {!compacte && (
            <span className="video__legende">
              <span className="mono" style={{ letterSpacing: ".1em", textTransform: "uppercase" }}>
                {mention}
              </span>
              <span className="serif video__titre">{titre}</span>
            </span>
          )}
        </button>
      )}
    </div>
  );
}
