"use client";

import { useState } from "react";
import { aNumero, calcularCobro, calcularTotales, fechaCampoAIso, formatoDinero, formatoFecha, hoyLocal, totalCotizacion } from "@/lib/calculos";
import type { Factura, MetodoPago, Pago } from "@/lib/tipos";
import { useApp } from "./AppProvider";
import { useAcciones } from "./useAcciones";
import { Boton, Dialogo, ICONOS, Icono, NumeroTexto, Tarjeta, Texto } from "./ui";

const CONCEPTOS = ["Anticipo", "Abono", "Balance final"];
const METODOS: Exclude<MetodoPago, "">[] = ["Efectivo", "Transferencia", "Tarjeta", "Otro"];

function Chips<T extends string>({ opciones, valor, onCambio, etiqueta }: { opciones: readonly T[]; valor: T; onCambio: (v: T) => void; etiqueta: string }) {
  return (
    <div role="radiogroup" aria-label={etiqueta} className="mb-3 flex flex-wrap gap-1.5">
      {opciones.map((o) => (
        <button
          key={o}
          type="button"
          role="radio"
          aria-checked={valor === o}
          onClick={() => onCambio(o)}
          className={`min-h-10 rounded-full border px-3 text-sm font-semibold ${valor === o ? "border-primario bg-primario text-white" : "border-slate-300 bg-white text-slate-700"}`}
        >
          {o}
        </button>
      ))}
    </div>
  );
}

