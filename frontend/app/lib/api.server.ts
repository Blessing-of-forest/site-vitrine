/**
 * Accès à l'API Django, depuis le serveur du front uniquement (loaders et actions).
 *
 * Chaque page interroge l'API au moment de la requête : ce qui est publié dans l'admin
 * apparaît aussitôt sur le site, sans rebuild ni cache côté front.
 */
import { data } from "react-router";

import type { DocContenu } from "~/contenus/types";

import type { Lang, Page } from "./types";

const API_URL = (process.env.API_URL ?? "http://localhost:8000").replace(/\/$/, "");
const API_PUBLIC_URL = (process.env.API_PUBLIC_URL ?? API_URL).replace(/\/$/, "");
const DELAI_MS = 8000;

export class ApiError extends Error {
  constructor(
    public status: number,
    public body: unknown,
  ) {
    super(`API ${status}`);
  }
}

type Options = {
  method?: "GET" | "POST";
  query?: Record<string, string | number | boolean | undefined | null>;
  body?: unknown;
};

function entetes(request: Request, lang: Lang, avecCorps: boolean) {
  const h: Record<string, string> = { Accept: "application/json", "Accept-Language": lang };
  if (avecCorps) h["Content-Type"] = "application/json";
  // Adresse IP du visiteur, transmise par Nginx : sans elle, Django verrait toutes les requêtes
  // venir du serveur Node et les limites anti-abus (signatures, dons…) s'appliqueraient à tous.
  const ip = request.headers.get("x-forwarded-for");
  if (ip) h["X-Forwarded-For"] = ip;
  return h;
}

/** Appel brut : renvoie le JSON, ou lève ApiError avec le corps de la réponse d'erreur. */
export async function api<T>(request: Request, lang: Lang, chemin: string, options: Options = {}): Promise<T> {
  const url = new URL(`${API_URL}/api/${chemin.replace(/^\//, "")}`);
  for (const [cle, valeur] of Object.entries(options.query ?? {})) {
    if (valeur !== undefined && valeur !== null && valeur !== "") url.searchParams.set(cle, String(valeur));
  }
  const reponse = await fetch(url, {
    method: options.method ?? "GET",
    headers: entetes(request, lang, options.body !== undefined),
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    signal: AbortSignal.timeout(DELAI_MS),
  });
  let texte = await reponse.text();
  // Les liens de médias sont construits par Django à partir de l'adresse qu'il reçoit :
  // on les ramène à l'adresse publique quand le front l'appelle par une adresse interne.
  if (API_PUBLIC_URL !== API_URL) texte = texte.replaceAll(API_URL, API_PUBLIC_URL);
  const corps = texte ? JSON.parse(texte) : null;
  if (!reponse.ok) throw new ApiError(reponse.status, corps);
  return corps as T;
}

/** Contenu indispensable à la page : une absence devient une page 404, une panne une 503. */
export async function charger<T>(request: Request, lang: Lang, chemin: string, options?: Options): Promise<T> {
  try {
    return await api<T>(request, lang, chemin, options);
  } catch (erreur) {
    if (erreur instanceof ApiError && erreur.status === 404) throw data(null, { status: 404 });
    console.error(`Lecture de ${chemin} impossible`, erreur);
    throw data(null, { status: 503 });
  }
}

/** Contenu secondaire : en cas d'échec, la page s'affiche quand même avec la valeur de repli. */
export async function chargerOuRepli<T>(request: Request, lang: Lang, chemin: string, repli: T, options?: Options): Promise<T> {
  try {
    return await api<T>(request, lang, chemin, options);
  } catch (erreur) {
    console.error(`Lecture de ${chemin} impossible`, erreur);
    return repli;
  }
}

export const pageVide = <T>(): Page<T> => ({ count: 0, next: null, previous: null, results: [] });

/** Page demandée en aperçu (?apercu=1) depuis l'interface de gestion. */
export function enApercu(request: Request): boolean {
  return new URL(request.url).searchParams.has("apercu");
}

/**
 * Personnalisation d'une page (ou de l'apparence) faite par l'équipe ; {} si rien n'a été modifié.
 * En aperçu, le cookie de session est transmis à l'API, qui ne renvoie le brouillon qu'à l'équipe connectée.
 */
export async function chargerContenu(request: Request, lang: Lang, cle: string): Promise<DocContenu> {
  const apercu = enApercu(request);
  const url = new URL(`${API_URL}/api/contenus/${cle}/`);
  if (apercu) url.searchParams.set("apercu", "1");
  const h = entetes(request, lang, false);
  const cookie = request.headers.get("cookie");
  if (apercu && cookie) h.Cookie = cookie;
  try {
    const reponse = await fetch(url, { headers: h, signal: AbortSignal.timeout(DELAI_MS) });
    if (!reponse.ok) return {};
    let texte = await reponse.text();
    if (API_PUBLIC_URL !== API_URL) texte = texte.replaceAll(API_URL, API_PUBLIC_URL);
    const corps = texte ? JSON.parse(texte) : {};
    return corps && typeof corps === "object" ? (corps as DocContenu) : {};
  } catch (erreur) {
    console.error(`Lecture du contenu ${cle} impossible`, erreur);
    return {};
  }
}

/** Vrai si le visiteur a une session valide sur l'interface de gestion. En cas de doute, l'accès est refusé. */
export async function sessionGestionValide(request: Request): Promise<boolean> {
  const cookie = request.headers.get("cookie");
  if (!cookie) return false;
  try {
    const reponse = await fetch(`${API_URL}/api/gestion/session/`, {
      headers: { Accept: "application/json", Cookie: cookie },
      signal: AbortSignal.timeout(DELAI_MS),
    });
    if (!reponse.ok) return false;
    const corps = (await reponse.json()) as { connecte?: boolean };
    return corps.connecte === true;
  } catch (erreur) {
    console.error("Vérification de la session de gestion impossible", erreur);
    return false;
  }
}

/** Messages d'erreur de validation de DRF ({champ: [messages]}) aplatis en {champ: message}. */
export function erreursChamps(erreur: unknown): Record<string, string> {
  if (!(erreur instanceof ApiError)) return { detail: "Le service est momentanément indisponible. Merci de réessayer." };
  if (erreur.status === 429) return { detail: "Trop de tentatives depuis votre connexion. Réessayez dans une heure." };
  const corps = erreur.body;
  if (!corps || typeof corps !== "object") return { detail: "Une erreur est survenue. Merci de réessayer." };
  const sortie: Record<string, string> = {};
  for (const [champ, valeur] of Object.entries(corps as Record<string, unknown>)) {
    sortie[champ] = Array.isArray(valeur) ? String(valeur[0]) : String(valeur);
  }
  return sortie;
}

export const configPublique = {
  spreadshop: process.env.SPREADSHOP_URL ?? "",
  contact: process.env.CONTACT_EMAIL || "info@blessingsoftheforest.org",
};
