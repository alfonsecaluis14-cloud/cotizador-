"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useApp } from "@/components/AppProvider";
import { COLOR_ESTADO, EstadoSelector } from "@/components/EstadoSelector";
import { useAcciones } from "@/components/useAcciones";
import { Dialogo, Encabezado, ICONOS, Icono, Texto } from "@/components/ui";
import { calcularCobro, formatoDinero, formatoFecha, totalCotizacion } from "@/lib/calculos";
import type { Cotizacion } from "@/lib/tipos";

function EtiquetaFactura({ c }: { c: Cotizacion }) {
  if (!c.factura) return null;
  const cobro = calcularCobro(totalCotizacion(c), c.factura.pagos);
  return (
    <p className={`mt-0.5 text-sm font-semibold ${cobro.pagada ? "text-green-700" : "text-amber-700"}`}>
      {c.factura.numero} · {cobro.pagada ? "Pagada" : `Pendiente ${formatoDinero(cobro.pendiente, c.config.moneda)}`}
    </p>
  );
}

function sinAcentos(s: string) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

export default function Historial() {
  const { cotizaciones, negocio, actualizarCotizacion, borrarCotizacion, avisar } = useApp();
  const { enviar, duplicar } = useAcciones();
  const [busqueda, setBusqueda] = useState("");
  const [aBorrar, setABorrar] = useState<Cotizacion | null>(null);
  const moneda = negocio?.moneda ?? "RD$";

  const ordenadas = useMemo(() => [...cotizaciones].sort((a, b) => b.fecha.localeCompare(a.fecha)), [cotizaciones]);
  const filtradas = useMemo(() => {
    const q = sinAcentos(busqueda.trim());
    return q ? ordenadas.filter((c) => sinAcentos(c.cliente.nombre).includes(q) || c.numero.toLowerCase().includes(q) || (c.factura?.numero ?? "").toLowerCase().includes(q)) : ordenadas;
  }, [ordenadas, busqueda]);

  const mes = useMemo(() => {
    const hoy = new Date();
    const delMes = cotizaciones.filter((c) => {
      const f = new Date(c.fecha);
      return f.getMonth() === hoy.getMonth() && f.getFullYear() === hoy.getFullYear();
    });
    const aprobadas = delMes.filter((c) => c.estado === "Aprobada");
    // Si hay cotizaciones en otra moneda, se suman solo las de la moneda actual.
    const total = aprobadas.filter((c) => c.config.moneda === moneda).reduce((s, c) => s + c.total, 0);
    // Lo cobrado: pagos registrados este mes (de cualquier cotización, aunque sea de otro mes).
    const cobrado = cotizaciones
      .filter((c) => c.config.moneda === moneda)
      .flatMap((c) => c.factura?.pagos ?? [])
      .filter((p) => {
        const f = new Date(p.fecha);
        return f.getMonth() === hoy.getMonth() && f.getFullYear() === hoy.getFullYear();
      })
      .reduce((s, p) => s + p.monto, 0);
    const porCobrar = cotizaciones
      .filter((c) => c.factura && c.config.moneda === moneda)
      .reduce((s, c) => s + calcularCobro(totalCotizacion(c), c.factura?.pagos).pendiente, 0);
    return { enviadas: delMes.length, aprobadas: aprobadas.length, total, cobrado, porCobrar, nombre: hoy.toLocaleDateString("es-DO", { month: "long" }) };
  }, [cotizaciones, moneda]);

  return (
    <main className="pb-24">
      <Encabezado titulo="Historial" subtitulo={`${cotizaciones.length} cotizaci${cotizaciones.length === 1 ? "ón" : "ones"}`} />

      <section className="mx-4 mb-4 rounded-2xl bg-slate-900 p-4 text-white">
        <p className="text-sm font-semibold capitalize text-slate-300">Este mes · {mes.nombre}</p>
        <div className="mt-2 grid grid-cols-2 gap-2 text-center">
          <div>
            <p className="text-2xl font-extrabold">{mes.enviadas}</p>
            <p className="text-[13px] text-slate-300">Enviadas</p>
          </div>
          <div>
            <p className="text-2xl font-extrabold text-green-400">{mes.aprobadas}</p>
            <p className="text-[13px] text-slate-300">Aprobadas</p>
          </div>
        </div>
        <div className="mt-3 space-y-1.5 border-t border-white/15 pt-3">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-[13px] text-slate-300">Total aprobado</p>
            <p className="text-xl font-extrabold">{formatoDinero(mes.total, moneda)}</p>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-[13px] text-slate-300">Cobrado este mes</p>
            <p className="text-lg font-extrabold text-green-400">{formatoDinero(mes.cobrado, moneda)}</p>
          </div>
          {mes.porCobrar > 0 && (
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-[13px] text-slate-300">Por cobrar (facturas)</p>
              <p className="text-lg font-extrabold text-amber-300">{formatoDinero(mes.porCobrar, moneda)}</p>
            </div>
          )}
        </div>
      </section>

      {cotizaciones.length > 0 && (
        <div className="mx-4 mb-4">
          <Texto type="search" aria-label="Buscar por cliente" valor={busqueda} onValor={setBusqueda} placeholder="Buscar por nombre del cliente" />
        </div>
      )}

      {cotizaciones.length === 0 ? (
        <div className="mx-4 rounded-2xl border border-dashed border-slate-300 p-6 text-center">
          <p className="text-[15px] text-slate-600">Todavía no tienes cotizaciones.</p>
          <Link href="/" className="mt-3 inline-flex min-h-12 items-center rounded-xl bg-primario px-5 font-bold text-white">
            Hacer la primera
          </Link>
        </div>
      ) : filtradas.length === 0 ? (
        <p className="mx-4 text-center text-[15px] text-slate-500">Ninguna cotización con “{busqueda}”.</p>
      ) : (
        <ul className="space-y-3 px-4">
          {filtradas.map((c) => (
            <li key={c.id} className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
              <Link href={`/cotizacion?id=${encodeURIComponent(c.id)}`} className="block">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-lg font-bold">{c.cliente.nombre}</p>
                    <p className="text-sm text-slate-500">
                      {c.numero} · {formatoFecha(c.fecha)}
                    </p>
                    {c.factura && <EtiquetaFactura c={c} />}
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-extrabold">{formatoDinero(c.total, c.config.moneda)}</p>
                    <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-bold ${COLOR_ESTADO[c.estado]}`}>{c.estado}</span>
                  </div>
                </div>
              </Link>
              <div className="mt-3">
                <EstadoSelector valor={c.estado} onCambio={(estado) => actualizarCotizacion(c.id, { estado })} />
              </div>
              <div className="mt-2 grid grid-cols-3 gap-1 text-[14px] font-semibold">
                <button type="button" onClick={() => enviar(c)} className="flex min-h-12 items-center justify-center gap-1 rounded-lg text-[#128C7E] active:bg-green-50">
                  <Icono d={ICONOS.whatsapp} /> Enviar
                </button>
                <button type="button" onClick={() => duplicar(c)} className="flex min-h-12 items-center justify-center gap-1 rounded-lg text-slate-700 active:bg-slate-100">
                  <Icono d={ICONOS.copiar} /> Duplicar
                </button>
                <button type="button" onClick={() => setABorrar(c)} className="flex min-h-12 items-center justify-center gap-1 rounded-lg text-red-600 active:bg-red-50">
                  <Icono d={ICONOS.basura} /> Borrar
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialogo
        abierto={!!aBorrar}
        titulo={`¿Borrar ${aBorrar?.numero ?? ""}?`}
        mensaje={`La cotización de ${aBorrar?.cliente.nombre ?? ""} se borra para siempre.`}
        textoConfirmar="Sí, borrar"
        peligro
        onCancelar={() => setABorrar(null)}
        onConfirmar={() => {
          if (aBorrar) {
            borrarCotizacion(aBorrar.id);
            avisar(`${aBorrar.numero} borrada`);
          }
          setABorrar(null);
        }}
      />
    </main>
  );
}
