import "server-only";
import { createHash } from "node:crypto";
import { linkSeguimiento, telefonoBonito, type DatosLead } from "../leads";
import { supabaseAdmin } from "./supabase";

/** Máximo de formularios por conexión (IP) por hora. Frena a quien llene el quiz en bucle. */
export const MAX_LEADS_POR_HORA = 8;
/** Si el mismo WhatsApp vuelve a llenar el quiz en este tiempo, se actualiza la fila en vez de repetirla. */
const DIAS_REPETIDO = 30;

export type { LeadAdmin } from "../leads";

/** Huella de la IP: sirve para contar intentos sin guardar la IP de nadie. */
export function huellaIp(ip: string): string {
  const sal = process.env.SUPABASE_SERVICE_ROLE_KEY || "obrix";
  return createHash("sha256").update(`lead:${ip}:${sal}`).digest("hex").slice(0, 32);
}

export async function demasiadosLeads(ipHash: string): Promise<boolean> {
  const desde = new Date(Date.now() - 3_600_000).toISOString();
  const { count, error } = await supabaseAdmin()
    .from("leads")
    .select("id", { count: "exact" })
    .eq("ip_hash", ipHash)
    .gte("creado_el", desde)
    .limit(1);
  if (error) throw error;
  return (count ?? 0) >= MAX_LEADS_POR_HORA;
}

/** Guarda el interesado. Si ya existía (mismo WhatsApp en los últimos 30 días), lo actualiza. */
export async function guardarLead(lead: DatosLead, ipHash: string): Promise<{ id: number; repetido: boolean }> {
  const db = supabaseAdmin();
  const desde = new Date(Date.now() - DIAS_REPETIDO * 86_400_000).toISOString();
  const { data: previo, error: e1 } = await db
    .from("leads")
    .select("id, veces")
    .eq("whatsapp", lead.whatsapp)
    .gte("creado_el", desde)
    .limit(1)
    .maybeSingle();
  if (e1) throw e1;
  if (previo) {
    const { error } = await db
      .from("leads")
      .update({ nombre: lead.nombre, oficio: lead.oficio, como_cotiza: lead.como_cotiza, veces: (Number(previo.veces) || 1) + 1 })
      .eq("id", previo.id);
    if (error) throw error;
    return { id: Number(previo.id), repetido: true };
  }
  const { data, error } = await db.from("leads").insert({ ...lead, ip_hash: ipHash }).select("id").single();
  if (error) throw error;
  return { id: Number(data.id), repetido: false };
}

/** Fecha y hora de República Dominicana: "2026-12-03 14:05". */
export function fechaRD(d = new Date()): string {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santo_Domingo", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(d)
      .map((x) => [x.type, x.value]),
  );
  return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}`;
}

/** Solo se acepta un link de Google Apps Script (así no se puede mandar los datos a otro lado por error). */
export function urlHojaValida(url: string): boolean {
  return /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url);
}

export type ResultadoHoja = "enviado" | "sin_configurar" | "error";

/**
 * Manda una fila a la hoja de Google (Apps Script). Opcional: sin GOOGLE_SHEET_WEBHOOK_URL no hace nada.
 * El secreto viaja dentro del cuerpo; el script lo compara con el suyo.
 */
export async function enviarAHoja(lead: DatosLead, repetido: boolean, fetcher: typeof fetch = fetch): Promise<ResultadoHoja> {
  const url = (process.env.GOOGLE_SHEET_WEBHOOK_URL || "").trim();
  if (!url) return "sin_configurar";
  if (!urlHojaValida(url)) {
    console.error("GOOGLE_SHEET_WEBHOOK_URL no es un link de Apps Script (https://script.google.com/macros/s/.../exec)");
    return "error";
  }
  try {
    const r = await fetcher(url, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({
        secreto: (process.env.GOOGLE_SHEET_SECRETO || "").trim(),
        fecha: fechaRD(),
        nombre: lead.nombre,
        whatsapp: telefonoBonito(lead.whatsapp),
        oficio: lead.oficio,
        como_cotiza: lead.como_cotiza,
        escribirle: linkSeguimiento(lead),
        repetido: repetido ? "Sí" : "",
      }),
      redirect: "follow",
      signal: AbortSignal.timeout(6000),
      cache: "no-store",
    });
    const texto = await r.text().catch(() => "");
    if (!r.ok || !/"ok"\s*:\s*true/.test(texto)) {
      console.error("La hoja de Google no aceptó el lead:", r.status, texto.slice(0, 200));
      return "error";
    }
    return "enviado";
  } catch (e) {
    console.error("No se pudo enviar el lead a la hoja de Google:", e);
    return "error";
  }
}
