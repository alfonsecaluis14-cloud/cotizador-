"use client";

import { useState } from "react";
import { aNumero, calcularCobro, calcularTotales, formatoDinero, formatoFecha, totalCotizacion } from "@/lib/calculos";
import type { Cotizacion, Pago } from "@/lib/tipos";
import { useApp } from "./AppProvider";
import { useAcciones } from "./useAcciones";
import { Boton, Dialogo, ICONOS, Icono, NumeroTexto, Tarjeta } from "./ui";

const NOTAS = ["Anticipo", "Abono", "Balance final"];

/** Factura sin valor fiscal, pagos y recibos de una cotización. */
export function FacturaPanel({ c }: { c: Cotizacion }) {
  const { facturar, registrarPago, borrarPago, avisar } = useApp();
  const { enviar, descargar } = useAcciones();
  const [formAbierto, setFormAbierto] = useState(false);
  const [monto, setMonto] = useState("");
  const [nota, setNota] = useState("");
  const [aBorrar, setABorrar] = useState<Pago | null>(null);
  const m = c.config.moneda;
  const d = (n: number) => formatoDinero(n, m);

  if (!c.factura) {
    return (
      <Tarjeta titulo="Factura">
        <p className="mb-3 text-[15px] text-slate-600">¿Te aprobaron el trabajo? Conviértela en factura y lleva aquí lo que te van pagando, con un recibo por cada pago.</p>
        <Boton
          className="w-full"
          onClick={() => {
            const nueva = facturar(c.id);
            if (nueva?.factura) avisar(`Factura ${nueva.factura.numero} creada`);
          }}
        >
          <Icono d={ICONOS.copiar} />
          Convertir en factura
        </Boton>
        <p className="mt-2 text-xs text-slate-500">Documento sin valor fiscal: no sustituye una factura electrónica (e-CF) de la DGII.</p>
      </Tarjeta>
    );
  }

  const f = c.factura;
  const cobro = calcularCobro(totalCotizacion(c), f.pagos);
  const pct = cobro.total > 0 ? Math.min(100, (cobro.pagado / cobro.total) * 100) : 0;

  function abrirForm() {
    const t = calcularTotales(c.partidas, c.extras, c.config);
    const sugerido = f.pagos.length === 0 && t.anticipo > 0 && t.anticipo < cobro.pendiente ? t.anticipo : cobro.pendiente;
    setMonto(String(sugerido));
    setNota(f.pagos.length === 0 && sugerido < cobro.pendiente ? "Anticipo" : "Balance final");
    setFormAbierto(true);
  }

  function guardar(yEnviar: boolean) {
    const valor = aNumero(monto);
    if (valor <= 0) {
      avisar("Escribe cuánto te pagaron", "error");
      return;
    }
    const pago = registrarPago(c.id, valor, nota);
    if (!pago) return;
    setFormAbierto(false);
    avisar(`Pago registrado. Recibo ${pago.recibo}`);
    // El estado todavía no tiene el pago nuevo: se arma aquí para el PDF.
    const conPago: Cotizacion = { ...c, factura: { ...f, pagos: [...f.pagos, pago] } };
    if (yEnviar) enviar(conPago, { tipo: "recibo", pagoId: pago.id });
  }

  return (
    <Tarjeta
      titulo={`Factura ${f.numero}`}
      accion={
        <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${cobro.pagada ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"}`}>
          {cobro.pagada ? "Pagada" : cobro.pagado > 0 ? "Pago parcial" : "Por cobrar"}
        </span>
      }
    >
      <p className="-mt-2 mb-3 text-sm text-slate-500">
        {formatoFecha(f.fecha)} · sin valor fiscal
      </p>

      <div className="mb-1 flex justify-between text-[15px]">
        <span className="text-slate-500">Pagado</span>
        <span className="font-bold text-green-700">{d(cobro.pagado)}</span>
      </div>
      <div className="mb-2 h-2.5 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label="Cobrado">
        <div className="h-full rounded-full bg-green-500 transition-all" style={{ width: `${pct}%` }} />
      </div>
      <div className="mb-4 flex justify-between text-[15px]">
        <span className="text-slate-500">Pendiente</span>
        <span className="font-extrabold">{d(cobro.pendiente)}</span>
      </div>

      <div className="flex flex-col gap-2">
        <Boton variante="whatsapp" onClick={() => enviar(c, { tipo: "factura" })}>
          <Icono d={ICONOS.whatsapp} />
          Enviar factura
        </Boton>
        <Boton variante="secundario" onClick={() => descargar(c, { tipo: "factura" })}>
          <Icono d={ICONOS.descargar} />
          Descargar factura
        </Boton>
      </div>

      <h3 className="mb-2 mt-5 font-bold text-slate-900">Pagos recibidos</h3>
      {f.pagos.length === 0 ? (
        <p className="mb-3 text-[15px] text-slate-500">Todavía no has registrado pagos.</p>
      ) : (
        <ul className="mb-3 divide-y divide-slate-100 rounded-xl border border-slate-200">
          {f.pagos.map((p) => (
            <li key={p.id} className="p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-semibold">{p.nota || "Pago"}</p>
                  <p className="text-sm text-slate-500">
                    {p.recibo} · {formatoFecha(p.fecha)}
                  </p>
                </div>
                <span className="shrink-0 font-bold">{d(p.monto)}</span>
              </div>
              <div className="mt-2 grid grid-cols-3 gap-1 text-[14px] font-semibold">
                <button type="button" onClick={() => enviar(c, { tipo: "recibo", pagoId: p.id })} className="flex min-h-11 items-center justify-center gap-1 rounded-lg text-[#128C7E] active:bg-green-50">
                  <Icono d={ICONOS.whatsapp} /> Recibo
                </button>
                <button type="button" onClick={() => descargar(c, { tipo: "recibo", pagoId: p.id })} className="flex min-h-11 items-center justify-center gap-1 rounded-lg text-slate-700 active:bg-slate-100">
                  <Icono d={ICONOS.descargar} /> PDF
                </button>
                <button type="button" onClick={() => setABorrar(p)} className="flex min-h-11 items-center justify-center gap-1 rounded-lg text-red-600 active:bg-red-50">
                  <Icono d={ICONOS.basura} /> Quitar
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {!cobro.pagada &&
        (formAbierto ? (
          <div className="rounded-xl border border-primario/40 bg-primario-claro p-3">
            <label htmlFor="monto-pago" className="mb-1 block text-[15px] font-semibold text-slate-700">
              ¿Cuánto te pagaron? ({m})
            </label>
            <NumeroTexto id="monto-pago" valor={monto} onValor={setMonto} placeholder="0" />
            <p className="mb-1 mt-3 text-[15px] font-semibold text-slate-700">Concepto</p>
            <div className="mb-3 flex flex-wrap gap-1.5">
              {NOTAS.map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-pressed={nota === n}
                  onClick={() => setNota(n)}
                  className={`min-h-10 rounded-full border px-3 text-sm font-semibold ${nota === n ? "border-primario bg-primario text-white" : "border-slate-300 bg-white text-slate-700"}`}
                >
                  {n}
                </button>
              ))}
            </div>
            <div className="flex flex-col gap-2">
              <Boton variante="whatsapp" onClick={() => guardar(true)}>
                Guardar y enviar recibo
              </Boton>
              <Boton variante="secundario" onClick={() => guardar(false)}>
                Solo guardar
              </Boton>
              <button type="button" onClick={() => setFormAbierto(false)} className="min-h-10 text-[15px] font-semibold text-slate-500">
                Cancelar
              </button>
            </div>
          </div>
        ) : (
          <Boton className="w-full" onClick={abrirForm}>
            + Registrar pago
          </Boton>
        ))}

      <Dialogo
        abierto={!!aBorrar}
        titulo={`¿Quitar el pago ${aBorrar?.recibo ?? ""}?`}
        mensaje={`Se quita el pago de ${aBorrar ? d(aBorrar.monto) : ""}. Si ya mandaste el recibo, avísale al cliente.`}
        textoConfirmar="Sí, quitar"
        peligro
        onCancelar={() => setABorrar(null)}
        onConfirmar={() => {
          if (aBorrar) {
            borrarPago(c.id, aBorrar.id);
            avisar("Pago quitado");
          }
          setABorrar(null);
        }}
      />
    </Tarjeta>
  );
}
