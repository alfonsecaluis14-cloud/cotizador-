"use client";

import { useState } from "react";
import { formatoNumero } from "@/lib/calculos";
import { listaMateriales, textoFerreteria } from "@/lib/materiales";
import type { Documento } from "@/lib/tipos";
import { useApp } from "./AppProvider";
import { Boton, ICONOS, Icono } from "./ui";

/** Botón "Lista para la ferretería": muestra los materiales y los manda por WhatsApp. Nunca va al PDF del cliente. */
export function ListaFerreteria({ doc }: { doc: Documento }) {
  const { negocio, avisar } = useApp();
  const [abierta, setAbierta] = useState(false);
  const lista = listaMateriales(doc.partidas, negocio?.rendimientos);
  if (!lista.length) return null;
  const texto = textoFerreteria(doc, negocio?.rendimientos);

  return (
    <>
      <Boton variante="secundario" className="w-full" onClick={() => setAbierta(true)}>
        🧾 Lista para la ferretería
      </Boton>
      {abierta && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center" onClick={() => setAbierta(false)}>
          <div role="dialog" aria-modal="true" aria-labelledby="ferreteria-titulo" className="max-h-[85dvh] w-full max-w-sm overflow-y-auto rounded-2xl bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h2 id="ferreteria-titulo" className="text-lg font-bold">
              Materiales aproximados
            </h2>
            <p className="mb-3 text-sm text-slate-500">Solo para ti y tu ferretería. No sale en el PDF del cliente.</p>
            <ul className="mb-4 divide-y divide-slate-100 rounded-xl border border-slate-200">
              {lista.map((l) => (
                <li key={l.nombre} className="flex justify-between gap-3 px-3 py-2 text-[15px]">
                  <span>{l.nombre}</span>
                  <b className="shrink-0">
                    {formatoNumero(l.cantidad, 0)} {l.unidad.toLowerCase() === l.nombre.toLowerCase() ? "" : l.unidad}
                  </b>
                </li>
              ))}
            </ul>
            <p className="mb-3 text-xs text-slate-500">Los rendimientos se ajustan en Mi negocio → Calculadora de materiales.</p>
            <div className="flex flex-col gap-2">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(texto)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 text-base font-bold text-white"
              >
                <Icono d={ICONOS.whatsapp} />
                Mandar por WhatsApp
              </a>
              <Boton
                variante="secundario"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(texto);
                    avisar("Lista copiada");
                  } catch {
                    avisar("No se pudo copiar", "error");
                  }
                }}
              >
                <Icono d={ICONOS.copiar} />
                Copiar
              </Boton>
              <Boton variante="fantasma" onClick={() => setAbierta(false)}>
                Cerrar
              </Boton>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
