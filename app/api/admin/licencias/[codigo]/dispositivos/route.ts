import { esAdmin, noAutorizado } from "@/lib/server/admin";
import { supabaseAdmin } from "@/lib/server/supabase";

export const dynamic = "force-dynamic";

/** Libera dispositivos: uno (?dispositivo_id=...) o todos. */
export async function DELETE(req: Request, { params }: { params: Promise<{ codigo: string }> }) {
  if (!(await esAdmin())) return noAutorizado();
  const { codigo } = await params;
  const dispositivo = new URL(req.url).searchParams.get("dispositivo_id");
  let q = supabaseAdmin().from("activaciones").delete().eq("codigo", codigo);
  if (dispositivo) q = q.eq("dispositivo_id", dispositivo);
  const { error } = await q;
  if (error) return Response.json({ error: "No se pudo liberar" }, { status: 500 });
  return Response.json({ ok: true });
}
