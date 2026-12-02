import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { SUPABASE_KEY, SUPABASE_URL } from "./config";

/**
 * Cliente de Supabase para el servidor (páginas, route handlers, server actions).
 * Usa la sesión de la persona (cookies): las reglas RLS aplican igual que en el navegador.
 * Crea uno nuevo en cada petición; no lo guardes en una variable global.
 */
export async function crearClienteServidor() {
  const cookieStore = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(lista) {
        try {
          lista.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Desde una página no se pueden escribir cookies: el proxy ya refrescó la sesión.
        }
      },
    },
  });
}
