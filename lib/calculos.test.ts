import { describe, expect, it } from "vitest";
import {
  aNumero,
  calcularCobro,
  calcularPartida,
  calcularTotales,
  formatoDinero,
  materialDe,
  normalizarTipo,
  estadoCotizacion,
  estadoFactura,
  limpiarPrefijo,
  numeroCotizacion,
  numeroDocumento,
  siguienteNumero,
  textoMedida,
  textoPiezas,
} from "./calculos";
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
    expect(r.piezas).toBe(7); // 17.1 / 2.97 × 1.10 = 6.33 → 7
    expect(r.nombreMaterial).toBe("planchas");
    expect(r.materiales).toBeCloseTo(17.1 * 450 * 1.1);
    expect(r.manoObra).toBeCloseTo(17.1 * 350);
  });
  it("división dos caras de 3 × 2.6 m usa el doble de planchas", () => {
    const r = calcularPartida(partida(division, { largo: "3", ancho: "2.6" }));
    expect(r.cantidad).toBeCloseTo(7.8);
    expect(r.piezas).toBe(6); // 7.8 × 2 / 2.97 × 1.10 = 5.78 → 6
  });
  it("medida directa en m²", () => {
    expect(calcularPartida(partida(techo, { modo: "directo", m2: "20" })).cantidad).toBe(20);
  });
  it("metro lineal no lleva planchas", () => {
    const r = calcularPartida(partida(cornisa, { metros: "12" }));
    expect(r.piezas).toBeNull();
    expect(r.subtotal).toBe(12 * 350);
  });
  it("campos vacíos dan cero sin romperse", () => {
    const r = calcularPartida(partida(techo, {}));
    expect(r).toMatchObject({ cantidad: 0, piezas: 0, nombreMaterial: "planchas", materiales: 0, manoObra: 0, subtotal: 0, trabajo: 0 });
  });
});

describe("otros oficios", () => {
  const pintura: TipoTrabajo = { id: "p", nombre: "Pintura", unidad: "m2", manoObra: 80, materiales: 70, material: { nombre: "galones", cubre: 30, capas: 2 }, desperdicioPct: 5 };
  const ceramica: TipoTrabajo = { id: "c", nombre: "Cerámica", unidad: "m2", manoObra: 350, materiales: 600, material: { nombre: "cajas", cubre: 1.44, capas: 1 }, desperdicioPct: 10 };
  const punto: TipoTrabajo = { id: "e", nombre: "Punto eléctrico", unidad: "und", manoObra: 1500, materiales: 1200, material: null, desperdicioPct: 0 };

  it("pintura: galones según rendimiento y manos", () => {
    const r = calcularPartida(partida(pintura, { largo: "5", ancho: "3" })); // 15 m² × 2 manos × 1.05 / 30 = 1.05 → 2
    expect(r.piezas).toBe(2);
    expect(textoPiezas(r)).toBe("~2 galones");
  });
  it("cerámica: cajas", () => {
    const r = calcularPartida(partida(ceramica, { modo: "directo", m2: "20" })); // 20 × 1.10 / 1.44 = 15.28 → 16
    expect(r.piezas).toBe(16);
  });
  it("trabajo por unidad", () => {
    const p = partida(punto, { unidades: "6" });
    const r = calcularPartida(p);
    expect(r.cantidad).toBe(6);
    expect(r.subtotal).toBe(6 * 2700);
    expect(r.piezas).toBeNull();
    expect(textoMedida(p)).toBe("6 unidades");
  });
  it("convierte los precios guardados con el formato viejo, sin cambiar el precio", () => {
    const n = normalizarTipo(techo);
    expect(n.precio).toBe(845); // 350 + 450 × 1.10
    expect(n.desglose).toEqual({ manoObra: 350, materiales: 495 });
    expect(n).not.toHaveProperty("manoObra");
    expect(calcularPartida(partida(n, { largo: "4.5", ancho: "3.8" })).subtotal).toBeCloseTo(calcularPartida(partida(techo, { largo: "4.5", ancho: "3.8" })).subtotal);
    expect(normalizarTipo(techo).material).toEqual({ nombre: "planchas", cubre: 2.97, capas: 1 });
    expect(normalizarTipo(division).material).toEqual({ nombre: "planchas", cubre: 2.97, capas: 2 });
    expect(normalizarTipo(cornisa).material).toBeNull();
    expect(normalizarTipo(techo)).not.toHaveProperty("planchasPorUnidad");
    expect(materialDe({ planchasPorUnidad: 0.5 })).toEqual({ nombre: "planchas", cubre: 2, capas: 1 });
  });
});

