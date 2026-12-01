import { describe, expect, it } from "vitest";
import { aNumero, calcularPartida, calcularTotales, formatoDinero, numeroCotizacion, textoMedida } from "./calculos";
import { M2_POR_PLANCHA, borradorVacio } from "./defaults";
import type { Extras, Partida, TipoTrabajo } from "./tipos";

const techo: TipoTrabajo = { id: "t", nombre: "Techo", unidad: "m2", manoObra: 350, materiales: 450, planchasPorUnidad: 1 / M2_POR_PLANCHA, desperdicioPct: 10 };
const division: TipoTrabajo = { id: "d", nombre: "División", unidad: "m2", manoObra: 550, materiales: 750, planchasPorUnidad: 2 / M2_POR_PLANCHA, desperdicioPct: 10 };
const cornisa: TipoTrabajo = { id: "c", nombre: "Cornisa", unidad: "ml", manoObra: 200, materiales: 150, planchasPorUnidad: null, desperdicioPct: 0 };

function partida(tipo: TipoTrabajo, datos: Partial<Partida>): Partida {
  return { id: "p", tipo, descripcion: "", modo: "medidas", m2: "", largo: "", ancho: "", metros: "", ...datos };
}
const sinExtras: Extras = borradorVacio().extras;
const cfg = { itbisActivo: false, itbisPct: 18, anticipoPct: 50 };

describe("aNumero", () => {
  it("aguanta vacíos, letras y negativos", () => {
    expect(aNumero("")).toBe(0);
    expect(aNumero("abc")).toBe(0);
    expect(aNumero("-5")).toBe(0);
    expect(aNumero(undefined)).toBe(0);
    expect(aNumero(NaN)).toBe(0);
  });
  it("entiende coma decimal y coma de miles", () => {
    expect(aNumero("4,5")).toBe(4.5);
    expect(aNumero("1,200")).toBe(1200);
    expect(aNumero("12,500.50")).toBe(12500.5);
    expect(aNumero(" 3.8 ")).toBe(3.8);
    expect(aNumero("RD$500")).toBe(500);
  });
});

describe("calcularPartida", () => {
  it("techo de 4.5 × 3.8 m", () => {
    const r = calcularPartida(partida(techo, { largo: "4.5", ancho: "3.8" }));
    expect(r.cantidad).toBeCloseTo(17.1);
    expect(r.planchas).toBe(7); // 17.1 / 2.97 × 1.10 = 6.33 → 7
    expect(r.materiales).toBeCloseTo(17.1 * 450 * 1.1);
    expect(r.manoObra).toBeCloseTo(17.1 * 350);
  });
  it("división dos caras de 3 × 2.6 m usa el doble de planchas", () => {
    const r = calcularPartida(partida(division, { largo: "3", ancho: "2.6" }));
    expect(r.cantidad).toBeCloseTo(7.8);
    expect(r.planchas).toBe(6); // 7.8 × 2 / 2.97 × 1.10 = 5.78 → 6
  });
  it("medida directa en m²", () => {
    expect(calcularPartida(partida(techo, { modo: "directo", m2: "20" })).cantidad).toBe(20);
  });
  it("metro lineal no lleva planchas", () => {
    const r = calcularPartida(partida(cornisa, { metros: "12" }));
    expect(r.planchas).toBeNull();
    expect(r.subtotal).toBe(12 * 350);
  });
  it("campos vacíos dan cero sin romperse", () => {
    const r = calcularPartida(partida(techo, {}));
    expect(r).toEqual({ cantidad: 0, planchas: 0, materiales: 0, manoObra: 0, subtotal: 0 });
  });
});

describe("calcularTotales", () => {
  const ps = [partida(cornisa, { metros: "10" })]; // 3,500
  it("cero partidas", () => {
    const t = calcularTotales([], sinExtras, cfg);
    expect(t.total).toBe(0);
    expect(t.anticipo).toBe(0);
  });
  it("suma transporte y otros, ITBIS y anticipo", () => {
    const extras: Extras = { ...sinExtras, transporte: "500", otros: [{ id: "o", descripcion: "Andamio", monto: "1000" }] };
    const t = calcularTotales(ps, extras, { ...cfg, itbisActivo: true });
    expect(t.subtotal).toBe(5000);
    expect(t.itbis).toBe(900);
    expect(t.total).toBe(5900);
    expect(t.anticipo).toBe(2950);
    expect(t.balance).toBe(2950);
  });
  it("descuento por %", () => {
    const t = calcularTotales(ps, { ...sinExtras, descuentoTipo: "pct", descuentoValor: "10" }, cfg);
    expect(t.descuento).toBe(350);
    expect(t.total).toBe(3150);
  });
  it("descuento mayor que el total se limita y no da negativo", () => {
    const t = calcularTotales(ps, { ...sinExtras, descuentoValor: "99999" }, { ...cfg, itbisActivo: true });
    expect(t.descuento).toBe(3500);
    expect(t.total).toBe(0);
    const p = calcularTotales(ps, { ...sinExtras, descuentoTipo: "pct", descuentoValor: "150" }, cfg);
    expect(p.total).toBe(0);
  });
  it("redondea al final", () => {
    const t = calcularTotales([partida(techo, { modo: "directo", m2: "1.333" })], sinExtras, { ...cfg, itbisActivo: true });
    expect(Number.isInteger(Math.round(t.total * 100))).toBe(true);
  });
});

describe("formatos", () => {
  it("dinero", () => {
    expect(formatoDinero(12500, "RD$")).toBe("RD$ 12,500.00");
    expect(formatoDinero(0.005, "US$")).toBe("US$ 0.01");
  });
  it("número de cotización", () => {
    expect(numeroCotizacion(1)).toBe("COT-0001");
    expect(numeroCotizacion(123)).toBe("COT-0123");
  });
  it("texto de medida", () => {
    expect(textoMedida(partida(techo, { largo: "4.5", ancho: "3.8" }))).toBe("4.5 × 3.8 m = 17.1 m²");
  });
});
