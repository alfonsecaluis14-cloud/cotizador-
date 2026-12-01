"use client";

import { useState } from "react";
import { UNIDAD_CORTA, formatoDinero, formatoNumero, materialDe } from "@/lib/calculos";
import { nuevoId } from "@/lib/id";
import type { Material, Moneda, TipoTrabajo, Unidad } from "@/lib/tipos";
import { useApp } from "./AppProvider";
import { BotonAgregar } from "./PartidaEditor";
import { SelectorOficios } from "./SelectorOficios";
import { Boton, Campo, Dialogo, ICONOS, Icono, Interruptor, Numero, Segmentado, Texto } from "./ui";

/** Materiales comunes para llenar rápido. */
const ATAJOS: { texto: string; material: Material }[] = [
  { texto: "Plancha 4×8", material: { nombre: "planchas", cubre: 2.97, capas: 1 } },
  { texto: "Galón de pintura", material: { nombre: "galones", cubre: 30, capas: 2 } },
  { texto: "Caja de cerámica", material: { nombre: "cajas", cubre: 1.44, capas: 1 } },
  { texto: "Lámina PVC", material: { nombre: "láminas", cubre: 1.5, capas: 1 } },
];

function resumenMaterial(m: Material | null, unidad: Unidad): string {
  if (!m) return "";
  const capas = m.capas > 1 ? ` · ${m.capas} capas` : "";
  return ` · ${m.nombre}: 1 cubre ${formatoNumero(m.cubre)} ${UNIDAD_CORTA[unidad]}${capas}`;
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
  const u = UNIDAD_CORTA[tipo.unidad];
  const set = (c: Partial<TipoTrabajo>, precio = false) => onCambio({ ...tipo, ...c }, precio);
  const mat = materialDe(tipo);
  const setMat = (c: Partial<Material>) => set({ material: { ...(mat ?? { nombre: "piezas", cubre: 1, capas: 1 }), ...c } });

  return (
    <li className="rounded-2xl border border-slate-200 bg-slate-50">
      <div className="flex items-center gap-1 p-2">
        <button type="button" onClick={onAbrir} aria-expanded={abierto} className="min-h-12 min-w-0 flex-1 px-1 text-left">
          <span className="block font-bold leading-tight text-slate-900">{tipo.nombre || "Sin nombre"}</span>
          <span className="block text-sm text-slate-500">
            {formatoDinero(tipo.manoObra + tipo.materiales, moneda)} / {u}
            {resumenMaterial(mat, tipo.unidad)}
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
          <Campo etiqueta="Oficio o grupo (opcional)" ayuda="Para ordenarlos en la lista. Ej. Pintura, Plomería.">
            {(id) => <Texto id={id} valor={tipo.oficio ?? ""} onValor={(v) => set({ oficio: v })} maxLength={40} />}
          </Campo>
          <div className="mb-3">
            <p className="mb-1 text-[15px] font-semibold text-slate-700">Se cobra por</p>
            <Segmentado<Unidad>
              etiqueta="Unidad"
              valor={tipo.unidad}
              onCambio={(unidad) => set({ unidad })}
              opciones={[
                { valor: "m2", texto: "m²" },
                { valor: "ml", texto: "Metro lineal" },
                { valor: "und", texto: "Unidad" },
              ]}
            />
          </div>
          <div className="flex gap-2">
            <Campo etiqueta={`Mano de obra / ${u}`} className="flex-1">
              {(id) => <Numero id={id} valor={tipo.manoObra} onValor={(n) => set({ manoObra: n }, true)} />}
            </Campo>
            <Campo etiqueta={`Materiales / ${u}`} className="flex-1">
              {(id) => <Numero id={id} valor={tipo.materiales} onValor={(n) => set({ materiales: n }, true)} />}
            </Campo>
          </div>

          <div className="mb-3 rounded-xl border border-slate-200 bg-white p-3">
            <Interruptor
              activo={!!mat}
              onCambio={(v) => set({ material: v ? (tipo.unidad === "m2" ? { ...ATAJOS[0].material } : { nombre: "piezas", cubre: 1, capas: 1 }) : null })}
              etiqueta="Calcular cuánto material lleva"
              ayuda="Planchas, galones, cajas, láminas… Sale en la cotización."
            />
            {mat && (
              <>
                <div className="mb-3 flex flex-wrap gap-1.5">
                  {ATAJOS.map((a) => (
                    <button
                      key={a.texto}
                      type="button"
                      onClick={() => set({ material: { ...a.material } })}
                      className="min-h-9 rounded-full border border-slate-300 px-3 text-sm font-semibold text-slate-700 active:bg-slate-100"
                    >
                      {a.texto}
                    </button>
                  ))}
                </div>
                <Campo etiqueta="Nombre del material (en plural)">
                  {(id) => <Texto id={id} valor={mat.nombre} onValor={(v) => setMat({ nombre: v })} placeholder="planchas, galones, cajas…" maxLength={30} />}
                </Campo>
                <div className="flex gap-2">
                  <Campo etiqueta={`1 de ${mat.nombre || "material"} cubre`} className="flex-1">
                    {(id) => <Numero id={id} valor={mat.cubre} decimales={3} onValor={(n) => setMat({ cubre: n })} sufijo={u} />}
                  </Campo>
                  <Campo etiqueta="Capas / caras / manos" className="w-28">
                    {(id) => <Numero id={id} valor={mat.capas} decimales={0} onValor={(n) => setMat({ capas: Math.max(1, Math.round(n)) })} />}
                  </Campo>
                </div>
                <p className="text-sm text-slate-500">
                  Ej.: plancha 4×8 cubre 2.97 m² (división de dos caras = 2 capas). Galón cubre ~30 m² por mano.
                </p>
              </>
            )}
          </div>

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
  const [verOficios, setVerOficios] = useState(false);
  const moneda = negocio?.moneda ?? "RD$";

  function mover(i: number, dir: -1 | 1) {
    const j = i + dir;
    if (j < 0 || j >= tipos.length) return;
    const copia = [...tipos];
    [copia[i], copia[j]] = [copia[j], copia[i]];
    guardarTipos(copia);
  }

  function agregar() {
    const nuevo: TipoTrabajo = { id: nuevoId(), nombre: "Nuevo trabajo", unidad: "m2", manoObra: 0, materiales: 0, material: null, desperdicioPct: 5 };
    guardarTipos([...tipos, nuevo]);
    setAbierto(nuevo.id);
  }

  if (tipos.length === 0) {
    return (
      <>
        <p className="mb-3 text-[15px] text-slate-600">
          <b>¿Qué trabajos haces?</b> Escoge uno o varios oficios y te cargamos sus trabajos con precios de ejemplo. Después pones los tuyos.
        </p>
        <SelectorOficios />
        <div className="mt-3">
          <BotonAgregar onClick={agregar}>Crear un trabajo desde cero</BotonAgregar>
        </div>
      </>
    );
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
      <div className="flex flex-col gap-2">
        <BotonAgregar onClick={agregar}>Agregar tipo de trabajo</BotonAgregar>
        <Boton variante="secundario" onClick={() => setVerOficios(!verOficios)} aria-expanded={verOficios}>
          {verOficios ? "Cerrar oficios" : "Agregar trabajos de otro oficio"}
        </Boton>
      </div>
      {verOficios && (
        <div className="mt-3">
          <SelectorOficios />
        </div>
      )}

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
