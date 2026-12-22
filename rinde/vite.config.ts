import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",
      // Registro simple: la versión nueva entra al volver a abrir, sin recargar a mitad de un gasto.
      injectRegister: "script-defer",
      includeAssets: ["apple-touch-icon.png", "icono.svg"],
      workbox: { globPatterns: ["**/*.{js,css,html,svg,png,woff2}"], globIgnores: ["**/*vietnamese*"] },
      manifest: {
        id: "/",
        name: "Rinde",
        short_name: "Rinde",
        description: "Mira cuánto puedes gastar hoy y llega tranquilo a tu próximo cobro.",
        lang: "es",
        start_url: "/",
        scope: "/",
        display: "standalone",
        orientation: "portrait",
        background_color: "#FBF7EC",
        theme_color: "#FBF7EC",
        icons: [
          { src: "icono-192.png", sizes: "192x192", type: "image/png" },
          { src: "icono-512.png", sizes: "512x512", type: "image/png" },
          { src: "icono-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
    }),
  ],
  test: { env: { TZ: "America/Santo_Domingo" }, include: ["src/**/*.test.ts"] },
});
