import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { crearClienteServidor } from "@/lib/supabase/server";
import { supabaseConfigurado } from "@/lib/supabase/config";
import { rutaInicio, type Rol } from "@/lib/roles";

export type Usuario = {
  id: string;
  telefono: string | null;
  rol: Rol | null;
  nombre: string | null;
};

/**
 * La persona que está usando la app, o null si no ha entrado.
 * Se pregunta una sola vez por petición aunque varias partes de la página la usen.
 */
export const obtenerUsuario = cache(async (): Promise<Usuario | null> => {
  await cookies(); // siempre depende de la petición (nunca se guarda como página fija)
  if (!supabaseConfigurado) return null;
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.auth.getClaims();
  const id = data?.claims?.sub;
  if (error || !id) return null;

  const { data: perfil } = await supabase
    .from("profiles")
    .select("role, full_name, phone")
    .eq("id", id)
    .maybeSingle<{ role: Rol | null; full_name: string | null; phone: string | null }>();

  const telefonoSesion = typeof data.claims.phone === "string" && data.claims.phone ? `+${data.claims.phone.replace(/^\+/, "")}` : null;
  return {
    id,
    telefono: perfil?.phone ?? telefonoSesion,
    rol: perfil?.role ?? null,
    nombre: perfil?.full_name ?? null,
  };
});

/** Para las áreas privadas: si no es de ese rol, lo manda a su lugar. */
export async function exigirRol(rol: Rol): Promise<Usuario> {
  const usuario = await obtenerUsuario();
  if (!usuario) redirect("/entrar");
  if (usuario.rol !== rol) redirect(rutaInicio(usuario.rol));
  return usuario;
}
