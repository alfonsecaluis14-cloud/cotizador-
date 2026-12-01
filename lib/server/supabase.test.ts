import { afterEach, describe, expect, it, vi } from "vitest";
import { explicarError, limpiarUrl } from "./supabase";

describe("diagnóstico de Supabase", () => {
  afterEach(() => vi.unstubAllEnvs());
  it("limpia la URL pegada con errores", () => {
    expect(limpiarUrl(" https://abc.supabase.co/rest/v1/ ")).toBe("https://abc.supabase.co");
    expect(limpiarUrl("https://abc.supabase.co/")).toBe("https://abc.supabase.co");
  });
  it("explica cada error", () => {
    expect(explicarError({ code: "PGRST205", message: "Could not find the table 'public.intentos_fallidos' in the schema cache" })).toMatch(/schema.sql/);
    expect(explicarError({ message: "Invalid API key" })).toMatch(/Secret key/);
    expect(explicarError(new TypeError("fetch failed"))).toMatch(/SUPABASE_URL/);
  });
  it("detecta URL y clave mal puestas", async () => {
    vi.resetModules();
    vi.stubEnv("SUPABASE_URL", "https://supabase.com/dashboard/project/abc");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "sb_secret_x");
    const m1 = await import("./supabase");
    expect(() => m1.supabaseAdmin()).toThrow(/https:\/\/xxxx.supabase.co/);
    vi.resetModules();
    vi.stubEnv("SUPABASE_URL", "https://abc.supabase.co");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "sb_publishable_x");
    const m2 = await import("./supabase");
    expect(() => m2.supabaseAdmin()).toThrow(/publishable/);
  });
});
