import type { Route } from "./+types/rites";
import { Paragraphes, useContenu } from "~/contenus/rendu";
import type { DocContenu, Element } from "~/contenus/types";
import { chargerContenu } from "~/lib/api.server";
import type { Lang } from "~/lib/types";

export const meta: Route.MetaFunction = () => [
  { title: "Rites et connaissances associés · Blessings of the Forest" },
  { name: "description", content: "Les branches et rites associés à l'iboga au Gabon." },
];

export async function loader({ request, params }: Route.LoaderArgs) {
  return { contenu: await chargerContenu(request, params.lang as Lang, "rites") };
}

export default function Rites({ loaderData: d }: Route.ComponentProps) {
  const c = useContenu("rites", d.contenu as DocContenu);
  const { entete, liste } = c.s;
  const rites = (liste.rites ?? []) as (Element & { nom: string })[];
  return (
    <>
      <section className="sec sec--vert" style={{ paddingBlock: "clamp(56px,8vw,112px)" }}>
        <div className="wrap pile" style={{ gap: 20 }}>
          <p className="kicker">{entete.kicker}</p>
          <h1 className="h1" style={{ fontSize: "clamp(42px,6vw,88px)", maxWidth: "16ch" }}>
            {entete.titre}
          </h1>
          <div className="lead pile" style={{ color: "var(--clair-2)", gap: 10 }}>
            <Paragraphes texte={entete.texte} />
          </div>
        </div>
      </section>
      {c.visible("liste") && (
        <section className="sec--court sec--papier">
          <div className="wrap pile" style={{ gap: 24 }}>
            <ul className="rites-associes">
              {rites.map((r) => {
                const [principal, ...variantes] = r.nom.split("/").map((x) => x.trim());
                return (
                  <li key={r._id}>
                    <span className="serif rites-associes__nom">{principal}</span>
                    {variantes.length > 0 && <span className="rites-associes__variantes">{variantes.join(" · ")}</span>}
                  </li>
                );
              })}
            </ul>
            {liste.note && <p className="source">{liste.note}</p>}
          </div>
        </section>
      )}
    </>
  );
}
