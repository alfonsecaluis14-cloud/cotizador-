"use client";

import { useState } from "react";
import {
  UNIDADES,
  UNIDAD_CORTA,
  UNIDAD_POR,
  calcularPartida,
  formatoDinero,
  formatoNumero,
  precioServicio,
  puedeUsarMedida,
  textoCantidad,
  textoPiezas,
} from "@/lib/calculos";
import { nuevoId } from "@/lib/id";
import type { AdicionalElegido, Moneda, Partida, TipoTrabajo, Unidad } from "@/lib/tipos";
import { Boton, Campo, ICONOS, Icono, NumeroTexto, Segmentado, Texto } from "./ui";

const LIBRE = "__libre";

const claseSelect =
  "block h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900 focus:border-primario focus:outline-none focus:ring-2 focus:ring-primario/30";

/** Agrupa los servicios por categoría, respetando el orden del catálogo. */
export function agruparPorOficio(tipos: TipoTrabajo[]): [string, TipoTrabajo[]][] {
  const grupos = new Map<string, TipoTrabajo[]>();
  for (const t of tipos) {
    const k = t.oficio?.trim() || "";
    grupos.set(k, [...(grupos.get(k) ?? []), t]);
  }
  if (grupos.size <= 1) return [["", tipos]];
  return [...grupos.entries()].map(([k, v]) => [k || "Otros", v]);
}

/** Partida nueva a partir de un servicio (o libre si no hay servicio). */
export function partidaNueva(tipo?: TipoTrabajo): Partida {
  const base = { id: nuevoId(), descripcion: "", modo: "medidas" as const, m2: "", largo: "", ancho: "", metros: "", unidades: "", precioUnitario: "", adicionales: [] };
  if (tipo) return { ...base, tipo: { ...structuredClone(tipo) } };
  return { ...base, libre: true, tipo: { id: `libre-${nuevoId()}`, nombre: "", oficio: "Otro", unidad: "global", precio: 0, desperdicioPct: 0 } };
}

function EtiquetaMedida(u: Unidad): string {
  return u === "ml" ? "Metros lineales" : u === "dia" ? "Días" : "Cantidad";
}

