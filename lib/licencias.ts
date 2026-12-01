/** Lógica de licencias que no depende del servidor (se puede probar sola). */

/** Sin letras que se confundan: sin O, 0, I, 1. */
export const ALFABETO_CODIGO = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
import { NOMBRE_APP, PREFIJO_CODIGO } from "./config";
// El WhatsApp de ventas y los mensajes con precio viven en lib/config.ts.
export { MENSAJE_PEDIR_CODIGO, WHATSAPP_VENTAS } from "./config";

/** Monto pagado válido: 0 a 100,000, con 2 decimales. Si no viene, el valor por defecto. */
export function leerMonto(v: unknown, porDefecto: number): number {
  if (v === undefined || v === null || v === "") return porDefecto;
  const n = Number(String(v).replace(/[^0-9.-]/g, ""));
  if (!Number.isFinite(n)) return porDefecto;
  return Math.round(Math.min(100000, Math.max(0, n)) * 100) / 100;
}

export const DIAS_REVERIFICAR = 7;
export const DIAS_SIN_INTERNET = 14;
export const MAX_INTENTOS = 10;
export const VENTANA_INTENTOS_MIN = 15;

/** Prefijos válidos: los códigos nuevos son OBX-; los que se vendieron como Cotizador Pro, CP-. */
export const PREFIJOS_CODIGO = [PREFIJO_CODIGO, "CP"] as const;

export function generarCodigo(aleatorio: (max: number) => number): string {
  const bloque = () => Array.from({ length: 4 }, () => ALFABETO_CODIGO[aleatorio(ALFABETO_CODIGO.length)]).join("");
  return `${PREFIJO_CODIGO}-${bloque()}-${bloque()}`;
}

/** Separa prefijo y las 8 letras del código. prefijo = null si se escribió sin prefijo. */
function partesCodigo(entrada: string): { prefijo: string | null; resto: string } | null {
  const limpio = (entrada || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  for (const p of PREFIJOS_CODIGO) {
    if (limpio.startsWith(p) && limpio.length === p.length + 8) return { prefijo: p, resto: limpio.slice(p.length) };
  }
  if (limpio.length === 8) return { prefijo: null, resto: limpio };
  return null;
}

/**
 * "obx abcd 2345" → "OBX-ABCD-2345"; "cp abcd 2345" → "CP-ABCD-2345".
 * Sin prefijo ("ABCD2345") se toma como OBX. Devuelve null si no tiene forma de código.
 */
export function normalizarCodigo(entrada: string): string | null {
  const p = partesCodigo(entrada);
  if (!p) return null;
  return `${p.prefijo ?? PREFIJO_CODIGO}-${p.resto.slice(0, 4)}-${p.resto.slice(4)}`;
}

/** Códigos a buscar en la base de datos: si se escribió sin prefijo, se prueban OBX- y CP-. */
export function candidatosCodigo(entrada: string): string[] {
  const p = partesCodigo(entrada);
  if (!p) return [];
  const prefijos = p.prefijo ? [p.prefijo] : [...PREFIJOS_CODIGO];
  return prefijos.map((x) => `${x}-${p.resto.slice(0, 4)}-${p.resto.slice(4)}`);
}

export type Motivo =
  | "no_existe"
  | "inactiva"
  | "vencida"
  | "max_dispositivos"
  | "dispositivo_no_registrado"
  | "demasiados_intentos"
  | "datos_invalidos"
  | "servidor";

export type RespuestaLicencia =
  | { ok: true; codigo: string; nombre: string; vence_el: string | null }
  | { ok: false; motivo: Motivo };

export interface LicenciaFila {
  codigo: string;
  nombre: string;
  telefono: string;
  activa: boolean;
  max_dispositivos: number;
  vence_el: string | null;
  notas: string;
  creada_el: string;
}

/** Fecha de hoy en República Dominicana, formato AAAA-MM-DD. */
export function hoyRD(ahora = new Date()): string {
  return ahora.toLocaleDateString("en-CA", { timeZone: "America/Santo_Domingo" });
}

/** Vence AL FINAL del día indicado. */
export function estaVencida(venceEl: string | null, hoy: string): boolean {
  return !!venceEl && venceEl < hoy;
}

export type Decision = { ok: true; registrarNuevo: boolean } | { ok: false; motivo: Motivo };

/**
 * Decide si un dispositivo puede entrar.
 * - registrar=true (activar): registra dispositivos nuevos si hay cupo.
 * - registrar=false (verificar): solo deja entrar a dispositivos ya registrados.
 */
export function decidirAcceso(opc: {
  licencia: Pick<LicenciaFila, "activa" | "vence_el" | "max_dispositivos"> | null;
  dispositivos: string[];
  dispositivoId: string;
  registrar: boolean;
  hoy: string;
}): Decision {
  const { licencia, dispositivos, dispositivoId, registrar, hoy } = opc;
  if (!licencia) return { ok: false, motivo: "no_existe" };
  if (!licencia.activa) return { ok: false, motivo: "inactiva" };
  if (estaVencida(licencia.vence_el, hoy)) return { ok: false, motivo: "vencida" };
  if (dispositivos.includes(dispositivoId)) return { ok: true, registrarNuevo: false };
  if (!registrar) return { ok: false, motivo: "dispositivo_no_registrado" };
  if (dispositivos.length >= licencia.max_dispositivos) return { ok: false, motivo: "max_dispositivos" };
  return { ok: true, registrarNuevo: true };
}

/** Decide qué hace la app con la licencia guardada en el celular. */
export type EstadoLocal = "activar" | "usar" | "verificar_ya" | "usar_y_verificar";
export function estadoLocal(verificadoEl: string | null, ahora = Date.now()): EstadoLocal {
  if (!verificadoEl) return "activar";
  const t = new Date(verificadoEl).getTime();
  if (!Number.isFinite(t)) return "verificar_ya";
  const dias = (ahora - t) / 86_400_000;
  if (dias < 0) return "verificar_ya"; // reloj adelantado/atrasado: verificar
  if (dias < DIAS_REVERIFICAR) return "usar";
  if (dias < DIAS_SIN_INTERNET) return "usar_y_verificar"; // si no hay internet, sigue usándola
  return "verificar_ya"; // pasó el límite sin internet: hay que verificar
}

/** Link que abre la app con el código ya puesto. */
export function linkActivacion(base: string, codigo: string): string {
  return `${base.replace(/\/+$/, "")}/?codigo=${encodeURIComponent(codigo)}`;
}

/** Lee el código que viene en el link (?codigo=...). */
export function codigoDelLink(search: string): string | null {
  try {
    return normalizarCodigo(new URLSearchParams(search).get("codigo") || "");
  } catch {
    return null;
  }
}

export function mensajeBienvenida(opc: { nombre: string; codigo: string; link: string }): string {
  const nombre = opc.nombre.trim().split(/\s+/)[0] || "";
  return (
    `Hola${nombre ? " " + nombre : ""}, aquí tienes tu ${NOMBRE_APP} 👷 ${"—"} cotiza, factura y cobra.\n\n` +
    `Tu link personal (ya trae tu código):\n${linkActivacion(opc.link, opc.codigo)}\n\n` +
    `Tu código: *${opc.codigo}*\n\n` +
    `Para empezar:\n` +
    `1. Abre el link en TU celular y toca "Activar". Ese código solo sirve en un celular, no lo compartas.\n` +
    `2. Llena tu negocio, tu logo y tus precios en "Mi negocio".\n` +
    `3. Haz tu primera cotización y mándala por WhatsApp.\n\n` +
    `Cualquier duda, escríbeme por aquí.`
  );
}
