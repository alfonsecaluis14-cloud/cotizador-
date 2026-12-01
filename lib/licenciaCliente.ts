import { nuevoId } from "./id";
import type { RespuestaLicencia } from "./licencias";
import { CLAVES_LICENCIA } from "./storage";
import { escribir, leer } from "./storage";

export interface LicenciaLocal {
  codigo: string;
  nombre: string;
  verificadoEl: string | null; // null = hay que activar de nuevo
}

export function dispositivoId(): string {
  let id = leer<string | null>(CLAVES_LICENCIA.dispositivo, null);
  if (!id || typeof id !== "string") {
    id = nuevoId();
    escribir(CLAVES_LICENCIA.dispositivo, id);
  }
  return id;
}

export function leerLicencia(): LicenciaLocal | null {
  const l = leer<LicenciaLocal | null>(CLAVES_LICENCIA.licencia, null);
  return l && typeof l.codigo === "string" ? l : null;
}

export function guardarLicencia(l: LicenciaLocal): void {
  escribir(CLAVES_LICENCIA.licencia, l);
}

/** "red" = no se pudo hablar con el servidor (sin internet o error del servidor). */
export async function llamarLicencia(ruta: "activar" | "verificar", codigo: string): Promise<RespuestaLicencia | "red"> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 10_000);
  try {
    const r = await fetch(`/api/${ruta}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ codigo, dispositivo_id: dispositivoId() }),
      signal: ctrl.signal,
      cache: "no-store",
    });
    const datos = (await r.json()) as RespuestaLicencia;
    if (!datos.ok && datos.motivo === "servidor") return "red";
    return datos;
  } catch {
    return "red";
  } finally {
    clearTimeout(t);
  }
}
