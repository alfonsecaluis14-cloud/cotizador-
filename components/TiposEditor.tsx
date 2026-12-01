"use client";

import { useState } from "react";
import { formatoDinero, formatoNumero } from "@/lib/calculos";
import { M2_POR_PLANCHA } from "@/lib/defaults";
import { nuevoId } from "@/lib/id";
import type { Moneda, TipoTrabajo } from "@/lib/tipos";
import { useApp } from "./AppProvider";
import { BotonAgregar } from "./PartidaEditor";
import { Boton, Campo, Dialogo, ICONOS, Icono, Numero, Segmentado, Texto } from "./ui";

const UNA = 1 / M2_POR_PLANCHA;
const DOS = 2 / M2_POR_PLANCHA;

function textoPlanchas(ppu: number | null): string {
  if (!ppu) return "sin planchas";
  if (Math.abs(ppu - UNA) < 1e-6) return "1 cara";
  if (Math.abs(ppu - DOS) < 1e-6) return "2 caras";
  return `${formatoNumero(ppu, 3)} planchas/m²`;
}

function FilaTipo({
  tipo,
  moneda,
  abierto,
  primero,
  ultimo,
  onAbrir,
  onCambio,
  onMover,
  onBorrar,
}: {
  tipo: TipoTrabajo;
  moneda: Moneda;
  abierto: boolean;
  primero: boolean;
  ultimo: boolean;
  onAbrir: () => void;
  onCambio: (t: TipoTrabajo, precio?: boolean) => void;
  onMover: (dir: -1 | 1) => void;
  onBorrar: () => void;
}) {
  const unidad = tipo.unidad === "m2" ? "m²" : "m";
  const set = (c: Partial<TipoTrabajo>, precio = false) => onCambio({ ...tipo, ...c }, precio);
  const ppu = tipo.planchasPorUnidad;
  const modoPlanchas = !ppu ? "no" : Math.abs(ppu - UNA) < 1e-6 ? "una" : Math.abs(ppu - DOS) < 1e-6 ? "dos" : "otro";

  return (
    <li className="rounded-2xl border border-slate-200 bg-slate-50">
      <div className="flex items-center gap-1 p-2">
        <button type="button" onClick={onAbrir} aria-expanded={abierto} className="min-h-12 min-w-0 flex-1 px-1 text-left">
          <span className="block font-bold leading-tight text-slate-900">{tipo.nombre || "Sin nombre"}</span>
          <span className="block text-sm text-slate-500">
            {formatoDinero(tipo.manoObra + tipo.materiales, moneda)} / {unidad}
            {tipo.unidad === "m2" && ` · ${textoPlanchas(ppu)}`}
          </span>
        </button>
        <button type="button" aria-label="Subir" disabled={primero} onClick={() => onMover(-1)} className="flex h-11 w-10 items-center justify-center rounded-lg text-slate-500 active:bg-slate-200 disabled:opacity-25">
          <Icono d={ICONOS.arriba} />
        </button>
        <button type="button" aria-label="Bajar" disabled={ultimo} onClick={() => onMover(1)} className="flex h-11 w-10 items-center justify-center rounded-lg text-slate-500 active:bg-slate-200 disabled:opacity-25">
          <Icono d={ICONOS.abajo} />
        </button>
        <button type="button" aria-label={abierto ? "Cerrar" : "Editar"} onClick={onAbrir} className={`flex h-11 w-10 items-center justify-center rounded-lg active:bg-slate-200 ${abierto ? "text-primario" : "text-slate-500"}`}>
          <Icono d={ICONOS.lapiz} />
        </button>
      </div>

      {abierto && (
        <div className="border-t border-slate-200 p-3">
          <Campo etiqueta="Nombre">{(id) => <Texto id={id} valor={tipo.nombre} onValor={(v) => set({ nombre: v })} maxLength={50} />}</Campo>
          <div className="mb-3">
            <p className="mb-1 text-[15px] font-semibold text-slate-700">Se cobra por</p>
            <Segmentado
              etiqueta="Unidad"
              valor={tipo.unidad}
              onCambio={(u) => set(u === "ml" ? { unidad: u, planchasPorUnidad: null } : { unidad: u })}
              opciones={[
                { valor: "m2", texto: "m²" },
                { valor: "ml", texto: "Metro lineal" },
              ]}
            />
          </div>
          <div className="flex gap-2">
            <Campo etiqueta={`Mano de obra / ${unidad}`} className="flex-1">
              {(id) => <Numero id={id} valor={tipo.manoObra} onValor={(n) => set({ manoObra: n }, true)} />}
            </Campo>
            <Campo etiqueta={`Materiales / ${unidad}`} className="flex-1">
              {(id) => <Numero id={id} valor={tipo.materiales} onValor={(n) => set({ materiales: n }, true)} />}
            </Campo>
          </div>
          {tipo.unidad === "m2" && (
            <div className="mb-3">
              <p className="mb-1 text-[15px] font-semibold text-slate-700">Planchas</p>
              <Segmentado
                etiqueta="Planchas"
                valor={modoPlanchas}
                onCambio={(v) => {
                  if (v === "no") set({ planchasPorUnidad: null });
                  if (v === "una") set({ planchasPorUnidad: UNA });
                  if (v === "dos") set({ planchasPorUnidad: DOS });
                  if (v === "otro") set({ planchasPorUnidad: 0.5 });
                }}
                opciones={[
                  { valor: "no", texto: "No" },
                  { valor: "una", texto: "1 cara" },
                  { valor: "dos", texto: "2 caras" },
                  { valor: "otro", texto: "Otro" },
                ]}
              />
              {modoPlanchas === "otro" && (
                <div className="mt-2">
                  <Numero valor={ppu} decimales={4} onValor={(n) => set({ planchasPorUnidad: n || null })} sufijo="/m²" />
                </div>
              )}
              <p className="mt-1 text-sm text-slate-500">Plancha de 4×8 pies = 2.97 m².</p>
            </div>
          )}
          <Campo etiqueta="Desperdicio">{(id) => <Numero id={id} valor={tipo.desperdicioPct} onValor={(n) => set({ desperdicioPct: Math.min(n, 100) })} sufijo="%" />}</Campo>
          <Boton variante="secundario" className="w-full !text-red-600" onClick={onBorrar}>
            <Icono d={ICONOS.basura} />
            Borrar este tipo
          </Boton>
        </div>
      )}
    </li>
  );
}

