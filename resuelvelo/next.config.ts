import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Esta app vive en una subcarpeta del repositorio (junto a Obrix):
  // que Next no confunda la carpeta de arriba con la raíz del proyecto.
  outputFileTracingRoot: __dirname,
  turbopack: {
    root: __dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  env: {
    // Cambia en cada publicación de Vercel: así el celular baja la versión nueva.
    NEXT_PUBLIC_VERSION: (process.env.VERCEL_GIT_COMMIT_SHA || "local").slice(0, 12),
  },
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
};

export default nextConfig;
