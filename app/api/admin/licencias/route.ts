import { PRECIO_USD } from "@/lib/config";
import { leerMonto } from "@/lib/licencias";
import { esAdmin, noAutorizado } from "@/lib/server/admin";
import { crearLicencia } from "@/lib/server/licencias";
import { explicarError, supabaseAdmin } from "@/lib/server/supabase";

export const dynamic = "force-dynamic";

export interface LicenciaAdmin {
  codigo: string;
  nombre: string;
  telefono: string;
  activa: boolean;
  max_dispositivos: number;
  vence_el: string | null;
  notas: string;
  creada_el: string;
  /** En US$. Puede faltar si no se ha corrido el SQL nuevo. */
  monto_pagado?: number | string | null;
  /** Columnas de Hotmart (pueden faltar si no se ha corrido el SQL nuevo). */
  origen?: string;
  correo?: string;
  transaccion?: string | null;
  vendida_el?: string | null;
  activaciones: { dispositivo_id: string; activada_el: string; ultimo_uso: string }[];
}


export async function GET() {
  if (!(await esAdmin())) return noAutorizado();
  try {
    const { data, error } = await supabaseAdmin()
      .from("licencias")
      .select("*, activaciones(dispositivo_id, activada_el, ultimo_uso)")
      .order("creada_el", { ascending: false });
    if (error) throw error;
    return Response.json({ licencias: data as LicenciaAdmin[] });
  } catch (e) {
    console.error(e);
    return Response.json({ error: explicarError(e) }, { status: 500 });
  }
}

function fechaValida(v: unknown): string | null {
  return typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null;
}

export async function POST(req: Request) {
  if (!(await esAdmin())) return noAutorizado();
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const nombre = String(b.nombre ?? "").trim().slice(0, 100);
  if (!nombre) return Response.json({ error: "Pon el nombre del instalador" }, { status: 400 });
  const fila = {
    nombre,
    telefono: String(b.telefono ?? "").trim().slice(0, 30),
    max_dispositivos: Math.min(20, Math.max(1, Math.round(Number(b.max_dispositivos) || 1))),
    vence_el: fechaValida(b.vence_el),
    notas: String(b.notas ?? "").slice(0, 500),
    monto_pagado: leerMonto(b.monto_pagado, PRECIO_USD),
  };
  try {
    const r = await crearLicencia(fila);
    if (r.error) {
      console.error(r.error);
      return Response.json({ error: explicarError(r.error) }, { status: 500 });
    }
    return Response.json({ licencia: { ...r.licencia, activaciones: [] } });
  } catch (e) {
    return Response.json({ error: explicarError(e) }, { status: 500 });
  }
}