/** Pagos de una factura: lo pagado, lo pendiente, registrar pagos y mandar recibos. */
export function PagosPanel({ f }: { f: Factura }) {
  const { registrarPago, borrarPago, avisar } = useApp();
  const { enviar, descargar } = useAcciones();
  const [abierto, setAbierto] = useState(false);
  const [monto, setMonto] = useState("");
  const [nota, setNota] = useState("Anticipo");
  const [metodo, setMetodo] = useState<Exclude<MetodoPago, "">>("Transferencia");
  const [fecha, setFecha] = useState(hoyLocal());
  const [aBorrar, setABorrar] = useState<Pago | null>(null);
  const d = (n: number) => formatoDinero(n, f.config.moneda);
  const cobro = calcularCobro(totalCotizacion(f), f.pagos);
  const pct = cobro.total > 0 ? Math.min(100, (cobro.pagado / cobro.total) * 100) : 0;

  function abrir() {
    const t = calcularTotales(f.partidas, f.extras, f.config);
    const sugerido = f.pagos.length === 0 && t.anticipo > 0 && t.anticipo < cobro.pendiente ? t.anticipo : cobro.pendiente;
    setMonto(String(sugerido));
    setNota(f.pagos.length === 0 && sugerido < cobro.pendiente ? "Anticipo" : sugerido >= cobro.pendiente ? "Balance final" : "Abono");
    setFecha(hoyLocal());
    setAbierto(true);
  }

  function guardar(yEnviar: boolean) {
    const valor = aNumero(monto);
    if (valor <= 0) return avisar("Escribe cuánto te pagaron", "error");
    const pago = registrarPago(f.id, { monto: valor, nota, metodo, fecha: fechaCampoAIso(fecha) });
    if (!pago) return;
    setAbierto(false);
    avisar(`Pago registrado. Recibo ${pago.recibo}`);
    // El estado todavía no tiene el pago nuevo: se arma aquí para el PDF.
    if (yEnviar) enviar({ ...f, emitida: true, pagos: [...f.pagos, pago] }, { tipo: "recibo", pagoId: pago.id });
  }

  return (
    <Tarjeta titulo="Pagos">
      <div className="mb-1 flex justify-between text-[15px]">
        <span className="text-slate-500">Pagado</span>
        <span className="font-bold text-green-700">{d(cobro.pagado)}</span>
      </div>
      <div className="mb-2 h-2.5 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label="Cobrado">
        <div className="h-full rounded-full bg-green-500 transition-all" style={{ width: `${pct}%` }} />
      </div>
      <div className="mb-4 flex justify-between text-[15px]">
        <span className="text-slate-500">Balance pendiente</span>
        <span className="font-extrabold">{d(cobro.pendiente)}</span>
      </div>

      {f.pagos.length > 0 && (
        <ul className="mb-3 divide-y divide-slate-100 rounded-xl border border-slate-200">
          {f.pagos.map((p) => (
            <li key={p.id} className="p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-semibold">{p.nota || "Pago"}</p>
                  <p className="text-sm text-slate-500">
                    {p.recibo} · {formatoFecha(p.fecha)}
                    {p.metodo ? ` · ${p.metodo}` : ""}
                  </p>
                </div>
                <span className="shrink-0 font-bold">{d(p.monto)}</span>
              </div>
              <div className="mt-2 grid grid-cols-3 gap-1 text-[14px] font-semibold">
                <button type="button" onClick={() => enviar(f, { tipo: "recibo", pagoId: p.id })} className="flex min-h-11 items-center justify-center gap-1 rounded-lg text-[#128C7E] active:bg-green-50">
                  <Icono d={ICONOS.whatsapp} /> Recibo
                </button>
                <button type="button" onClick={() => descargar(f, { tipo: "recibo", pagoId: p.id })} className="flex min-h-11 items-center justify-center gap-1 rounded-lg text-slate-700 active:bg-slate-100">
                  <Icono d={ICONOS.descargar} /> PDF
                </button>
                {!f.anulada && (
                  <button type="button" onClick={() => setABorrar(p)} className="flex min-h-11 items-center justify-center gap-1 rounded-lg text-red-600 active:bg-red-50">
                    <Icono d={ICONOS.basura} /> Quitar
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {!f.anulada &&
        !cobro.pagada &&
        (abierto ? (
          <div className="rounded-xl border border-primario/40 bg-primario-claro p-3">
            <label htmlFor="monto-pago" className="mb-1 block text-[15px] font-semibold text-slate-700">
              ¿Cuánto te pagaron? ({f.config.moneda})
            </label>
            <NumeroTexto id="monto-pago" valor={monto} onValor={setMonto} placeholder="0" />
            <p className="mb-1 mt-3 text-[15px] font-semibold text-slate-700">Concepto</p>
            <Chips etiqueta="Concepto" opciones={CONCEPTOS} valor={nota} onCambio={setNota} />
            <p className="mb-1 text-[15px] font-semibold text-slate-700">Forma de pago</p>
            <Chips etiqueta="Forma de pago" opciones={METODOS} valor={metodo} onCambio={setMetodo} />
            <label htmlFor="fecha-pago" className="mb-1 block text-[15px] font-semibold text-slate-700">
              Fecha
            </label>
            <Texto id="fecha-pago" type="date" valor={fecha} onValor={setFecha} max={hoyLocal()} />
            <div className="mt-3 flex flex-col gap-2">
              <Boton variante="whatsapp" onClick={() => guardar(true)}>
                Guardar y enviar recibo
              </Boton>
              <Boton variante="secundario" onClick={() => guardar(false)}>
                Solo guardar
              </Boton>
              <button type="button" onClick={() => setAbierto(false)} className="min-h-10 text-[15px] font-semibold text-slate-500">
                Cancelar
              </button>
            </div>
          </div>
        ) : (
          <Boton className="w-full" onClick={abrir}>
            + Registrar pago
          </Boton>
        ))}
      {!f.anulada && !f.emitida && <p className="mt-2 text-xs text-slate-500">Al registrar un pago, la factura queda emitida y ya no se puede editar.</p>}

      <Dialogo
        abierto={!!aBorrar}
        titulo={`¿Quitar el pago ${aBorrar?.recibo ?? ""}?`}
        mensaje={`Se quita el pago de ${aBorrar ? d(aBorrar.monto) : ""}. El número de recibo no se vuelve a usar. Si ya mandaste el recibo, avísale al cliente.`}
        textoConfirmar="Sí, quitar"
        peligro
        onCancelar={() => setABorrar(null)}
        onConfirmar={() => {
          if (aBorrar) {
            borrarPago(f.id, aBorrar.id);
            avisar("Pago quitado");
          }
          setABorrar(null);
        }}
      />
    </Tarjeta>
  );
}
