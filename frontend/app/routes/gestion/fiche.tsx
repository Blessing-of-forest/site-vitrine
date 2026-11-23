import { useParams } from "react-router";

import { FicheModele } from "~/gestion/fiche";

export default function FicheGestion() {
  const { modele = "", id = "nouveau" } = useParams();
  return <FicheModele key={`${modele}-${id}`} modele={modele} id={id === "nouveau" ? "nouveau" : Number(id)} />;
}
