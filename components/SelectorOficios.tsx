"use client";

import { OFICIOS } from "@/lib/oficios";
import { useApp } from "./AppProvider";

/**
 * Cuadrícula de oficios. Al tocar uno, se agregan sus trabajos de ejemplo.
 * Un oficio queda marcado si ya hay trabajos de ese oficio.
 */
export function SelectorOficios({ compacto = false }: { compacto?: boolean }) {
  const { tipos, agregarOficio, avisar } = useApp();
  const tiene = new Set(tipos.map((t) => t.oficio));

  return (
    <div className={`grid gap-2 ${compacto ? "grid-cols-2" : "grid-cols-2"}`}>
      {OFICIOS.map((o) => {
        const marcado = tiene.has(o.nombre);
        return (
          <button
            key={o.id}
            type="button"
            aria-pressed={marcado}
            onClick={() => {
              const n = agregarOficio(o.id);
              avisar(n > 0 ? `Se agregaron ${n} trabajos de ${o.nombre}` : `Ya tienes los trabajos de ${o.nombre}`);
            }}
            className={`flex min-h-16 items-start gap-2 rounded-xl border p-3 text-left transition-colors ${
              marcado ? "border-primario bg-primario-claro" : "border-slate-200 bg-white active:bg-slate-50"
            }`}
          >
            <span className="text-2xl leading-none" aria-hidden>
              {o.emoji}
            </span>
            <span className="min-w-0">
              <span className="block hyphens-auto break-words text-[15px] font-bold leading-tight text-slate-900">
                {o.nombre} {marcado && <span className="text-primario">✓</span>}
              </span>
              {!compacto && <span className="mt-0.5 block text-xs leading-snug text-slate-500">{o.descripcion}</span>}
            </span>
          </button>
        );
      })}
    </div>
  );
}
