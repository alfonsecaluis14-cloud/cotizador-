import { describe, expect, it } from "vitest";
import type { Config, Gasto, Quincena } from "../tipos";
import { animo, calcular, totales } from "./calculo";
import { abrirQuincena, sincronizar } from "./quincena";

const $ = (n: number) => Math.round(n * 100);
const gasto = (fecha: string, n: number, id = fecha + n): Gasto => ({ id, fecha, monto: $(n), categoria: "comida" });

const config: Config = {
  pais: "DO",
  frecuencia: { tipo: "dias", dias: [15, 31] },
  ingreso: $(20000),
  ahorro: $(1000),
  pagos: [
    { id: "renta", tipo: "fijo", nombre: "Alquiler", monto: $(9000), cuando: 1 },
    { id: "luz", tipo: "fijo", nombre: "Luz", monto: $(1500), cuando: 2 },
    { id: "prestamo", tipo: "deuda", nombre: "Préstamo", monto: $(2000), cuando: "ambas" },
  ],
};
const abrir = (cambios: Partial<Quincena> = {}) => ({ ...abrirQuincena(config, "2026-01-15", config.ingreso), ...cambios });

describe("caso de prueba obligatorio", () => {
  it("disponible 8,000 en 16 días da 500 por día", () => {
    const c = calcular(abrir(), "2026-01-15", 100);
    expect(c).toMatchObject({ disponible: $(8000), dias: 16, limiteHoy: $(500), teQuedaHoy: $(500), falta: 0 });
  });
  it("si el primer día gasta 800, el segundo día el límite es 480", () => {
    const q = abrir({ gastos: [gasto("2026-01-15", 800)] });
    const primero = calcular(q, "2026-01-15", 100);
    expect(primero).toMatchObject({ limiteHoy: $(500), teQuedaHoy: 0, pasado: $(300), limiteManana: $(480) });
    expect(animo(primero)).toBe("pasado");
    expect(calcular(q, "2026-01-16", 100)).toMatchObject({ dias: 15, limiteHoy: $(480), teQuedaHoy: $(480) });
  });
});

describe("reglas del cálculo", () => {
  it("lo gastado hoy no baja el límite de hoy, solo lo que queda", () => {
    const c = calcular(abrir({ gastos: [gasto("2026-01-15", 120)] }), "2026-01-15", 100);
    expect(c).toMatchObject({ limiteHoy: $(500), teQuedaHoy: $(380) });
  });
  it("marcar un pago como pagado no lo descuenta otra vez", () => {
    const q = abrir();
    const pagada = { ...q, pagos: q.pagos.map((p) => ({ ...p, pagado: true })) };
    expect(calcular(pagada, "2026-01-15")).toEqual(calcular(q, "2026-01-15"));
  });
  it("los extras suman", () => {
    const q = abrir({ extras: [{ id: "e", monto: $(1600), fecha: "2026-01-15" }] });
    expect(calcular(q, "2026-01-15", 100).limiteHoy).toBe($(600));
  });
  it("con disponible negativo dice cuánto falta y nunca da límites negativos", () => {
    const c = calcular(abrir({ ingreso: $(10000) }), "2026-01-15", 100);
    expect(c).toMatchObject({ disponible: $(-2000), falta: $(2000), limiteHoy: 0, teQuedaHoy: 0, limiteManana: 0 });
    expect(animo(c)).toBe("falta");
  });
  it("si hoy se gasta todo, mañana el límite es 0 y no negativo", () => {
    const c = calcular(abrir({ gastos: [gasto("2026-01-15", 9000)] }), "2026-01-15", 100);
    expect(c).toMatchObject({ limiteManana: 0, libre: $(-1000), teQuedaHoy: 0 });
  });
  it("el último día reparte todo y no hay límite para mañana", () => {
    const c = calcular(abrir(), "2026-01-30", 100);
    expect(c).toMatchObject({ dias: 1, limiteHoy: $(8000), limiteManana: null, terminada: false });
  });
  it("el día del próximo cobro la quincena ya terminó", () => {
    expect(calcular(abrir(), "2026-01-31").terminada).toBe(true);
    expect(calcular(abrir(), "2026-03-02")).toMatchObject({ terminada: true, limiteHoy: 0 });
  });
  it("redondea el límite hacia abajo", () => {
    const q = abrir({ ingreso: $(12100) });
    expect(calcular(q, "2026-01-15", 100).limiteHoy).toBe($(6));
    expect(calcular(q, "2026-01-15", 1).limiteHoy).toBe($(6.25));
  });
  it("avisa al llegar al 80 %", () => {
    expect(animo(calcular(abrir({ gastos: [gasto("2026-01-15", 399)] }), "2026-01-15", 100))).toBe("bien");
    expect(animo(calcular(abrir({ gastos: [gasto("2026-01-15", 400)] }), "2026-01-15", 100))).toBe("cerca");
    expect(animo(calcular(abrir({ gastos: [gasto("2026-01-15", 500)] }), "2026-01-15", 100))).toBe("cerca");
  });
});

describe("abrir a mitad de quincena", () => {
  it("parte del dinero que queda y resta solo lo pendiente", () => {
    const q = abrirQuincena(config, "2026-01-21", config.ingreso, {
      dineroQueQueda: $(7000), yaPagados: ["renta"], ahorroYaApartado: true,
    });
    expect(calcular(q, "2026-01-21", 100)).toMatchObject({ disponible: $(5000), dias: 10, limiteHoy: $(500) });
  });
});

describe("cambios en Ajustes", () => {
  it("actualiza lo pendiente, respeta lo pagado y agrega lo nuevo", () => {
    const q = abrir();
    q.pagos = q.pagos.map((p) => ({ ...p, pagado: p.id === "renta" }));
    const ahora: Config = {
      ...config,
      ahorro: 0,
      pagos: [
        { ...config.pagos[2], monto: $(2500) },
        { id: "agua", tipo: "fijo", nombre: "Agua", monto: $(300), cuando: 1 },
      ],
    };
    const r = sincronizar(q, config, ahora);
    expect(r.pagos.map((p) => [p.id, p.monto, p.pagado])).toEqual([
      ["prestamo", $(2500), false], ["agua", $(300), false], ["renta", $(9000), true],
    ]);
    expect(r.ahorro).toBe(0);
  });
  it("no revive pagos hechos antes de empezar a mitad", () => {
    const q = abrirQuincena(config, "2026-01-21", config.ingreso, { dineroQueQueda: $(7000), yaPagados: ["renta"], ahorroYaApartado: true });
    const r = sincronizar(q, config, { ...config, ingreso: $(25000) });
    expect(r.pagos.map((p) => p.id)).toEqual(["prestamo"]);
    expect(r).toMatchObject({ ingreso: $(7000), ahorro: 0 });
  });
});

it("los totales del resumen cuadran", () => {
  const q = abrir({ gastos: [gasto("2026-01-15", 800), { ...gasto("2026-01-16", 900), categoria: "gustos" }] });
  const t = totales(q);
  expect(t).toMatchObject({ fijos: $(9000), deudas: $(2000), gastos: $(1700), resultado: $(6300) });
  expect(t.porCategoria.map((c) => c.categoria)).toEqual(["gustos", "comida"]);
});
