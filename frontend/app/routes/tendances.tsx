import type { Route } from "./+types/tendances";
import { VoirAussi } from "~/components/VoirAussi";
import TendancesIboga from "~/components/tendances-iboga/TendancesIboga";
import { useTextes } from "~/lib/i18n";

// Page en français : absente du menu (lib/navigation.ts) et des moteurs de recherche en anglais et en espagnol
// tant que la traduction n'est pas validée.
export const meta: Route.MetaFunction = ({ params }) => [
  { title: "Tendances de recherche sur l'iboga · Blessings of the Forest" },
  {
    name: "description",
    content: "Vingt-deux ans de recherches Google sur l'iboga et l'ibogaïne, comparées entre elles, par pays et par motif de recherche.",
  },
  ...(params.lang === "fr" ? [] : [{ name: "robots", content: "noindex" }]),
];

export default function PageTendances() {
  const t = useTextes();
  return (
    <>
      {t.etudeEnFrancais && (
        <p style={{ margin: 0, padding: "10px var(--gouttiere)", background: "var(--foret)", color: "var(--papier)", fontSize: 14 }}>{t.etudeEnFrancais}</p>
      )}
      <TendancesIboga />
      <VoirAussi page="brevets" />
    </>
  );
}
