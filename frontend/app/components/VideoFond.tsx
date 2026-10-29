// Vidéo YouTube en fond de bandeau, muette et en boucle, sans contrôles.
// Bas débit d'abord : la vignette s'affiche tout de suite ; la vidéo n'est chargée que sur un écran
// d'au moins 768 px, avec une bonne connexion, sans économie de données ni mouvements réduits.
// Un bouton permet de l'arrêter (WCAG 2.2.2 : tout ce qui bouge plus de 5 s doit pouvoir s'arrêter).

import { useEffect, useRef, useState } from "react";

type Connexion = { saveData?: boolean; effectiveType?: string };

function videoPermise() {
  const connexion = (navigator as Navigator & { connection?: Connexion }).connection;
  if (connexion?.saveData || ["slow-2g", "2g", "3g"].includes(connexion?.effectiveType ?? "")) return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  return window.matchMedia("(min-width: 768px)").matches;
}

export function VideoFond({ id, titre, debut = 0 }: { id: string; titre: string; debut?: number }) {
  const cadre = useRef<HTMLDivElement>(null);
  const [lecture, setLecture] = useState(false);
  const [visible, setVisible] = useState(false);
  const [taille, setTaille] = useState({ largeur: 0, hauteur: 0 });

  useEffect(() => setLecture(videoPermise()), []);

  // Remplit le bandeau quelle que soit sa forme (comme object-fit: cover), agrandie pour rogner les
  // bords où YouTube affiche titre et logo, et pour décaler le sujet vers la droite, loin du texte.
  useEffect(() => {
    const el = cadre.current;
    if (!el) return;
    const ajuster = () => {
      const { width, height } = el.getBoundingClientRect();
      const largeur = Math.max(width, (height * 16) / 9) * 1.3;
      setTaille({ largeur, hauteur: (largeur * 9) / 16 });
    };
    ajuster();
    const o = new ResizeObserver(ajuster);
    o.observe(el);
    return () => o.disconnect();
  }, []);

  // La vidéo apparaît en fondu une fois lancée, après les éléments que YouTube montre au démarrage.
  useEffect(() => {
    if (!lecture) return setVisible(false);
    const minuteur = setTimeout(() => setVisible(true), 2800);
    return () => clearTimeout(minuteur);
  }, [lecture]);

  const parametres = `autoplay=1&mute=1&start=${debut}&loop=1&playlist=${id}&controls=0&disablekb=1&playsinline=1&rel=0&iv_load_policy=3&cc_load_policy=0&fs=0`;
  return (
    <>
      <div ref={cadre} className="video-fond" aria-hidden="true">
        <img
          src={`https://i.ytimg.com/vi/${id}/sddefault.jpg`}
          srcSet={`https://i.ytimg.com/vi/${id}/hqdefault.jpg 480w, https://i.ytimg.com/vi/${id}/sddefault.jpg 640w, https://i.ytimg.com/vi/${id}/maxresdefault.jpg 1280w`}
          sizes="100vw"
          alt=""
          className="video-fond__poster"
          fetchPriority="high"
        />
        {lecture && taille.largeur > 0 && (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${id}?${parametres}`}
            title={titre}
            tabIndex={-1}
            allow="autoplay; encrypted-media"
            className="video-fond__iframe"
            style={{ width: taille.largeur, height: taille.hauteur, opacity: visible ? 1 : 0 }}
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
