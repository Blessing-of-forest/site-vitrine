import type { Route } from "./+types/faq";
import { Paragraphes, TexteMd, useContenu } from "~/contenus/rendu";
import type { DocContenu, Element } from "~/contenus/types";
import { chargerContenu } from "~/lib/api.server";
import type { Lang } from "~/lib/types";

export const meta: Route.MetaFunction = () => [
  { title: "Questions fréquentes · Blessings of the Forest" },
  { name: "description", content: "BOTF ne vend pas d'iboga et ne fournit aucune information sur la consommation, le dosage ou l'achat." },
];

export async function loader({ request, params }: Route.LoaderArgs) {
  return { contenu: await chargerContenu(request, params.lang as Lang, "faq") };
}

export default function Faq({ loaderData: d }: Route.ComponentProps) {
  const c = useContenu("faq", d.contenu as DocContenu);
  const { entete, questions } = c.s;
  return (
    <section className="sec--papier" style={{ padding: "clamp(48px,7vw,104px) var(--gouttiere)" }}>
      <div className="pile" style={{ maxWidth: 860, margin: "0 auto", gap: 28 }}>
        <h1 className="h1 h1--page">{entete.titre}</h1>
        <div className="message-ok" style={{ padding: "clamp(22px,3vw,36px)", gap: 12 }}>
          <span className="mono" style={{ fontSize: 12, letterSpacing: ".14em", color: "var(--orange)", textTransform: "uppercase" }}>
            {entete.kicker}
          </span>
          <h2 className="serif" style={{ fontSize: "clamp(30px,3vw,42px)", fontWeight: 400, lineHeight: 1.1 }}>
            {entete.encart_titre}
          </h2>
          <Paragraphes texte={entete.encart_texte} style={{ fontSize: 17, lineHeight: 1.6, color: "var(--clair-2)" }} />
        </div>
        {c.visible("questions") && (
          <div className="pile" style={{ borderTop: "1px solid var(--encre)" }}>
            {(questions.questions as (Element & { question: string; reponse: string })[]).map((q) => (
              <details key={q._id} className="question">
                <summary>{q.question}</summary>
                <TexteMd texte={q.reponse} simple />
              </details>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