export function PartidaEditor({
  partida,
  indice,
  tipos,
  moneda,
  onCambio,
  onBorrar,
}: {
  partida: Partida;
  indice: number;
  /** Servicios activos del catálogo. */
  tipos: TipoTrabajo[];
  moneda: Moneda;
  onCambio: (p: Partida) => void;
  onBorrar: () => void;
}) {
  const r = calcularPartida(partida);
  const set = (cambios: Partial<Partida>) => onCambio({ ...partida, ...cambios });
  const setTipo = (c: Partial<TipoTrabajo>) => onCambio({ ...partida, tipo: { ...partida.tipo, ...c } });
  const tipoEnLista = tipos.some((t) => t.id === partida.tipo.id);
  const unidad = partida.tipo.unidad;
  const ajustado = (partida.precioUnitario ?? "").trim() !== "";
  const [cambiarPrecio, setCambiarPrecio] = useState(ajustado);
  const d = (n: number) => formatoDinero(n, moneda);
  const elegidos = partida.adicionales ?? [];
  const disponibles = partida.libre ? [] : (partida.tipo.adicionales ?? []);

  function elegirServicio(id: string) {
    if (id === LIBRE) {
      const libre = partidaNueva();
      onCambio({ ...libre, id: partida.id, descripcion: partida.descripcion });
      setCambiarPrecio(true);
      return;
    }
    const t = tipos.find((x) => x.id === id);
    if (!t) return;
    // Nuevo servicio: se copian sus datos; los adicionales marcados se reinician.
    onCambio({ ...partida, libre: false, tipo: structuredClone(t), precioUnitario: "", adicionales: [] });
    setCambiarPrecio(false);
  }

  function marcarAdicional(id: string, marcado: boolean) {
    if (!marcado) return set({ adicionales: elegidos.filter((a) => a.id !== id) });
    const a = disponibles.find((x) => x.id === id);
    if (!a) return;
    const nuevo: AdicionalElegido = { id: a.id, nombre: a.nombre, unidad: a.unidad, precio: a.precio, usarMedida: puedeUsarMedida(unidad, a.unidad), cantidad: "" };
    set({ adicionales: [...elegidos, nuevo] });
  }

  const setAdicional = (id: string, c: Partial<AdicionalElegido>) => set({ adicionales: elegidos.map((a) => (a.id === id ? { ...a, ...c } : a)) });

  return (
    <div className="mb-3 rounded-2xl border border-slate-200 bg-slate-50 p-3">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-sm font-bold uppercase tracking-wide text-slate-500">Partida {indice + 1}</span>
        <button type="button" onClick={onBorrar} aria-label={`Quitar partida ${indice + 1}`} className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 active:bg-red-50 active:text-red-600">
          <Icono d={ICONOS.basura} />
        </button>
      </div>

      <Campo etiqueta="Servicio">
        {(id) => (
          <select id={id} value={partida.libre ? LIBRE : partida.tipo.id} onChange={(e) => elegirServicio(e.target.value)} className={claseSelect}>
            <option value={LIBRE}>✏️ Escribir a mano (trabajo libre)</option>
            {!partida.libre && !tipoEnLista && <option value={partida.tipo.id}>{partida.tipo.nombre}</option>}
            {agruparPorOficio(tipos).map(([oficio, lista]) =>
              oficio ? (
                <optgroup key={oficio} label={oficio}>
                  {lista.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.nombre}
                    </option>
                  ))}
                </optgroup>
              ) : (
                lista.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nombre}
                  </option>
                ))
              ),
            )}
          </select>
        )}
      </Campo>

      {partida.libre && (
        <>
          <Campo etiqueta="Nombre del trabajo">
            {(id) => <Texto id={id} valor={partida.tipo.nombre} onValor={(v) => setTipo({ nombre: v })} placeholder="Ej. Bote de escombros" maxLength={60} />}
          </Campo>
          <Campo etiqueta="Se cobra">
            {(id) => (
              <select id={id} value={unidad} onChange={(e) => setTipo({ unidad: e.target.value as Unidad })} className={claseSelect}>
                {UNIDADES.map((x) => (
                  <option key={x} value={x}>
                    {UNIDAD_POR[x]}
                  </option>
                ))}
              </select>
            )}
          </Campo>
        </>
      )}

      <Campo etiqueta="Descripción">
        {(id) => <Texto id={id} valor={partida.descripcion} onValor={(v) => set({ descripcion: v })} placeholder="Ej. Techo sala, incluye pintura blanca" maxLength={120} />}
      </Campo>

      {/* Medida según la unidad */}
      {unidad === "m2" ? (
        <>
          <div className="mb-3">
            <Segmentado
              etiqueta="Cómo medir"
              valor={partida.modo}
              onCambio={(modo) => set({ modo })}
              opciones={[
                { valor: "medidas", texto: "Largo × ancho" },
                { valor: "directo", texto: "m² directo" },
              ]}
            />
          </div>
          {partida.modo === "medidas" ? (
            <div className="flex items-start gap-2">
              <Campo etiqueta="Largo (m)" className="flex-1">
                {(id) => <NumeroTexto id={id} valor={partida.largo} onValor={(v) => set({ largo: v })} placeholder="0" />}
              </Campo>
              <span className="mt-10 text-lg font-bold text-slate-400">×</span>
              <Campo etiqueta="Ancho (m)" className="flex-1">
                {(id) => <NumeroTexto id={id} valor={partida.ancho} onValor={(v) => set({ ancho: v })} placeholder="0" />}
              </Campo>
            </div>
          ) : (
            <Campo etiqueta="Metros cuadrados (m²)">{(id) => <NumeroTexto id={id} valor={partida.m2} onValor={(v) => set({ m2: v })} placeholder="0" />}</Campo>
          )}
        </>
      ) : unidad === "ml" ? (
        <Campo etiqueta="Metros lineales">{(id) => <NumeroTexto id={id} valor={partida.metros} onValor={(v) => set({ metros: v })} placeholder="0" />}</Campo>
      ) : unidad === "global" ? null : (
        <Campo etiqueta={EtiquetaMedida(unidad)}>
          {(id) => <NumeroTexto id={id} valor={partida.unidades ?? ""} onValor={(v) => set({ unidades: v })} placeholder="0" inputMode="decimal" />}
        </Campo>
      )}

      {/* Precio */}
      {partida.libre ? (
        <Campo etiqueta={unidad === "global" ? `Precio (${moneda})` : `Precio ${UNIDAD_POR[unidad]} (${moneda})`}>
          {(id) => <NumeroTexto id={id} valor={partida.precioUnitario ?? ""} onValor={(v) => set({ precioUnitario: v })} placeholder="0" />}
        </Campo>
      ) : cambiarPrecio ? (
        <div className="mb-3">
          <Campo etiqueta={`Precio en esta cotización (${moneda}${unidad === "global" ? "" : ` / ${UNIDAD_CORTA[unidad]}`})`} className="mb-1">
            {(id) => <NumeroTexto id={id} valor={partida.precioUnitario ?? ""} onValor={(v) => set({ precioUnitario: v })} placeholder={String(precioServicio(partida.tipo))} />}
          </Campo>
          <button
            type="button"
            onClick={() => {
              set({ precioUnitario: "" });
              setCambiarPrecio(false);
            }}
            className="min-h-10 text-sm font-semibold text-primario"
          >
            Volver al precio del catálogo ({d(precioServicio(partida.tipo))})
          </button>
        </div>
      ) : (
        <div className="mb-3 flex items-center justify-between gap-2 text-[15px]">
          <span className="text-slate-600">
            Precio: <b>{d(r.precioUnitario)}</b>
            {unidad === "global" ? "" : ` / ${UNIDAD_CORTA[unidad]}`}
          </span>
          <button type="button" onClick={() => setCambiarPrecio(true)} className="min-h-10 shrink-0 rounded-lg px-2 text-sm font-semibold text-primario active:bg-primario-claro">
            Cambiar precio
          </button>
        </div>
      )}

      {/* Adicionales */}
      {disponibles.length > 0 && (
        <div className="mb-3 rounded-xl border border-slate-200 bg-white p-3">
          <p className="mb-1 text-[15px] font-semibold text-slate-700">Adicionales</p>
          {disponibles.map((a) => {
            const el = elegidos.find((x) => x.id === a.id);
            const calc = r.adicionales.find((x) => x.id === a.id);
            const usaMedida = !!el && el.usarMedida && puedeUsarMedida(unidad, a.unidad);
            return (
              <div key={a.id} className="border-t border-slate-100 py-2 first:border-t-0">
                <label className="flex min-h-11 cursor-pointer items-center gap-3">
                  <input type="checkbox" checked={!!el} onChange={(e) => marcarAdicional(a.id, e.target.checked)} className="h-6 w-6 shrink-0 accent-[var(--color-primario)]" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-slate-800">{a.nombre}</span>
                    <span className="block text-sm text-slate-500">
                      {d(a.precio)} / {UNIDAD_CORTA[a.unidad]}
                    </span>
                  </span>
                  {calc && <span className="shrink-0 font-semibold">{d(calc.subtotal)}</span>}
                </label>
                {el && usaMedida && <p className="ml-9 text-sm text-slate-500">Usa la medida de la partida: {textoCantidad(r.cantidad, unidad)}</p>}
                {el && !usaMedida && (
                  <div className="ml-9 mt-1">
                    <NumeroTexto
                      aria-label={`${a.unidad === "ml" ? "Metros" : a.unidad === "m2" ? "Metros cuadrados" : "Cantidad"} de ${a.nombre}`}
                      valor={el.cantidad}
                      onValor={(v) => setAdicional(a.id, { cantidad: v })}
                      placeholder={a.unidad === "ml" ? "Metros" : a.unidad === "m2" ? "m²" : "Cantidad"}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Resultado */}
      <dl className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 rounded-xl bg-white p-3 text-[15px]">
        <dt className="text-slate-500">{unidad === "global" ? "Trabajo (global)" : `Trabajo · ${textoCantidad(r.cantidad, unidad)}`}</dt>
        <dd className="text-right">{d(r.trabajo)}</dd>
        {r.adicionales.map((a) => (
          <div key={a.id} className="contents">
            <dt className="text-slate-500">
              + {a.nombre} · {formatoNumero(a.cantidad)} {UNIDAD_CORTA[a.unidad]}
            </dt>
            <dd className="text-right">{d(a.subtotal)}</dd>
          </div>
        ))}
        <dt className="border-t border-slate-100 pt-1 font-bold">Subtotal</dt>
        <dd className="border-t border-slate-100 pt-1 text-right font-bold text-primario">{d(r.subtotal)}</dd>
      </dl>
      {r.piezas !== null && r.piezas > 0 && <p className="mt-1 px-1 text-xs text-slate-400">Material aprox.: {textoPiezas(r)} (solo para ti, no sale en el PDF)</p>}
      {ajustado && !partida.libre && <p className="mt-1 px-1 text-xs font-semibold text-amber-700">Precio cambiado solo en esta cotización.</p>}
    </div>
  );
}

export function BotonAgregar({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <Boton variante="secundario" onClick={onClick} className="w-full border-dashed border-primario/60 text-primario">
      <Icono d={ICONOS.mas} />
      {children}
    </Boton>
  );
}
