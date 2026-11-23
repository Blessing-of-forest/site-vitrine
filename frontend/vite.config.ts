import { reactRouter } from "@react-router/dev/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [reactRouter()],
  server: {
    allowedHosts: ["liftoff-motivator-pogo.ngrok-free.dev"],
    // L'API et les médias sous la même adresse que le site (comme Nginx en production) : l'interface
    // de gestion appelle /api/gestion/ avec le cookie de session du site.
    proxy: {
      "/api": { target: process.env.API_URL ?? "http://localhost:8000" },
      "/media": { target: process.env.API_URL ?? "http://localhost:8000" },
    },
  },
  resolve: {
    tsconfigPaths: true,
  },
});
