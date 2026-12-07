import { normalizarCorreo, normalizarTransaccion } from "@/lib/server/hotmart";
import { bloqueadoPorIntentos, registrarFallo } from "@/lib/server/intentos";
import { explicarError, ipDe, supabaseAdmin } from "@/lib/server/supabase";

export const dynamic = "force-dynamic";

/** El comprador busca su código con el correo y el código de compra de Hotmart. */
export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const correo = normalizarCorreo(String(b.correo ?? ""));
  const transaccion = normalizarTransaccion(String(b.transaccion ?? ""));
  if (!correo.includes("@") || transaccion.length < 4)
    return Response.json({ error: "Escribe el correo de tu compra y el código de compra (empieza con HP)." }, { status: 400 });
  const ip = ipDe(req);
  try {
    if (await bloqueadoPorIntentos(ip))
      return Response.json({ error: "Demasiados intentos. Espera 15 minutos o escríbenos por WhatsApp." }, { status: 429 });
    const { data, error } = await supabaseAdmin()
      .from("licencias")
      .select("codigo, nombre, correo, activa")
      .eq("transaccion", transaccion)
      .maybeSingle();
    if (error) throw error;
    const l = data as { codigo: string; nombre: string; correo: string; activa: boolean } | null;
    if (!l || normalizarCorreo(l.correo) !== correo) {
      await registrarFallo(ip);
      return Response.json({ error: "Todavía no encontramos esa compra." }, { status: 404 });
    }
    if (l.activa === false) return Response.json({ error: "Esa compra fue reembolsada o cancelada." }, { status: 410 });
    return Response.json({ codigo: l.codigo, nombre: l.nombre });
  } catch (e) {
    console.error(e);
    return Response.json({ error: explicarError(e) }, { status: 500 });
  }
}
