import { Suspense, type ReactNode } from "react";
import { EncabezadoApp } from "@/components/EncabezadoApp";
import { Guardia } from "@/components/Guardia";
import { Cargando } from "@/components/Cargando";
import { INICIO_POR_ROL, type Rol } from "@/lib/roles";

/** Marco común de las áreas Cliente, Técnico y Admin. */
export function AreaPrivada({ rol, etiqueta, children }: { rol: Rol; etiqueta?: string; children: ReactNode }) {
  return (
    <>
      <EncabezadoApp inicio={INICIO_POR_ROL[rol]} etiqueta={etiqueta} />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 pt-6 pb-[calc(2rem+env(safe-area-inset-bottom))]">
        <Suspense fallback={<Cargando />}>
          <Guardia rol={rol}>{children}</Guardia>
        </Suspense>
      </main>
    </>
  );
}
