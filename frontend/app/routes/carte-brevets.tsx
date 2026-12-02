import type { Route } from "./+types/carte-brevets";
import { VoirAussi } from "~/components/VoirAussi";
import { CarteBrevets } from "~/components/carte-brevets/CarteBrevets";
import { useTextes } from "~/lib/i18n";

export const meta: Route.MetaFunction = () => [
  { title: "Carte des brevets · Blessings of the Forest" },
  {
    name: "description",
    content: "Carte des demandes et brevets mentionnant l'iboga relevés par Porta Sophia pour Blessings of the Forest et l'Indigenous Medicine Conservation Fund.",
  },
];

export default function PageCarteBrevets() {
  const t = useTextes();
  return (
    <>
      {t.carteEnFrancais && (
        <p style={{ margin: 0, padding: "10px var(--gouttiere)", background: "var(--foret)", color: "var(--papier)", fontSize: 14 }}>{t.carteEnFrancais}</p>
      )}
      <CarteBrevets />
      <VoirAussi chemin="iboga/ibogaine#etude" libelle={t.sous.tendances} />
    </>
  );
}
