"use client";

import { UNIDAD_CORTA, aNumero, calcularPartida, calcularTotales, formatoDinero, formatoNumero, textoMedida } from "@/lib/calculos";
import type { Documento } from "@/lib/tipos";
import { Tarjeta } from "./ui";

/** Cliente y detalle (partidas, adicionales, extras y totales) de una cotización o factura. */
export function DetalleDocumento({ d }: { d: Documento }) {
  const m = d.config.moneda;
  const dinero = (n: number) => formatoDinero(n, m);
  const t = calcularTotales(d.partidas, d.extras, d.config);

  return (
    <>
      <Tarjeta titulo="Cliente">
        <p className="text-lg font-semibold">{d.cliente.nombre}</p>
        {d.cliente.rnc && <p className="text-[15px] text-slate-600">RNC / Cédula: {d.cliente.rnc}</p>}
        {d.cliente.telefono && <p className="text-[15px] text-slate-600">{d.cliente.telefono}</p>}
        {d.cliente.direccion && <p className="text-[15px] text-slate-600">{d.cliente.direccion}</p>}
        {d.cliente.nota && <p className="mt-1 text-[15px] italic text-slate-500">{d.cliente.nota}</p>}
      </Tarjeta>

      <Tarjeta titulo="Detalle">
        <ul className="divide-y divide-slate-100">
          {d.partidas.map((p) => {
            const r = calcularPartida(p);
            return (
              <li key={p.id} className="py-2">
                <div className="flex justify-between gap-3">
                  <span className="font-semibold">{p.descripcion || p.tipo.nombre}</span>
                  <span className="shrink-0 font-semibold">{dinero(r.subtotal)}</span>
                </div>
                <p className="text-sm text-slate-500">
                  {p.descripcion && p.tipo.nombre ? `${p.tipo.nombre} · ` : ""}
                  {textoMedida(p)} · {dinero(r.precioUnitario)}
                  {p.tipo.unidad === "global" ? "" : `/${UNIDAD_CORTA[p.tipo.unidad]}`}
                  {r.ajustado && !p.libre ? " (precio ajustado)" : ""}
                </p>
                {r.adicionales.map((a) => (
                  <p key={a.id} className="flex justify-between gap-3 text-sm text-slate-600">
                    <span>
                      + {a.nombre} · {formatoNumero(a.cantidad)} {UNIDAD_CORTA[a.unidad]}
                    </span>
                    <span className="shrink-0">{dinero(a.subtotal)}</span>
                  </p>
                ))}
              </li>
            );
          })}
          {aNumero(d.extras.transporte) > 0 && (
            <li className="flex justify-between py-2">
              <span>Transporte</span>
              <span>{dinero(aNumero(d.extras.transporte))}</span>
            </li>
          )}
          {d.extras.otros
            .filter((o) => aNumero(o.monto) > 0)
            .map((o) => (
              <li key={o.id} className="flex justify-between gap-3 py-2">
                <span>{o.descripcion || "Otro cargo"}</span>
                <span className="shrink-0">{dinero(aNumero(o.monto))}</span>
              </li>
            ))}
        </ul>
        <dl className="mt-2 grid grid-cols-2 gap-y-1 border-t border-slate-200 pt-2 text-[15px]">
          <dt className="text-slate-500">Subtotal</dt>
          <dd className="text-right">{dinero(t.subtotal)}</dd>
          {t.descuento > 0 && (
            <>
              <dt className="text-slate-500">Descuento</dt>
              <dd className="text-right">- {dinero(t.descuento)}</dd>
            </>
          )}
          {d.config.itbisActivo && (
            <>
              <dt className="text-slate-500">ITBIS ({formatoNumero(d.config.itbisPct)}%)</dt>
              <dd className="text-right">{dinero(t.itbis)}</dd>
            </>
          )}
          <dt className="font-bold">Total</dt>
          <dd className="text-right font-bold">{dinero(t.total)}</dd>
        </dl>
      </Tarjeta>
    </>
  );
}

/** Flecha para volver + número + estado. */
export function CabeceraDocumento({ numero, subtitulo, children }: { numero: string; subtitulo: string; children?: React.ReactNode }) {
  return (
    <header className="flex items-center gap-2 px-2 pb-2 pt-4">
      <a href="/historial" aria-label="Volver al historial" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-slate-600 active:bg-slate-100">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M15 18l-6-6 6-6" />
        </svg>
      </a>
      <div className="min-w-0 flex-1">
        <h1 className="flex flex-wrap items-center gap-2 text-2xl font-extrabold tracking-tight">
          {numero}
          {children}
        </h1>
        <p className="truncate text-[15px] text-slate-500">{subtitulo}</p>
      </div>
    </header>
  );
}
