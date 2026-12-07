import "server-only";
import { timingSafeEqual } from "node:crypto";
import { PRECIO_USD } from "@/lib/config";
import { enviarCodigoPorCorreo, type EstadoCorreo } from "./correo";
import { crearLicencia } from "./licencias";
import { supabaseAdmin } from "./supabase";

/**
 * Webhook de Hotmart (versión 2.0.0).
 * Hotmart → Herramientas → Webhook: URL https://TU-DOMINIO/api/hotmart.
 * El "hottok" que te da Hotmart va en Vercel como HOTMART_HOTTOK (nunca en el código).
 */

const APROBADA = new Set(["PURCHASE_APPROVED", "PURCHASE_COMPLETE"]);
const ANULADA = new Set(["PURCHASE_REFUNDED", "PURCHASE_CHARGEBACK", "PURCHASE_CANCELED", "PURCHASE_PROTEST"]);

export function hottokValido(recibido: string | null | undefined): boolean {
  const esperado = (process.env.HOTMART_HOTTOK || "").trim();
  if (!esperado || !recibido) return false;
  const a = Buffer.from(recibido.trim());
  const b = Buffer.from(esperado);
  return a.length === b.length && timingSafeEqual(a, b);
}

export interface Compra {
  evento: string;
  productoId: string;
  transaccion: string;
  correo: string;
  nombre: string;
  telefono: string;
  monto: number;
}

const texto = (v: unknown, max: number) => (typeof v === "string" || typeof v === "number" ? String(v).trim().slice(0, max) : "");

export const normalizarCorreo = (c: string) => c.trim().toLowerCase().slice(0, 200);
export const normalizarTransaccion = (t: string) => t.trim().toUpperCase().replace(/\s+/g, "").slice(0, 60);

export function leerCompra(json: unknown): Compra {
  const j = (json ?? {}) as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
  const d = j.data ?? {};
  const precio = d.purchase?.price ?? {};
  const valor = Number(precio.value);
  const enDolares = String(precio.currency_value ?? "").toUpperCase() === "USD";
  const tel = d.buyer?.checkout_phone ?? d.buyer?.phone ?? "";
  return {
    evento: texto(j.event, 60).toUpperCase(),
    productoId: texto(d.product?.id, 40),
    transaccion: normalizarTransaccion(texto(d.purchase?.transaction, 60)),
    correo: normalizarCorreo(texto(d.buyer?.email, 200)),
    nombre: texto(d.buyer?.name, 100) || "Cliente Hotmart",
    telefono: texto(tel, 30),
    monto: enDolares && Number.isFinite(valor) && valor > 0 ? Math.round(valor * 100) / 100 : PRECIO_USD,
  };
}

export type Resultado =
  | { estado: "creada"; codigo: string; correo: EstadoCorreo }
  | { estado: "ya_existia"; codigo: string }
  | { estado: "desactivada"; cantidad: number }
  | { estado: "ignorado"; motivo: string };

async function buscarPorTransaccion(transaccion: string) {
  const { data, error } = await supabaseAdmin().from("licencias").select("codigo, activa").eq("transaccion", transaccion).maybeSingle();
  if (error) throw error;
  return data as { codigo: string; activa: boolean } | null;
}

/** Hace lo que pide el evento. Lanza error si falla la base de datos (Hotmart reintentará). */
export async function procesarEvento(c: Compra): Promise<Resultado> {
  const soloProducto = (process.env.HOTMART_PRODUCTO_ID || "").trim();
  if (soloProducto && c.productoId && c.productoId !== soloProducto) return { estado: "ignorado", motivo: "otro producto" };
  if (!c.transaccion) return { estado: "ignorado", motivo: "sin transacción" };

  if (APROBADA.has(c.evento)) {
    const existe = await buscarPorTransaccion(c.transaccion);
    if (existe) return { estado: "ya_existia", codigo: existe.codigo };
    const r = await crearLicencia({
      nombre: c.nombre,
      telefono: c.telefono,
      max_dispositivos: 1,
      vence_el: null,
      notas: "Compra automática por Hotmart",
      monto_pagado: c.monto,
      origen: "hotmart",
      correo: c.correo,
      transaccion: c.transaccion,
      vendida_el: new Date().toISOString(),
    });
    if (r.licencia) {
      const codigo = String(r.licencia.codigo);
      // El código ya existe: si el correo falla, igual se responde bien (sigue en /gracias).
      let correo: EstadoCorreo = "fallo";
      try {
        correo = await enviarCodigoPorCorreo({ correo: c.correo, nombre: c.nombre, codigo });
      } catch (e) {
        console.error("Correo del código:", e instanceof Error ? e.message : e);
      }
      return { estado: "creada", codigo, correo };
    }
    // Hotmart mandó dos avisos a la vez y el otro ya la creó.
    const otra = await buscarPorTransaccion(c.transaccion);
    if (otra) return { estado: "ya_existia", codigo: otra.codigo };
    throw r.error;
  }

  if (ANULADA.has(c.evento)) {
    const { data, error } = await supabaseAdmin().from("licencias").update({ activa: false }).eq("transaccion", c.transaccion).select("codigo");
    if (error) throw error;
    return { estado: "desactivada", cantidad: Array.isArray(data) ? data.length : data ? 1 : 0 };
  }

  return { estado: "ignorado", motivo: `evento ${c.evento || "desconocido"}` };
}
