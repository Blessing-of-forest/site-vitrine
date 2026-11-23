// Vidéo YouTube en fond de bandeau, muette et en boucle, sans contrôles.
// Bas débit d'abord : la vignette s'affiche tout de suite ; la vidéo n'est chargée qu'avec une bonne
// connexion, sans économie de données ni mouvements réduits.
// Un bouton permet de l'arrêter (WCAG 2.2.2 : tout ce qui bouge plus de 5 s doit pouvoir s'arrêter).

import { useEffect, useRef, useState } from "react";

type Connexion = { saveData?: boolean; effectiveType?: string };
type Point = { x: number; y: number };
type Cadre = { width: number; height: number; left: number; top: number };

function videoPermise() {
  const connexion = (navigator as Navigator & { connection?: Connexion }).connection;
  if (connexion?.saveData || ["slow-2g", "2g", "3g"].includes(connexion?.effectiveType ?? "")) return false;
  return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Recadre une image 16/9 pour remplir le bandeau (comme object-fit: cover), agrandie de `zoom`,
 * en amenant le sujet au centre sur mobile et à droite du texte sur grand écran, sans laisser de vide.
 */
function cadrer(largeur: number, hauteur: number, sujet: Point, zoom: number): Cadre {
  const width = Math.max(largeur, (hauteur * 16) / 9) * zoom;
  const height = (width * 9) / 16;
  const etroit = largeur < 768;
  // Sur mobile, le texte occupe le bas du bandeau : le sujet est placé dans la fenêtre laissée libre en haut.
  const cible = { x: largeur * (etroit ? 0.5 : 0.68), y: etroit ? Math.min(150, hauteur * 0.18) : hauteur * 0.42 };
  // Avec le zoom, le bord haut et le bord gauche, où YouTube affiche titre et chaîne, restent toujours rognés.
  const margeX = (width - width / zoom) / 2;
  const margeY = (height - height / zoom) / 2;
  const borner = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
  return {
    width,
    height,
    left: borner(cible.x - sujet.x * width, largeur - width, -Math.min(margeX, width - largeur)),
    top: borner(cible.y - sujet.y * height, hauteur - height, -Math.min(margeY, height - hauteur)),
  };
}

export function VideoFond({ id, titre, debut = 0, sujet = { x: 0.5, y: 0.4 } }: { id: string; titre: string; debut?: number; sujet?: Point }) {
  const cadre = useRef<HTMLDivElement>(null);
  const [lecture, setLecture] = useState(false);
  const [visible, setVisible] = useState(false);
  const [taille, setTaille] = useState({ largeur: 0, hauteur: 0 });

  useEffect(() => setLecture(videoPermise()), []);

  useEffect(() => {
    const el = cadre.current;
    if (!el) return;
    const ajuster = () => {
      const { width, height } = el.getBoundingClientRect();
      setTaille({ largeur: width, hauteur: height });
    };
    ajuster();
    const o = new ResizeObserver(ajuster);
    o.observe(el);
    return () => o.disconnect();
  }, []);

  // La vidéo apparaît en fondu une fois lancée, après les éléments que YouTube montre au démarrage.
  useEffect(() => {
    if (!lecture) return setVisible(false);
    const minuteur = setTimeout(() => setVisible(true), 4000);
    return () => clearTimeout(minuteur);
  }, [lecture]);

  const mesure = taille.largeur > 0;
  // Le lecteur est agrandi de 30 % pour rogner les bords où YouTube affiche titre et logo.
  const lecteur = mesure ? cadrer(taille.largeur, taille.hauteur, sujet, 1.3) : null;
  const poster = mesure ? cadrer(taille.largeur, taille.hauteur, sujet, 1) : null;
  const parametres = `autoplay=1&mute=1&start=${debut}&loop=1&playlist=${id}&controls=0&disablekb=1&playsinline=1&rel=0&iv_load_policy=3&cc_load_policy=0&fs=0`;
  return (
    <>
      <div ref={cadre} className="video-fond" aria-hidden="true">
        {/* Vignettes au format 16/9 (mq, maxres) : les autres tailles de YouTube ont des bandes noires. */}
        <img
          src={`https://i.ytimg.com/vi/${id}/maxresdefault.jpg`}
          srcSet={`https://i.ytimg.com/vi/${id}/mqdefault.jpg 320w, https://i.ytimg.com/vi/${id}/maxresdefault.jpg 1280w`}
          sizes={poster ? `${Math.round(poster.width)}px` : "100vw"}
          alt=""
          className="video-fond__poster"
          fetchPriority="high"
          style={poster ? { ...poster, right: "auto", bottom: "auto", objectFit: "fill" } : { objectPosition: `${sujet.x * 100}% ${sujet.y * 100}%` }}
        />
        {lecture && lecteur && (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${id}?${parametres}`}
            title={titre}
            tabIndex={-1}
            allow="autoplay; encrypted-media"
            className="video-fond__iframe"
            style={{ ...lecteur, opacity: visible ? 1 : 0 }}
          />
        )}
      </div>
      <button type="button" className="video-fond__bouton" aria-pressed={lecture} onClick={() => setLecture((l) => !l)}>
        <span aria-hidden="true">{lecture ? "❚❚" : "▶"}</span>
        {lecture ? "Arrêter la vidéo" : "Lire la vidéo"}
      </button>
    </>
  );
}
