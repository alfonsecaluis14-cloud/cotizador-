import "server-only";
import { randomInt } from "node:crypto";
import { generarCodigo } from "@/lib/licencias";
import { supabaseAdmin } from "./supabase";

export interface FilaNueva {
  nombre: string;
  telefono: string;
  max_dispositivos: number;
  vence_el: string | null;
  notas: string;
  monto_pagado: number;
  origen?: "manual" | "hotmart";
  correo?: string;
  transaccion?: string | null;
  vendida_el?: string | null;
}

type Resultado = { licencia: Record<string, unknown>; error?: undefined } | { licencia?: undefined; error: unknown };

/** Crea un código nuevo. Reintenta si por casualidad el código generado ya existe. */
export async function crearLicencia(fila: FilaNueva): Promise<Resultado> {
  const db = supabaseAdmin();
  for (let i = 0; i < 5; i++) {
    const codigo = generarCodigo(randomInt);
    const { data, error } = await db.from("licencias").insert({ ...fila, codigo }).select().single();
    if (!error) return { licencia: data as Record<string, unknown> };
    // 23505 = ya existe. Si es por la transacción (no por el código), reintentar no sirve.
    if (error.code !== "23505" || /transaccion/i.test(`${error.message} ${error.details ?? ""}`)) return { error };
  }
  return { error: new Error("No se pudo crear un código único, intenta de nuevo") };
}