describe("cobros de facturas", () => {
  it("pagado y pendiente", () => {
    expect(calcularCobro(1000, [{ monto: 400 }])).toEqual({ total: 1000, pagado: 400, pendiente: 600, pagada: false });
    expect(calcularCobro(1000, [{ monto: 400 }, { monto: 600 }]).pagada).toBe(true);
    expect(calcularCobro(1000, [{ monto: 1500 }]).pendiente).toBe(0);
    expect(calcularCobro(1000).pendiente).toBe(1000);
  });
  it("números de documento", () => {
    expect(numeroDocumento("FAC", 3)).toBe("FAC-0003");
    expect(numeroDocumento("REC", 12)).toBe("REC-0012");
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

describe("servicios v2: precio todo incluido, adicionales y ajustes", () => {
  const techoV2: TipoTrabajo = {
    id: "t2", nombre: "Techo de Sheetrock", unidad: "m2", precio: 850, desglose: null, desperdicioPct: 10,
    adicionales: [
      { id: "pin", nombre: "Pintura", unidad: "m2", precio: 150 },
      { id: "led", nombre: "Luces LED empotradas", unidad: "und", precio: 1200 },
      { id: "cor", nombre: "Cornisa", unidad: "ml", precio: 350 },
    ],
  };
  const base = (datos: Partial<Partida>) => partida(techoV2, { largo: "4", ancho: "5", ...datos }); // 20 m²

  it("precio por paquete, sin desglose", () => {
    const r = calcularPartida(base({}));
    expect(r.trabajo).toBe(17000);
    expect(r.desglosable).toBe(false);
    expect(r.subtotal).toBe(17000);
  });
  it("adicional por m² usa los m² de la partida", () => {
    const r = calcularPartida(base({ adicionales: [{ id: "pin", nombre: "Pintura", unidad: "m2", precio: 150, usarMedida: true, cantidad: "" }] }));
    expect(r.adicionales[0]).toMatchObject({ cantidad: 20, subtotal: 3000 });
    expect(r.subtotal).toBe(20000);
  });
  it("adicional por unidad pide la cantidad", () => {
    const r = calcularPartida(base({ adicionales: [{ id: "led", nombre: "Luces LED", unidad: "und", precio: 1200, usarMedida: false, cantidad: "6" }] }));
    expect(r.adicionales[0].subtotal).toBe(7200);
    expect(r.subtotal).toBe(24200);
  });
  it("adicional por metro lineal en partida de m² pide los metros", () => {
    const r = calcularPartida(base({ adicionales: [{ id: "cor", nombre: "Cornisa", unidad: "ml", precio: 350, usarMedida: true, cantidad: "18" }] }));
    expect(r.adicionales[0].cantidad).toBe(18); // no puede usar m² como metros
    expect(r.adicionales[0].subtotal).toBe(6300);
  });
  it("precio ajustado a mano solo en esta partida", () => {
    const r = calcularPartida(base({ precioUnitario: "800" }));
    expect(r.ajustado).toBe(true);
    expect(r.trabajo).toBe(16000);
    expect(techoV2.precio).toBe(850);
    expect(calcularPartida(base({ precioUnitario: "" })).ajustado).toBe(false);
  });
  it("desglose opcional se reparte también con precio ajustado", () => {
    const conDesglose: TipoTrabajo = { ...techoV2, desglose: { manoObra: 350, materiales: 500 } };
    const r = calcularPartida(partida(conDesglose, { modo: "directo", m2: "10", precioUnitario: "1700" }));
    expect(r.trabajo).toBe(17000);
    expect(r.materiales).toBe(10000); // 500/850 de 17,000
    expect(r.manoObra).toBe(7000);
  });
  it("por día y precio global", () => {
    const dia: TipoTrabajo = { id: "d", nombre: "Ayudante", unidad: "dia", precio: 2000, desperdicioPct: 0 };
    const glob: TipoTrabajo = { id: "g", nombre: "Revisión eléctrica", unidad: "global", precio: 3500, desperdicioPct: 0 };
    expect(calcularPartida(partida(dia, { unidades: "3" })).subtotal).toBe(6000);
    expect(textoMedida(partida(dia, { unidades: "3" }))).toBe("3 días");
    expect(calcularPartida(partida(glob, {})).subtotal).toBe(3500); // global sin cantidad = 1
    expect(textoMedida(partida(glob, {}))).toBe("Global");
  });
  it("partida libre con precio a mano", () => {
    const libre: Partida = { ...partida({ id: "libre", nombre: "Mover escombros", unidad: "global", desperdicioPct: 0 }, {}), libre: true, precioUnitario: "2500" };
    expect(calcularPartida(libre).subtotal).toBe(2500);
  });
  it("totales con adicionales, descuento, ITBIS y anticipo", () => {
    const p = base({ adicionales: [{ id: "pin", nombre: "Pintura", unidad: "m2", precio: 150, usarMedida: true, cantidad: "" }] }); // 20,000
    const t = calcularTotales([p], { ...sinExtras, descuentoTipo: "pct", descuentoValor: "10" }, { itbisActivo: true, itbisPct: 18, anticipoPct: 50 });
    expect(t.descuento).toBe(2000);
    expect(t.itbis).toBe(3240);
    expect(t.total).toBe(21240);
    expect(t.anticipo).toBe(10620);
    expect(calcularCobro(t.total, [{ monto: 10620 }, { monto: 5000 }])).toEqual({ total: 21240, pagado: 15620, pendiente: 5620, pagada: false });
  });
});

describe("numeración y estados", () => {
  it("nunca repite y respeta el número inicial", () => {
    expect(siguienteNumero(0, 1)).toBe(1);
    expect(siguienteNumero(12, 1)).toBe(13);
    expect(siguienteNumero(3, 150)).toBe(150); // venía numerando a mano
    expect(siguienteNumero(200, 150)).toBe(201); // bajar el inicio no reusa números
    expect(numeroDocumento(limpiarPrefijo("cot ", "COT"), 7)).toBe("COT-0007");
    expect(limpiarPrefijo("", "FAC")).toBe("FAC");
    expect(limpiarPrefijo("fact-a", "FAC")).toBe("FACTA");
  });
  const cfg2 = { moneda: "RD$" as const, itbisActivo: false, itbisPct: 18, anticipoPct: 50, validezDias: 15, condiciones: "" };
  it("cotización vencida y anulada", () => {
    const c = { estado: "Enviada" as const, fecha: "2026-11-01T12:00:00Z", config: cfg2 };
    expect(estadoCotizacion(c, new Date("2026-11-10T12:00:00Z"))).toBe("Enviada");
    expect(estadoCotizacion(c, new Date("2026-11-20T12:00:00Z"))).toBe("Vencida");
    expect(estadoCotizacion({ ...c, estado: "Aprobada" }, new Date("2026-12-20T12:00:00Z"))).toBe("Aprobada");
    expect(estadoCotizacion({ ...c, anulada: "2026-11-02" })).toBe("Anulada");
  });
  it("estados de la factura", () => {
    const f = { emitida: true, pagos: [] as { monto: number }[], partidas: [partida(cornisa, { metros: "10" })], extras: sinExtras, config: cfg2 }; // 3,500
    expect(estadoFactura({ ...f, emitida: false } as never)).toBe("Borrador");
    expect(estadoFactura(f as never)).toBe("Pendiente");
    expect(estadoFactura({ ...f, pagos: [{ monto: 1000 }] } as never)).toBe("Abonada");
    expect(estadoFactura({ ...f, pagos: [{ monto: 3500 }] } as never)).toBe("Pagada");
    expect(estadoFactura({ ...f, anulada: "x" } as never)).toBe("Anulada");
  });
});
