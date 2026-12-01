"use client";

import { useMemo, useState } from "react";
import { UNIDADES, UNIDAD_CORTA, UNIDAD_POR, formatoDinero, materialDe, precioServicio, redondear } from "@/lib/calculos";
import { nuevoId } from "@/lib/id";
import { CATEGORIAS, servicioNuevo } from "@/lib/oficios";
import type { Adicional, Material, Moneda, TipoTrabajo, Unidad, UnidadAdicional } from "@/lib/tipos";
import { useApp } from "./AppProvider";
import { BotonAgregar } from "./PartidaEditor";
import { SelectorOficios } from "./SelectorOficios";
import { AreaTexto, Boton, Campo, Dialogo, ICONOS, Icono, Interruptor, Numero, Texto } from "./ui";

const claseSelect =
  "block h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900 focus:border-primario focus:outline-none focus:ring-2 focus:ring-primario/30";

/** Materiales comunes para llenar rápido la calculadora. */
const ATAJOS: { texto: string; material: Material }[] = [
  { texto: "Plancha 4×8", material: { nombre: "planchas", cubre: 2.97, capas: 1 } },
  { texto: "Galón de pintura", material: { nombre: "galones", cubre: 30, capas: 2 } },
  { texto: "Caja de cerámica", material: { nombre: "cajas", cubre: 1.44, capas: 1 } },
  { texto: "Lámina PVC", material: { nombre: "láminas", cubre: 1.5, capas: 1 } },
];

function sinAcentos(s: string) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

function EditorAdicionales({ lista, moneda, onCambio }: { lista: Adicional[]; moneda: Moneda; onCambio: (l: Adicional[], precio?: boolean) => void }) {
  const set = (id: string, c: Partial<Adicional>, precio = false) => onCambio(lista.map((a) => (a.id === id ? { ...a, ...c } : a)), precio);
  return (
    <div className="mb-3 rounded-xl border border-slate-200 bg-white p-3">
      <p className="text-[15px] font-semibold text-slate-700">Adicionales</p>
      <p className="mb-2 text-sm text-slate-500">Cosas que se pueden sumar a este servicio, con su propio precio. Ej.: pintura, luces LED, cornisa.</p>
      {lista.map((a, i) => (
        <div key={a.id} className="mb-2 rounded-lg bg-slate-50 p-2">
          <div className="flex items-center gap-2">
            <Texto aria-label={`Nombre del adicional ${i + 1}`} valor={a.nombre} onValor={(v) => set(a.id, { nombre: v })} placeholder="Ej. Pintura" maxLength={50} />
            <button
              type="button"
              aria-label={`Quitar adicional ${a.nombre || i + 1}`}
              onClick={() => onCambio(lista.filter((x) => x.id !== a.id))}
              className="flex h-12 w-10 shrink-0 items-center justify-center rounded-lg text-slate-400 active:bg-red-50 active:text-red-600"
            >
              <Icono d={ICONOS.basura} />
            </button>
          </div>
          <div className="mt-2 flex gap-2">
            <select
              aria-label={`Unidad del adicional ${i + 1}`}
              value={a.unidad}
              onChange={(e) => set(a.id, { unidad: e.target.value as UnidadAdicional })}
              className={`${claseSelect} flex-1`}
            >
              <option value="m2">por m²</option>
              <option value="ml">por metro lineal</option>
              <option value="und">por unidad</option>
            </select>
            <div className="flex-1">
              <Numero valor={a.precio} onValor={(n) => set(a.id, { precio: n }, true)} prefijo={moneda} etiqueta={`Precio del adicional ${i + 1}`} />
            </div>
          </div>
        </div>
      ))}
      <button
        type="button"
        onClick={() => onCambio([...lista, { id: nuevoId(), nombre: "", unidad: "und", precio: 0 }])}
        className="min-h-11 text-[15px] font-semibold text-primario"
      >
        + Agregar adicional
      </button>
    </div>
  );
}

