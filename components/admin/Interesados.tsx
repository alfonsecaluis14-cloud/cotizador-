"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Dialogo, Texto } from "@/components/ui";
import { linkSeguimiento, numeroDudoso, telefonoBonito, type LeadAdmin } from "@/lib/leads";

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const r = await fetch(url, { ...init, headers: { "Content-Type": "application/json" }, cache: "no-store" });
  const datos = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(datos.error || "Error"), { status: r.status });
  return datos as T;
}

function hace(iso: string): string {
  const min = Math.floor((Date.now() - new Date(iso).getTime()) / 60_000);
  if (min < 60) return min <= 1 ? "ahora" : `hace ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `hace ${h} h`;
  const d = Math.floor(h / 24);
  return d === 1 ? "ayer" : `hace ${d} días`;
}

/** Personas que llenaron el quiz de /comprar. */
export function Interesados({ onCantidad, onCrearCodigo }: { onCantidad?: (sinContactar: number) => void; onCrearCodigo?: (l: LeadAdmin) => void }) {
  const [leads, setLeads] = useState<LeadAdmin[] | null>(null);
  const [hoja, setHoja] = useState(false);
  const [error, setError] = useState("");
  const [soloPendientes, setSoloPendientes] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const [aBorrar, setABorrar] = useState<LeadAdmin | null>(null);

  const cargar = useCallback(async () => {
    try {
      const r = await api<{ leads: LeadAdmin[]; hoja: boolean }>("/api/admin/leads");
      setLeads(r.leads);
      setHoja(r.hoja);
      setError("");
    } catch (e) {
      setError((e as Error).message);
      setLeads([]);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const stats = useMemo(() => {
    const lista = leads ?? [];
    const hace7 = Date.now() - 7 * 86_400_000;
    return {
      total: lista.length,
      pendientes: lista.filter((l) => !l.contactado).length,
      semana: lista.filter((l) => new Date(l.creado_el).getTime() >= hace7).length,
    };
  }, [leads]);

  useEffect(() => {
    if (leads) onCantidad?.(stats.pendientes);
  }, [leads, stats.pendientes, onCantidad]);

  const visibles = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return (leads ?? []).filter(
      (l) => (!soloPendientes || !l.contactado) && (!q || l.nombre.toLowerCase().includes(q) || l.whatsapp.includes(q.replace(/\D/g, "") || "~") || l.oficio.toLowerCase().includes(q)),
    );
  }, [leads, soloPendientes, busqueda]);

  async function cambiar(id: number, c: Partial<LeadAdmin>) {
    setLeads((ls) => ls?.map((l) => (l.id === id ? { ...l, ...c } : l)) ?? null);
    try {
      await api(`/api/admin/leads/${id}`, { method: "PATCH", body: JSON.stringify(c) });
    } catch (e) {
      setError((e as Error).message);
      cargar();
    }
  }

  return (
    <section>
      {error && (
        <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-red-700">
          {error}
        </div>
      )}
      <div className="mb-4 grid grid-cols-3 gap-2">
        <div className="rounded-2xl bg-orange-600 p-3 text-white">
          <p className="text-3xl font-extrabold">{stats.pendientes}</p>
          <p className="text-sm text-orange-100">Sin contactar</p>
        </div>
        <div className="rounded-2xl bg-slate-900 p-3 text-white">
          <p className="text-3xl font-extrabold">{stats.semana}</p>
          <p className="text-sm text-slate-300">Últimos 7 días</p>
        </div>
        <div className="rounded-2xl bg-slate-900 p-3 text-white">
          <p className="text-3xl font-extrabold">{stats.total}</p>
          <p className="text-sm text-slate-300">En total</p>
        </div>
      </div>
      <p className="mb-3 text-sm text-slate-500">
        Personas que llenaron el formulario de la página de venta, aunque no te hayan escrito.
        {hoja ? " También llegan a tu hoja de Google." : " (La hoja de Google no está conectada.)"}
      </p>
      <div className="mb-3 flex gap-2">
        <div className="flex-1">
          <Texto type="search" aria-label="Buscar interesado" valor={busqueda} onValor={setBusqueda} placeholder="Buscar por nombre, teléfono u oficio" />
        </div>
        <button
          type="button"
          aria-pressed={soloPendientes}
          onClick={() => setSoloPendientes(!soloPendientes)}
          className={`min-h-12 shrink-0 rounded-xl border px-3 text-sm font-bold ${soloPendientes ? "border-orange-500 bg-orange-50 text-orange-700" : "border-slate-300 text-slate-600"}`}
        >
          Sin contactar
        </button>
      </div>

      {leads === null ? (
        <p className="text-slate-500">Cargando…</p>
      ) : visibles.length === 0 ? (
        <p className="text-slate-500">{leads.length === 0 ? "Todavía nadie ha llenado el formulario." : "No hay resultados."}</p>
      ) : (
        <ul className="space-y-3">
          {visibles.map((l) => (
            <li key={l.id} className={`rounded-2xl border p-4 shadow-sm ${l.contactado ? "border-slate-200 bg-slate-50" : "border-orange-200 bg-white"}`}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-lg font-bold">{l.nombre}</p>
                  <p className="font-mono text-[15px] text-slate-700">
                    {telefonoBonito(l.whatsapp)}
                    {numeroDudoso(l.whatsapp) && <span className="ml-2 rounded-full bg-red-100 px-2 py-0.5 font-sans text-xs font-bold text-red-700">Número dudoso</span>}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-sm text-slate-500">{hace(l.creado_el)}</p>
                  {l.veces > 1 && <p className="text-xs font-bold text-orange-600">Lo llenó {l.veces} veces</p>}
                </div>
              </div>
              <p className="mt-1 text-[15px] text-slate-600">
                <b className="text-slate-800">{l.oficio}</b> · {l.como_cotiza}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <a
                  href={linkSeguimiento(l)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => !l.contactado && cambiar(l.id, { contactado: true })}
                  className="inline-flex min-h-11 items-center rounded-xl bg-[#25D366] px-4 font-bold text-white"
                >
                  Escribirle
                </a>
                {onCrearCodigo && (
                  <button type="button" onClick={() => onCrearCodigo(l)} className="min-h-11 rounded-xl border border-slate-300 px-3 font-semibold text-slate-700">
                    Crear su código
                  </button>
                )}
                <label className="ml-auto flex min-h-11 cursor-pointer items-center gap-2 text-[15px] font-semibold text-slate-700">
                  <input type="checkbox" className="h-5 w-5 accent-green-600" checked={l.contactado} onChange={(x) => cambiar(l.id, { contactado: x.target.checked })} />
                  Ya le escribí
                </label>
              </div>
              <div className="mt-2 flex items-center gap-2">
                <input
                  aria-label={`Nota sobre ${l.nombre}`}
                  defaultValue={l.notas}
                  maxLength={500}
                  placeholder="Nota (ej. pagará el viernes)"
                  onBlur={(x) => x.target.value !== l.notas && cambiar(l.id, { notas: x.target.value })}
                  className="min-h-10 min-w-0 flex-1 rounded-lg border border-slate-200 px-3 text-[15px]"
                />
                <button type="button" onClick={() => setABorrar(l)} className="min-h-10 shrink-0 px-2 text-sm font-semibold text-red-600">
                  Borrar
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialogo
        abierto={!!aBorrar}
        titulo="¿Borrar este interesado?"
        mensaje={`Se borra ${aBorrar?.nombre ?? ""} de esta lista. No se borra de la hoja de Google.`}
        textoConfirmar="Sí, borrar"
        peligro
        onCancelar={() => setABorrar(null)}
        onConfirmar={async () => {
          const l = aBorrar;
          setABorrar(null);
          if (!l) return;
          setLeads((ls) => ls?.filter((x) => x.id !== l.id) ?? null);
          try {
            await api(`/api/admin/leads/${l.id}`, { method: "DELETE" });
          } catch (e) {
            setError((e as Error).message);
            cargar();
          }
        }}
      />
    </section>
  );
}
