import type { Metadata } from "next";
import { Suspense } from "react";
import { BuscarCodigo } from "@/components/venta/BuscarCodigo";

export const metadata: Metadata = {
  title: "Tu código de Obrix",
  robots: { index: false, follow: false },
};

/** Página de agradecimiento de Hotmart: el comprador ve su código aquí. */
export default function Gracias() {
  return (
    <main className="min-h-dvh bg-slate-50 px-4 py-10 text-slate-900">
      <div className="mx-auto max-w-md">
        <div className="mb-6 flex items-center justify-center gap-2.5">
          <span className="flex h-11 w-11 items-center justify-center rounded-[28%] bg-orange-500 text-[16px] font-black tracking-[-0.06em] text-white">Ox</span>
          <span className="text-2xl font-black tracking-[-0.04em]">Obrix</span>
        </div>
        <Suspense>
          <BuscarCodigo />
        </Suspense>
      </div>
    </main>
  );
}
