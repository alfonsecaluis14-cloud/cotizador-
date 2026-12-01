"use client";

import type { EstadoCotizacion, EstadoCotizacionVisible, EstadoFactura } from "@/lib/tipos";

export const COLOR_ESTADO: Record<EstadoCotizacionVisible | EstadoFactura, string> = {
  Borrador: "bg-slate-200 text-slate-700",
  Enviada: "bg-blue-100 text-blue-800",
  Aprobada: "bg-green-100 text-green-800",
  Rechazada: "bg-red-100 text-red-800",
  Vencida: "bg-amber-100 text-amber-800",
  Anulada: "bg-slate-800 text-white",
  Pendiente: "bg-amber-100 text-amber-800",
  Abonada: "bg-blue-100 text-blue-800",
  Pagada: "bg-green-100 text-green-800",
};

export function EtiquetaEstado({ estado, className = "" }: { estado: EstadoCotizacionVisible | EstadoFactura; className?: string }) {
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${COLOR_ESTADO[estado]} ${className}`}>{estado}</span>;
}

const OPCIONES: { valor: EstadoCotizacion; activo: string }[] = [
  { valor: "Borrador", activo: "bg-slate-600 text-white" },
  { valor: "Enviada", activo: "bg-blue-600 text-white" },
  { valor: "Aprobada", activo: "bg-green-600 text-white" },
  { valor: "Rechazada", activo: "bg-red-600 text-white" },
];

/** Botones para cambiar el estado de una cotización (2 × 2 para que quepan en el celular). */
export function EstadoSelector({ valor, onCambio }: { valor: EstadoCotizacion; onCambio: (e: EstadoCotizacion) => void }) {
  return (
    <div role="radiogroup" aria-label="Estado de la cotización" className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
      {OPCIONES.map((o) => {
        const activo = o.valor === valor;
        return (
          <button
            key={o.valor}
            type="button"
            role="radio"
            aria-checked={activo}
            onClick={() => onCambio(o.valor)}
            className={`min-h-11 rounded-lg px-2 text-[15px] font-semibold ${activo ? `${o.activo} shadow-sm` : "text-slate-500"}`}
          >
            {o.valor}
          </button>
        );
      })}
    </div>
  );
}
