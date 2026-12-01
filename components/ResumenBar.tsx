"use client";

import { useState } from "react";
import { formatoDinero, formatoNumero, type Totales } from "@/lib/calculos";
import type { Moneda } from "@/lib/tipos";
import { Boton } from "./ui";

export function ResumenBar({
  t,
  moneda,
  itbisActivo,
  itbisPct,
  anticipoPct,
  textoBoton,
  onBoton,
}: {
  t: Totales;
  moneda: Moneda;
  itbisActivo: boolean;
  itbisPct: number;
  anticipoPct: number;
  textoBoton: string;
  onBoton: () => void;
}) {
  const [abierto, setAbierto] = useState(false);
  const d = (n: number) => formatoDinero(n, moneda);
  return (
    <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20">
      <div className="mx-auto max-w-md border-t border-slate-200 bg-white px-4 pb-3 pt-2 shadow-[0_-4px_16px_rgba(0,0,0,0.06)]">
        {abierto && (
          <dl className="mb-2 grid grid-cols-2 gap-y-1 border-b border-slate-100 pb-2 text-[15px]">
            <dt className="text-slate-500">Subtotal</dt>
            <dd className="text-right">{d(t.subtotal)}</dd>
            {t.descuento > 0 && (
              <>
                <dt className="text-slate-500">Descuento</dt>
                <dd className="text-right text-green-700">- {d(t.descuento)}</dd>
              </>
            )}
            {itbisActivo && (
              <>
                <dt className="text-slate-500">ITBIS ({formatoNumero(itbisPct)}%)</dt>
                <dd className="text-right">{d(t.itbis)}</dd>
              </>
            )}
            <dt className="text-slate-500">Anticipo ({formatoNumero(anticipoPct)}%)</dt>
            <dd className="text-right">{d(t.anticipo)}</dd>
          </dl>
        )}
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => setAbierto(!abierto)} aria-expanded={abierto} className="min-w-0 flex-1 text-left">
            <span className="flex items-center gap-1 text-xs font-bold uppercase tracking-wide text-slate-500">
              Total {abierto ? "▾" : "▴"}
            </span>
            <span className="block truncate text-2xl font-extrabold leading-tight text-slate-900">{d(t.total)}</span>
            {!abierto && <span className="block truncate text-[13px] text-slate-500">Anticipo {d(t.anticipo)}</span>}
          </button>
          <Boton onClick={onBoton} className="shrink-0 px-5">
            {textoBoton}
          </Boton>
        </div>
      </div>
    </div>
  );
}
