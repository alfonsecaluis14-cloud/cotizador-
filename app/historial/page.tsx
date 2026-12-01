"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useApp } from "@/components/AppProvider";
import { EtiquetaEstado } from "@/components/EstadoSelector";
import { useAcciones } from "@/components/useAcciones";
import { Encabezado, ICONOS, Icono, Segmentado, Texto } from "@/components/ui";
import { calcularCobro, estadoCotizacion, estadoFactura, formatoDinero, formatoFecha, totalCotizacion } from "@/lib/calculos";
import { escribir, leer } from "@/lib/storage";
import { esFactura, type Documento, type EstadoCotizacionVisible, type EstadoFactura } from "@/lib/tipos";

type Vista = "todo" | "cotizaciones" | "facturas";
type EstadoFiltro = "todos" | EstadoCotizacionVisible | EstadoFactura;

const ESTADOS_COT: EstadoCotizacionVisible[] = ["Borrador", "Enviada", "Aprobada", "Rechazada", "Vencida", "Anulada"];
const ESTADOS_FAC: EstadoFactura[] = ["Borrador", "Pendiente", "Abonada", "Pagada", "Anulada"];

function sinAcentos(s: string) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

function estadoDe(d: Documento): EstadoCotizacionVisible | EstadoFactura {
  return esFactura(d) ? estadoFactura(d) : estadoCotizacion(d);
}

function esteMes(iso: string, hoy: Date) {
  const f = new Date(iso);
  return f.getMonth() === hoy.getMonth() && f.getFullYear() === hoy.getFullYear();
}

