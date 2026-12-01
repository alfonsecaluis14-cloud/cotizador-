import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const COOKIE_ADMIN = "cp_admin";
const DURACION_SEG = 7 * 24 * 60 * 60;

function secreto(): string {
  const pass = process.env.ADMIN_PASSWORD;
  const extra = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  if (!pass) throw new Error("Falta ADMIN_PASSWORD en las variables de entorno");
  // Si cambias la contraseña, todas las sesiones viejas dejan de servir.
  return createHash("sha256").update(`cotizador-admin:${pass}:${extra}`).digest("hex");
}

function firmar(valor: string): string {
  return createHmac("sha256", secreto()).update(valor).digest("base64url");
}

function iguales(a: string, b: string): boolean {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

export function passwordCorrecta(intento: string): boolean {
  const pass = process.env.ADMIN_PASSWORD;
  if (!pass) return false;
  return iguales(intento, pass);
}

export function crearToken(): { token: string; maxAge: number } {
  const vence = Math.floor(Date.now() / 1000) + DURACION_SEG;
  return { token: `${vence}.${firmar(String(vence))}`, maxAge: DURACION_SEG };
}

export function tokenValido(token: string | undefined): boolean {
  if (!token) return false;
  const [vence, firma] = token.split(".");
  if (!vence || !firma) return false;
  try {
    if (!iguales(firma, firmar(vence))) return false;
  } catch {
    return false;
  }
  return Number(vence) > Date.now() / 1000;
}

export async function esAdmin(): Promise<boolean> {
  const c = await cookies();
  return tokenValido(c.get(COOKIE_ADMIN)?.value);
}

export function noAutorizado() {
  return Response.json({ error: "no_autorizado" }, { status: 401 });
}
