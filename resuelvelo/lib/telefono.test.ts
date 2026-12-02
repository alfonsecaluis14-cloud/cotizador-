import { describe, expect, it } from "vitest";
import { formatearMientrasEscribe, formatearTelefono, normalizarTelefonoRD } from "./telefono";

describe("normalizarTelefonoRD", () => {
  it.each([
    ["809-555-1234", "+18095551234"],
    ["(829) 555 1234", "+18295551234"],
    ["849.555.1234", "+18495551234"],
    ["18095551234", "+18095551234"],
    ["+1 809 555 1234", "+18095551234"],
  ])("%s → %s", (entrada, esperado) => {
    expect(normalizarTelefonoRD(entrada)).toBe(esperado);
  });

  it.each(["", "555-1234", "305 555 1234", "809555123", "8095551234567", "28095551234"])("rechaza %j", (entrada) => {
    expect(normalizarTelefonoRD(entrada)).toBeNull();
  });
});

describe("formatearTelefono", () => {
  it("muestra el número como se lee en RD", () => {
    expect(formatearTelefono("+18095551234")).toBe("(809) 555-1234");
    expect(formatearTelefono("8295551234")).toBe("(829) 555-1234");
  });
  it("deja igual lo que no reconoce", () => {
    expect(formatearTelefono("+34600111222")).toBe("+34600111222");
    expect(formatearTelefono(null)).toBe("");
  });
});

describe("formatearMientrasEscribe", () => {
  it("separa en grupos de 3-3-4 y corta en 10 dígitos", () => {
    expect(formatearMientrasEscribe("809")).toBe("809");
    expect(formatearMientrasEscribe("8095")).toBe("809 5");
    expect(formatearMientrasEscribe("8095551234")).toBe("809 555 1234");
    expect(formatearMientrasEscribe("809555123499")).toBe("809 555 1234");
    expect(formatearMientrasEscribe("+1 (809) 555-1234")).toBe("809 555 1234");
  });
});
