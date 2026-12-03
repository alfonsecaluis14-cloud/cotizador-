import { esAdmin, noAutorizado } from "@/lib/server/admin";
import { explicarError, supabaseAdmin } from "@/lib/server/supabase";

export const dynamic = "force-dynamic";

/** Marcar como contactado o escribir una nota. */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await esAdmin())) return noAutorizado();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) return Response.json({ error: "Interesado no válido" }, { status: 400 });
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const cambios: Record<string, unknown> = {};
  if (typeof b.contactado === "boolean") cambios.contactado = b.contactado;
  if (typeof b.notas === "string") cambios.notas = b.notas.slice(0, 500);
  if (!Object.keys(cambios).length) return Response.json({ error: "Nada que cambiar" }, { status: 400 });
  try {
    const { data, error } = await supabaseAdmin().from("leads").update(cambios).eq("id", id).select().single();
    if (error) throw error;
    return Response.json({ lead: data });
  } catch (e) {
    console.error(e);
    return Response.json({ error: explicarError(e) }, { status: 500 });
  }
}

/** Borrar (por ejemplo, un registro de prueba). */
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await esAdmin())) return noAutorizado();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) return Response.json({ error: "Interesado no válido" }, { status: 400 });
  try {
    const { error } = await supabaseAdmin().from("leads").delete().eq("id", id);
    if (error) throw error;
    return Response.json({ ok: true });
  } catch (e) {
    console.error(e);
    return Response.json({ error: explicarError(e) }, { status: 500 });
  }
}
