// Mouvements du prototype : apparitions douces (0,7 s), compteurs (1,4 s), transition de page (0,36 s).
// Rien ne bouge avec prefers-reduced-motion. Seuls les éléments sous la ligne de flottaison sont
// masqués avant d'apparaître : le contenu rendu par le serveur reste visible au chargement.

import { useEffect } from "react";
import { useLocation } from "react-router";

const mouvementPermis = () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function compter(el: HTMLElement) {
  const final = el.textContent ?? "";
  const cible = parseFloat(el.dataset.count ?? "0");
  const decimales = Number(el.dataset.dec ?? 0);
  const prefixe = el.dataset.prefix ?? "";
  const suffixe = el.dataset.suffix ?? "";
  const lang = document.documentElement.lang || "fr";
  const debut = performance.now();
  const etape = (t: number) => {
    const p = Math.min(1, (t - debut) / 1400);
    const e = 1 - Math.pow(1 - p, 3);
    el.textContent =
      prefixe +
      (cible * e).toLocaleString(lang, { minimumFractionDigits: decimales, maximumFractionDigits: decimales }).replace(/[  ]/g, " ") +
      suffixe;
    if (p < 1) requestAnimationFrame(etape);
    else el.textContent = final;
  };
  requestAnimationFrame(etape);
}

export function useMouvement(principal: React.RefObject<HTMLElement | null>) {
  const { pathname } = useLocation();

  useEffect(() => {
    const racine = principal.current;
    if (!racine || !mouvementPermis()) return;
    racine.animate?.([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 360, easing: "ease-out" });

    const hauteur = window.innerHeight;
    const masques = new Set<HTMLElement>();
    const montrer = (el: HTMLElement) => {
      el.style.opacity = "1";
      el.style.transform = "none";
      masques.delete(el);
    };
    const apparitions = new IntersectionObserver(
      (entrees) =>
        entrees.forEach((e) => {
          if (!e.isIntersecting) return;
          montrer(e.target as HTMLElement);
          apparitions.unobserve(e.target);
        }),
      { threshold: 0.1 },
    );
    racine.querySelectorAll<HTMLElement>("[data-reveal]").forEach((el) => {
      if (el.style.opacity === "1" || el.getBoundingClientRect().top < hauteur) return;
      masques.add(el);
      el.style.opacity = "0";
      el.style.transform = "translateY(18px)";
      el.style.transition = "opacity .7s ease, transform .7s ease";
      apparitions.observe(el);
    });

    const compteurs = new IntersectionObserver(
      (entrees) =>
        entrees.forEach((e) => {
          if (!e.isIntersecting) return;
          const el = e.target as HTMLElement;
          compteurs.unobserve(el);
          el.dataset.done = "1";
          compter(el);
        }),
      { threshold: 0.5 },
    );
    racine.querySelectorAll<HTMLElement>("[data-count]").forEach((el) => {
      if (el.dataset.done || el.getBoundingClientRect().top < hauteur) return;
      compteurs.observe(el);
    });

    return () => {
      apparitions.disconnect();
      compteurs.disconnect();
      // Un élément encore masqué ne doit jamais le rester (effet relancé, changement de page).
      masques.forEach(montrer);
    };
  }, [pathname, principal]);
}
