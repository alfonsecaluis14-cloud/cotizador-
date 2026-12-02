import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { esRutaPrivada } from "@/lib/roles";
import { SUPABASE_KEY, SUPABASE_URL, supabaseConfigurado } from "./config";

/**
 * Corre antes de cada página (ver proxy.ts):
 * 1. Refresca la sesión de Supabase y guarda las cookies nuevas.
 * 2. Sin sesión → las áreas privadas mandan a /entrar.
 * 3. Con sesión → /entrar manda a /inicio (que decide según el rol).
 * La revisión del ROL se hace en cada área (app/cliente, app/tecnico, app/admin).
 */
export async function actualizarSesion(request: NextRequest) {
  let respuesta = NextResponse.next({ request });
  if (!supabaseConfigurado) return respuesta;

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(lista, encabezados) {
        lista.forEach(({ name, value }) => request.cookies.set(name, value));
        respuesta = NextResponse.next({ request });
        lista.forEach(({ name, value, options }) => respuesta.cookies.set(name, value, options));
        Object.entries(encabezados).forEach(([clave, valor]) => respuesta.headers.set(clave, valor));
      },
    },
  });

  // No pongas código entre crearlo y getClaims(): así la sesión siempre se refresca.
  const { data, error } = await supabase.auth.getClaims();
  const conSesion = Boolean(data?.claims?.sub);
  const ruta = request.nextUrl.pathname;

  // Si Supabase no respondió, no sacamos a nadie: la página revisa de nuevo.
  if (error && !conSesion && error.name !== "AuthSessionMissingError") return respuesta;

  if (!conSesion && esRutaPrivada(ruta)) {
    const url = request.nextUrl.clone();
    url.pathname = "/entrar";
    url.search = "";
    url.searchParams.set("siguiente", ruta + request.nextUrl.search);
    return redirigir(url, respuesta);
  }

  if (conSesion && ruta === "/entrar") {
    const url = request.nextUrl.clone();
    url.pathname = "/inicio";
    return redirigir(url, respuesta);
  }

  return respuesta;
}

/** Redirige sin perder las cookies de sesión recién refrescadas. */
function redirigir(url: URL, respuesta: NextResponse) {
  const redireccion = NextResponse.redirect(url);
  respuesta.cookies.getAll().forEach((cookie) => redireccion.cookies.set(cookie));
  respuesta.headers.forEach((valor, clave) => {
    if (["cache-control", "expires", "pragma"].includes(clave)) redireccion.headers.set(clave, valor);
  });
  return redireccion;
}