function CalculadoraMaterial({ tipo, onCambio }: { tipo: TipoTrabajo; onCambio: (c: Partial<TipoTrabajo>) => void }) {
  const [abierta, setAbierta] = useState(!!materialDe(tipo));
  const mat = materialDe(tipo);
  const u = UNIDAD_CORTA[tipo.unidad];
  const setMat = (c: Partial<Material>) => onCambio({ material: { ...(mat ?? { nombre: "piezas", cubre: 1, capas: 1 }), ...c } });
  return (
    <div className="mb-3 rounded-xl border border-slate-200 bg-white">
      <button type="button" onClick={() => setAbierta(!abierta)} aria-expanded={abierta} className="flex min-h-12 w-full items-center justify-between px-3 text-left">
        <span>
          <span className="block text-[15px] font-semibold text-slate-700">Calculadora de materiales (opcional)</span>
          <span className="block text-sm text-slate-500">Para tu lista de ferretería. No sale en el PDF del cliente.</span>
        </span>
        <span className="text-xl text-slate-400">{abierta ? "−" : "+"}</span>
      </button>
      {abierta && (
        <div className="border-t border-slate-100 p-3">
          <Interruptor
            activo={!!mat}
            onCambio={(v) => onCambio({ material: v ? { ...ATAJOS[0].material } : null })}
            etiqueta="Calcular material para este servicio"
          />
          {mat && (
            <>
              <div className="mb-3 flex flex-wrap gap-1.5">
                {ATAJOS.map((a) => (
                  <button key={a.texto} type="button" onClick={() => onCambio({ material: { ...a.material } })} className="min-h-9 rounded-full border border-slate-300 px-3 text-sm font-semibold text-slate-700 active:bg-slate-100">
                    {a.texto}
                  </button>
                ))}
              </div>
              <Campo etiqueta="Material (en plural)">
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
            </>
          )}
          <Campo etiqueta="Desperdicio" className="mb-0">
            {(id) => <Numero id={id} valor={tipo.desperdicioPct} onValor={(n) => onCambio({ desperdicioPct: Math.min(n, 100) })} sufijo="%" />}
          </Campo>
        </div>
      )}
    </div>
  );
}

