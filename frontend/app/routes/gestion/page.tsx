import { useParams } from "react-router";

import { REGISTRE, type ClePage } from "~/contenus/registre";
import { EditeurContenu } from "~/gestion/editeur";

export default function PageEditeur() {
  const { cle = "" } = useParams();
  if (!(cle in REGISTRE) || cle === "apparence") return <p className="g-message g-message--erreur">Page inconnue.</p>;
  return <EditeurContenu key={cle} cle={cle as ClePage} />;
}
