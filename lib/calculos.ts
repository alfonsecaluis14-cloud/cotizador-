import type {
  AdicionalElegido,
  ConfigCotizacion,
  Cotizacion,
  Desglose,
  EstadoCotizacionVisible,
  EstadoFactura,
  Extras,
  Factura,
  Material,
  Moneda,
  Partida,
  TipoTrabajo,
  Unidad,
  UnidadAdicional,
} from "./tipos";

/** Una plancha estándar de 4x8 pies mide 2.97 m². */
const M2_PLANCHA = 2.97;

/* ------------------------------------------------------------------ */
/*  Números y formatos                                                  */
/* ------------------------------------------------------------------ */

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

export const UNIDAD_CORTA: Record<Unidad, string> = { m2: "m²", ml: "m", und: "und", dia: "día", global: "global" };
export const UNIDAD_LARGA: Record<Unidad, string> = { m2: "m²", ml: "metro lineal", und: "unidad", dia: "día", global: "precio global" };
export const UNIDAD_POR: Record<Unidad, string> = { m2: "por m²", ml: "por metro lineal", und: "por unidad", dia: "por día", global: "precio global" };
export const UNIDADES: Unidad[] = ["m2", "ml", "und", "dia", "global"];

/* ------------------------------------------------------------------ */
/*  Servicios                                                          */
/* ------------------------------------------------------------------ */

/**
 * Material del servicio (calculadora opcional). Convierte el formato más viejo
 * (solo planchas de Sheetrock).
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

function esVersion1(t: TipoTrabajo): boolean {
  return t.precio === undefined && (t.manoObra !== undefined || t.materiales !== undefined);
}

/**
 * Desglose por unidad (materiales y mano de obra), o null si el servicio se cobra por paquete.
 * En la versión 1 el desperdicio se cobraba en los materiales: se respeta para no cambiar totales.
 */
export function desgloseServicio(t: TipoTrabajo): Desglose | null {
  if (t.desglose) return { manoObra: aNumero(t.desglose.manoObra), materiales: aNumero(t.desglose.materiales) };
  if (esVersion1(t)) {
    const factor = 1 + aNumero(t.desperdicioPct) / 100;
    return { manoObra: aNumero(t.manoObra), materiales: aNumero(t.materiales) * factor };
  }
  return null;
}

/** Precio por unidad, todo incluido. */
export function precioServicio(t: TipoTrabajo): number {
  const d = desgloseServicio(t);
  if (d) return d.manoObra + d.materiales;
  return aNumero(t.precio);
}

/** Pasa un servicio guardado con cualquier versión anterior al formato actual, sin cambiar su precio. */
export function normalizarTipo(t: TipoTrabajo): TipoTrabajo {
  const unidad: Unidad = (["m2", "ml", "und", "dia", "global"] as Unidad[]).includes(t.unidad) ? t.unidad : "m2";
  const desglose = desgloseServicio(t);
  const { planchasPorUnidad, manoObra, materiales, ...resto } = t;
  void planchasPorUnidad;
  void manoObra;
  void materiales;
  return {
    ...resto,
    unidad,
    precio: redondear(precioServicio(t)),
    desglose: desglose ? { manoObra: redondear(desglose.manoObra), materiales: redondear(desglose.materiales) } : null,
    descripcion: t.descripcion ?? "",
    adicionales: Array.isArray(t.adicionales) ? t.adicionales : [],
    activo: t.activo !== false,
    material: materialDe(t),
    desperdicioPct: aNumero(t.desperdicioPct),
  };
}

/* ------------------------------------------------------------------ */
/*  Partidas                                                           */
/* ------------------------------------------------------------------ */

/** Cantidad de la partida en su unidad. */
export function cantidadPartida(p: Partida): number {
  const u = p.tipo.unidad;
  if (u === "ml") return aNumero(p.metros);
  if (u === "und" || u === "dia") return aNumero(p.unidades);
  if (u === "global") return p.unidades === undefined || p.unidades.trim() === "" ? 1 : aNumero(p.unidades);
  if (p.modo === "medidas") return aNumero(p.largo) * aNumero(p.ancho);
  return aNumero(p.m2);
}

