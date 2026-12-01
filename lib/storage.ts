import type { Borrador, Cotizacion, Negocio, TipoTrabajo } from "./tipos";

export const CLAVES = {
  negocio: "cp_negocio",
  tipos: "cp_tipos",
  preciosEditados: "cp_precios_editados",
  cotizaciones: "cp_cotizaciones",
  contador: "cp_contador",
  contadorFac: "cp_contador_fac",
  contadorRec: "cp_contador_rec",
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
  contadorFac: number;
  contadorRec: number;
  borrador: Borrador | null;
}

/** Número más alto ya usado con ese prefijo (FAC-0007 → 7), para no repetir números. */
function mayorNumero(cotizaciones: Cotizacion[], prefijo: "FAC" | "REC"): number {
  let max = 0;
  for (const c of cotizaciones) {
    const nums = prefijo === "FAC" ? [c.factura?.numero] : (c.factura?.pagos ?? []).map((p) => p.recibo);
    for (const n of nums) {
      const v = Number(String(n ?? "").split("-")[1]);
      if (Number.isFinite(v) && v > max) max = v;
    }
  }
  return max;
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
    contadorFac: Math.max(Number(r.contadorFac) || 0, mayorNumero(r.cotizaciones, "FAC")),
    contadorRec: Math.max(Number(r.contadorRec) || 0, mayorNumero(r.cotizaciones, "REC")),
    borrador: r.borrador ?? null,
  };
}

/** Claves de la licencia. No se incluyen en el respaldo ni se borran nunca con las cotizaciones. */
export const CLAVES_LICENCIA = {
  licencia: "cp_licencia",
  dispositivo: "cp_dispositivo",
} as const;
