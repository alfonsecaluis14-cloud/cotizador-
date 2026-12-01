import { describe, expect, it } from "vitest";
import { linkWhatsApp, normalizarTelefono } from "./whatsapp";

describe("normalizarTelefono", () => {
  it("agrega el 1 a los números dominicanos", () => {
    expect(normalizarTelefono("809-555-1234")).toBe("18095551234");
    expect(normalizarTelefono("(829) 555 1234")).toBe("18295551234");
    expect(normalizarTelefono("849.555.1234")).toBe("18495551234");
  });
  it("no toca números que ya tienen el 1 o son de otro país", () => {
    expect(normalizarTelefono("+1 809 555 1234")).toBe("18095551234");
    expect(normalizarTelefono("305 555 1234")).toBe("3055551234");
    expect(normalizarTelefono("")).toBe("");
  });
  it("arma el link de wa.me", () => {
    expect(linkWhatsApp("8095551234", "Hola mundo")).toBe("https://wa.me/18095551234?text=Hola%20mundo");
  });
});
