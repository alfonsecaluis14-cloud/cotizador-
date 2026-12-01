import "server-only";
import { MAX_INTENTOS, VENTANA_INTENTOS_MIN } from "../licencias";
import { supabaseAdmin } from "./supabase";

/** Se guarda en Supabase para que funcione aunque Vercel use varios servidores. */
export async function bloqueadoPorIntentos(ip: string): Promise<boolean> {
  const desde = new Date(Date.now() - VENTANA_INTENTOS_MIN * 60_000).toISOString();
  const { count, error } = await supabaseAdmin()
    .from("intentos_fallidos")
    .select("id", { count: "exact" }) // GET normal: HEAD esconde los errores
    .eq("ip", ip)
    .gte("creado_el", desde)
    .limit(1);
  if (error) throw error;
  return (count ?? 0) >= MAX_INTENTOS;
}

export async function registrarFallo(ip: string): Promise<void> {
  const db = supabaseAdmin();
  await db.from("intentos_fallidos").insert({ ip });
  // Limpieza de vez en cuando: borra intentos de hace más de un día.
  if (Math.random() < 0.1) {
    await db.from("intentos_fallidos").delete().lt("creado_el", new Date(Date.now() - 86_400_000).toISOString());
  }
}
