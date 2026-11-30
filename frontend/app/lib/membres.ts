// Espace membre : appels à l'API depuis le navigateur (cookie de session du site), session et outils.

import { useCallback, useEffect, useState } from "react";

import { ErreurApi } from "~/gestion/api";
import { useLang } from "~/lib/i18n";
import type { Lang } from "~/lib/types";

import { TEXTES_MEMBRES, type TextesMembres } from "./textes-membres";

export type StatutMembre = "a_confirmer" | "en_attente" | "valide" | "refuse" | "suspendu";

export type Membre = { nom: string; organisation: string; pays: string; profil: string; langue: Lang; email: string; statut: StatutMembre; cree_le: string };

export type SessionMembre = { connecte: boolean; membre?: Membre };

export type Rubrique = { id: number; slug: string; titre: string; question: string; ouverte: boolean; contributions: number };

export type Contribution = {
  id: number;
  rubrique: string;
  auteur: { nom: string; organisation: string; pays: string; profil: string } | null;
  texte: string;
  document: string | null;
  publiee_le: string | null;
};

export type MaContribution = Contribution & { statut: string; message: string; cree_le: string };

export type Piece = { id: number; type_piece: string; nom: string; telechargement: string; cree_le: string };

export type Candidature = {
  id: number;
  nom_centre: string;
  pays: string;
  statut: "recue" | "en_examen" | "acceptee" | "refusee" | "retiree";
  message: string;
  acceptee_le: string | null;
  renouvellement_le: string | null;
  pieces: Piece[];
  cree_le: string;
};

type Options = { methode?: "GET" | "POST" | "PATCH" | "DELETE"; corps?: unknown; formulaire?: FormData; langue?: Lang };

const jetonCsrf = () => document.cookie.match(/(?:^|;\s*)csrftoken=([^;]+)/)?.[1] ?? "";

export async function appel<T = unknown>(chemin: string, { methode = "GET", corps, formulaire, langue = "fr" }: Options = {}): Promise<T> {
  const entetes: Record<string, string> = { Accept: "application/json", "Accept-Language": langue };
  if (methode !== "GET") entetes["X-CSRFToken"] = jetonCsrf();
  if (corps !== undefined) entetes["Content-Type"] = "application/json";
  const reponse = await fetch(`/api/${chemin}`, {
    method: methode,
    headers: entetes,
    body: formulaire ?? (corps === undefined ? undefined : JSON.stringify(corps)),
    credentials: "same-origin",
  });
  const brut = await reponse.text();
  const estJson = (reponse.headers.get("content-type") ?? "").includes("json");
  const donnees = brut && estJson ? JSON.parse(brut) : null;
  if (!reponse.ok) throw new ErreurApi(reponse.status, donnees);
  return donnees as T;
}

/** Erreurs par champ d'un envoi ; « detail » pour un message général. */
export function erreursEnvoi(erreur: unknown, t: TextesMembres): Record<string, string> {
  if (!(erreur instanceof ErreurApi)) return { detail: t.indisponible };
  if (erreur.statut === 429) return { detail: t.tropEssais };
  if (!erreur.corps || typeof erreur.corps !== "object") return { detail: t.indisponible };
  return Object.fromEntries(Object.entries(erreur.corps).map(([k, v]) => [k === "non_field_errors" ? "detail" : k, Array.isArray(v) ? String(v[0]) : String(v)]));
}

export function useTextesMembres(): TextesMembres {
  return TEXTES_MEMBRES[useLang()];
}

/** Session du membre ; null tant qu'elle n'est pas lue. Le premier appel dépose aussi le cookie CSRF. */
export function useSessionMembre() {
  const [session, setSession] = useState<SessionMembre | null>(null);
  const rafraichir = useCallback(async () => {
    try {
      setSession(await appel<SessionMembre>("membres/moi/"));
    } catch {
      setSession({ connecte: false });
    }
  }, []);
  useEffect(() => {
    void rafraichir();
  }, [rafraichir]);
  return { session, setSession, rafraichir };
}

/** Chemin d'un fichier privé, ramené à l'adresse du site (l'API l'écrit avec l'adresse qu'elle reçoit). */
export function cheminFichier(url: string): string {
  try {
    return new URL(url, window.location.origin).pathname;
  } catch {
    return url;
  }
}

export function dateCourte(iso: string, lang: Lang): string {
  return new Date(iso).toLocaleDateString(lang === "en" ? "en-GB" : lang, { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Libreville" });
}
