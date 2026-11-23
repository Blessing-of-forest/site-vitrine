import { Mediatheque } from "~/gestion/medias";

export default function PageMedias() {
  return (
    <div className="g-pile">
      <div className="g-entete">
        <div className="g-entete__titre">
          <h1>Médiathèque</h1>
          <span className="g-doux">Images et documents réutilisables dans toutes les pages du site.</span>
        </div>
      </div>
      <Mediatheque />
    </div>
  );
}
