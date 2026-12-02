import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Marca } from "@/components/Marca";
import { Cargando } from "@/components/Cargando";
import { obtenerUsuario } from "@/lib/auth";
import { rutaInicio } from "@/lib/roles";
import { FormularioBienvenida } from "./FormularioBienvenida";

export const metadata: Metadata = { title: "Bienvenido" };

export default function Bienvenida() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 pt-[calc(1.5rem+env(safe-area-inset-top))] pb-10">
      <Marca />
      <h1 className="mt-6 text-3xl font-extrabold tracking-tight">¡Bienvenido a Resuélvelo!</h1>
      <p className="mt-2 mb-8 text-muted-foreground">Dos datos y listo.</p>
      <Suspense fallback={<Cargando />}>
        <SoloSinRol />
      </Suspense>
    </main>
  );
}

/** Si ya eligió rol, va directo a su área. */
async function SoloSinRol() {
  const usuario = await obtenerUsuario();
  if (!usuario) redirect("/entrar");
  if (usuario.rol) redirect(rutaInicio(usuario.rol));
  return <FormularioBienvenida />;
}
