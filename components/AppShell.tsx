"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { Activacion } from "./Activacion";
import { useApp } from "./AppProvider";
import { BottomNav } from "./BottomNav";

export function AppShell({ children }: { children: React.ReactNode }) {
  const ruta = usePathname();
  // El panel de administrador y la página de venta no llevan código de acceso ni menú de la app.
  if (ruta.startsWith("/admin") || ruta.startsWith("/comprar")) return <>{children}</>;
  return (
    <Activacion>
      <AppInterna>{children}</AppInterna>
    </Activacion>
  );
}

function AppInterna({ children }: { children: React.ReactNode }) {
  const { cargado, negocioListo, aviso } = useApp();
  const ruta = usePathname();
  const router = useRouter();
  const enNegocio = ruta.startsWith("/negocio");

  useEffect(() => {
    if (cargado && !negocioListo && !enNegocio) router.replace("/negocio");
  }, [cargado, negocioListo, enNegocio, router]);

  return (
    <div className="mx-auto min-h-dvh max-w-md bg-white">
      {aviso && (
        <div className="pointer-events-none fixed inset-x-0 top-3 z-50 flex justify-center px-4" role="status" aria-live="polite">
          <div
            className={`max-w-sm rounded-xl px-4 py-3 text-center text-[15px] font-medium text-white shadow-lg ${
              aviso.tipo === "error" ? "bg-red-600" : "bg-slate-900"
            }`}
          >
            {aviso.texto}
          </div>
        </div>
      )}
      {cargado && (negocioListo || enNegocio) ? (
        children
      ) : (
        <div className="flex min-h-dvh items-center justify-center text-slate-400">Cargando…</div>
      )}
      <BottomNav bloqueada={!negocioListo} />
    </div>
  );
}
