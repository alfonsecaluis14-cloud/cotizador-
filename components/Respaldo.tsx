"use client";

import { useRef, useState } from "react";
import { nuevoId } from "@/lib/id";
import { validarRespaldo, type Respaldo as TRespaldo } from "@/lib/storage";
import { descargarArchivo } from "@/lib/whatsapp";
import { useApp } from "./AppProvider";
import { Boton, Dialogo, ICONOS, Icono } from "./ui";

export function Respaldo() {
  const { exportarRespaldo, importarRespaldo, avisar, cotizaciones, facturas, respaldoPrevio } = useApp();
  const archivo = useRef<HTMLInputElement>(null);
  const [pendiente, setPendiente] = useState<TRespaldo | null>(null);

  function exportar() {
    const datos = exportarRespaldo();
    const fecha = new Date().toISOString().slice(0, 10);
    descargarArchivo(new Blob([JSON.stringify(datos)], { type: "application/json" }), `cotizador-respaldo-${fecha}.json`);
    avisar("Respaldo descargado. Guárdalo en tu Drive o mándatelo por WhatsApp.");
  }

  async function leerArchivo(f: File | undefined) {
    if (!f) return;
    try {
      const r = validarRespaldo(JSON.parse(await f.text()), nuevoId);
      if (!r) throw new Error();
      setPendiente(r);
    } catch {
      avisar("Ese archivo no es un respaldo del Cotizador.", "error");
    } finally {
      if (archivo.current) archivo.current.value = "";
    }
  }

  return (
    <>
      <p className="mb-3 text-[15px] text-slate-600">Todo se guarda en este celular. Haz un respaldo de vez en cuando por si cambias de teléfono o se borra el navegador.</p>
      <div className="flex flex-col gap-2">
        <Boton variante="secundario" onClick={exportar}>
          <Icono d={ICONOS.descargar} />
          Exportar respaldo
        </Boton>
        <Boton variante="secundario" onClick={() => archivo.current?.click()}>
          <Icono d={ICONOS.arriba} />
          Importar respaldo
        </Boton>
        <input ref={archivo} type="file" accept="application/json,.json" className="hidden" onChange={(e) => leerArchivo(e.target.files?.[0])} />
        {respaldoPrevio && (
          <button
            type="button"
            onClick={() => descargarArchivo(new Blob([respaldoPrevio], { type: "application/json" }), "cotizador-copia-antes-de-actualizar.json")}
            className="min-h-11 text-sm font-semibold text-slate-500 underline"
          >
            Descargar la copia automática de antes de la actualización
          </button>
        )}
      </div>
      <Dialogo
        abierto={!!pendiente}
        titulo="¿Importar este respaldo?"
        mensaje={
          <>
            Trae {pendiente?.cotizaciones.length ?? 0} cotizaciones, {pendiente?.facturas.length ?? 0} facturas y {pendiente?.tipos.length ?? 0} servicios
            {pendiente?.negocio?.nombre ? ` de ${pendiente.negocio.nombre}` : ""}. Va a <b>reemplazar</b> lo que tienes ahora ({cotizaciones.length} cotizaciones,{" "}
            {facturas.length} facturas, tus servicios y tu negocio).
          </>
        }
        textoConfirmar="Sí, reemplazar"
        peligro
        onCancelar={() => setPendiente(null)}
        onConfirmar={() => {
          if (pendiente) importarRespaldo(pendiente);
          setPendiente(null);
        }}
      />
    </>
  );
}
