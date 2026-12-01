import { normalizarTipo, redondear, totalCotizacion } from "./calculos";
import type { Cotizacion, EstadoCotizacion, Factura, Pago, TipoTrabajo } from "./tipos";

/**
 * Versión de los datos guardados en el celular.
 * 1 = tipos de trabajo con mano de obra + materiales; la factura vivía dentro de la cotización.
 * 2 = catálogo de servicios (precio todo incluido, adicionales) y facturas como documento propio.
 */
export const VERSION_DATOS = 2;

const ESTADOS: EstadoCotizacion[] = ["Borrador", "Enviada", "Aprobada", "Rechazada"];

function clonar<T>(x: T): T {
  return JSON.parse(JSON.stringify(x)) as T;
}

/** Saca las facturas que vivían dentro de las cotizaciones y las vuelve documentos propios. */
export function migrarDocumentos(
  cotizaciones: Cotizacion[],
  facturasExistentes: Factura[] = [],
  nuevoId: () => string,
): { cotizaciones: Cotizacion[]; facturas: Factura[] } {
  const facturas: Factura[] = facturasExistentes.map((f) => ({ ...f, doc: "factura", pagos: (f.pagos ?? []).map(arreglarPago) }));
  const salida: Cotizacion[] = [];

  for (const original of cotizaciones) {
    if (!original || typeof original !== "object") continue;
    const { factura, ...resto } = original;
    const c: Cotizacion = {
      ...resto,
      doc: "cotizacion",
      estado: ESTADOS.includes(original.estado) ? original.estado : "Enviada",
      total: Number.isFinite(original.total) ? original.total : redondear(totalCotizacion(original)),
    };
    if (factura && !facturas.some((f) => f.numero === factura.numero && f.cotizacionId === c.id)) {
      const f: Factura = {
        doc: "factura",
        id: nuevoId(),
        numero: factura.numero,
        fecha: factura.fecha,
        cliente: clonar(c.cliente),
        partidas: clonar(c.partidas),
        extras: clonar(c.extras),
        desglosado: c.desglosado,
        config: clonar(c.config),
        total: c.total,
        cotizacionId: c.id,
        cotizacionNumero: c.numero,
        emitida: true,
        pagos: (factura.pagos ?? []).map(arreglarPago),
      };
      facturas.push(f);
      c.facturaId = f.id;
      c.facturaNumero = f.numero;
    }
    salida.push(c);
  }
  return { cotizaciones: salida, facturas };
}

function arreglarPago(p: Pago): Pago {
  return { ...p, metodo: p.metodo ?? "", nota: p.nota ?? "" };
}

/** Tipos de trabajo de cualquier versión → servicios del catálogo, sin cambiar precios. */
export function migrarServicios(tipos: TipoTrabajo[]): TipoTrabajo[] {
  return (Array.isArray(tipos) ? tipos : []).filter((t) => t && typeof t === "object").map(normalizarTipo);
}

/** Número más alto usado con un prefijo cualquiera ("FAC-0007" → 7). */
export function mayorNumeroUsado(numeros: (string | undefined)[]): number {
  let max = 0;
  for (const n of numeros) {
    const v = Number(String(n ?? "").split("-").pop());
    if (Number.isFinite(v) && v > max) max = v;
  }
  return max;
}
