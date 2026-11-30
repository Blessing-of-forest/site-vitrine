// Données et envoi du formulaire de la fin de l'onglet « Protection et droits des communautés »
// (anciennement page « Protéger les savoirs », contenus toujours édités sous la clé « savoirs »).

import { api, chargerContenu, chargerOuRepli, erreursChamps, pageVide } from "~/lib/api.server";
import { sourceChiffre } from "~/lib/format";
import type { Chiffre, Document, Lang, Page } from "~/lib/types";

export async function chargerSavoirs(request: Request, lang: Lang) {
  const [contenu, chiffres, rapports, cadres, etudes] = await Promise.all([
    chargerContenu(request, lang, "savoirs"),
    chargerOuRepli<Chiffre[]>(request, lang, "chiffres/", [], { query: { rubrique: "savoirs" } }),
    chargerOuRepli<Chiffre[]>(request, lang, "chiffres/", [], { query: { rubrique: "rapports" } }),
    chargerOuRepli<Page<Document>>(request, lang, "documents/", pageVide(), { query: { categorie: "cadre_juridique" } }),
    chargerOuRepli<Page<Document>>(request, lang, "documents/", pageVide(), { query: { categorie: "etude" } }),
  ]);
  const brevets = chiffres.find((c) => /brevet|patent|patente/i.test(c.libelle)) ?? null;
  const bourses = rapports.find((c) => /bourse|scholar|beca/i.test(c.libelle)) ?? null;
  return {
    contenu,
    brevets,
    bourses,
    // Une seule mention de source sous le bandeau quand les chiffres viennent du même rapport.
    sources: [...new Set([brevets, bourses].filter((c): c is Chiffre => c !== null).map((c) => sourceChiffre(c, lang)))],
    noteImcf: cadres.results.filter((d) => d.slug.startsWith("note-imcf")),
    rapportBrevets: etudes.results.find((d) => /brevet|patent/i.test(d.titre)) ?? null,
  };
}

export type DonneesSavoirs = Awaited<ReturnType<typeof chargerSavoirs>>;

export type ResultatSignalement = { reference: string | null; anonyme: boolean; erreurs: Record<string, string> };

/** Envoi du formulaire de signalement (action de la page qui l'affiche). */
export async function envoyerSignalement(request: Request, lang: Lang): Promise<ResultatSignalement> {
  const f = await request.formData();
  const champ = (k: string) => String(f.get(k) ?? "").trim();
  try {
    const reponse = await api<{ reference: string }>(request, lang, "signalements/", {
      method: "POST",
      body: {
        type: champ("type"),
        lieu: champ("lieu"),
        description: champ("description"),
        anonyme: f.get("anonyme") === "on",
        email: champ("email"),
        langue: lang,
      },
    });
    return { reference: reponse.reference, anonyme: f.get("anonyme") === "on", erreurs: {} };
  } catch (erreur) {
    return { reference: null, anonyme: false, erreurs: erreursChamps(erreur) };
  }
}