/** Un adicional puede usar la medida de la partida si es de la misma unidad (m² con m², metros con metros). */
export function puedeUsarMedida(partida: Unidad, adicional: UnidadAdicional): boolean {
  return partida === adicional;
}

export function cantidadAdicional(p: Partida, a: AdicionalElegido): number {
  return a.usarMedida && puedeUsarMedida(p.tipo.unidad, a.unidad) ? cantidadPartida(p) : aNumero(a.cantidad);
}

export interface CalculoAdicional {
  id: string;
  nombre: string;
  unidad: UnidadAdicional;
  cantidad: number;
  precio: number;
  subtotal: number;
}

export interface CalculoPartida {
  cantidad: number;
  /** Precio por unidad que se cobra (el del catálogo o el ajustado a mano). */
  precioUnitario: number;
  /** true si el precio se cambió a mano en esta cotización. */
  ajustado: boolean;
  /** Cantidad × precio, sin adicionales. */
  trabajo: number;
  adicionales: CalculoAdicional[];
  /** Desglose del trabajo (sin adicionales). Solo tiene sentido si `desglosable`. */
  materiales: number;
  manoObra: number;
  desglosable: boolean;
  /** Trabajo + adicionales. */
  subtotal: number;
  /** Calculadora de material: piezas (planchas, galones…). null si el servicio no la usa. */
  piezas: number | null;
  nombreMaterial: string | null;
}

export function calcularPartida(p: Partida): CalculoPartida {
  const cantidad = cantidadPartida(p);
  const catalogo = precioServicio(p.tipo);
  const ajustado = p.precioUnitario !== undefined && p.precioUnitario.trim() !== "";
  const precioUnitario = ajustado ? aNumero(p.precioUnitario) : catalogo;
  const trabajo = cantidad * precioUnitario;

  const d = p.libre ? null : desgloseServicio(p.tipo);
  let materiales = 0;
  let manoObra = trabajo;
  if (d && d.manoObra + d.materiales > 0) {
    // Si se ajustó el precio, se reparte en la misma proporción.
    const proporcion = d.materiales / (d.manoObra + d.materiales);
    materiales = trabajo * proporcion;
    manoObra = trabajo - materiales;
  }

  const adicionales: CalculoAdicional[] = (p.adicionales ?? []).map((a) => {
    const cant = cantidadAdicional(p, a);
    const precio = aNumero(a.precio);
    return { id: a.id, nombre: a.nombre, unidad: a.unidad, cantidad: cant, precio, subtotal: cant * precio };
  });

  const mat = p.libre ? null : materialDe(p.tipo);
  const factorDesperdicio = 1 + aNumero(p.tipo.desperdicioPct) / 100;
  // Se resta un poquito antes de redondear hacia arriba para que 6.0000000001 no cuente como 7.
  const piezas = mat ? (cantidad > 0 ? Math.ceil((cantidad * mat.capas * factorDesperdicio) / mat.cubre - 1e-9) : 0) : null;

  return {
    cantidad,
    precioUnitario,
    ajustado,
    trabajo,
    adicionales,
    materiales,
    manoObra,
    desglosable: !!d,
    subtotal: trabajo + adicionales.reduce((s, a) => s + a.subtotal, 0),
    piezas,
    nombreMaterial: mat?.nombre ?? null,
  };
}

/** "7 planchas", "3 galones"… o null si el servicio no calcula material. */
export function textoPiezas(r: Pick<CalculoPartida, "piezas" | "nombreMaterial">, aprox = true): string | null {
  if (r.piezas === null) return null;
  return `${aprox ? "~" : ""}${formatoNumero(r.piezas, 0)} ${r.nombreMaterial ?? ""}`.trim();
}

