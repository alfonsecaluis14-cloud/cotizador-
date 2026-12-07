import { hottokValido, leerCompra, procesarEvento } from "@/lib/server/hotmart";
import { explicarError } from "@/lib/server/supabase";

export const dynamic = "force-dynamic";

/** Aviso de Hotmart cuando alguien compra, pide reembolso o hace un contracargo. */
export async function POST(req: Request) {
  const json = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const token = req.headers.get("x-hotmart-hottok") ?? (typeof json?.hottok === "string" ? json.hottok : null);
  if (!hottokValido(token)) return Response.json({ error: "hottok inválido" }, { status: 401 });
  if (!json) return Response.json({ error: "JSON inválido" }, { status: 400 });
  try {
    const r = await procesarEvento(leerCompra(json));
    return Response.json({ ok: true, ...r });
  } catch (e) {
    console.error("Hotmart:", e);
    return Response.json({ error: explicarError(e) }, { status: 500 });
  }
}
