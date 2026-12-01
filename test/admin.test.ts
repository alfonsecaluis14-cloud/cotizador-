import { beforeAll, describe, expect, it } from "vitest";

beforeAll(() => {
  process.env.ADMIN_PASSWORD = "clave-de-prueba-123";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "x";
});

describe("sesión de admin", async () => {
  const { crearToken, tokenValido, passwordCorrecta } = await import("@/lib/server/admin");
  it("contraseña", () => {
    expect(passwordCorrecta("clave-de-prueba-123")).toBe(true);
    expect(passwordCorrecta("otra")).toBe(false);
    expect(passwordCorrecta("")).toBe(false);
  });
  it("token firmado: válido, alterado o con otra contraseña", () => {
    const { token } = crearToken();
    expect(tokenValido(token)).toBe(true);
    const [vence, firma] = token.split(".");
    expect(tokenValido(`${Number(vence) + 999999}.${firma}`)).toBe(false);
    expect(tokenValido("basura")).toBe(false);
    expect(tokenValido(undefined)).toBe(false);
    process.env.ADMIN_PASSWORD = "contraseña-nueva";
    expect(tokenValido(token)).toBe(false);
  });
});
