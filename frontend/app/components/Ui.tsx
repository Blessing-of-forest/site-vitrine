import { useEffect, useState } from "react";

import { illustrationChiffre, MARQUEURS, sourceChiffre, valeurChiffre } from "~/lib/format";
import { ETIQUETTES_PROVINCES, GABON } from "~/lib/gabon";
import { useLang } from "~/lib/i18n";
import type { Chiffre, TypeMarqueur, Variantes } from "~/lib/types";

/** Image de l'API : versions WebP légères en srcset (mobile, faible débit), original en repli. */
export function Image({
  src,
  variantes,
  alt,
  tailles = "(max-width: 700px) 100vw, 50vw",
  className,
  style,
  prioritaire,
}: {
  src: string | null;
  variantes?: Variantes;
  alt: string;
  tailles?: string;
  className?: string;
  style?: React.CSSProperties;
  prioritaire?: boolean;
}) {
  if (!src) return null;
  return (
    <img
      src={variantes?.["1200"] ?? src}
      srcSet={variantes ? `${variantes["480"]} 480w, ${variantes["1200"]} 1200w` : undefined}
      sizes={variantes ? tailles : undefined}
      alt={alt}
      loading={prioritaire ? "eager" : "lazy"}
      decoding="async"
      className={className}
      style={style}
    />
  );
}

/** Cadre photo réservé du prototype, rempli par l'image quand elle existe. */
export function CadrePhoto({
  legende,
  ratio = "16/10",
  sombre,
  children,
  style,
}: {
  legende: string;
  ratio?: string;
  sombre?: boolean;
  children?: React.ReactNode;
  style?: React.CSSProperties;
}) {
  return (
    <div role={children ? undefined : "img"} aria-label={children ? undefined : legende} className={`cadre-photo ${sombre ? "cadre-photo--sombre" : ""}`} style={{ aspectRatio: ratio, ...style }}>
      {children ?? <span>{legende}</span>}
    </div>
  );
}

/**
 * Bandeau d'en-tête de page sur une photo de public/photos (<photo>-960.webp et <photo>-1600.webp),
 * assombrie pour garder le texte lisible. La légende nomme les personnes et le lieu photographiés.
 */
export function Banniere({
  photo,
  image,
  alt,
  legende,
  cadrage = "50% 50%",
  fond,
  children,
  style,
}: {
  /** Photo du site (public/photos), ou `image` choisie dans la médiathèque. */
  photo?: string;
  image?: { url: string; variantes?: Record<string, string> | null; alt?: string } | null;
  alt: string;
  legende?: React.ReactNode;
  cadrage?: string;
  /** Remplace la photo (vidéo de couverture). */
  fond?: React.ReactNode;
  children: React.ReactNode;
  style?: React.CSSProperties;
}) {
  const src = image?.url ?? (photo ? `/photos/${photo}-1600.webp` : "");
  const versions = image
    ? image.variantes
      ? Object.entries(image.variantes).map(([l, u]) => `${u} ${l}w`).join(", ")
      : undefined
    : photo
      ? `/photos/${photo}-960.webp 960w, /photos/${photo}-1600.webp 1600w`
      : undefined;
  return (
    <section className={`sec sec--vert banniere${fond ? " banniere--video" : ""}`} style={style}>
      {fond}
      {!fond && src && (
        <img
          className="banniere__photo"
          src={src}
          srcSet={versions}
          sizes={versions ? "100vw" : undefined}
          alt={alt}
          fetchPriority="high"
          decoding="async"
          style={{ objectPosition: cadrage }}
        />
      )}
      <span className="banniere__voile" aria-hidden="true" />
      {children}
      {legende && !fond && <p className="banniere__legende">{legende}</p>}
    </section>
  );
}

export type PhotoGalerie = {
  id?: string;
  /** Image saisie dans l'interface de gestion (médiathèque ou photo du site). */
  image: { url: string; variantes?: Record<string, string> | null; alt?: string } | null;
  titre: string;
  legende: string;
  cadrage?: string;
};

