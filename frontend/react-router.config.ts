import type { Config } from "@react-router/dev/config";

export default {
  // Rendu serveur : les contenus viennent de l'API Django à chaque requête.
  ssr: true,
} satisfies Config;
