import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { tiposPorDefecto, NEGOCIO_VACIO, borradorVacio } from "@/lib/defaults";
import { generarPdf } from "@/lib/pdf";
import type { Cotizacion, Negocio, Partida } from "@/lib/tipos";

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
