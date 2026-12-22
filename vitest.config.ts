import { fileURLToPath } from "node:url";
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./", import.meta.url)),
      "server-only": fileURLToPath(new URL("./test/vacio.ts", import.meta.url)),
    },
  },
  // Rinde es otra app, con sus propias pruebas.
  test: { exclude: [...configDefaults.exclude, "rinde/**"] },
});
