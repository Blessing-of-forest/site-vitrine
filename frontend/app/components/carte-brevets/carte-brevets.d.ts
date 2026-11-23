export type DonneesCarte = {
  rows: [string, string | number, string, number | null, string, string[], string, number, string | null][];
  meta: { geo: Record<string, { id: string; name: string }>; other: Record<string, string>; asof: string };
};

export function mountCarteBrevets(
  root: HTMLElement,
  options: { data: DonneesCarte; contact?: string; filtreTitulaire?: boolean; apercuInterne?: boolean },
): () => void;
