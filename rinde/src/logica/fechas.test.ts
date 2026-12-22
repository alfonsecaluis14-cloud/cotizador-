import { describe, expect, it } from "vitest";
import type { Frecuencia } from "../tipos";
import { diasEntre, diasValidos, diaSemana, esFecha, fechaLocal, periodoDe, sumarDias } from "./fechas";

const q1530: Frecuencia = { tipo: "dias", dias: [15, 30] };
const q15fin: Frecuencia = { tipo: "dias", dias: [15, 31] };
const p = (f: Frecuencia, hoy: string) => {
  const x = periodoDe(f, hoy);
  return [x.inicio, x.proximoCobro, x.numero];
};

describe("fecha local", () => {
  it("usa el día del teléfono aunque en UTC ya sea mañana", () => {
    // Las pruebas corren en America/Santo_Domingo (UTC-4).
    const noche = new Date("2026-01-16T02:30:00Z");
    expect(noche.getTimezoneOffset()).toBe(240);
    expect(fechaLocal(noche)).toBe("2026-01-15");
  });
});

describe("15 y 30", () => {
  it.each([
    ["2026-01-15", "2026-01-15", "2026-01-30", 1],
    ["2026-01-29", "2026-01-15", "2026-01-30", 1],
    ["2026-01-31", "2026-01-30", "2026-02-15", 2],
    ["2026-02-20", "2026-02-15", "2026-02-28", 1],
    ["2026-02-28", "2026-02-28", "2026-03-15", 2],
    ["2028-02-28", "2028-02-15", "2028-02-29", 1],
    ["2028-02-29", "2028-02-29", "2028-03-15", 2],
  ])("%s", (hoy, ini, fin, n) => expect(p(q1530, hoy)).toEqual([ini, fin, n]));
});

describe("15 y último día", () => {
  it.each([
    ["2026-01-30", "2026-01-15", "2026-01-31", 1],
    ["2026-04-20", "2026-04-15", "2026-04-30", 1],
    ["2026-02-27", "2026-02-15", "2026-02-28", 1],
    ["2026-12-31", "2026-12-31", "2027-01-15", 2],
    ["2027-01-03", "2026-12-31", "2027-01-15", 2],
  ])("%s", (hoy, ini, fin, n) => expect(p(q15fin, hoy)).toEqual([ini, fin, n]));
});

describe("cada 14 días", () => {
  const f: Frecuencia = { tipo: "catorce", ancla: "2026-12-25" };
  it("cruza el año y alterna", () => {
    expect(p(f, "2027-01-07")).toEqual(["2026-12-25", "2027-01-08", 1]);
    expect(p(f, "2027-01-08")).toEqual(["2027-01-08", "2027-01-22", 2]);
    expect(p(f, "2026-12-24")).toEqual(["2026-12-11", "2026-12-25", 2]);
  });
});

describe("personalizada", () => {
  it("funciona sin importar el orden de los días", () => {
    expect(p({ tipo: "dias", dias: [20, 5] }, "2026-03-04")).toEqual(["2026-02-20", "2026-03-05", 2]);
  });
  it("rechaza días que pueden chocar", () => {
    expect(diasValidos([5, 20])).toBe(true);
    expect(diasValidos([30, 31])).toBe(false);
    expect(diasValidos([31, 1])).toBe(false);
  });
});

it("cada quincena empieza justo donde termina la anterior, durante 5 años", () => {
  const todas: Frecuencia[] = [q1530, q15fin, { tipo: "catorce", ancla: "2026-01-02" }, { tipo: "dias", dias: [10, 25] }, { tipo: "dias", dias: [1, 16] }];
  for (const f of todas) {
    let previo = periodoDe(f, "2026-01-01");
    for (let d = "2026-01-02"; d < "2031-01-01"; d = sumarDias(d, 1)) {
      const x = periodoDe(f, d);
      expect(x.inicio <= d && d < x.proximoCobro).toBe(true);
      if (x.inicio !== previo.inicio) {
        expect(x.inicio).toBe(previo.proximoCobro);
        expect(x.numero).not.toBe(previo.numero);
      }
      const largo = diasEntre(x.inicio, x.proximoCobro);
      expect(largo).toBeGreaterThanOrEqual(12);
      expect(largo).toBeLessThanOrEqual(17);
      previo = x;
    }
  }
});

it("utilidades", () => {
  expect(diasEntre("2026-12-31", "2027-01-01")).toBe(1);
  expect(diaSemana("2026-12-22")).toBe("martes");
  expect(esFecha("2026-02-29")).toBe(false);
  expect(esFecha("2028-02-29")).toBe(true);
});
