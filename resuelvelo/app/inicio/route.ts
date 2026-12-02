import { NextResponse, type NextRequest } from "next/server";
import { obtenerUsuario } from "@/lib/auth";
import { destinoDespuesDeEntrar } from "@/lib/roles";

/**
 * Puerta de entrada (también es la pantalla con que abre la app instalada):
 * manda a cada quien a su área según su rol.
 */
export async function GET(request: NextRequest) {
  const usuario = await obtenerUsuario();
  const destino = usuario
    ? destinoDespuesDeEntrar(usuario.rol, request.nextUrl.searchParams.get("siguiente"))
    : "/entrar";
  const respuesta = NextResponse.redirect(new URL(destino, request.url));
  respuesta.headers.set("Cache-Control", "private, no-store");
  return respuesta;
}