/** Texto de la medida: "4.5 × 3.8 m = 17.1 m²", "12 m lineales", "3 unidades", "2 días", "Global". */
export function textoMedida(p: Partida): string {
  const c = cantidadPartida(p);
  switch (p.tipo.unidad) {
    case "ml":
      return `${formatoNumero(c)} m lineal${c === 1 ? "" : "es"}`;
    case "und":
      return `${formatoNumero(c)} ${c === 1 ? "unidad" : "unidades"}`;
    case "dia":
      return `${formatoNumero(c)} ${c === 1 ? "día" : "días"}`;
    case "global":
      return c === 1 ? "Global" : `${formatoNumero(c)} × global`;
    default:
      if (p.modo === "medidas" && aNumero(p.largo) > 0 && aNumero(p.ancho) > 0) {
        return `${formatoNumero(aNumero(p.largo))} × ${formatoNumero(aNumero(p.ancho))} m = ${formatoNumero(c)} m²`;
      }
      return `${formatoNumero(c)} m²`;
  }
}

/** "17.1 m²", "3 und", "12 m" */
export function textoCantidad(cantidad: number, unidad: Unidad | UnidadAdicional): string {
  if (unidad === "global") return "Global";
  return `${formatoNumero(cantidad)} ${UNIDAD_CORTA[unidad]}`;
}

/* ------------------------------------------------------------------ */
/*  Totales                                                            */
/* ------------------------------------------------------------------ */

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

/** Total de un documento, siempre calculado igual (el que sale en el PDF). */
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

/* ------------------------------------------------------------------ */
/*  Números y estados de documentos                                    */
/* ------------------------------------------------------------------ */

/** Limpia el prefijo que escribe el maestro: "cot" → "COT", sin espacios ni guiones al final. */
export function limpiarPrefijo(p: string, porDefecto: string): string {
  const s = (p || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
  return s || porDefecto;
}

export function numeroDocumento(prefijo: string, n: number): string {
  return `${prefijo}-${String(Math.max(1, Math.floor(n))).padStart(4, "0")}`;
}

export function numeroCotizacion(n: number): string {
  return numeroDocumento("COT", n);
}

/**
 * Siguiente número: nunca repite uno usado (contador = último usado)
 * y respeta el número inicial que puso el maestro.
 */
export function siguienteNumero(ultimoUsado: number, inicio: number): number {
  return Math.max(Math.floor(aNumero(ultimoUsado)) + 1, Math.floor(aNumero(inicio)) || 1);
}

export function sumarDias(fechaIso: string, dias: number): Date {
  const d = new Date(fechaIso);
  d.setDate(d.getDate() + Math.floor(aNumero(dias)));
  return d;
}

/** Una cotización Borrador o Enviada pasa a Vencida cuando pasa su fecha de validez. */
export function estadoCotizacion(c: Pick<Cotizacion, "estado" | "fecha" | "config" | "anulada">, hoy: Date = new Date()): EstadoCotizacionVisible {
  if (c.anulada) return "Anulada";
  if ((c.estado === "Enviada" || c.estado === "Borrador") && aNumero(c.config.validezDias) > 0) {
    const vence = sumarDias(c.fecha, c.config.validezDias);
    vence.setHours(23, 59, 59, 999);
    if (hoy > vence) return "Vencida";
  }
  return c.estado;
}

export function estadoFactura(f: Pick<Factura, "anulada" | "emitida" | "pagos" | "partidas" | "extras" | "config">): EstadoFactura {
  if (f.anulada) return "Anulada";
  if (!f.emitida) return "Borrador";
  const cobro = calcularCobro(totalCotizacion(f), f.pagos);
  if (cobro.pagada) return "Pagada";
  if (cobro.pagado > 0) return "Abonada";
  return "Pendiente";
}

export function formatoFecha(d: Date | string): string {
  const f = typeof d === "string" ? new Date(d) : d;
  return f.toLocaleDateString("es-DO", { day: "2-digit", month: "short", year: "numeric" });
}

/** Fecha de hoy como AAAA-MM-DD (para los campos de fecha). */
export function hoyLocal(d: Date = new Date()): string {
  const z = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
}

/** "2026-12-05" → ISO al mediodía local (para que no cambie de día por la zona horaria). */
export function fechaCampoAIso(valor: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(valor);
  if (!m) return new Date().toISOString();
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0).toISOString();
}
