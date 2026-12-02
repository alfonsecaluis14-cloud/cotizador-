import { describe, expect, it } from "vitest";
import { formatearPesos, primerNombre } from "./formato";

describe("formatearPesos", () => {
  it("muestra pesos dominicanos", () => {
    expect(formatearPesos(2000)).toBe("RD$2,000");
    expect(formatearPesos("1500.00")).toBe("RD$1,500");
    expect(formatearPesos(1234.5)).toBe("RD$1,234.50");
    expect(formatearPesos(null)).toBe("RD$0");
  });
});

describe("primerNombre", () => {
  it("toma el primer nombre", () => {
    expect(primerNombre("  María   Pérez ")).toBe("María");
    expect(primerNombre(null)).toBe("");
  });
});
