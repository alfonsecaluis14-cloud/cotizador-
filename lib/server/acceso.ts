import "server-only";
import { candidatosCodigo, decidirAcceso, hoyRD, type RespuestaLicencia } from "../licencias";
import { bloqueadoPorIntentos, registrarFallo } from "./intentos";
import { ipDe, supabaseAdmin } from "./supabase";

function responder(r: RespuestaLicencia, status = 200) {
  return Response.json(r, { status, headers: { "Cache-Control": "no-store" } });
}

/** Lógica común de /api/activar (registrar=true) y /api/verificar (registrar=false). */
export async function procesarAcceso(req: Request, registrar: boolean) {
  let body: { codigo?: unknown; dispositivo_id?: unknown };
  try {
    body = await req.json();
  } catch {
    return responder({ ok: false, motivo: "datos_invalidos" }, 400);
  }
  const dispositivoId = typeof body.dispositivo_id === "string" ? body.dispositivo_id.trim() : "";
  // OBX-… (nuevos) o CP-… (vendidos como Cotizador Pro). Sin prefijo se prueban los dos.
  const candidatos = candidatosCodigo(typeof body.codigo === "string" ? body.codigo : "");
  if (!dispositivoId || dispositivoId.length > 100) return responder({ ok: false, motivo: "datos_invalidos" }, 400);

  const ip = ipDe(req);
  try {
    if (await bloqueadoPorIntentos(ip)) return responder({ ok: false, motivo: "demasiados_intentos" }, 429);

    const db = supabaseAdmin();
    let licencia: { codigo: string; nombre: string; activa: boolean; vence_el: string | null; max_dispositivos: number } | null = null;
    for (const codigo of candidatos) {
      const { data } = await db.from("licencias").select("codigo,nombre,activa,vence_el,max_dispositivos").eq("codigo", codigo).maybeSingle();
      if (data) {
        licencia = data;
        break;
      }
    }

    const { data: acts, error } = licencia
      ? await db.from("activaciones").select("dispositivo_id").eq("codigo", licencia.codigo)
      : { data: [], error: null };
    if (error) throw error;

    const decision = decidirAcceso({
      licencia,
      dispositivos: (acts ?? []).map((a) => a.dispositivo_id as string),
      dispositivoId,
      registrar,
      hoy: hoyRD(),
    });

    if (!decision.ok) {
      // Solo cuentan como intento fallido los códigos que no existen (adivinar códigos).
      if (decision.motivo === "no_existe") await registrarFallo(ip);
      return responder({ ok: false, motivo: decision.motivo });
    }

    const ahora = new Date().toISOString();
    if (decision.registrarNuevo) {
      const { error: e } = await db
        .from("activaciones")
        .upsert({ codigo: licencia!.codigo, dispositivo_id: dispositivoId, activada_el: ahora, ultimo_uso: ahora }, { onConflict: "codigo,dispositivo_id" });
      if (e) throw e;
    } else {
      await db.from("activaciones").update({ ultimo_uso: ahora }).eq("codigo", licencia!.codigo).eq("dispositivo_id", dispositivoId);
    }
    return responder({ ok: true, codigo: licencia!.codigo, nombre: licencia!.nombre, vence_el: licencia!.vence_el });
  } catch (e) {
    console.error("Error de licencias:", e);
    return responder({ ok: false, motivo: "servidor" }, 500);
  }
}
