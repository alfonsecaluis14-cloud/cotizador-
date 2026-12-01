"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useApp } from "@/components/AppProvider";
import { AvisoInstalar } from "@/components/InstalarApp";
import { BotonAgregar, PartidaEditor } from "@/components/PartidaEditor";
import { ResumenBar } from "@/components/ResumenBar";
import { SelectorOficios } from "@/components/SelectorOficios";
import { Boton, Campo, Dialogo, Encabezado, ICONOS, Icono, Interruptor, NumeroTexto, Segmentado, Tarjeta, Texto, AreaTexto } from "@/components/ui";
import { calcularTotales, cantidadPartida } from "@/lib/calculos";
import { borradorVacio } from "@/lib/defaults";
import { nuevoId } from "@/lib/id";
import { CLAVES, borrar, escribir, leer } from "@/lib/storage";
import type { Borrador, Cliente, Extras, Partida } from "@/lib/tipos";

function borradorTieneDatos(b: Borrador): boolean {
  return !!(b.cliente.nombre || b.cliente.telefono || b.partidas.length || b.extras.transporte || b.extras.otros.length || b.extras.descuentoValor);
}

export default function NuevaCotizacion() {
  const { negocio, tipos, crearCotizacion, avisar } = useApp();
  const router = useRouter();
  const [b, setB] = useState<Borrador>(borradorVacio);
  const [listo, setListo] = useState(false);
  const [errores, setErrores] = useState<string[]>([]);
  const [confirmarLimpiar, setConfirmarLimpiar] = useState(false);
  const ultimaPartida = useRef<HTMLDivElement>(null);
  const agregada = useRef(false);

  // Cargar el borrador guardado y refrescar los precios de cada partida con los de Mi negocio.
  useEffect(() => {
    const guardado = leer<Borrador | null>(CLAVES.borrador, null);
    if (guardado && Array.isArray(guardado.partidas)) {
      const base = borradorVacio();
      setB({
        cliente: { ...base.cliente, ...guardado.cliente },
        extras: { ...base.extras, ...guardado.extras, otros: guardado.extras?.otros ?? [] },
        desglosado: !!guardado.desglosado,
        partidas: guardado.partidas.map((p) => {
          const actual = tipos.find((t) => t.id === p.tipo?.id);
          return actual ? { ...p, tipo: { ...actual } } : p;
        }),
      });
    }
    setListo(true);
    // Solo al abrir la pantalla.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Guardar el borrador mientras escribe.
  useEffect(() => {
    if (listo) escribir(CLAVES.borrador, b);
  }, [b, listo]);

  useEffect(() => {
    if (agregada.current) {
      agregada.current = false;
      ultimaPartida.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [b.partidas.length]);

  const totales = useMemo(
    () => calcularTotales(b.partidas, b.extras, negocio ?? { itbisActivo: false, itbisPct: 0, anticipoPct: 0 }),
    [b.partidas, b.extras, negocio],
  );

  const setCliente = (c: Partial<Cliente>) => setB((x) => ({ ...x, cliente: { ...x.cliente, ...c } }));
  const setExtras = (e: Partial<Extras>) => setB((x) => ({ ...x, extras: { ...x.extras, ...e } }));
  const setPartida = (i: number, p: Partida) => setB((x) => ({ ...x, partidas: x.partidas.map((q, j) => (j === i ? p : q)) }));

  function agregarPartida() {
    const tipo = tipos[0];
    if (!tipo) return;
    agregada.current = true;
    setB((x) => ({
      ...x,
      partidas: [...x.partidas, { id: nuevoId(), tipo: { ...tipo }, descripcion: "", modo: "medidas", m2: "", largo: "", ancho: "", metros: "", unidades: "" }],
    }));
  }

  /** Llena un cliente y dos partidas de prueba para practicar. */
  function cotizacionEjemplo() {
    // Si tiene Sheetrock, el ejemplo clásico (techo y división); si no, sus dos primeros trabajos.
    const techo = tipos.find((t) => t.nombre.toLowerCase().includes("techo de sheetrock"));
    const division = tipos.find((t) => t.nombre.toLowerCase().includes("divisi"));
    const elegidos = techo && division ? [techo, division] : [tipos[0], tipos[1] ?? tipos[0]];
    if (!elegidos[0]) return;
    const medidas = [
      { m2: ["4.5", "3.8"], ml: "12", und: "4", desc: techo && division ? "Techo sala" : "Sala" },
      { m2: ["3", "2.6"], ml: "6", und: "2", desc: techo && division ? "División cuarto" : "Habitación" },
    ];
    const partidas: Partida[] = elegidos.map((t, i) => ({
      id: nuevoId(),
      tipo: { ...t },
      descripcion: medidas[i].desc,
      modo: "medidas",
      m2: "",
      largo: t.unidad === "m2" ? medidas[i].m2[0] : "",
      ancho: t.unidad === "m2" ? medidas[i].m2[1] : "",
      metros: t.unidad === "ml" ? medidas[i].ml : "",
      unidades: t.unidad === "und" ? medidas[i].und : "",
    }));
    setErrores([]);
    setB({
      ...borradorVacio(),
      cliente: { nombre: "Cliente de ejemplo", telefono: "", direccion: "Santo Domingo", nota: "Cotización de práctica" },
      partidas,
    });
    avisar("Ejemplo listo. Mira cómo cambia el total al editar.");
  }

  function generar() {
    const errs: string[] = [];
    if (!b.cliente.nombre.trim()) errs.push("Escribe el nombre del cliente.");
    if (b.partidas.length === 0) errs.push("Agrega por lo menos una partida.");
    else if (b.partidas.some((p) => cantidadPartida(p) <= 0)) errs.push("Hay partidas sin medida. Pon la medida o quítalas.");
    setErrores(errs);
    if (errs.length) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    const c = crearCotizacion(b);
    if (!c) return;
    borrar(CLAVES.borrador);
    avisar(`Cotización ${c.numero} guardada`);
    router.push(`/cotizacion?id=${encodeURIComponent(c.id)}&nueva=1`);
  }

  if (!listo || !negocio) return null;

  return (
    <main className="pb-60">
      <Encabezado
        titulo="Nueva cotización"
        subtitulo={negocio.nombre}
        accion={
          borradorTieneDatos(b) ? (
            <button type="button" onClick={() => setConfirmarLimpiar(true)} className="min-h-12 shrink-0 whitespace-nowrap rounded-xl px-3 text-[15px] font-semibold text-slate-500 active:bg-slate-100">
              Empezar de nuevo
            </button>
          ) : undefined
        }
      />

      <AvisoInstalar />

      {!borradorTieneDatos(b) && tipos.length > 0 && (
        <div className="mx-4 mb-4 rounded-2xl border border-dashed border-slate-300 p-4">
          <p className="mb-3 text-[15px] text-slate-600">¿Primera vez? Practica con una cotización ya llena: un techo y una división.</p>
          <Boton variante="secundario" className="w-full" onClick={cotizacionEjemplo}>
            Hacer cotización de ejemplo
          </Boton>
        </div>
      )}

      {errores.length > 0 && (
        <div role="alert" className="mx-4 mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-[15px] text-red-700">
          {errores.map((e) => (
            <p key={e}>• {e}</p>
          ))}
        </div>
      )}

      <Tarjeta titulo="Cliente">
        <Campo etiqueta="Nombre del cliente">{(id) => <Texto id={id} valor={b.cliente.nombre} onValor={(v) => setCliente({ nombre: v })} placeholder="Ej. Juan Pérez" autoComplete="off" />}</Campo>
        <Campo etiqueta="WhatsApp del cliente">
          {(id) => <Texto id={id} type="tel" inputMode="tel" valor={b.cliente.telefono} onValor={(v) => setCliente({ telefono: v })} placeholder="809-555-1234" autoComplete="off" />}
        </Campo>
        <Campo etiqueta="Dirección o sector">{(id) => <Texto id={id} valor={b.cliente.direccion} onValor={(v) => setCliente({ direccion: v })} placeholder="Ej. Los Prados, Santo Domingo" />}</Campo>
        <Campo etiqueta="Nota (opcional)" className="mb-0">
          {(id) => <AreaTexto id={id} filas={2} valor={b.cliente.nota} onValor={(v) => setCliente({ nota: v })} placeholder="Ej. Trabajo en segundo piso" />}
        </Campo>
      </Tarjeta>

      <Tarjeta titulo="Partidas">
        {tipos.length === 0 ? (
          <>
            <p className="mb-3 text-[15px] text-slate-600">
              <b>¿Qué trabajos haces?</b> Escoge tu oficio y te cargamos sus trabajos. Los precios los ajustas en{" "}
              <Link href="/negocio#tipos" className="font-semibold text-primario underline">
                Mi negocio
              </Link>
              .
            </p>
            <SelectorOficios compacto />
          </>
        ) : (
          <>
            {b.partidas.length === 0 && <p className="mb-3 text-[15px] text-slate-500">Agrega cada trabajo: el techo de la sala, la pintura del cuarto, 3 puntos eléctricos…</p>}
            {b.partidas.map((p, i) => (
              <div key={p.id} ref={i === b.partidas.length - 1 ? ultimaPartida : undefined}>
                <PartidaEditor
                  partida={p}
                  indice={i}
                  tipos={tipos}
                  moneda={negocio.moneda}
                  onCambio={(np) => setPartida(i, np)}
                  onBorrar={() => setB((x) => ({ ...x, partidas: x.partidas.filter((q) => q.id !== p.id) }))}
                />
              </div>
            ))}
            <BotonAgregar onClick={agregarPartida}>Agregar partida</BotonAgregar>
          </>
        )}
      </Tarjeta>

      <Tarjeta titulo="Extras">
        <Campo etiqueta={`Transporte (${negocio.moneda})`}>{(id) => <NumeroTexto id={id} valor={b.extras.transporte} onValor={(v) => setExtras({ transporte: v })} placeholder="0" />}</Campo>

        <p className="mb-1 text-[15px] font-semibold text-slate-700">Otros cargos</p>
        {b.extras.otros.map((o, i) => (
          <div key={o.id} className="mb-2 flex items-center gap-2">
            <Texto
              aria-label={`Descripción del cargo ${i + 1}`}
              valor={o.descripcion}
              onValor={(v) => setExtras({ otros: b.extras.otros.map((x) => (x.id === o.id ? { ...x, descripcion: v } : x)) })}
              placeholder="Ej. Andamio"
              className="flex-[3]"
            />
            <NumeroTexto
              aria-label={`Monto del cargo ${i + 1}`}
              valor={o.monto}
              onValor={(v) => setExtras({ otros: b.extras.otros.map((x) => (x.id === o.id ? { ...x, monto: v } : x)) })}
              placeholder="0"
              className="flex-[2]"
            />
            <button
              type="button"
              aria-label="Quitar cargo"
              onClick={() => setExtras({ otros: b.extras.otros.filter((x) => x.id !== o.id) })}
              className="flex h-12 w-10 shrink-0 items-center justify-center rounded-lg text-slate-400 active:bg-red-50 active:text-red-600"
            >
              <Icono d={ICONOS.basura} />
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={() => setExtras({ otros: [...b.extras.otros, { id: nuevoId(), descripcion: "", monto: "" }] })}
          className="mb-4 min-h-12 text-[15px] font-semibold text-primario"
        >
          + Agregar otro cargo
        </button>

        <p className="mb-1 text-[15px] font-semibold text-slate-700">Descuento</p>
        <div className="flex items-center gap-2">
          <div className="w-36 shrink-0">
            <Segmentado
              etiqueta="Tipo de descuento"
              valor={b.extras.descuentoTipo}
              onCambio={(v) => setExtras({ descuentoTipo: v })}
              opciones={[
                { valor: "monto", texto: negocio.moneda },
                { valor: "pct", texto: "%" },
              ]}
            />
          </div>
          <NumeroTexto aria-label="Valor del descuento" valor={b.extras.descuentoValor} onValor={(v) => setExtras({ descuentoValor: v })} placeholder="0" />
        </div>
      </Tarjeta>

      <Tarjeta>
        <Interruptor
          activo={b.desglosado}
          onCambio={(v) => setB((x) => ({ ...x, desglosado: v }))}
          etiqueta="Mostrar precio desglosado"
          ayuda={b.desglosado ? "El cliente verá materiales y mano de obra por separado." : "El cliente verá solo el total de cada partida."}
        />
      </Tarjeta>

      <ResumenBar
        t={totales}
        moneda={negocio.moneda}
        itbisActivo={negocio.itbisActivo}
        itbisPct={negocio.itbisPct}
        anticipoPct={negocio.anticipoPct}
        textoBoton="Crear PDF"
        onBoton={generar}
      />

      <Dialogo
        abierto={confirmarLimpiar}
        titulo="¿Empezar una cotización nueva?"
        mensaje="Se borra lo que tienes escrito en esta cotización. Las que ya guardaste no se tocan."
        textoConfirmar="Sí, empezar de nuevo"
        peligro
        onCancelar={() => setConfirmarLimpiar(false)}
        onConfirmar={() => {
          setB(borradorVacio());
          setErrores([]);
          setConfirmarLimpiar(false);
          window.scrollTo({ top: 0 });
        }}
      />
    </main>
  );
}
