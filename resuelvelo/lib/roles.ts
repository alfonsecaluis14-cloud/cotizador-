export type Rol = "client" | "tech" | "admin";

/** Pantalla de inicio de cada rol. */
export const INICIO_POR_ROL: Record<Rol, string> = {
  client: "/cliente",
  tech: "/tecnico",
  admin: "/admin",
};

export const NOMBRE_ROL: Record<Rol, string> = {
  client: "Cliente",
  tech: "Técnico",
  admin: "Administrador",
};

/** Sin rol todavía → /bienvenida (elige Cliente o Técnico). */
export function rutaInicio(rol: Rol | null | undefined): string {
  return rol ? INICIO_POR_ROL[rol] : "/bienvenida";
}

/** Rutas que piden haber iniciado sesión. */
export const RUTAS_PRIVADAS = ["/cliente", "/tecnico", "/admin", "/bienvenida"] as const;

function empiezaCon(ruta: string, base: string): boolean {
  return ruta === base || ruta.startsWith(`${base}/`);
}

export function esRutaPrivada(ruta: string): boolean {
  return RUTAS_PRIVADAS.some((base) => empiezaCon(ruta, base));
}

/**
 * A dónde mandar a alguien después de entrar. Si venía de una página de su
 * propia área (ej. un enlace a /tecnico/ganancias), vuelve ahí; si no, a su inicio.
 * Nunca a otro sitio web (evita redirecciones a páginas falsas).
 */
export function destinoDespuesDeEntrar(rol: Rol | null | undefined, siguiente: string | null | undefined): string {
  const inicio = rutaInicio(rol);
  if (!rol || !siguiente) return inicio;
  if (!siguiente.startsWith("/") || siguiente.startsWith("//") || siguiente.includes("\\")) return inicio;
  const soloRuta = siguiente.split(/[?#]/)[0];
  return empiezaCon(soloRuta, inicio) ? siguiente : inicio;
}
