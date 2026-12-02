// Frise « Notre histoire » (bloc fourni par BOTF le 02/12/2026), reprise en composant React :
// les étapes et les chapitres se modifient dans la gestion (À propos › Notre histoire).

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

import { useTextes } from "~/lib/i18n";

export type EtapeHistoire = { _id?: string; annee: string; texte: string };
export type ChapitreHistoire = {
  _id?: string;
  titre: string;
  de: number | string;
  a: number | string;
};

const effetSurClient = typeof window === "undefined" ? useEffect : useLayoutEffect;

export function FriseHistoire({ etapes: brutes, chapitres: chapBruts }: { etapes: EtapeHistoire[]; chapitres: ChapitreHistoire[] }) {
  const t = useTextes().frise;
  const etapes = useMemo(() => brutes.filter((e) => String(e.annee ?? "").trim() && String(e.texte ?? "").trim()).sort((a, b) => Number(a.annee) - Number(b.annee)), [brutes]);
  const chapitres = useMemo(
    () =>
      chapBruts
        .filter((c) => String(c.titre ?? "").trim())
        .map((c, i) => ({
          id: c._id ?? `c${i}`,
          titre: c.titre,
          de: Number(c.de),
          a: Number(c.a),
        })),
    [chapBruts],
  );
  const chapitreDe = useCallback((annee: string) => chapitres.find((c) => Number(annee) >= c.de && Number(annee) <= c.a), [chapitres]);
  const intervalle = (de: number, a: number) => (de === a ? `${de}` : `${de} ${t.a} ${a}`);

  const N = etapes.length;
  const [cur, setCur] = useState(0);
  const [filtre, setFiltre] = useState<string | null>(null);
  const [lecture, setLecture] = useState(false);
  const [enListe, setEnListe] = useState(false);
  const [animation, setAnimation] = useState(0);

  const visibles = useMemo(
    () =>
      etapes
        .map((e, i) => ({ e, i }))
        .filter(({ e }) => !filtre || chapitreDe(e.annee)?.id === filtre)
        .map(({ i }) => i),
    [etapes, filtre, chapitreDe],
  );
  const k = visibles.indexOf(cur);

  const aller = useCallback(
    (i: number) => {
      setCur(Math.max(0, Math.min(N - 1, i)));
      setAnimation((n) => n + 1);
    },
    [N],
  );
  const pas = useCallback(
    (d: number) => {
      const j = visibles.indexOf(cur) + d;
      if (j < 0 || j >= visibles.length) return false;
      aller(visibles[j]);
      return true;
    },
    [visibles, cur, aller],
  );

  // Lecture automatique : une étape toutes les 5 secondes, arrêt à la dernière.
  useEffect(() => {
    if (!lecture) return;
    const minuteur = setInterval(() => {
      if (!pas(1)) setLecture(false);
    }, 5000);
    return () => clearInterval(minuteur);
  }, [lecture, pas]);

  // Barre de progression et défilement de la frise jusqu'à l'année choisie.
  const rail = useRef<HTMLElement>(null);
  const [prog, setProg] = useState({ left: 0, width: 0 });
  const placer = useCallback(() => {
    const r = rail.current;
    const lis = r?.querySelectorAll<HTMLLIElement>("li");
    if (!r || !lis?.length || !lis[cur]) return;
    const milieu = (li: HTMLLIElement) => li.offsetLeft + li.offsetWidth / 2;
    setProg({
      left: milieu(lis[0]),
      width: Math.max(0, milieu(lis[cur]) - milieu(lis[0])),
    });
    if (r.scrollWidth > r.clientWidth)
      r.scrollTo({
        left: milieu(lis[cur]) - r.clientWidth / 2,
        behavior: "smooth",
      });
  }, [cur]);
  effetSurClient(() => {
    placer();
    window.addEventListener("resize", placer);
    return () => window.removeEventListener("resize", placer);
  }, [placer, enListe]);

  const choisirChapitre = (id: string | null) => {
    setFiltre(id);
    setLecture(false);
    const ids = etapes
      .map((e, i) => ({ e, i }))
      .filter(({ e }) => !id || chapitreDe(e.annee)?.id === id)
      .map(({ i }) => i);
    if (!ids.includes(cur) && ids.length) aller(ids[0]);
  };

  const debutGlisse = useRef<number | null>(null);
  if (N === 0) return null;
  const e = etapes[cur];
  const chap = chapitreDe(e.annee);
  const debut = etapes[0].annee;
  const fin = etapes[N - 1].annee;

  return (
    <div
      className={`botf-hist${enListe ? " en-liste" : ""}`}
      onKeyDown={(ev) => {
        if (enListe || (ev.target as HTMLElement).closest("input,textarea")) return;
        if (ev.key === "ArrowRight" || ev.key === "ArrowLeft") {
          ev.preventDefault();
          setLecture(false);
          pas(ev.key === "ArrowRight" ? 1 : -1);
        }
      }}
    >
      {!enListe && (
        <>
          {chapitres.length > 0 && (
            <div className="chaps" role="group" aria-label={t.chapitres}>
              <button type="button" aria-pressed={!filtre} onClick={() => choisirChapitre(null)}>
                {t.tout}
                <span>{intervalle(Number(debut), Number(fin))}</span>
              </button>
              {chapitres.map((c) => (
                <button key={c.id} type="button" aria-pressed={filtre === c.id} onClick={() => choisirChapitre(c.id)}>
                  {c.titre}
                  <span>{intervalle(c.de, c.a)}</span>
                </button>
              ))}
            </div>
          )}
          <nav ref={rail} className="rail" aria-label={t.annees}>
            <ol>
              <span className="prog" style={{ left: prog.left, width: prog.width }} />
              {etapes.map((x, i) => (
                <li key={x._id ?? `${x.annee}-${i}`}>
                  <button
                    type="button"
                    className={`${i < cur ? "vu" : ""}${filtre && !visibles.includes(i) ? " hors" : ""}`}
                    aria-current={i === cur ? "step" : undefined}
                    aria-label={x.annee}
                    onClick={() => {
                      setLecture(false);
                      if (!visibles.includes(i)) setFiltre(null);
                      aller(i);
                    }}
                  >
                    <span className="pt" />
                    <span className="an">{x.annee}</span>
                  </button>
                </li>
              ))}
            </ol>
          </nav>
          <article
            className="carte"
            aria-live="polite"
            onTouchStart={(ev) => (debutGlisse.current = ev.touches[0].clientX)}
            onTouchEnd={(ev) => {
              if (debutGlisse.current === null) return;
              const dx = ev.changedTouches[0].clientX - debutGlisse.current;
              debutGlisse.current = null;
              if (Math.abs(dx) > 50) {
                setLecture(false);
                pas(dx < 0 ? 1 : -1);
              }
            }}
          >
            <div className="gauche">
              <div>
                <div className="annee">{e.annee}</div>
                <div className="num">{t.etape(cur + 1, N)}</div>
              </div>
              {chap && <span className="tag">{chap.titre}</span>}
            </div>
            <div className="droite">
              <p key={animation} className="fade">
                {e.texte}
              </p>
            </div>
          </article>
          <div className="cmd">
            <button type="button" disabled={k <= 0} onClick={() => (setLecture(false), pas(-1))}>
              ← {t.precedent}
            </button>
            <button type="button" className="princ" disabled={k >= visibles.length - 1} onClick={() => (setLecture(false), pas(1))}>
              {t.suivant} →
            </button>
            <button
              type="button"
              aria-pressed={lecture}
              onClick={() => {
                if (!lecture && k === visibles.length - 1) aller(visibles[0]);
                setLecture(!lecture);
              }}
            >
              {lecture ? `❚❚ ${t.pause}` : `▶ ${t.lecture}`}
            </button>
            <span className="espace" />
            <span className="aide">{t.astuce}</span>
            <button type="button" onClick={() => (setLecture(false), setEnListe(true))}>
              {t.toutAfficher}
            </button>
          </div>
        </>
      )}
      {enListe && (
        <>
          <ol className="liste">
            {etapes.map((x, i) => {
              const c = chapitreDe(x.annee);
              const nouveau = c && (i === 0 || chapitreDe(etapes[i - 1].annee)?.id !== c.id);
              return [
                nouveau && (
                  <li key={`chap-${c.id}`} className="chap">
                    {c.titre}, {intervalle(c.de, c.a)}
                  </li>
                ),
                <li key={x._id ?? `${x.annee}-${i}`}>
                  <b>{x.annee}</b>
                  <p>{x.texte}</p>
                </li>,
              ];
            })}
          </ol>
          <div className="cmd">
            <button type="button" onClick={() => setEnListe(false)}>
              {t.revenir}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
