import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let cliente: SupabaseClient | null = null;

export class ErrorConfig extends Error {}

/** Corrige errores típicos al pegar la URL: espacios, "/" al final, "/rest/v1". */
export function limpiarUrl(url: string): string {
  return url.trim().replace(/\/+$/, "").replace(/\/rest\/v1$/, "").replace(/\/+$/, "");
}

/** Cliente con la clave secreta. Solo existe en el servidor. */
export function supabaseAdmin(): SupabaseClient {
  if (cliente) return cliente;
  const url = limpiarUrl(process.env.SUPABASE_URL || "");
  const clave = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  if (!url || !clave) throw new ErrorConfig("Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en las variables de Vercel.");
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.(co|in)$/i.test(url))
    throw new ErrorConfig("SUPABASE_URL está mal: debe verse como https://xxxx.supabase.co (está en Supabase → Project Settings → Data API).");
  if (clave.startsWith("sb_publishable_"))
    throw new ErrorConfig("En SUPABASE_SERVICE_ROLE_KEY pusiste la clave publishable. Va la Secret key (sb_secret_...).");
  cliente = createClient(url, clave, { auth: { persistSession: false, autoRefreshToken: false } });
  return cliente;
}

/** Traduce un error de Supabase a algo que se pueda arreglar. No muestra claves. */
/** Texto corto con los datos técnicos del error (nunca incluye claves). */
export function detalleTecnico(e: unknown): string {
  const err = (e ?? {}) as { message?: string; code?: string; details?: string; hint?: string };
  const partes = [err.code && `código ${err.code}`, err.message, err.details?.split("\n").find((l) => l.startsWith("Caused by"))]
    .filter(Boolean)
    .join(" · ");
  return partes.slice(0, 220) || "sin detalle";
}

export function explicarError(e: unknown): string {
  if (e instanceof ErrorConfig) return e.message;
  const err = (e ?? {}) as { message?: string; code?: string; cause?: unknown };
  const msg = String(err.message ?? "");
  if (err.code === "PGRST204" || err.code === "42703" || /could not find the '.+' column|column .+ does not exist/i.test(msg))
    return "Falta actualizar la base de datos (columna nueva). Corre otra vez supabase/schema.sql completo en el SQL Editor de Supabase.";
  if (err.code === "PGRST205" || err.code === "42P01" || /could not find the table|does not exist|schema cache/i.test(msg))
    return "Faltan las tablas en Supabase: corre supabase/schema.sql en el SQL Editor.";
  if (err.code === "42501" || /permission denied/i.test(msg))
    return "Supabase no deja que el servidor use las tablas. Corre otra vez supabase/schema.sql completo (al final trae los permisos).";
  if (/invalid api key|jwt|unauthorized|no api key|forbidden/i.test(msg) || err.code === "401")
    return "La clave SUPABASE_SERVICE_ROLE_KEY no es válida. Copia de nuevo la Secret key (sb_secret_...) y haz Redeploy.";
  if (/fetch failed|enotfound|getaddrinfo|network/i.test(msg) || e instanceof TypeError)
    return "No se encontró el servidor de Supabase. Revisa SUPABASE_URL (https://xxxx.supabase.co).";
  return `Error de Supabase${err.code ? ` (${err.code})` : ""}: ${msg.slice(0, 160) || "desconocido"}`;
}

/**
 * Prueba la conexión directo y dice qué pasó, con la dirección que usa el servidor.
 * No muestra la clave.
 */
export async function diagnosticarConexion(): Promise<string> {
  const crudo = process.env.SUPABASE_URL || "";
  const url = limpiarUrl(crudo);
  const clave = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  const visible = JSON.stringify(crudo.length > 80 ? crudo.slice(0, 80) + "…" : crudo);
  if (!url) return "SUPABASE_URL está vacía en Vercel.";
  let host = "";
  try {
    host = new URL(url).host;
  } catch {
    return `SUPABASE_URL no es una dirección válida. El servidor está leyendo: ${visible}`;
  }
  try {
    const r = await fetch(`${url}/rest/v1/`, { headers: { apikey: clave }, signal: AbortSignal.timeout(8000), cache: "no-store" });
    if (r.status === 401 || r.status === 403)
      return `Se conectó a ${host}, pero la clave no sirve para ese proyecto. Pega la Secret key (sb_secret_...) de ESE proyecto y haz Redeploy.`;
    return `Se conectó a ${host} (respuesta ${r.status}). Si sigue fallando, revisa que corriste supabase/schema.sql.`;
  } catch (e) {
    const causa = (e as { cause?: { code?: string } }).cause?.code || (e as Error).name || "desconocida";
    if (causa === "ENOTFOUND")
      return `No existe ningún proyecto en ${host}. Revisa la URL letra por letra, o si el proyecto está pausado en Supabase. El servidor está leyendo: ${visible}`;
    if (causa === "TimeoutError" || causa === "UND_ERR_CONNECT_TIMEOUT")
      return `${host} no responde (tardó demasiado). Revisa en Supabase si el proyecto está pausado o iniciándose.`;
    return `No se pudo conectar a ${host} (causa: ${causa}). El servidor está leyendo: ${visible}`;
  }
}

export function ipDe(req: Request): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  return req.headers.get("x-real-ip") || "desconocida";
}