/** Galerie de photos légendées ; chaque vignette ouvre la photo en grand. */
export function Galerie({ photos, sombre }: { photos: PhotoGalerie[]; sombre?: boolean }) {
  return (
    <ul className={`galerie ${sombre ? "galerie--sombre" : ""}`}>
      {photos
        .filter((p) => p.image?.url)
        .map((p) => {
          const variantes = Object.entries(p.image!.variantes ?? {}).sort((a, b) => Number(a[0]) - Number(b[0]));
          const grande = variantes.length ? variantes[variantes.length - 1][1] : p.image!.url;
          return (
            <li key={p.id ?? p.image!.url}>
              <figure className="pile" style={{ gap: 10 }}>
                <a href={grande} target="_blank" rel="noopener" className="galerie__cadre" aria-label={`${p.titre || p.legende} : ouvrir la photo en grand`}>
                  <img
                    src={variantes.length ? variantes[0][1] : p.image!.url}
                    srcSet={variantes.length ? variantes.map(([l, u]) => `${u} ${l}w`).join(", ") : undefined}
                    sizes="(min-width: 1120px) 400px, (min-width: 700px) 50vw, 100vw"
                    alt={p.image!.alt || p.legende}
                    loading="lazy"
                    decoding="async"
                    style={{ objectPosition: p.cadrage || "50% 50%" }}
                  />
                </a>
                <figcaption className="pile" style={{ gap: 4 }}>
                  {p.titre && <strong className="galerie__titre">{p.titre}</strong>}
                  {p.legende && <span className="galerie__legende">{p.legende}</span>}
                </figcaption>
              </figure>
            </li>
          );
        })}
    </ul>
  );
}

/** Carte « chiffre clé » : illustration, valeur animée, libellé, complément, source datée. */
export function CarteChiffre({
  chiffre,
  illustration = true,
  sourceCommune,
}: {
  chiffre: Chiffre;
  illustration?: boolean;
  /** Source déjà affichée au-dessus de la grille : la carte ne la répète pas. */
  sourceCommune?: string;
}) {
  const lang = useLang();
  const v = valeurChiffre(chiffre, lang);
  const illus = illustration ? illustrationChiffre(chiffre) : null;
  return (
    <div data-reveal="1" className="chiffre">
      {illustration &&
        (illus ? (
          <img src={illus} alt="" width={240} height={240} loading="lazy" className="chiffre__illus" />
        ) : (
          <span aria-hidden="true" className="chiffre__illus" style={{ border: "1px dashed rgba(243,239,228,.45)" }} />
        ))}
      <span className="chiffre__valeur" data-count={v.n} data-dec={v.decimales} data-prefix={v.prefixe} data-suffix={v.suffixe}>
        {v.texte}
      </span>
      <span className="chiffre__libelle">{chiffre.libelle}</span>
      {chiffre.complement && <span className="chiffre__note">{chiffre.complement}</span>}
      {sourceChiffre(chiffre, lang) !== sourceCommune && (
      <span className="chiffre__source">
        {chiffre.source_url ? (
          <a href={chiffre.source_url} target="_blank" rel="noopener">
            {sourceChiffre(chiffre, lang)}
          </a>
        ) : (
          sourceChiffre(chiffre, lang)
        )}
      </span>
      )}
    </div>
  );
}

export type PointGabon = { id: string; nom: string; type: TypeMarqueur; x: number; y: number };

