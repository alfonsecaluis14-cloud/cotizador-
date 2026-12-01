import { cookies } from "next/headers";
import { COOKIE_ADMIN, crearToken, esAdmin, passwordCorrecta } from "@/lib/server/admin";
import { bloqueadoPorIntentos, registrarFallo } from "@/lib/server/intentos";
import { detalleTecnico, diagnosticarConexion, explicarError, ipDe } from "@/lib/server/supabase";

export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json({ admin: await esAdmin() });
}

/** Entrar con ADMIN_PASSWORD. */
export async function POST(req: Request) {
  if (!process.env.ADMIN_PASSWORD) return Response.json({ error: "Falta ADMIN_PASSWORD en el servidor" }, { status: 500 });
  const ip = ipDe(req);
  try {
    if (await bloqueadoPorIntentos(ip)) return Response.json({ error: "Demasiados intentos. Espera 15 minutos." }, { status: 429 });
  } catch (e) {
    console.error("Supabase:", e);
    const msg = explicarError(e);
    // Si es un problema de conexión, prueba directo y di la causa exacta.
    const detalle = /servidor de Supabase|Error de Supabase/.test(msg) ? `${await diagnosticarConexion()} [Detalle: ${detalleTecnico(e)}]` : msg;
    return Response.json({ error: detalle }, { status: 500 });
  }
  const { password } = (await req.json().catch(() => ({}))) as { password?: string };
  if (typeof password !== "string" || !passwordCorrecta(password)) {
    await registrarFallo(ip).catch(() => {});
    return Response.json({ error: "Contraseña incorrecta" }, { status: 401 });
  }
  const { token, maxAge } = crearToken();
  (await cookies()).set(COOKIE_ADMIN, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge,
  });
  return Response.json({ admin: true });
}

/** Salir. */
export async function DELETE() {
  (await cookies()).delete(COOKIE_ADMIN);
  return Response.json({ admin: false });
}
