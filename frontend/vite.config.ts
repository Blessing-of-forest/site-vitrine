import { reactRouter } from "@react-router/dev/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [reactRouter()],
  server: {
    allowedHosts: ["liftoff-motivator-pogo.ngrok-free.dev"],
  },
  resolve: {
    tsconfigPaths: true,
  },
});
