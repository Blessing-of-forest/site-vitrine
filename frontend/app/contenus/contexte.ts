// Contexte de l'apparence résolue, partagé par le gabarit (sans autre dépendance, pour éviter un import circulaire).

import { createContext } from "react";

import type { PageResolue } from "./resoudre";

export const SiteContexte = createContext<PageResolue | null>(null);
