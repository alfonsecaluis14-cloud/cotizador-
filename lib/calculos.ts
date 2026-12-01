import type { ConfigCotizacion, Extras, Material, Moneda, Partida, TipoTrabajo, Unidad } from "./tipos";

/** Una plancha estándar de 4x8 pies mide 2.97 m². */
const M2_PLANCHA = 2.97;

/**
 * Material del tipo de trabajo. Convierte el formato viejo (solo planchas de Sheetrock)
 * al nuevo, para que las cotizaciones y precios guardados sigan funcionando.
 */
export function materialDe(t: Pick<TipoTrabajo, "material" | "planchasPorUnidad">): Material | null {
  if (t.material !== undefined) {
    const m = t.material;
    if (!m || aNumero(m.cubre) <= 0) return null;
    return { nombre: m.nombre || "piezas", cubre: aNumero(m.cubre), capas: aNumero(m.capas) || 1 };
  }
  const ppu = aNumero(t.planchasPorUnidad);
  if (ppu <= 0) return null;
  // 1/2.97 = una cara, 2/2.97 = dos caras; cualquier otro valor se respeta tal cual.
  const capas = Math.round(ppu * M2_PLANCHA * 1000) / 1000;
  if (Math.abs(capas - Math.round(capas)) < 0.001) return { nombre: "planchas", cubre: M2_PLANCHA, capas: Math.round(capas) };
  return { nombre: "planchas", cubre: 1 / ppu, capas: 1 };
}

/** Pasa un tipo de trabajo guardado con el formato viejo al nuevo. */
export function normalizarTipo(t: TipoTrabajo): TipoTrabajo {
  const unidad: Unidad = t.unidad === "ml" || t.unidad === "und" ? t.unidad : "m2";
  const { planchasPorUnidad, ...resto } = t;
  void planchasPorUnidad;
  return { ...resto, unidad, material: materialDe(t) };
}

export const UNIDAD_CORTA: Record<Unidad, string> = { m2: "m²", ml: "m", und: "und" };
export const UNIDAD_LARGA: Record<Unidad, string> = { m2: "metro cuadrado", ml: "metro lineal", und: "unidad" };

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

/** Cantidad de la partida en su unidad (m², metros lineales o unidades). */
export function cantidadPartida(p: Partida): number {
  if (p.tipo.unidad === "ml") return aNumero(p.metros);
  if (p.tipo.unidad === "und") return aNumero(p.unidades);
  if (p.modo === "medidas") return aNumero(p.largo) * aNumero(p.ancho);
  return aNumero(p.m2);
}

export interface CalculoPartida {
  cantidad: number;
  /** Piezas de material (planchas, galones, cajas…). null si el tipo no calcula material. */
  piezas: number | null;
  nombreMaterial: string | null;
  materiales: number;
  manoObra: number;
  subtotal: number;
}

export function calcularPartida(p: Partida): CalculoPartida {
  const cantidad = cantidadPartida(p);
  const factorDesperdicio = 1 + aNumero(p.tipo.desperdicioPct) / 100;
  const mat = materialDe(p.tipo);
  // Se resta un poquito antes de redondear hacia arriba para que 6.0000000001 no cuente como 7.
  const piezas = mat ? (cantidad > 0 ? Math.ceil((cantidad * mat.capas * factorDesperdicio) / mat.cubre - 1e-9) : 0) : null;
  const materiales = cantidad * aNumero(p.tipo.materiales) * factorDesperdicio;
  const manoObra = cantidad * aNumero(p.tipo.manoObra);
  return { cantidad, piezas, nombreMaterial: mat?.nombre ?? null, materiales, manoObra, subtotal: materiales + manoObra };
}

/** "7 planchas", "3 galones"… o null si el tipo no calcula material. */
export function textoPiezas(r: CalculoPartida, aprox = true): string | null {
  if (r.piezas === null) return null;
  return `${aprox ? "~" : ""}${formatoNumero(r.piezas, 0)} ${r.nombreMaterial ?? ""}`.trim();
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
  if (p.tipo.unidad === "und") return `${formatoNumero(c)} ${c === 1 ? "unidad" : "unidades"}`;
  if (p.modo === "medidas" && aNumero(p.largo) > 0 && aNumero(p.ancho) > 0) {
    return `${formatoNumero(aNumero(p.largo))} × ${formatoNumero(aNumero(p.ancho))} m = ${formatoNumero(c)} m²`;
  }
  return `${formatoNumero(c)} m²`;
}

export function numeroDocumento(prefijo: "COT" | "FAC" | "REC", n: number): string {
  return `${prefijo}-${String(Math.max(1, Math.floor(n))).padStart(4, "0")}`;
}

export function numeroCotizacion(n: number): string {
  return numeroDocumento("COT", n);
}

/** Total de una cotización, siempre calculado igual (el que sale en el PDF). */
export function totalCotizacion(c: { partidas: Partida[]; extras: Extras; config: ConfigTotales }): number {
  return calcularTotales(c.partidas, c.extras, c.config).total;
}

export interface Cobro {
  total: number;
  pagado: number;
  pendiente: number;
  pagada: boolean;
}

/** Cuánto se ha cobrado de una factura y cuánto falta. */
export function calcularCobro(total: number, pagos: { monto: number }[] = []): Cobro {
  const pagado = redondear(pagos.reduce((s, p) => s + aNumero(p.monto), 0));
  const pendiente = redondear(Math.max(0, redondear(total) - pagado));
  return { total: redondear(total), pagado, pendiente, pagada: redondear(total) > 0 && pendiente <= 0 };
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