/** Carte SVG du Gabon avec marqueurs (forme et couleur selon le type de lieu). */
export function CarteGabon({
  points,
  selection,
  survol,
  onSelection,
  onSurvol,
  provinces,
  provinceActive,
  onProvince,
  fond = "#24421A",
  label,
  style,
  couleur,
  halo,
}: {
  points: PointGabon[];
  selection?: string | null;
  survol?: string | null;
  onSelection?: (id: string) => void;
  onSurvol?: (id: string | null) => void;
  provinces?: { slug: string; nom: string }[];
  provinceActive?: string;
  onProvince?: (slug: string) => void;
  fond?: string;
  label: string;
  style?: React.CSSProperties;
  couleur?: string;
  halo?: { x: number; y: number };
}) {
  return (
    <svg viewBox="0 0 560 600" role="img" aria-label={label} className="carte-gabon" style={style}>
      <path d={GABON} fill={fond} stroke="rgba(243,239,228,.6)" strokeWidth={1.5} />
      {provinces?.map((p) => {
        const pos = ETIQUETTES_PROVINCES[p.slug];
        if (!pos) return null;
        const actif = provinceActive === p.slug;
        return (
          <text
            key={p.slug}
            x={pos[0]}
            y={pos[1]}
            textAnchor="middle"
            onClick={() => onProvince?.(p.slug)}
            fill={actif ? "#F3EFE4" : "rgba(243,239,228,.5)"}
            fontWeight={actif ? 700 : 500}
            fontFamily="IBM Plex Mono, monospace"
            fontSize={11}
            letterSpacing={1}
          >
            {p.nom}
          </text>
        );
      })}
      {halo && <circle cx={halo.x} cy={halo.y} r={26} fill="none" stroke="#E8742A" strokeWidth={2} />}
      {points.map((p) => {
        const sel = selection === p.id;
        const hov = survol === p.id;
        return (
          <path
            key={p.id}
            className="marqueur"
            d={MARQUEURS[p.type].forme}
            transform={`translate(${p.x.toFixed(1)},${p.y.toFixed(1)}) scale(${sel ? 1.7 : hov ? 1.35 : 1})`}
            fill={couleur ?? MARQUEURS[p.type].couleur}
            stroke={sel ? "#E8742A" : "#0E1A0B"}
            strokeWidth={sel ? 2.4 : 1.4}
            onClick={onSelection ? () => onSelection(p.id) : undefined}
            onMouseEnter={onSurvol ? () => onSurvol(p.id) : undefined}
            onMouseLeave={onSurvol ? () => onSurvol(null) : undefined}
            style={onSelection ? undefined : { cursor: "default" }}
          >
            <title>{p.nom}</title>
          </path>
        );
      })}
    </svg>
  );
}

export function IconeMarqueur({ type, taille = 16, contour = "#0E1A0B" }: { type: TypeMarqueur; taille?: number; contour?: string }) {
  return (
    <svg width={taille} height={taille} viewBox="-10 -10 20 20" aria-hidden="true" style={{ flex: "0 0 auto" }}>
      <path d={MARQUEURS[type].forme} fill={MARQUEURS[type].couleur} stroke={contour} strokeWidth={1.3} />
    </svg>
  );
}

/** Terme du glossaire : définition au survol, au focus clavier ou au toucher. */
export function Terme({ children, definition, italique }: { children: React.ReactNode; definition: string; italique?: boolean }) {
  const [ouvert, setOuvert] = useState(false);
  const id = `terme-${String(children).replace(/\W+/g, "-").toLowerCase()}`;
  useEffect(() => {
    if (!ouvert) return;
    const fermer = () => setOuvert(false);
    const echap = (e: KeyboardEvent) => e.key === "Escape" && fermer();
    document.addEventListener("click", fermer);
    document.addEventListener("keydown", echap);
    return () => {
      document.removeEventListener("click", fermer);
      document.removeEventListener("keydown", echap);
    };
  }, [ouvert]);
  return (
    <span className="terme">
      <button
        type="button"
        aria-expanded={ouvert}
        aria-describedby={ouvert ? id : undefined}
        style={italique ? { fontStyle: "italic" } : undefined}
        onPointerEnter={(e) => e.pointerType === "mouse" && setOuvert(true)}
        onPointerLeave={(e) => e.pointerType === "mouse" && setOuvert(false)}
        onFocus={(e) => e.currentTarget.matches(":focus-visible") && setOuvert(true)}
        onBlur={() => setOuvert(false)}
        onClick={(e) => {
          e.stopPropagation();
          setOuvert((o) => !o);
        }}
      >
        {children}
      </button>
      {ouvert && (
        <span id={id} role="tooltip">
          {definition}
        </span>
      )}
    </span>
  );
}

/** Lien de téléchargement d'un document PDF de l'API, au style des boutons du prototype. */
export function BoutonPdf({ href, children, className = "btn btn--contour btn--sm" }: { href: string | null | undefined; children: React.ReactNode; className?: string }) {
  if (!href) return null;
  return (
    <a className={className} href={href} target="_blank" rel="noopener" style={{ alignSelf: "flex-start" }}>
      {children}
    </a>
  );
}
