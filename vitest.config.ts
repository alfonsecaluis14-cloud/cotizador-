import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // resuelvelo/ es otra app con sus propias pruebas
    exclude: ["**/node_modules/**", "resuelvelo/**"],
  },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./", import.meta.url)),
      "server-only": fileURLToPath(new URL("./test/vacio.ts", import.meta.url)),
    },
  },
});
