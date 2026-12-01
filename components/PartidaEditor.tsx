"use client";

import { UNIDAD_CORTA, calcularPartida, formatoDinero, formatoNumero } from "@/lib/calculos";
import type { Moneda, Partida, TipoTrabajo } from "@/lib/tipos";
import { Boton, Campo, ICONOS, Icono, NumeroTexto, Segmentado, Texto } from "./ui";

/** Agrupa los tipos por oficio, respetando el orden en que el usuario los puso. */
export function agruparPorOficio(tipos: TipoTrabajo[]): [string, TipoTrabajo[]][] {
  const grupos = new Map<string, TipoTrabajo[]>();
  for (const t of tipos) {
    const k = t.oficio?.trim() || "";
    grupos.set(k, [...(grupos.get(k) ?? []), t]);
  }
  // Si todos son del mismo oficio (o no tienen), sin encabezados.
  if (grupos.size <= 1) return [["", tipos]];
  return [...grupos.entries()].map(([k, v]) => [k || "Mis trabajos", v]);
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
  tipos: TipoTrabajo[];
  moneda: Moneda;
  onCambio: (p: Partida) => void;
  onBorrar: () => void;
}) {
  const r = calcularPartida(partida);
  const set = (cambios: Partial<Partida>) => onCambio({ ...partida, ...cambios });
  const tipoExiste = tipos.some((t) => t.id === partida.tipo.id);
  const unidad = partida.tipo.unidad;

  return (
    <div className="mb-3 rounded-2xl border border-slate-200 bg-slate-50 p-3">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-sm font-bold uppercase tracking-wide text-slate-500">Partida {indice + 1}</span>
        <button type="button" onClick={onBorrar} aria-label={`Quitar partida ${indice + 1}`} className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 active:bg-red-50 active:text-red-600">
          <Icono d={ICONOS.basura} />
        </button>
      </div>

      <Campo etiqueta="Tipo de trabajo">
        {(id) => (
          <select
            id={id}
            value={partida.tipo.id}
            onChange={(e) => {
              const t = tipos.find((x) => x.id === e.target.value);
              if (t) set({ tipo: { ...t } });
            }}
            className="block h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900 focus:border-primario focus:outline-none focus:ring-2 focus:ring-primario/30"
          >
            {!tipoExiste && <option value={partida.tipo.id}>{partida.tipo.nombre}</option>}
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

      <Campo etiqueta="Descripción">
        {(id) => <Texto id={id} valor={partida.descripcion} onValor={(v) => set({ descripcion: v })} placeholder="Ej. Techo sala" maxLength={80} />}
      </Campo>

      {unidad === "und" ? (
        <Campo etiqueta="Cantidad (unidades)">
          {(id) => <NumeroTexto id={id} valor={partida.unidades ?? ""} onValor={(v) => set({ unidades: v })} placeholder="0" inputMode="numeric" />}
        </Campo>
      ) : unidad === "ml" ? (
        <Campo etiqueta="Metros lineales">{(id) => <NumeroTexto id={id} valor={partida.metros} onValor={(v) => set({ metros: v })} placeholder="0" />}</Campo>
      ) : (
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
      )}

      <dl className="grid grid-cols-2 gap-x-3 gap-y-1 rounded-xl bg-white p-3 text-[15px]">
        <dt className="text-slate-500">{unidad === "ml" ? "Metros" : unidad === "und" ? "Cantidad" : "Área"}</dt>
        <dd className="text-right font-semibold">
          {formatoNumero(r.cantidad)} {UNIDAD_CORTA[unidad]}
        </dd>
        {r.piezas !== null && (
          <>
            <dt className="text-slate-500 first-letter:uppercase">{r.nombreMaterial} aprox.</dt>
            <dd className="text-right font-semibold">{r.piezas}</dd>
          </>
        )}
        <dt className="text-slate-500">Materiales</dt>
        <dd className="text-right">{formatoDinero(r.materiales, moneda)}</dd>
        <dt className="text-slate-500">Mano de obra</dt>
        <dd className="text-right">{formatoDinero(r.manoObra, moneda)}</dd>
        <dt className="border-t border-slate-100 pt-1 font-bold">Subtotal</dt>
        <dd className="border-t border-slate-100 pt-1 text-right font-bold text-primario">{formatoDinero(r.subtotal, moneda)}</dd>
      </dl>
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