export function TiposEditor() {
  const { tipos, guardarTipos, preciosEditados, negocio, avisar } = useApp();
  const [abierto, setAbierto] = useState<string | null>(null);
  const [aBorrar, setABorrar] = useState<TipoTrabajo | null>(null);
  const moneda = negocio?.moneda ?? "RD$";

  function mover(i: number, dir: -1 | 1) {
    const j = i + dir;
    if (j < 0 || j >= tipos.length) return;
    const copia = [...tipos];
    [copia[i], copia[j]] = [copia[j], copia[i]];
    guardarTipos(copia);
  }

  function agregar() {
    const nuevo: TipoTrabajo = { id: nuevoId(), nombre: "Nuevo trabajo", unidad: "m2", manoObra: 0, materiales: 0, planchasPorUnidad: UNA, desperdicioPct: 10 };
    guardarTipos([...tipos, nuevo]);
    setAbierto(nuevo.id);
  }

  return (
    <>
      {!preciosEditados && (
        <div role="note" className="mb-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-[15px] font-semibold text-amber-900">
          ⚠️ Estos precios son de ejemplo. Pon los tuyos.
        </div>
      )}
      <ul className="mb-3 space-y-2">
        {tipos.map((t, i) => (
          <FilaTipo
            key={t.id}
            tipo={t}
            moneda={moneda}
            abierto={abierto === t.id}
            primero={i === 0}
            ultimo={i === tipos.length - 1}
            onAbrir={() => setAbierto(abierto === t.id ? null : t.id)}
            onCambio={(nt, precio) => guardarTipos(tipos.map((x) => (x.id === nt.id ? nt : x)), precio)}
            onMover={(dir) => mover(i, dir)}
            onBorrar={() => setABorrar(t)}
          />
        ))}
      </ul>
      <BotonAgregar onClick={agregar}>Agregar tipo de trabajo</BotonAgregar>

      <Dialogo
        abierto={!!aBorrar}
        titulo={`¿Borrar "${aBorrar?.nombre ?? ""}"?`}
        mensaje="Las cotizaciones que ya hiciste con este tipo no cambian."
        textoConfirmar="Sí, borrar"
        peligro
        onCancelar={() => setABorrar(null)}
        onConfirmar={() => {
          if (aBorrar) {
            guardarTipos(tipos.filter((x) => x.id !== aBorrar.id));
            avisar("Tipo de trabajo borrado");
          }
          setABorrar(null);
        }}
      />
    </>
  );
}
