import { validarLead } from "@/lib/leads";
import { demasiadosLeads, enviarAHoja, guardarLead, huellaIp } from "@/lib/server/leads";
import { ipDe } from "@/lib/server/supabase";

export const dynamic = "force-dynamic";

function responder(datos: object, status = 200) {
  return Response.json(datos, { status, headers: { "Cache-Control": "no-store" } });
}

/**
 * Quiz de la página de venta. Guarda el interesado en Supabase y, si está configurada, en la hoja de Google.
 * Aunque algo falle, el quiz sigue y abre WhatsApp: el interesado nunca se queda trabado.
 */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return responder({ ok: false, error: "datos_invalidos" }, 400);
  // Campo trampa: las personas no lo ven; los robots lo llenan.
  if (String(body.sitio_web ?? "").trim()) return responder({ ok: true });

  const v = validarLead(body);
  if (!v.ok) return responder({ ok: false, campo: v.campo, error: v.error }, 400);

  const ipHash = huellaIp(ipDe(req));
  let guardado: { id: number; repetido: boolean } | null = null;
  try {
    if (await demasiadosLeads(ipHash)) return responder({ ok: false, error: "demasiados" }, 429);
    guardado = await guardarLead(v.lead, ipHash);
  } catch (e) {
    console.error("No se pudo guardar el lead en Supabase:", e);
  }
  const hoja = await enviarAHoja(v.lead, guardado?.repetido ?? false);
  return responder({ ok: true, id: guardado?.id ?? null, guardado: !!guardado, hoja });
}
