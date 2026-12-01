import type { Borrador, Cotizacion, Negocio, TipoTrabajo } from "./tipos";

export const CLAVES = {
  negocio: "cp_negocio",
  tipos: "cp_tipos",
  preciosEditados: "cp_precios_editados",
  cotizaciones: "cp_cotizaciones",
  contador: "cp_contador",
  borrador: "cp_borrador",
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

export interface Respaldo {
  app: "cotizador-pro";
  version: 1;
  exportadoEl: string;
  negocio: Negocio | null;
  tipos: TipoTrabajo[];
  preciosEditados: boolean;
  cotizaciones: Cotizacion[];
  contador: number;
  borrador: Borrador | null;
}

export function validarRespaldo(datos: unknown): Respaldo | null {
  if (!datos || typeof datos !== "object") return null;
  const r = datos as Partial<Respaldo>;
  if (r.app !== "cotizador-pro") return null;
  if (!Array.isArray(r.tipos) || !Array.isArray(r.cotizaciones)) return null;
  return {
    app: "cotizador-pro",
    version: 1,
    exportadoEl: String(r.exportadoEl ?? ""),
    negocio: r.negocio ?? null,
    tipos: r.tipos,
    preciosEditados: Boolean(r.preciosEditados),
    cotizaciones: r.cotizaciones,
    contador: Number(r.contador) || r.cotizaciones.length,
    borrador: r.borrador ?? null,
  };
}

/** Claves de la licencia. No se incluyen en el respaldo ni se borran nunca con las cotizaciones. */
export const CLAVES_LICENCIA = {
  licencia: "cp_licencia",
  dispositivo: "cp_dispositivo",
} as const;
