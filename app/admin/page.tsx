"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { LicenciaAdmin } from "@/app/api/admin/licencias/route";
import { Boton, Campo, Dialogo, ICONOS, Icono, Interruptor, Texto } from "@/components/ui";
import { formatoFecha } from "@/lib/calculos";
import { PRECIO_TEXTO, PRECIO_USD } from "@/lib/config";
import { hoyRD, mensajeBienvenida } from "@/lib/licencias";
import { linkWhatsApp } from "@/lib/whatsapp";
import { Interesados } from "@/components/admin/Interesados";
import { telefonoBonito, type LeadAdmin } from "@/lib/leads";

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const r = await fetch(url, { ...init, headers: { "Content-Type": "application/json" }, cache: "no-store" });
  const datos = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(datos.error || "Error"), { status: r.status });
  return datos as T;
}

function linkApp(): string {
  return process.env.NEXT_PUBLIC_APP_URL || (typeof window !== "undefined" ? window.location.origin : "");
}

function hace(iso: string): string {
  const min = Math.floor((Date.now() - new Date(iso).getTime()) / 60_000);
  if (min < 60) return min <= 1 ? "ahora" : `hace ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `hace ${h} h`;
  const d = Math.floor(h / 24);
  return d === 1 ? "ayer" : `hace ${d} días`;
}

function Login({ onEntrar }: { onEntrar: () => void }) {
  const [pass, setPass] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-6">
      <h1 className="mb-1 text-2xl font-extrabold">Panel de administrador</h1>
      <p className="mb-6 text-slate-500">Obrix</p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setEnviando(true);
          setError("");
          try {
            await api("/api/admin/sesion", { method: "POST", body: JSON.stringify({ password: pass }) });
            onEntrar();
          } catch (err) {
            setError((err as Error).message);
          } finally {
            setEnviando(false);
          }
        }}
      >
        <Campo etiqueta="Contraseña">{(id) => <Texto id={id} type="password" autoComplete="current-password" valor={pass} onValor={setPass} />}</Campo>
        {error && <p role="alert" className="mb-3 text-red-600">{error}</p>}
        <Boton type="submit" className="w-full" disabled={enviando || !pass}>
          {enviando ? "Entrando…" : "Entrar"}
        </Boton>
      </form>
    </main>
  );
}

function AccionesMensaje({ l }: { l: LicenciaAdmin }) {
  const [copiado, setCopiado] = useState(false);
  const mensaje = mensajeBienvenida({ nombre: l.nombre, codigo: l.codigo, link: linkApp() });
  return (
    <div className="flex gap-2">
      <Boton
        variante="secundario"
        className="flex-1"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(mensaje);
            setCopiado(true);
            setTimeout(() => setCopiado(false), 2000);
          } catch {
            window.prompt("Copia el mensaje:", mensaje);
          }
        }}
      >
        <Icono d={ICONOS.copiar} />
        {copiado ? "¡Copiado!" : "Copiar"}
      </Boton>
      <a
        href={linkWhatsApp(l.telefono, mensaje)}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[#25D366] px-3 text-base font-bold text-white"
      >
        <Icono d={ICONOS.whatsapp} />
        WhatsApp
      </a>
    </div>
  );
}

/** Monto pagado de una licencia (la columna puede faltar si no se corrió el SQL nuevo). */
function montoDe(l: LicenciaAdmin): number {
  const n = Number(l.monto_pagado ?? 0);
  return Number.isFinite(n) ? n : 0;
}

function usd(n: number): string {
  return `US$${n.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

/** Campo que guarda al salir (no en cada tecla). */
function MontoEditable({ id, valor, onGuardar }: { id: string; valor: number; onGuardar: (n: number) => void }) {
  const [txt, setTxt] = useState(String(valor));
  useEffect(() => setTxt(String(valor)), [valor]);
  const guardar = () => {
    const n = Math.max(0, Number(txt) || 0);
    if (n !== valor) onGuardar(n);
  };
  return (
    <Texto
      id={id}
      type="number"
      inputMode="decimal"
      min={0}
      step="0.01"
      valor={txt}
      onValor={setTxt}
      onBlur={guardar}
      onKeyDown={(e) => e.key === "Enter" && (e.currentTarget as HTMLInputElement).blur()}
    />
  );
}

function CrearLicencia({ onCreada, inicial }: { onCreada: (l: LicenciaAdmin) => void; inicial?: { nombre: string; telefono: string } }) {
  const [nombre, setNombre] = useState(inicial?.nombre ?? "");
  const [telefono, setTelefono] = useState(inicial?.telefono ?? "");
  const [max, setMax] = useState("1");
  const [vence, setVence] = useState("");
  const [notas, setNotas] = useState("");
  const [monto, setMonto] = useState(String(PRECIO_USD));
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setEnviando(true);
        setError("");
        try {
          const { licencia } = await api<{ licencia: LicenciaAdmin }>("/api/admin/licencias", {
            method: "POST",
            body: JSON.stringify({ nombre, telefono, max_dispositivos: Number(max), vence_el: vence || null, notas, monto_pagado: monto }),
          });
          setNombre("");
          setTelefono("");
          setMax("1");
          setVence("");
          setNotas("");
          setMonto(String(PRECIO_USD));
          onCreada(licencia);
        } catch (err) {
          setError((err as Error).message);
        } finally {
          setEnviando(false);
        }
      }}
    >
      <div className="grid gap-x-3 sm:grid-cols-2">
        <Campo etiqueta="Nombre del instalador *">{(id) => <Texto id={id} valor={nombre} onValor={setNombre} placeholder="Ej. Pedro Martínez" />}</Campo>
        <Campo etiqueta="WhatsApp">{(id) => <Texto id={id} type="tel" inputMode="tel" valor={telefono} onValor={setTelefono} placeholder="809-555-1234" />}</Campo>
        <Campo etiqueta="Monto pagado (US$)" ayuda={`Precio normal: ${PRECIO_TEXTO}. Cámbialo si hiciste descuento.`}>
          {(id) => <Texto id={id} type="number" inputMode="decimal" min={0} step="0.01" valor={monto} onValor={setMonto} />}
        </Campo>
        <Campo etiqueta="Máximo de celulares">
          {(id) => <Texto id={id} type="number" inputMode="numeric" min={1} max={20} valor={max} onValor={setMax} />}
        </Campo>
        <Campo etiqueta="Vence el (opcional)" ayuda="Vacío = no vence">
          {(id) => <Texto id={id} type="date" valor={vence} onValor={setVence} min={hoyRD()} />}
        </Campo>
      </div>
      <Campo etiqueta="Notas (solo las ves tú)">{(id) => <Texto id={id} valor={notas} onValor={setNotas} placeholder="Ej. Pagó por transferencia" />}</Campo>
      {error && <p role="alert" className="mb-3 text-red-600">{error}</p>}
      <Boton type="submit" className="w-full" disabled={enviando || !nombre.trim()}>
        {enviando ? "Creando…" : "Crear código"}
      </Boton>
    </form>
  );
}

