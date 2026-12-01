import type { ConfigCotizacion, Extras, Moneda, Partida } from "./tipos";

/**
 * Convierte lo que escribe el usuario en un número seguro.
 * Vacío, letras o negativos → 0. Acepta coma decimal ("4,5") y
 * coma de miles ("1,200" o "12,500.50").
 */
export function aNumero(valor: string | number | null | undefined): number {
  if (typeof valor === "number") return Number.isFinite(valor) && valor > 0 ? valor : 0;
  if (!valor) return 0;
  let s = String(valor).trim().replace(/\s/g, "").replace(/^(RD|US)?\$/i, "");
  if (s.includes(",") && s.includes(".")) {
    s = s.replace(/,/g, ""); // 12,500.50
  } else if (s.includes(",")) {
    s = /^\d{1,3}(,\d{3})+$/.test(s) ? s.replace(/,/g, "") : s.replace(",", ".");
  }
  const n = Number(s);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

export function redondear(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function formatoDinero(n: number, moneda: Moneda): string {
  const v = redondear(Number.isFinite(n) ? n : 0);
  return `${moneda} ${v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatoNumero(n: number, decimales = 2): string {
  return n.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: decimales });
}

/** Cantidad de la partida en su unidad (m² o metros lineales). */
export function cantidadPartida(p: Partida): number {
  if (p.tipo.unidad === "ml") return aNumero(p.metros);
  if (p.modo === "medidas") return aNumero(p.largo) * aNumero(p.ancho);
  return aNumero(p.m2);
}

export interface CalculoPartida {
  cantidad: number;
  planchas: number | null;
  materiales: number;
  manoObra: number;
  subtotal: number;
}

export function calcularPartida(p: Partida): CalculoPartida {
  const cantidad = cantidadPartida(p);
  const factorDesperdicio = 1 + aNumero(p.tipo.desperdicioPct) / 100;
  const ppu = aNumero(p.tipo.planchasPorUnidad);
  // Se resta un poquito antes de redondear hacia arriba para que 6.0000000001 no cuente como 7.
  const planchas = ppu > 0 && cantidad > 0 ? Math.ceil(cantidad * ppu * factorDesperdicio - 1e-9) : ppu > 0 ? 0 : null;
  const materiales = cantidad * aNumero(p.tipo.materiales) * factorDesperdicio;
  const manoObra = cantidad * aNumero(p.tipo.manoObra);
  return { cantidad, planchas, materiales, manoObra, subtotal: materiales + manoObra };
}

export interface Totales {
  partidas: number;
  transporte: number;
  otros: number;
  subtotal: number;
  descuento: number;
  base: number;
  itbis: number;
  total: number;
  anticipo: number;
  balance: number;
}

type ConfigTotales = Pick<ConfigCotizacion, "itbisActivo" | "itbisPct" | "anticipoPct">;

export function calcularTotales(partidas: Partida[], extras: Extras, config: ConfigTotales): Totales {
  const sumaPartidas = partidas.reduce((s, p) => s + calcularPartida(p).subtotal, 0);
  const transporte = aNumero(extras.transporte);
  const otros = extras.otros.reduce((s, o) => s + aNumero(o.monto), 0);
  const subtotal = sumaPartidas + transporte + otros;

  const valorDesc = aNumero(extras.descuentoValor);
  let descuento = extras.descuentoTipo === "pct" ? subtotal * (Math.min(valorDesc, 100) / 100) : valorDesc;
  descuento = Math.min(descuento, subtotal); // nunca más que el subtotal

  const base = subtotal - descuento;
  const itbis = config.itbisActivo ? base * (aNumero(config.itbisPct) / 100) : 0;
  const total = base + itbis;
  const anticipo = total * (Math.min(aNumero(config.anticipoPct), 100) / 100);

  return {
    partidas: redondear(sumaPartidas),
    transporte: redondear(transporte),
    otros: redondear(otros),
    subtotal: redondear(subtotal),
    descuento: redondear(descuento),
    base: redondear(base),
    itbis: redondear(itbis),
    total: redondear(total),
    anticipo: redondear(anticipo),
    balance: redondear(total) - redondear(anticipo),
  };
}

/** Texto de la medida para mostrar al cliente: "4.5 × 3.8 m = 17.1 m²". */
export function textoMedida(p: Partida): string {
  const c = cantidadPartida(p);
  if (p.tipo.unidad === "ml") return `${formatoNumero(c)} m lineal`;
  if (p.modo === "medidas" && aNumero(p.largo) > 0 && aNumero(p.ancho) > 0) {
    return `${formatoNumero(aNumero(p.largo))} × ${formatoNumero(aNumero(p.ancho))} m = ${formatoNumero(c)} m²`;
  }
  return `${formatoNumero(c)} m²`;
}

export function numeroCotizacion(n: number): string {
  return `COT-${String(Math.max(1, Math.floor(n))).padStart(4, "0")}`;
}

export function sumarDias(fechaIso: string, dias: number): Date {
  const d = new Date(fechaIso);
  d.setDate(d.getDate() + Math.floor(aNumero(dias)));
  return d;
}

export function formatoFecha(d: Date | string): string {
  const f = typeof d === "string" ? new Date(d) : d;
  return f.toLocaleDateString("es-DO", { day: "2-digit", month: "short", year: "numeric" });
}
