import { leerMonto } from "@/lib/licencias";
import { esAdmin, noAutorizado } from "@/lib/server/admin";
import { explicarError, supabaseAdmin } from "@/lib/server/supabase";

export const dynamic = "force-dynamic";

/** Activar/desactivar, cambiar vencimiento, máximo de dispositivos o notas. */
export async function PATCH(req: Request, { params }: { params: Promise<{ codigo: string }> }) {
  if (!(await esAdmin())) return noAutorizado();
  const { codigo } = await params;
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const cambios: Record<string, unknown> = {};
  if (typeof b.activa === "boolean") cambios.activa = b.activa;
  if ("vence_el" in b) {
    if (b.vence_el === null || b.vence_el === "") cambios.vence_el = null;
    else if (typeof b.vence_el === "string" && /^\d{4}-\d{2}-\d{2}$/.test(b.vence_el)) cambios.vence_el = b.vence_el;
    else return Response.json({ error: "Fecha inválida" }, { status: 400 });
  }
  if ("max_dispositivos" in b) cambios.max_dispositivos = Math.min(20, Math.max(1, Math.round(Number(b.max_dispositivos) || 1)));
  if (typeof b.notas === "string") cambios.notas = b.notas.slice(0, 500);
  if (typeof b.nombre === "string" && b.nombre.trim()) cambios.nombre = b.nombre.trim().slice(0, 100);
  if (typeof b.telefono === "string") cambios.telefono = b.telefono.trim().slice(0, 30);
  if ("monto_pagado" in b) cambios.monto_pagado = leerMonto(b.monto_pagado, 0);
  if (Object.keys(cambios).length === 0) return Response.json({ error: "Nada que cambiar" }, { status: 400 });

  const { data, error } = await supabaseAdmin().from("licencias").update(cambios).eq("codigo", codigo).select().maybeSingle();
  if (error) return Response.json({ error: explicarError(error) }, { status: 500 });
  if (!data) return Response.json({ error: "Ese código no existe" }, { status: 404 });
  return Response.json({ licencia: data });
}