function FormServicio({ tipo, moneda, onCambio }: { tipo: TipoTrabajo; moneda: Moneda; onCambio: (t: TipoTrabajo, precio?: boolean) => void }) {
  const set = (c: Partial<TipoTrabajo>, precio = false) => onCambio({ ...tipo, ...c, ...(precio ? { ejemplo: false } : {}) }, precio);
  const u = UNIDAD_CORTA[tipo.unidad];
  const categorias: string[] = [...CATEGORIAS];
  if (tipo.oficio && !categorias.includes(tipo.oficio)) categorias.push(tipo.oficio);

  return (
    <div className="border-t border-slate-200 p-3">
      <Campo etiqueta="Nombre del servicio">{(id) => <Texto id={id} valor={tipo.nombre} onValor={(v) => set({ nombre: v })} placeholder="Ej. Techo de Sheetrock" maxLength={60} />}</Campo>
      <div className="flex gap-2">
        <Campo etiqueta="Categoría" className="flex-1">
          {(id) => (
            <select id={id} value={tipo.oficio ?? "Otro"} onChange={(e) => set({ oficio: e.target.value })} className={claseSelect}>
              {categorias.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          )}
        </Campo>
        <Campo etiqueta="Se cobra" className="flex-1">
          {(id) => (
            <select id={id} value={tipo.unidad} onChange={(e) => set({ unidad: e.target.value as Unidad })} className={claseSelect}>
              {UNIDADES.map((x) => (
                <option key={x} value={x}>
                  {UNIDAD_POR[x]}
                </option>
              ))}
            </select>
          )}
        </Campo>
      </div>

      {tipo.desglose ? (
        <div className="mb-1 flex gap-2">
          <Campo etiqueta={`Materiales / ${u}`} className="flex-1">
            {(id) => <Numero id={id} valor={tipo.desglose!.materiales} onValor={(n) => set({ desglose: { ...tipo.desglose!, materiales: n }, precio: redondear(n + tipo.desglose!.manoObra) }, true)} prefijo={moneda} />}
          </Campo>
          <Campo etiqueta={`Mano de obra / ${u}`} className="flex-1">
            {(id) => <Numero id={id} valor={tipo.desglose!.manoObra} onValor={(n) => set({ desglose: { ...tipo.desglose!, manoObra: n }, precio: redondear(n + tipo.desglose!.materiales) }, true)} prefijo={moneda} />}
          </Campo>
        </div>
      ) : (
        <Campo etiqueta={tipo.unidad === "global" ? "Precio (todo incluido)" : `Precio ${UNIDAD_POR[tipo.unidad]} (todo incluido)`} ayuda="Materiales + mano de obra, como se lo cobras al cliente.">
          {(id) => <Numero id={id} valor={tipo.precio ?? 0} onValor={(n) => set({ precio: n }, true)} prefijo={moneda} />}
        </Campo>
      )}
      {tipo.desglose && (
        <p className="mb-3 text-[15px] text-slate-600">
          Total {UNIDAD_POR[tipo.unidad]}: <b>{formatoDinero(precioServicio(tipo), moneda)}</b>
        </p>
      )}
      <Interruptor
        activo={!!tipo.desglose}
        onCambio={(v) =>
          set(
            v
              ? { desglose: { manoObra: precioServicio(tipo), materiales: 0 } }
              : { desglose: null, precio: redondear(precioServicio(tipo)) },
          )
        }
        etiqueta="Separar materiales y mano de obra"
        ayuda="Apágalo si cobras por paquete. Si lo prendes, puedes mostrarle el desglose al cliente."
      />

      <Campo etiqueta="Descripción (sale en el PDF)">
        {(id) => <AreaTexto id={id} filas={2} valor={tipo.descripcion ?? ""} onValor={(v) => set({ descripcion: v })} placeholder="Ej. Estructura metálica, planchas de 1/2&quot;, cinta y masilla." />}
      </Campo>

      <EditorAdicionales lista={tipo.adicionales ?? []} moneda={moneda} onCambio={(l, precio) => set({ adicionales: l }, precio)} />
      <CalculadoraMaterial tipo={tipo} onCambio={(c) => set(c)} />
    </div>
  );
}

function FilaServicio({
  tipo,
  moneda,
  abierto,
  puedeMover,
  primero,
  ultimo,
  onAbrir,
  onCambio,
  onMover,
  onDuplicar,
  onBorrar,
}: {
  tipo: TipoTrabajo;
  moneda: Moneda;
  abierto: boolean;
  puedeMover: boolean;
  primero: boolean;
  ultimo: boolean;
  onAbrir: () => void;
  onCambio: (t: TipoTrabajo, precio?: boolean) => void;
  onMover: (dir: -1 | 1) => void;
  onDuplicar: () => void;
  onBorrar: () => void;
}) {
  const activo = tipo.activo !== false;
  const nAdic = tipo.adicionales?.length ?? 0;
  return (
    <li className={`rounded-2xl border ${activo ? "border-slate-200 bg-slate-50" : "border-dashed border-slate-300 bg-white opacity-70"}`}>
      <div className="flex items-center gap-1 p-2">
        <button type="button" onClick={onAbrir} aria-expanded={abierto} className="min-h-12 min-w-0 flex-1 px-1 text-left">
          <span className="block font-bold leading-tight text-slate-900">{tipo.nombre || "Servicio sin nombre"}</span>
          <span className="block text-sm text-slate-500">
            {formatoDinero(precioServicio(tipo), moneda)} {tipo.unidad === "global" ? "global" : `/ ${UNIDAD_CORTA[tipo.unidad]}`}
            {tipo.oficio ? ` · ${tipo.oficio}` : ""}
            {nAdic > 0 ? ` · ${nAdic} adicional${nAdic === 1 ? "" : "es"}` : ""}
          </span>
          <span className="mt-1 flex flex-wrap gap-1">
            {tipo.ejemplo && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">Ejemplo: pon tu precio</span>}
            {!activo && <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs font-bold text-slate-600">Desactivado</span>}
          </span>
        </button>
        {puedeMover && (
          <>
            <button type="button" aria-label="Subir" disabled={primero} onClick={() => onMover(-1)} className="flex h-11 w-9 items-center justify-center rounded-lg text-slate-500 active:bg-slate-200 disabled:opacity-25">
              <Icono d={ICONOS.arriba} />
            </button>
            <button type="button" aria-label="Bajar" disabled={ultimo} onClick={() => onMover(1)} className="flex h-11 w-9 items-center justify-center rounded-lg text-slate-500 active:bg-slate-200 disabled:opacity-25">
              <Icono d={ICONOS.abajo} />
            </button>
          </>
        )}
        <button type="button" aria-label={abierto ? "Cerrar" : `Editar ${tipo.nombre}`} onClick={onAbrir} className={`flex h-11 w-9 items-center justify-center rounded-lg active:bg-slate-200 ${abierto ? "text-primario" : "text-slate-500"}`}>
          <Icono d={ICONOS.lapiz} />
        </button>
      </div>

      {abierto && (
        <>
          <FormServicio tipo={tipo} moneda={moneda} onCambio={onCambio} />
          <div className="border-t border-slate-200 p-3">
            <Interruptor
              activo={activo}
              onCambio={(v) => onCambio({ ...tipo, activo: v })}
              etiqueta="Activo"
              ayuda={activo ? "Sale en la lista al cotizar." : "No sale al cotizar. Las cotizaciones viejas no cambian."}
            />
            <div className="flex gap-2">
              <Boton variante="secundario" className="flex-1" onClick={onDuplicar}>
                <Icono d={ICONOS.copiar} />
                Duplicar
              </Boton>
              <Boton variante="secundario" className="flex-1 !text-red-600" onClick={onBorrar}>
                <Icono d={ICONOS.basura} />
                Borrar
              </Boton>
            </div>
          </div>
        </>
      )}
    </li>
  );
}

/** Catálogo de servicios del maestro (Mi negocio). */
export function ServiciosEditor() {
  const { tipos, guardarTipos, negocio, avisar } = useApp();
  const [abierto, setAbierto] = useState<string | null>(null);
  const [aBorrar, setABorrar] = useState<TipoTrabajo | null>(null);
  const [verOficios, setVerOficios] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const moneda = negocio?.moneda ?? "RD$";

  const filtrados = useMemo(() => {
    const q = sinAcentos(busqueda.trim());
    return q ? tipos.filter((t) => sinAcentos(`${t.nombre} ${t.oficio ?? ""}`).includes(q)) : tipos;
  }, [tipos, busqueda]);

  const hayEjemplos = tipos.some((t) => t.ejemplo);

  function mover(id: string, dir: -1 | 1) {
    const i = tipos.findIndex((t) => t.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= tipos.length) return;
    const copia = [...tipos];
    [copia[i], copia[j]] = [copia[j], copia[i]];
    guardarTipos(copia);
  }

  function agregar() {
    const nuevo = servicioNuevo();
    guardarTipos([nuevo, ...tipos]);
    setBusqueda("");
    setAbierto(nuevo.id);
  }

  function duplicar(t: TipoTrabajo) {
    const copia: TipoTrabajo = {
      ...structuredClone(t),
      id: nuevoId(),
      nombre: `${t.nombre} (copia)`,
      adicionales: (t.adicionales ?? []).map((a) => ({ ...a, id: nuevoId() })),
    };
    const i = tipos.findIndex((x) => x.id === t.id);
    const lista = [...tipos];
    lista.splice(i + 1, 0, copia);
    guardarTipos(lista);
    setAbierto(copia.id);
    avisar("Servicio duplicado");
  }

  if (tipos.length === 0) {
    return (
      <>
        <p className="mb-3 text-[15px] text-slate-600">
          <b>¿Qué trabajos haces?</b> Escoge uno o varios oficios y te cargamos servicios de ejemplo. Después pones tus precios.
        </p>
        <SelectorOficios />
        <div className="mt-3">
          <BotonAgregar onClick={agregar}>Crear un servicio desde cero</BotonAgregar>
        </div>
      </>
    );
  }

  return (
    <>
      {hayEjemplos && (
        <div role="note" className="mb-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-[15px] text-amber-900">
          ⚠️ Los marcados <b>“Ejemplo: pon tu precio”</b> tienen precios de muestra. Ábrelos y pon los tuyos.
        </div>
      )}
      <div className="mb-3">
        <Texto type="search" aria-label="Buscar servicio" valor={busqueda} onValor={setBusqueda} placeholder={`Buscar entre ${tipos.length} servicios`} />
      </div>
      <BotonAgregar onClick={agregar}>Nuevo servicio</BotonAgregar>
      <ul className="my-3 space-y-2">
        {filtrados.map((t, i) => (
          <FilaServicio
            key={t.id}
            tipo={t}
            moneda={moneda}
            abierto={abierto === t.id}
            puedeMover={!busqueda.trim()}
            primero={i === 0}
            ultimo={i === filtrados.length - 1}
            onAbrir={() => setAbierto(abierto === t.id ? null : t.id)}
            onCambio={(nt, precio) => guardarTipos(tipos.map((x) => (x.id === nt.id ? nt : x)), precio)}
            onMover={(dir) => mover(t.id, dir)}
            onDuplicar={() => duplicar(t)}
            onBorrar={() => setABorrar(t)}
          />
        ))}
      </ul>
      {filtrados.length === 0 && <p className="mb-3 text-center text-[15px] text-slate-500">Ningún servicio con “{busqueda}”.</p>}
      <Boton variante="secundario" className="w-full" onClick={() => setVerOficios(!verOficios)} aria-expanded={verOficios}>
        {verOficios ? "Cerrar oficios" : "Agregar servicios de ejemplo de otro oficio"}
      </Boton>
      {verOficios && (
        <div className="mt-3">
          <SelectorOficios />
        </div>
      )}

      <Dialogo
        abierto={!!aBorrar}
        titulo={`¿Borrar "${aBorrar?.nombre ?? ""}"?`}
        mensaje="Las cotizaciones y facturas que ya hiciste con este servicio no cambian. Si solo no lo quieres ver al cotizar, mejor desactívalo."
        textoConfirmar="Sí, borrar"
        peligro
        onCancelar={() => setABorrar(null)}
        onConfirmar={() => {
          if (aBorrar) {
            guardarTipos(tipos.filter((x) => x.id !== aBorrar.id));
            avisar("Servicio borrado");
          }
          setABorrar(null);
        }}
      />
    </>
  );
}

/** Precio de un servicio por unidad, en texto corto: "RD$ 850.00 / m²". */
export function textoPrecioServicio(t: TipoTrabajo, moneda: Moneda): string {
  return `${formatoDinero(precioServicio(t), moneda)}${t.unidad === "global" ? "" : ` / ${UNIDAD_CORTA[t.unidad]}`}`;
}

