import { randomInt } from "node:crypto";
import { PRECIO_USD } from "@/lib/config";
import { generarCodigo, leerMonto } from "@/lib/licencias";
import { esAdmin, noAutorizado } from "@/lib/server/admin";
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
  let db;
  try {
    db = supabaseAdmin();
  } catch (e) {
    return Response.json({ error: explicarError(e) }, { status: 500 });
  }
  // Reintenta si por casualidad el código ya existe.
  for (let i = 0; i < 5; i++) {
    const codigo = generarCodigo(randomInt);
    const { data, error } = await db.from("licencias").insert({ ...fila, codigo }).select().single();
    if (!error) return Response.json({ licencia: { ...data, activaciones: [] } });
    if (error.code !== "23505") {
      console.error(error);
      return Response.json({ error: explicarError(error) }, { status: 500 });
    }
  }
  return Response.json({ error: "No se pudo crear un código único, intenta de nuevo" }, { status: 500 });
}