function FilaLicencia({ l, onCambio, onLiberar }: { l: LicenciaAdmin; onCambio: (c: Partial<LicenciaAdmin>) => Promise<void>; onLiberar: () => void }) {
  const [abierta, setAbierta] = useState(false);
  const usados = l.activaciones.length;
  const ultimo = l.activaciones.map((a) => a.ultimo_uso).sort().at(-1);
  const vencida = !!l.vence_el && l.vence_el < hoyRD();
  const estado = !l.activa ? ["Desactivado", "bg-slate-200 text-slate-700"] : vencida ? ["Vencido", "bg-red-100 text-red-800"] : ["Activo", "bg-green-100 text-green-800"];

  return (
    <li className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <button type="button" onClick={() => setAbierta(!abierta)} aria-expanded={abierta} className="w-full p-4 text-left">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-lg font-bold">{l.nombre}</p>
            <p className="font-mono text-[15px] tracking-wider text-slate-600">{l.codigo}</p>
          </div>
          <span className="flex shrink-0 flex-col items-end gap-1">
            <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${estado[1]}`}>{estado[0]}</span>
            {l.origen === "hotmart" && <span className="rounded-full bg-orange-100 px-2.5 py-1 text-xs font-bold text-orange-800">Hotmart</span>}
          </span>
        </div>
        <p className="mt-1 text-sm text-slate-500">
          {usados}/{l.max_dispositivos} celulares · {ultimo ? `usado ${hace(ultimo)}` : "sin usar"}
          {l.vence_el && ` · vence ${formatoFecha(l.vence_el + "T12:00:00")}`}
          {montoDe(l) > 0 && ` · pagó ${usd(montoDe(l))}`}
        </p>
      </button>

      {abierta && (
        <div className="border-t border-slate-100 p-4">
          <Interruptor activo={l.activa} onCambio={(v) => onCambio({ activa: v })} etiqueta="Código activo" ayuda={l.activa ? "Puede usar la app." : "La app le pide renovar."} />

          <div className="mb-3 flex items-end gap-2">
            <Campo etiqueta="Vence el" className="mb-0 flex-1">
              {(id) => <Texto id={id} type="date" valor={l.vence_el ?? ""} onValor={(v) => onCambio({ vence_el: v || null })} />}
            </Campo>
            {l.vence_el && (
              <Boton variante="secundario" onClick={() => onCambio({ vence_el: null })}>
                Sin vencimiento
              </Boton>
            )}
          </div>

          <div className="mb-3 flex items-center justify-between">
            <span className="text-[15px] font-semibold text-slate-700">Máximo de celulares</span>
            <div className="flex items-center gap-2">
              <Boton variante="secundario" className="w-12 !px-0" aria-label="Menos" disabled={l.max_dispositivos <= 1} onClick={() => onCambio({ max_dispositivos: l.max_dispositivos - 1 })}>
                −
              </Boton>
              <span className="w-8 text-center text-lg font-bold">{l.max_dispositivos}</span>
              <Boton variante="secundario" className="w-12 !px-0" aria-label="Más" disabled={l.max_dispositivos >= 20} onClick={() => onCambio({ max_dispositivos: l.max_dispositivos + 1 })}>
                +
              </Boton>
            </div>
          </div>

          <div className="mb-3 rounded-xl bg-slate-50 p-3">
            <p className="mb-1 text-[15px] font-semibold text-slate-700">Celulares activados ({usados})</p>
            {usados === 0 ? (
              <p className="text-sm text-slate-500">Todavía no lo ha activado.</p>
            ) : (
              <ul className="text-sm text-slate-600">
                {l.activaciones.map((a, i) => (
                  <li key={a.dispositivo_id}>
                    Celular {i + 1}: activado {formatoFecha(a.activada_el)}, usado {hace(a.ultimo_uso)}
                  </li>
                ))}
              </ul>
            )}
            {usados > 0 && (
              <button type="button" onClick={onLiberar} className="mt-2 min-h-10 text-[15px] font-semibold text-red-600">
                Liberar celulares
              </button>
            )}
          </div>

          <div className="mb-3">
            <Campo etiqueta="Monto pagado (US$)" className="mb-0">
              {(id) => <MontoEditable id={id} valor={montoDe(l)} onGuardar={(n) => onCambio({ monto_pagado: n })} />}
            </Campo>
          </div>

          {l.telefono && <p className="mb-2 text-sm text-slate-500">WhatsApp: {l.telefono}</p>}
          {l.correo && <p className="mb-2 break-all text-sm text-slate-500">Correo: {l.correo}</p>}
          {l.transaccion && <p className="mb-2 text-sm text-slate-500">Compra Hotmart: <span className="font-mono">{l.transaccion}</span></p>}
          {l.notas && <p className="mb-2 text-sm italic text-slate-500">{l.notas}</p>}
          <p className="mb-2 text-sm text-slate-500">Creado {formatoFecha(l.creada_el)}</p>
          <AccionesMensaje l={l} />
        </div>
      )}
    </li>
  );
}

export default function Admin() {
  const [sesion, setSesion] = useState<"cargando" | "no" | "si">("cargando");
  const [licencias, setLicencias] = useState<LicenciaAdmin[] | null>(null);
  const [error, setError] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [recienCreada, setRecienCreada] = useState<LicenciaAdmin | null>(null);
  const [aLiberar, setALiberar] = useState<LicenciaAdmin | null>(null);
  const [vista, setVista] = useState<"codigos" | "interesados">("codigos");
  const [pendientes, setPendientes] = useState<number | null>(null);
  const [desdeLead, setDesdeLead] = useState<{ nombre: string; telefono: string; n: number } | null>(null);
  const crearDesdeLead = useCallback((l: LeadAdmin) => {
    setDesdeLead((x) => ({ nombre: l.nombre, telefono: telefonoBonito(l.whatsapp), n: (x?.n ?? 0) + 1 }));
    setVista("codigos");
    setTimeout(() => document.getElementById("crear-codigo")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  }, []);

  const cargar = useCallback(async () => {
    try {
      const { licencias } = await api<{ licencias: LicenciaAdmin[] }>("/api/admin/licencias");
      setLicencias(licencias);
      setSesion("si");
      setError("");
    } catch (e) {
      if ((e as { status?: number }).status === 401) setSesion("no");
      else {
        setSesion("si");
        setError((e as Error).message);
      }
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const stats = useMemo(() => {
    const hoy = hoyRD();
    const hace7 = Date.now() - 7 * 86_400_000;
    const lista = licencias ?? [];
    return {
      activas: lista.filter((l) => l.activa && !(l.vence_el && l.vence_el < hoy)).length,
      usadas7: lista.filter((l) => l.activaciones.some((a) => new Date(a.ultimo_uso).getTime() >= hace7)).length,
      total: lista.length,
      vendido: lista.reduce((s, l) => s + montoDe(l), 0),
      pagadas: lista.filter((l) => montoDe(l) > 0).length,
    };
  }, [licencias]);

  const filtradas = useMemo(() => {
    const q = busqueda.trim().toLowerCase().replace(/[^a-z0-9áéíóúñ ]/g, "");
    if (!q) return licencias ?? [];
    return (licencias ?? []).filter((l) => l.nombre.toLowerCase().includes(q) || l.codigo.toLowerCase().replace(/-/g, "").includes(q.replace(/ /g, "")));
  }, [licencias, busqueda]);

  async function cambiar(codigo: string, c: Partial<LicenciaAdmin>) {
    setLicencias((ls) => ls?.map((l) => (l.codigo === codigo ? { ...l, ...c } : l)) ?? null);
    try {
      await api(`/api/admin/licencias/${encodeURIComponent(codigo)}`, { method: "PATCH", body: JSON.stringify(c) });
    } catch (e) {
      setError((e as Error).message);
      cargar();
    }
  }

  if (sesion === "cargando") return <div className="flex min-h-dvh items-center justify-center text-slate-400">Cargando…</div>;
  if (sesion === "no") return <Login onEntrar={cargar} />;

  return (
    <main className="mx-auto max-w-2xl px-4 pb-16 pt-6">
      <header className="mb-5 flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">{vista === "codigos" ? "Códigos de acceso" : "Interesados"}</h1>
          <p className="text-slate-500">Obrix · Admin</p>
        </div>
        <button
          type="button"
          onClick={async () => {
            await api("/api/admin/sesion", { method: "DELETE" }).catch(() => {});
            setSesion("no");
            setLicencias(null);
          }}
          className="min-h-12 rounded-xl px-3 font-semibold text-slate-500 active:bg-slate-200"
        >
          Salir
        </button>
      </header>

      <div role="tablist" aria-label="Sección" className="mb-5 grid grid-cols-2 gap-1 rounded-2xl bg-slate-200/70 p-1">
        {(
          [
            ["codigos", "Códigos"],
            ["interesados", "Interesados"],
          ] as const
        ).map(([v, t]) => (
          <button
            key={v}
            type="button"
            role="tab"
            aria-selected={vista === v}
            onClick={() => setVista(v)}
            className={`min-h-12 rounded-xl text-[15px] font-bold transition ${vista === v ? "bg-white text-slate-900 shadow" : "text-slate-600"}`}
          >
            {t}
            {v === "interesados" && !!pendientes && <span className="ml-1.5 rounded-full bg-orange-600 px-2 py-0.5 text-xs text-white">{pendientes}</span>}
          </button>
        ))}
      </div>

      {vista === "interesados" ? (
        <Interesados onCantidad={setPendientes} onCrearCodigo={crearDesdeLead} />
      ) : (
        <>
      {error && (
        <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-red-700">
          {error}
        </div>
      )}

      <section className="mb-5 grid grid-cols-2 gap-3">
        <div className="col-span-2 rounded-2xl bg-gradient-to-br from-green-600 to-green-700 p-4 text-white">
          <p className="text-sm font-semibold text-green-100">Total vendido</p>
          <p className="text-4xl font-extrabold tracking-tight">{usd(stats.vendido)}</p>
          <p className="text-sm text-green-100">
            {stats.pagadas} {stats.pagadas === 1 ? "venta" : "ventas"} · precio actual {PRECIO_TEXTO}
          </p>
        </div>
        <div className="rounded-2xl bg-slate-900 p-4 text-white">
          <p className="text-3xl font-extrabold">{stats.activas}</p>
          <p className="text-sm text-slate-300">Licencias activas</p>
        </div>
        <div className="rounded-2xl bg-slate-900 p-4 text-white">
          <p className="text-3xl font-extrabold text-green-400">{stats.usadas7}</p>
          <p className="text-sm text-slate-300">Usadas en 7 días</p>
        </div>
      </section>

      <section id="crear-codigo" className="mb-5 scroll-mt-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="mb-3 text-lg font-bold">Crear código nuevo</h2>
        <CrearLicencia
          key={desdeLead?.n ?? 0}
          inicial={desdeLead ?? undefined}
          onCreada={(l) => {
            setLicencias((ls) => [l, ...(ls ?? [])]);
            setRecienCreada(l);
          }}
        />
        {recienCreada && (
          <div className="mt-4 rounded-2xl border-2 border-green-500 bg-green-50 p-4">
            <p className="text-[15px] font-semibold text-green-800">Código creado para {recienCreada.nombre}</p>
            <p className="my-2 select-all text-center font-mono text-2xl font-bold tracking-widest">{recienCreada.codigo}</p>
            <AccionesMensaje l={recienCreada} />
          </div>
        )}
      </section>

      <section>
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="text-lg font-bold">Licencias ({stats.total})</h2>
        </div>
        <div className="mb-3">
          <Texto type="search" aria-label="Buscar licencia" valor={busqueda} onValor={setBusqueda} placeholder="Buscar por nombre o código" />
        </div>
        {licencias === null ? (
          <p className="text-slate-500">Cargando…</p>
        ) : filtradas.length === 0 ? (
          <p className="text-slate-500">{licencias.length === 0 ? "Todavía no has creado códigos." : "No hay resultados."}</p>
        ) : (
          <ul className="space-y-3">
            {filtradas.map((l) => (
              <FilaLicencia key={l.codigo} l={l} onCambio={(c) => cambiar(l.codigo, c)} onLiberar={() => setALiberar(l)} />
            ))}
          </ul>
        )}
      </section>
        </>
      )}

      <Dialogo
        abierto={!!aLiberar}
        titulo="¿Liberar los celulares?"
        mensaje={`${aLiberar?.nombre ?? ""} podrá activar el código en celulares nuevos. Los celulares actuales tendrán que poner el código otra vez.`}
        textoConfirmar="Sí, liberar"
        peligro
        onCancelar={() => setALiberar(null)}
        onConfirmar={async () => {
          const l = aLiberar;
          setALiberar(null);
          if (!l) return;
          try {
            await api(`/api/admin/licencias/${encodeURIComponent(l.codigo)}/dispositivos`, { method: "DELETE" });
            setLicencias((ls) => ls?.map((x) => (x.codigo === l.codigo ? { ...x, activaciones: [] } : x)) ?? null);
          } catch (e) {
            setError((e as Error).message);
          }
        }}
      />
    </main>
  );
}
