import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Configuration de Vite pour l'application React livresgourmands.net
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
  },
});
