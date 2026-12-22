import { describe, expect, it } from "vitest";
import { aCentavos, aCrudo, dinero, limpiar, mostrarCrudo, paisDe, teclear } from "./moneda";
import { racha, TAREAS } from "./reto";

const rd = paisDe("DO"), co = paisDe("CO"), ar = paisDe("AR");

describe("moneda", () => {
  it("formatea según el país", () => {
    expect(dinero(2000000, rd)).toBe("RD$20,000");
    expect(dinero(123450, rd)).toBe("RD$1,234.50");
    expect(dinero(-5000, rd)).toBe("-RD$50");
    expect(dinero(125000000, co)).toBe("$1.250.000");
    expect(dinero(123450, ar)).toBe("$1.234,50");
  });
  it("entiende lo que se escribe", () => {
    expect(aCentavos(limpiar("20,000.5", rd))).toBe(2000050);
    expect(aCentavos(limpiar("1.250.000", co))).toBe(125000000);
    expect(aCentavos(limpiar("1.234,5", ar))).toBe(123450);
    expect(limpiar("007", rd)).toBe("7");
    expect(aCentavos("")).toBe(0);
  });
  it("teclado propio", () => {
    const r = ["1", "2", "3", "4", "decimal", "5", "0", "9"].reduce((c, t) => teclear(c, t, ar), "");
    expect(mostrarCrudo(r, ar)).toBe("1.234,50");
    expect(teclear("12", "decimal", co)).toBe("12");
    expect(teclear("12.", "borrar", rd)).toBe("12");
    expect(aCrudo(123405)).toBe("1234.05");
  });
});

describe("reto", () => {
  it("tiene 15 tareas", () => expect(TAREAS).toHaveLength(15));
  it("cuenta días seguidos, también en cambio de año", () => {
    const hechas = ["2026-12-28", "2026-12-30", "2026-12-31", "2027-01-01"];
    expect(racha({ hechas }, "2027-01-01")).toBe(3);
    expect(racha({ hechas }, "2027-01-02")).toBe(3);
    expect(racha({ hechas }, "2027-01-03")).toBe(0);
    expect(racha({ hechas: [] }, "2027-01-03")).toBe(0);
  });
});
