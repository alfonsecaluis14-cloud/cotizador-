"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { useApp } from "@/components/AppProvider";
import { EstadoSelector } from "@/components/EstadoSelector";
import { useAcciones } from "@/components/useAcciones";
import { Boton, Dialogo, ICONOS, Icono, Tarjeta } from "@/components/ui";
import { FacturaPanel } from "@/components/FacturaPanel";
import { aNumero, calcularPartida, calcularTotales, formatoDinero, formatoFecha, formatoNumero, sumarDias, textoMedida, textoPiezas } from "@/lib/calculos";

function Detalle() {
  const params = useSearchParams();
  const id = params.get("id");
  const nueva = params.get("nueva") === "1";
  const router = useRouter();
  const { cotizaciones, actualizarCotizacion, borrarCotizacion, avisar } = useApp();
  const { enviar, descargar, duplicar } = useAcciones();
  const [confirmarBorrar, setConfirmarBorrar] = useState(false);
  const c = cotizaciones.find((x) => x.id === id);

  if (!c) {
    return (
      <main className="px-4 pt-10 text-center">
        <p className="text-lg text-slate-600">No encontramos esa cotización.</p>
        <Link href="/historial" className="mt-4 inline-block font-semibold text-primario underline">
          Ir al historial
        </Link>
      </main>
    );
  }

  const m = c.config.moneda;
  const d = (n: number) => formatoDinero(n, m);
  const t = calcularTotales(c.partidas, c.extras, c.config);

  return (
    <main className="pb-24">
      <header className="flex items-center gap-2 px-2 pb-2 pt-4">
        <Link href="/historial" aria-label="Volver al historial" className="flex h-12 w-12 items-center justify-center rounded-xl text-slate-600 active:bg-slate-100">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </Link>
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold tracking-tight">
            {c.numero}
            {c.factura && <span className="ml-2 align-middle text-sm font-bold text-primario">→ {c.factura.numero}</span>}
          </h1>
          <p className="truncate text-[15px] text-slate-500">
            {formatoFecha(c.fecha)} · vence {formatoFecha(sumarDias(c.fecha, c.config.validezDias))}
          </p>
        </div>
      </header>

      {nueva && (
        <div className="mx-4 mb-4 rounded-2xl bg-green-50 p-4 text-[15px] text-green-800">
          <p className="font-bold">¡Cotización lista!</p>
          <p>Mándala por WhatsApp ahora. Queda guardada en tu historial.</p>
        </div>
      )}

      <Tarjeta className="!bg-primario-claro !border-orange-200">
        <p className="text-sm font-bold uppercase tracking-wide text-slate-500">Total</p>
        <p className="text-3xl font-extrabold text-slate-900">{d(t.total)}</p>
        {t.anticipo > 0 && <p className="text-[15px] text-slate-600">Anticipo {d(t.anticipo)}</p>}
        <div className="mt-4 flex flex-col gap-2">
          <Boton variante={c.factura ? "secundario" : "whatsapp"} onClick={() => enviar(c)}>
            <Icono d={ICONOS.whatsapp} />
            {c.factura ? "Enviar cotización" : "Enviar por WhatsApp"}
          </Boton>
          <Boton variante="secundario" onClick={() => descargar(c)}>
            <Icono d={ICONOS.descargar} />
            {c.factura ? "Descargar cotización" : "Solo descargar PDF"}
          </Boton>
        </div>
      </Tarjeta>

      <Tarjeta titulo="Estado">
        <EstadoSelector
          valor={c.estado}
          onCambio={(estado) => {
            actualizarCotizacion(c.id, { estado });
            avisar(`Marcada como ${estado.toLowerCase()}`);
          }}
        />
      </Tarjeta>

      {(c.estado !== "Rechazada" || c.factura) && <FacturaPanel c={c} />}

      <Tarjeta titulo="Cliente">
        <p className="text-lg font-semibold">{c.cliente.nombre}</p>
        {c.cliente.telefono && <p className="text-[15px] text-slate-600">{c.cliente.telefono}</p>}
        {c.cliente.direccion && <p className="text-[15px] text-slate-600">{c.cliente.direccion}</p>}
        {c.cliente.nota && <p className="mt-1 text-[15px] italic text-slate-500">{c.cliente.nota}</p>}
      </Tarjeta>

      <Tarjeta titulo="Detalle">
        <ul className="divide-y divide-slate-100">
          {c.partidas.map((p) => {
            const r = calcularPartida(p);
            return (
              <li key={p.id} className="py-2">
                <div className="flex justify-between gap-3">
                  <span className="font-semibold">{p.descripcion || p.tipo.nombre}</span>
                  <span className="shrink-0 font-semibold">{d(r.subtotal)}</span>
                </div>
                <p className="text-sm text-slate-500">
                  {p.tipo.nombre} · {textoMedida(p)}
                  {r.piezas !== null && ` · ${textoPiezas(r)}`}
                </p>
              </li>
            );
          })}
          {aNumero(c.extras.transporte) > 0 && (
            <li className="flex justify-between py-2">
              <span>Transporte</span>
              <span>{d(aNumero(c.extras.transporte))}</span>
            </li>
          )}
          {c.extras.otros
            .filter((o) => aNumero(o.monto) > 0)
            .map((o) => (
              <li key={o.id} className="flex justify-between gap-3 py-2">
                <span>{o.descripcion || "Otro cargo"}</span>
                <span className="shrink-0">{d(aNumero(o.monto))}</span>
              </li>
            ))}
        </ul>
        <dl className="mt-2 grid grid-cols-2 gap-y-1 border-t border-slate-200 pt-2 text-[15px]">
          <dt className="text-slate-500">Subtotal</dt>
          <dd className="text-right">{d(t.subtotal)}</dd>
          {t.descuento > 0 && (
            <>
              <dt className="text-slate-500">Descuento</dt>
              <dd className="text-right">- {d(t.descuento)}</dd>
            </>
          )}
          {c.config.itbisActivo && (
            <>
              <dt className="text-slate-500">ITBIS ({formatoNumero(c.config.itbisPct)}%)</dt>
              <dd className="text-right">{d(t.itbis)}</dd>
            </>
          )}
          <dt className="font-bold">Total</dt>
          <dd className="text-right font-bold">{d(t.total)}</dd>
        </dl>
      </Tarjeta>

      <div className="mx-4 flex gap-2">
        <Boton variante="secundario" className="flex-1" onClick={() => duplicar(c)}>
          <Icono d={ICONOS.copiar} />
          Duplicar
        </Boton>
        <Boton variante="secundario" className="flex-1 !text-red-600" onClick={() => setConfirmarBorrar(true)}>
          <Icono d={ICONOS.basura} />
          Borrar
        </Boton>
      </div>

      <Dialogo
        abierto={confirmarBorrar}
        titulo={`¿Borrar ${c.numero}?`}
        mensaje={`La cotización de ${c.cliente.nombre}${c.factura ? `, su factura ${c.factura.numero} y sus pagos` : ""} se borra para siempre.`}
        textoConfirmar="Sí, borrar"
        peligro
        onCancelar={() => setConfirmarBorrar(false)}
        onConfirmar={() => {
          borrarCotizacion(c.id);
          avisar(`${c.numero} borrada`);
          router.replace("/historial");
        }}
      />
    </main>
  );
}

export default function Pagina() {
  return (
    <Suspense>
      <Detalle />
    </Suspense>
  );
}
