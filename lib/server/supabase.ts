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
export function explicarError(e: unknown): string {
  if (e instanceof ErrorConfig) return e.message;
  const err = (e ?? {}) as { message?: string; code?: string; cause?: unknown };
  const msg = String(err.message ?? "");
  if (err.code === "PGRST205" || err.code === "42P01" || /could not find the table|does not exist|schema cache/i.test(msg))
    return "Faltan las tablas en Supabase: corre supabase/schema.sql en el SQL Editor.";
  if (/invalid api key|jwt|unauthorized|no api key|forbidden/i.test(msg) || err.code === "401")
    return "La clave SUPABASE_SERVICE_ROLE_KEY no es válida. Copia de nuevo la Secret key (sb_secret_...) y haz Redeploy.";
  if (/fetch failed|enotfound|getaddrinfo|network/i.test(msg) || e instanceof TypeError)
    return "No se encontró el servidor de Supabase. Revisa SUPABASE_URL (https://xxxx.supabase.co).";
  return `Error de Supabase${err.code ? ` (${err.code})` : ""}: ${msg.slice(0, 160) || "desconocido"}`;
}

export function ipDe(req: Request): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  return req.headers.get("x-real-ip") || "desconocida";
}
