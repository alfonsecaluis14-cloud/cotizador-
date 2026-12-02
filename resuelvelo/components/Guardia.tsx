import type { ReactNode } from "react";
import { exigirRol } from "@/lib/auth";
import type { Rol } from "@/lib/roles";

/**
 * Deja pasar solo a personas con ese rol; a los demás los manda a su lugar.
 * Va dentro de <Suspense> porque lee la sesión (cookies).
 */
export async function Guardia({ rol, children }: { rol: Rol; children: ReactNode }) {
  await exigirRol(rol);
  return children;
}
