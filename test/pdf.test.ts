import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { tiposPorDefecto, NEGOCIO_VACIO, borradorVacio } from "@/lib/defaults";
import { generarPdf, type QueGenerar } from "@/lib/pdf";
import type { Cotizacion, Factura, Negocio, Partida } from "@/lib/tipos";

const png = "data:image/png;base64," + readFileSync("public/icons/icon-192.png").toString("base64");
const tipos = tiposPorDefecto();
const salida = process.env.PDF_SALIDA; // carpeta opcional para revisar los PDF a ojo

function cotizacion(n: number): Cotizacion {
  const partidas: Partida[] = Array.from({ length: n }, (_, i) => ({
    id: String(i), tipo: tipos[i % tipos.length], descripcion: `Área ${i + 1} con una descripción larguita del segundo nivel`,
    modo: "medidas", m2: "", largo: String(2 + i), ancho: "2.75", metros: String(5 + i),
  }));
  return {
    ...borradorVacio(), id: "x", numero: "COT-0007", fecha: "2026-12-01T12:00:00Z", estado: "Enviada", total: 0, partidas,
    cliente: { nombre: "María Altagracia Fernández", telefono: "809-555-1234", direccion: "Los Prados, Santo Domingo", nota: "" },
    config: { moneda: "US$", itbisActivo: false, itbisPct: 18, anticipoPct: 50, validezDias: 15, condiciones: "• Anticipo antes de empezar.\n• Balance al terminar." },
  };
}

const casos: [string, Partial<Negocio>][] = [
  ["sin-logo", { logo: null, logoAncho: 0, logoAlto: 0 }],
  ["logo-alto", { logo: png, logoAncho: 100, logoAlto: 400 }],
  ["logo-ancho", { logo: png, logoAncho: 400, logoAlto: 60 }],
  ["logo-chico", { logo: png, logoAncho: 20, logoAlto: 20 }],
];

describe("PDF en casos difíciles", () => {
  for (const [nombre, logo] of casos) {
    for (const n of [1, 15]) {
      it(`${nombre} con ${n} partida(s)`, async () => {
        const negocio: Negocio = { ...NEGOCIO_VACIO, nombre: "Construcciones y Remodelaciones Hermanos Rodríguez del Cibao", whatsapp: "809-555-0000", zona: "Santiago", ...logo };
        const blob = generarPdf({ ...cotizacion(n), desglosado: n === 15 }, negocio);
        const bytes = Buffer.from(await blob.arrayBuffer());
        expect(bytes.subarray(0, 4).toString()).toBe("%PDF");
        if (salida) {
          mkdirSync(salida, { recursive: true });
          writeFileSync(`${salida}/${nombre}-${n}.pdf`, bytes);
        }
      });
    }
  }
});

describe("factura, recibo, adicionales, NCF y anulada", async () => {
  const { tiposDeOficio } = await import("@/lib/oficios");
  const sheetrock = tiposDeOficio("sheetrock");
  const electricidad = tiposDeOficio("electricidad");
  const techo = sheetrock[0];
  const [pintura, led] = techo.adicionales!;
  const base = cotizacion(1);
  const partidas: Partida[] = [
    {
      id: "a", tipo: techo, descripcion: "Techo sala, incluye pintura blanca", modo: "medidas", m2: "", largo: "5", ancho: "4", metros: "", unidades: "",
      adicionales: [
        { id: pintura.id, nombre: pintura.nombre, unidad: pintura.unidad, precio: pintura.precio, usarMedida: true, cantidad: "" },
        { id: led.id, nombre: led.nombre, unidad: led.unidad, precio: led.precio, usarMedida: false, cantidad: "6" },
      ],
    },
    { id: "b", tipo: electricidad[0], descripcion: "Cocina", modo: "medidas", m2: "", largo: "", ancho: "", metros: "", unidades: "3", precioUnitario: "2500" },
    { id: "c", libre: true, tipo: { id: "libre", nombre: "Bote de escombros", unidad: "global", desperdicioPct: 0 }, descripcion: "", modo: "medidas", m2: "", largo: "", ancho: "", metros: "", precioUnitario: "3000" },
  ];
  const cot: Cotizacion = { ...base, partidas, incluirMateriales: true, cliente: { ...base.cliente, rnc: "131-00000-1" } };
  const fac: Factura = {
    ...cot, doc: "factura", id: "f", numero: "FAC-0004", fecha: "2026-12-02T12:00:00Z", cotizacionId: "x", cotizacionNumero: "COT-0012", emitida: true, ncf: "",
    pagos: [
      { id: "p1", recibo: "REC-0007", fecha: "2026-12-02T12:00:00Z", monto: 9000, nota: "Anticipo", metodo: "Transferencia" },
      { id: "p2", recibo: "REC-0008", fecha: "2026-12-05T12:00:00Z", monto: 5000, nota: "Abono", metodo: "Efectivo" },
    ],
  };
  const negocio: Negocio = { ...NEGOCIO_VACIO, nombre: "Remodelaciones Pérez", whatsapp: "809-555-0000", rnc: "001-1234567-8" };

  const casos: [string, Cotizacion | Factura, QueGenerar][] = [
    ["cotizacion-adicionales", cot, { tipo: "documento" }],
    ["cotizacion-anulada", { ...cot, anulada: "2026-12-03T12:00:00Z" }, { tipo: "documento" }],
    ["factura-sin-ncf", fac, { tipo: "documento" }],
    ["factura-con-ncf", { ...fac, ncf: "B0100000001" }, { tipo: "documento" }],
    ["recibo-1", fac, { tipo: "recibo", pagoId: "p1" }],
    ["recibo-2", fac, { tipo: "recibo", pagoId: "p2" }],
  ];
  for (const [nombre, d, q] of casos) {
    it(nombre, async () => {
      const bytes = Buffer.from(await generarPdf(d, negocio, q).arrayBuffer());
      expect(bytes.subarray(0, 4).toString()).toBe("%PDF");
      if (salida) writeFileSync(`${salida}/${nombre}.pdf`, bytes);
    });
  }

  it("la cotización no tiene recibos", () => {
    expect(() => generarPdf(cot, negocio, { tipo: "recibo", pagoId: "p1" })).toThrow();
  });
});
