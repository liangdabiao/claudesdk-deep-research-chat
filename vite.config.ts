import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      "/ws": { target: "ws://localhost:3011", ws: true },
      "/api": "http://localhost:3011",
      "/research_reports": "http://localhost:3011",
    },
  },
});