export default function Historial() {
  const { cotizaciones, facturas, negocio } = useApp();
  const { enviar, duplicar } = useAcciones();
  const [busqueda, setBusqueda] = useState("");
  const [vista, setVista] = useState<Vista>("todo");
  const [estado, setEstado] = useState<EstadoFiltro>("todos");
  const moneda = negocio?.moneda ?? "RD$";

  // Recordar el filtro en este celular.
  useEffect(() => {
    const v = leer<Vista>("cp_historial_vista", "todo");
    if (v === "todo" || v === "cotizaciones" || v === "facturas") setVista(v);
  }, []);

  const todos = useMemo<Documento[]>(() => [...cotizaciones, ...facturas].sort((a, b) => b.fecha.localeCompare(a.fecha)), [cotizaciones, facturas]);

  const estadosDisponibles: (EstadoCotizacionVisible | EstadoFactura)[] =
    vista === "cotizaciones" ? ESTADOS_COT : vista === "facturas" ? ESTADOS_FAC : [...new Set<EstadoCotizacionVisible | EstadoFactura>([...ESTADOS_COT, ...ESTADOS_FAC])];

  const filtrados = useMemo(() => {
    const q = sinAcentos(busqueda.trim());
    return todos.filter((d) => {
      if (vista === "cotizaciones" && esFactura(d)) return false;
      if (vista === "facturas" && !esFactura(d)) return false;
      if (estado !== "todos" && estadoDe(d) !== estado) return false;
      if (q && !sinAcentos(`${d.cliente.nombre} ${d.numero} ${esFactura(d) ? (d.cotizacionNumero ?? "") : (d.facturaNumero ?? "")}`).includes(q)) return false;
      return true;
    });
  }, [todos, vista, estado, busqueda]);

  const mes = useMemo(() => {
    const hoy = new Date();
    const enMoneda = <T extends Documento>(l: T[]) => l.filter((d) => d.config.moneda === moneda && !d.anulada);
    const cotsMes = enMoneda(cotizaciones).filter((c) => esteMes(c.fecha, hoy));
    const facsVivas = enMoneda(facturas).filter((f) => f.emitida);
    return {
      nombre: hoy.toLocaleDateString("es-DO", { month: "long" }),
      cantidad: cotsMes.length,
      cotizado: cotsMes.reduce((s, c) => s + totalCotizacion(c), 0),
      aprobado: cotsMes.filter((c) => c.estado === "Aprobada").reduce((s, c) => s + totalCotizacion(c), 0),
      facturado: facsVivas.filter((f) => esteMes(f.fecha, hoy)).reduce((s, f) => s + totalCotizacion(f), 0),
      cobrado: facsVivas.flatMap((f) => f.pagos).filter((p) => esteMes(p.fecha, hoy)).reduce((s, p) => s + p.monto, 0),
      porCobrar: facsVivas.reduce((s, f) => s + calcularCobro(totalCotizacion(f), f.pagos).pendiente, 0),
    };
  }, [cotizaciones, facturas, moneda]);

  const d = (n: number) => formatoDinero(n, moneda);
  const vacio = todos.length === 0;

  return (
    <main className="pb-24">
      <Encabezado titulo="Historial" subtitulo={`${cotizaciones.length} cotizaci${cotizaciones.length === 1 ? "ón" : "ones"} · ${facturas.length} factura${facturas.length === 1 ? "" : "s"}`} />

      <section className="mx-4 mb-4 rounded-2xl bg-slate-900 p-4 text-white">
        <p className="text-sm font-semibold capitalize text-slate-300">
          Este mes · {mes.nombre} · {mes.cantidad} cotizaci{mes.cantidad === 1 ? "ón" : "ones"}
        </p>
        <dl className="mt-3 space-y-1.5">
          {(
            [
              ["Cotizado", mes.cotizado, "text-white"],
              ["Aprobado", mes.aprobado, "text-green-300"],
              ["Facturado", mes.facturado, "text-sky-300"],
              ["Cobrado", mes.cobrado, "text-green-400"],
              ["Pendiente por cobrar", mes.porCobrar, "text-amber-300"],
            ] as const
          ).map(([etiqueta, valor, color]) => (
            <div key={etiqueta} className="flex items-baseline justify-between gap-2">
              <dt className="text-[14px] text-slate-300">{etiqueta}</dt>
              <dd className={`text-lg font-extrabold ${color}`}>{d(valor)}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-2 text-xs text-slate-400">“Pendiente por cobrar” suma todas las facturas emitidas, no solo las del mes.</p>
      </section>

      {!vacio && (
        <div className="mx-4 mb-3 space-y-3">
          <Segmentado<Vista>
            etiqueta="Qué ver"
            valor={vista}
            onCambio={(v) => {
              setVista(v);
              setEstado("todos");
              escribir("cp_historial_vista", v);
            }}
            opciones={[
              { valor: "todo", texto: "Todo" },
              { valor: "cotizaciones", texto: "Cotizaciones" },
              { valor: "facturas", texto: "Facturas" },
            ]}
          />
          <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1" role="radiogroup" aria-label="Filtrar por estado">
            {(["todos", ...estadosDisponibles] as EstadoFiltro[]).map((e) => (
              <button
                key={e}
                type="button"
                role="radio"
                aria-checked={estado === e}
                onClick={() => setEstado(e)}
                className={`min-h-10 shrink-0 rounded-full border px-3 text-sm font-semibold ${estado === e ? "border-slate-900 bg-slate-900 text-white" : "border-slate-300 bg-white text-slate-600"}`}
              >
                {e === "todos" ? "Todos" : e}
              </button>
            ))}
          </div>
          <Texto type="search" aria-label="Buscar por cliente o número" valor={busqueda} onValor={setBusqueda} placeholder="Buscar por cliente o número" />
        </div>
      )}

      {vacio ? (
        <div className="mx-4 rounded-2xl border border-dashed border-slate-300 p-6 text-center">
          <p className="text-[15px] text-slate-600">Todavía no tienes cotizaciones.</p>
          <Link href="/" className="mt-3 inline-flex min-h-12 items-center rounded-xl bg-primario px-5 font-bold text-white">
            Hacer la primera
          </Link>
        </div>
      ) : filtrados.length === 0 ? (
        <p className="mx-4 text-center text-[15px] text-slate-500">No hay documentos con ese filtro.</p>
      ) : (
        <ul className="space-y-3 px-4">
          {filtrados.map((doc) => {
            const fac = esFactura(doc);
            const est = estadoDe(doc);
            const total = totalCotizacion(doc);
            const cobro = fac ? calcularCobro(total, doc.pagos) : null;
            const href = fac ? `/factura?id=${encodeURIComponent(doc.id)}` : `/cotizacion?id=${encodeURIComponent(doc.id)}`;
            return (
              <li key={`${fac ? "f" : "c"}-${doc.id}`} className={`rounded-2xl border bg-white p-3 shadow-sm ${doc.anulada ? "border-dashed border-slate-300 opacity-60" : "border-slate-200"}`}>
                <Link href={href} className="block">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className={`truncate text-lg font-bold ${doc.anulada ? "line-through" : ""}`}>{doc.cliente.nombre}</p>
                      <p className="text-sm text-slate-500">
                        <span className={`mr-1 rounded px-1.5 py-0.5 text-[11px] font-black ${fac ? "bg-sky-100 text-sky-800" : "bg-orange-100 text-orange-800"}`}>{fac ? "FACTURA" : "COTIZACIÓN"}</span>
                        {doc.numero} · {formatoFecha(doc.fecha)}
                      </p>
                      {fac
                        ? doc.cotizacionNumero && <p className="text-xs text-slate-400">Basada en {doc.cotizacionNumero}</p>
                        : doc.facturaNumero && <p className="text-xs text-slate-400">Factura {doc.facturaNumero}</p>}
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="font-extrabold">{formatoDinero(total, doc.config.moneda)}</p>
                      <EtiquetaEstado estado={est} />
                      {cobro && !doc.anulada && cobro.pagado > 0 && !cobro.pagada && (
                        <p className="mt-0.5 text-xs font-semibold text-amber-700">Debe {formatoDinero(cobro.pendiente, doc.config.moneda)}</p>
                      )}
                    </div>
                  </div>
                </Link>
                <div className="mt-2 grid grid-cols-3 gap-1 border-t border-slate-100 pt-2 text-[14px] font-semibold">
                  <button type="button" onClick={() => enviar(doc)} className="flex min-h-11 items-center justify-center gap-1 rounded-lg text-[#128C7E] active:bg-green-50">
                    <Icono d={ICONOS.whatsapp} /> Enviar
                  </button>
                  <button type="button" onClick={() => duplicar(doc)} className="flex min-h-11 items-center justify-center gap-1 rounded-lg text-slate-700 active:bg-slate-100">
                    <Icono d={ICONOS.copiar} /> Duplicar
                  </button>
                  <Link href={href} className="flex min-h-11 items-center justify-center gap-1 rounded-lg text-primario active:bg-primario-claro">
                    Abrir →
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
