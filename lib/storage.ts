import { mayorNumeroUsado, migrarDocumentos, migrarServicios, VERSION_DATOS } from "./migracion";
import type { Borrador, Cotizacion, Factura, Negocio, TipoTrabajo } from "./tipos";

export const CLAVES = {
  negocio: "cp_negocio",
  tipos: "cp_tipos", // catálogo de servicios
  preciosEditados: "cp_precios_editados",
  cotizaciones: "cp_cotizaciones",
  facturas: "cp_facturas",
  contador: "cp_contador", // último número de cotización usado
  contadorFac: "cp_contador_fac",
  contadorRec: "cp_contador_rec",
  borrador: "cp_borrador",
  version: "cp_version",
  /** Copia de todo tal como estaba antes de actualizar los datos a la versión 2. */
  respaldoAntesV2: "cp_respaldo_antes_v2",
} as const;

export function leer<T>(clave: string, porDefecto: T): T {
  try {
    if (typeof window === "undefined") return porDefecto;
    const crudo = window.localStorage.getItem(clave);
    if (crudo === null) return porDefecto;
    return JSON.parse(crudo) as T;
  } catch {
    return porDefecto;
  }
}

/** Devuelve false si no se pudo guardar (por ejemplo, memoria llena). */
export function escribir(clave: string, valor: unknown): boolean {
  try {
    if (typeof window === "undefined") return false;
    window.localStorage.setItem(clave, JSON.stringify(valor));
    return true;
  } catch {
    return false;
  }
}

export function borrar(clave: string): void {
  try {
    window.localStorage.removeItem(clave);
  } catch {
    /* nada */
  }
}

/** Lee el valor crudo (texto) de una clave, sin interpretarlo. */
export function leerCrudo(clave: string): string | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage.getItem(clave);
  } catch {
    return null;
  }
}

/** Identificador de los respaldos. Los viejos (de cuando la app se llamaba Cotizador Pro) dicen "cotizador-pro". */
export const APP_RESPALDO = "obrix";
const APPS_ACEPTADAS = ["obrix", "cotizador-pro"];

export interface Respaldo {
  app: string;
  version: number;
  exportadoEl: string;
  negocio: Negocio | null;
  tipos: TipoTrabajo[];
  preciosEditados: boolean;
  cotizaciones: Cotizacion[];
  facturas: Factura[];
  contador: number;
  contadorFac: number;
  contadorRec: number;
  borrador: Borrador | null;
}

/**
 * Valida un respaldo de cualquier versión y lo pasa al formato actual
 * (servicios v2 y facturas como documentos propios).
 */
export function validarRespaldo(datos: unknown, nuevoId: () => string): Respaldo | null {
  if (!datos || typeof datos !== "object") return null;
  const r = datos as Partial<Respaldo>;
  if (!APPS_ACEPTADAS.includes(String(r.app))) return null;
  if (!Array.isArray(r.tipos) || !Array.isArray(r.cotizaciones)) return null;
  const { cotizaciones, facturas } = migrarDocumentos(r.cotizaciones, Array.isArray(r.facturas) ? r.facturas : [], nuevoId);
  const recibos = facturas.flatMap((f) => f.pagos.map((p) => p.recibo));
  return {
    app: APP_RESPALDO,
    version: VERSION_DATOS,
    exportadoEl: String(r.exportadoEl ?? ""),
    negocio: r.negocio ?? null,
    tipos: migrarServicios(r.tipos),
    preciosEditados: Boolean(r.preciosEditados),
    cotizaciones,
    facturas,
    contador: Math.max(Number(r.contador) || 0, mayorNumeroUsado(cotizaciones.map((c) => c.numero))),
    contadorFac: Math.max(Number(r.contadorFac) || 0, mayorNumeroUsado(facturas.map((f) => f.numero))),
    contadorRec: Math.max(Number(r.contadorRec) || 0, mayorNumeroUsado(recibos)),
    borrador: r.borrador ?? null,
  };
}

/** Claves de la licencia. No se incluyen en el respaldo ni se borran nunca con las cotizaciones. */
export const CLAVES_LICENCIA = {
  licencia: "cp_licencia",
  dispositivo: "cp_dispositivo",
} as const;
