"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useApp } from "@/components/AppProvider";
import { AvisoInstalar } from "@/components/InstalarApp";
import { BotonAgregar, PartidaEditor, partidaNueva } from "@/components/PartidaEditor";
import { ResumenBar } from "@/components/ResumenBar";
import { SelectorOficios } from "@/components/SelectorOficios";
import { AreaTexto, Boton, Campo, Dialogo, Encabezado, ICONOS, Icono, Interruptor, NumeroTexto, Segmentado, Tarjeta, Texto } from "@/components/ui";
import { aNumero, calcularTotales, cantidadPartida, precioServicio } from "@/lib/calculos";
import { borradorVacio } from "@/lib/defaults";
import { nuevoId } from "@/lib/id";
import { listaMateriales } from "@/lib/materiales";
import { CLAVES, borrar, escribir, leer } from "@/lib/storage";
import type { Borrador, Cliente, ConfigCotizacion, Extras, Partida } from "@/lib/tipos";

function borradorTieneDatos(b: Borrador): boolean {
  return !!(b.cliente.nombre || b.cliente.telefono || b.partidas.length || b.extras.transporte || b.extras.otros.length || b.extras.descuentoValor);
}

/** Completa un borrador guardado (de cualquier versión) con los campos que falten. */
function completar(g: Partial<Borrador>): Borrador {
  const base = borradorVacio();
  return {
    cliente: { ...base.cliente, ...g.cliente },
    extras: { ...base.extras, ...g.extras, otros: g.extras?.otros ?? [] },
    desglosado: !!g.desglosado,
    incluirMateriales: !!g.incluirMateriales,
    partidas: Array.isArray(g.partidas) ? g.partidas.map((p) => ({ ...p, adicionales: p.adicionales ?? [] })) : [],
  };
}

type Edicion = { doc: "cotizacion" | "factura"; id: string; numero: string; config: ConfigCotizacion } | null;

export default function Editor() {
  const { negocio, tipos, cargado, cotizaciones, facturas, crearCotizacion, actualizarCotizacion, actualizarFactura, avisar } = useApp();
  const router = useRouter();
  const [b, setB] = useState<Borrador>(borradorVacio);
  const [listo, setListo] = useState(false);
  const [edicion, setEdicion] = useState<Edicion>(null);
  const [noEditable, setNoEditable] = useState<string | null>(null);
  const [errores, setErrores] = useState<string[]>([]);
  const [confirmarLimpiar, setConfirmarLimpiar] = useState(false);
  const ultimaPartida = useRef<HTMLDivElement>(null);
  const agregada = useRef(false);
  const activos = useMemo(() => tipos.filter((t) => t.activo !== false), [tipos]);

  // Al abrir: ¿editar un documento (/?editar=ID&doc=factura) o seguir con el borrador?
  useEffect(() => {
    if (!cargado || listo) return;
    const q = new URLSearchParams(window.location.search);
    const id = q.get("editar");
    if (id) {
      const doc = q.get("doc") === "factura" ? "factura" : "cotizacion";
      const d = doc === "factura" ? facturas.find((f) => f.id === id) : cotizaciones.find((c) => c.id === id);
      if (!d) setNoEditable("No encontramos ese documento.");
      else if (d.anulada) setNoEditable(`${d.numero} está anulada y no se puede editar.`);
      else if (doc === "factura" && "emitida" in d && d.emitida) setNoEditable(`La factura ${d.numero} ya fue emitida y no se puede editar.`);
      else if (doc === "cotizacion" && "facturaId" in d && d.facturaId && facturas.some((f) => f.id === d.facturaId && !f.anulada))
        setNoEditable(`${d.numero} ya tiene factura. Edita la factura en su lugar.`);
      else {
        setB(completar(structuredClone(d)));
        setEdicion({ doc, id: d.id, numero: d.numero, config: d.config });
      }
    } else {
      const guardado = leer<Borrador | null>(CLAVES.borrador, null);
      if (guardado && Array.isArray(guardado.partidas)) {
        const g = completar(guardado);
        // Refresca los datos del servicio con los del catálogo (por si cambió el precio).
        g.partidas = g.partidas.map((p) => {
          const actual = p.libre ? undefined : tipos.find((t) => t.id === p.tipo?.id);
          return actual ? { ...p, tipo: structuredClone(actual) } : p;
        });
        setB(g);
      }
    }
    setListo(true);
  }, [cargado, listo, cotizaciones, facturas, tipos]);

  // Guardar el borrador mientras escribe (solo cotización nueva).
  useEffect(() => {
    if (listo && !edicion) escribir(CLAVES.borrador, b);
  }, [b, listo, edicion]);

  useEffect(() => {
    if (agregada.current) {
      agregada.current = false;
      ultimaPartida.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [b.partidas.length]);

  const config = useMemo(() => edicion?.config ?? negocio ?? { itbisActivo: false, itbisPct: 0, anticipoPct: 0 }, [edicion, negocio]);
  const totales = useMemo(() => calcularTotales(b.partidas, b.extras, config), [b.partidas, b.extras, config]);
  const hayMateriales = useMemo(() => listaMateriales(b.partidas, negocio?.rendimientos).length > 0, [b.partidas, negocio?.rendimientos]);
  const hayDesglose = b.partidas.some((p) => !p.libre && !!p.tipo.desglose);

  const setCliente = (c: Partial<Cliente>) => setB((x) => ({ ...x, cliente: { ...x.cliente, ...c } }));
  const setExtras = (e: Partial<Extras>) => setB((x) => ({ ...x, extras: { ...x.extras, ...e } }));
  const setPartida = (i: number, p: Partida) => setB((x) => ({ ...x, partidas: x.partidas.map((q, j) => (j === i ? p : q)) }));

  function agregarPartida() {
    agregada.current = true;
    setB((x) => ({ ...x, partidas: [...x.partidas, partidaNueva(activos[0])] }));
  }

  /** Llena un cliente y dos partidas de prueba para practicar. */
  function cotizacionEjemplo() {
    const techo = activos.find((t) => t.nombre.toLowerCase().includes("techo de sheetrock"));
    const division = activos.find((t) => t.nombre.toLowerCase().includes("divisi"));
    const elegidos = techo && division ? [techo, division] : [activos[0], activos[1] ?? activos[0]];
    if (!elegidos[0]) return;
    const medidas = [
      { m2: ["4.5", "3.8"], ml: "12", und: "4", desc: techo && division ? "Techo sala" : "Sala" },
      { m2: ["3", "2.6"], ml: "6", und: "2", desc: techo && division ? "División cuarto" : "Habitación" },
    ];
    const partidas: Partida[] = elegidos.map((t, i) => {
      const p = partidaNueva(t);
      const m = medidas[i];
      Object.assign(p, {
        descripcion: m.desc,
        largo: t.unidad === "m2" ? m.m2[0] : "",
        ancho: t.unidad === "m2" ? m.m2[1] : "",
        metros: t.unidad === "ml" ? m.ml : "",
        unidades: t.unidad === "und" || t.unidad === "dia" ? m.und : "",
      });
      // En la primera partida se marca el primer adicional que use la misma medida, para que se vea cómo funciona.
      const ad = i === 0 ? t.adicionales?.find((a) => a.unidad === t.unidad) : undefined;
      if (ad) p.adicionales = [{ id: ad.id, nombre: ad.nombre, unidad: ad.unidad, precio: ad.precio, usarMedida: true, cantidad: "" }];
      return p;
    });
    setErrores([]);
    setB({ ...borradorVacio(), cliente: { nombre: "Cliente de ejemplo", telefono: "", direccion: "Santo Domingo", nota: "Cotización de práctica" }, partidas });
    avisar("Ejemplo listo. Mira cómo cambia el total al editar.");
  }

  function validar(): boolean {
    const errs: string[] = [];
    if (!b.cliente.nombre.trim()) errs.push("Escribe el nombre del cliente.");
    if (b.partidas.length === 0) errs.push("Agrega por lo menos una partida.");
    else {
      if (b.partidas.some((p) => cantidadPartida(p) <= 0)) errs.push("Hay partidas sin medida o cantidad. Ponla o quítalas.");
      if (b.partidas.some((p) => p.libre && !p.tipo.nombre.trim())) errs.push("Ponle nombre a los trabajos escritos a mano.");
      if (b.partidas.some((p) => p.libre && aNumero(p.precioUnitario) <= 0)) errs.push("Ponle precio a los trabajos escritos a mano.");
      if (b.partidas.some((p) => !p.libre && (p.precioUnitario ?? "").trim() === "" && precioServicio(p.tipo) <= 0))
        errs.push("Hay servicios sin precio. Ponle precio en Mi negocio o cámbialo en la partida.");
    }
    setErrores(errs);
    if (errs.length) window.scrollTo({ top: 0, behavior: "smooth" });
    return errs.length === 0;
  }

  function guardar() {
    if (!validar()) return;
    if (edicion) {
      if (edicion.doc === "factura") {
        if (!actualizarFactura(edicion.id, b)) return;
        avisar(`Factura ${edicion.numero} actualizada`);
        router.push(`/factura?id=${encodeURIComponent(edicion.id)}`);
      } else {
        actualizarCotizacion(edicion.id, b);
        avisar(`${edicion.numero} actualizada`);
        router.push(`/cotizacion?id=${encodeURIComponent(edicion.id)}`);
      }
      return;
    }
    const c = crearCotizacion(b);
    if (!c) return;
    borrar(CLAVES.borrador);
    avisar(`Cotización ${c.numero} guardada`);
    router.push(`/cotizacion?id=${encodeURIComponent(c.id)}&nueva=1`);
  }

  if (!listo || !negocio) return null;

  if (noEditable) {
    return (
      <main className="px-4 pt-10 text-center">
        <p className="text-lg text-slate-600">{noEditable}</p>
        <Link href="/historial" className="mt-4 inline-block font-semibold text-primario underline">
          Ir al historial
        </Link>
      </main>
    );
  }

  const moneda = edicion?.config.moneda ?? negocio.moneda;

  return (
    <main className="pb-60">
      <Encabezado
        titulo={edicion ? (edicion.doc === "factura" ? `Editar factura` : "Editar cotización") : "Nueva cotización"}
        subtitulo={edicion ? edicion.numero : negocio.nombre}
        accion={
          edicion ? (
            <Link href={edicion.doc === "factura" ? `/factura?id=${edicion.id}` : `/cotizacion?id=${edicion.id}`} className="flex min-h-12 shrink-0 items-center rounded-xl px-3 text-[15px] font-semibold text-slate-500 active:bg-slate-100">
              Cancelar
            </Link>
          ) : borradorTieneDatos(b) ? (
            <button type="button" onClick={() => setConfirmarLimpiar(true)} className="min-h-12 shrink-0 whitespace-nowrap rounded-xl px-3 text-[15px] font-semibold text-slate-500 active:bg-slate-100">
              Empezar de nuevo
            </button>
          ) : undefined
        }
      />

      {!edicion && <AvisoInstalar />}

      {!edicion && !borradorTieneDatos(b) && activos.length > 0 && (
        <div className="mx-4 mb-4 rounded-2xl border border-dashed border-slate-300 p-4">
          <p className="mb-3 text-[15px] text-slate-600">¿Primera vez? Practica con una cotización ya llena.</p>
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
        <Campo etiqueta="RNC o cédula del cliente (opcional)">
          {(id) => <Texto id={id} inputMode="numeric" valor={b.cliente.rnc ?? ""} onValor={(v) => setCliente({ rnc: v })} placeholder="Ej. 131-00000-0" maxLength={20} />}
        </Campo>
        <Campo etiqueta="Nota (opcional)" className="mb-0">
          {(id) => <AreaTexto id={id} filas={2} valor={b.cliente.nota} onValor={(v) => setCliente({ nota: v })} placeholder="Ej. Trabajo en segundo piso" />}
        </Campo>
      </Tarjeta>

      <Tarjeta titulo="Partidas">
        {tipos.length === 0 ? (
          <>
            <p className="mb-3 text-[15px] text-slate-600">
              <b>¿Qué trabajos haces?</b> Escoge tu oficio y te cargamos servicios de ejemplo. Los precios los ajustas en{" "}
              <Link href="/negocio#tipos" className="font-semibold text-primario underline">
                Mi negocio
              </Link>
              . También puedes escribir trabajos a mano.
            </p>
            <SelectorOficios compacto />
            <div className="mt-3">
              <BotonAgregar onClick={agregarPartida}>Escribir un trabajo a mano</BotonAgregar>
            </div>
          </>
        ) : (
          <>
            {b.partidas.length === 0 && <p className="mb-3 text-[15px] text-slate-500">Agrega cada trabajo: el techo de la sala, la pintura del cuarto, 3 puntos eléctricos…</p>}
            {b.partidas.map((p, i) => (
              <div key={p.id} ref={i === b.partidas.length - 1 ? ultimaPartida : undefined}>
                <PartidaEditor
                  partida={p}
                  indice={i}
                  tipos={activos}
                  moneda={moneda}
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
        <Campo etiqueta={`Transporte (${moneda})`}>{(id) => <NumeroTexto id={id} valor={b.extras.transporte} onValor={(v) => setExtras({ transporte: v })} placeholder="0" />}</Campo>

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
                { valor: "monto", texto: moneda },
                { valor: "pct", texto: "%" },
              ]}
            />
          </div>
          <NumeroTexto aria-label="Valor del descuento" valor={b.extras.descuentoValor} onValor={(v) => setExtras({ descuentoValor: v })} placeholder="0" />
        </div>
      </Tarjeta>

      <Tarjeta titulo="Opciones del PDF">
        <Interruptor
          activo={b.desglosado}
          onCambio={(v) => setB((x) => ({ ...x, desglosado: v }))}
          etiqueta="Mostrar materiales y mano de obra"
          ayuda={hayDesglose ? "Solo en los servicios que tienen el desglose prendido." : "Ningún servicio de esta cotización tiene desglose. Se prende en Mi negocio."}
        />
        {hayMateriales && (
          <Interruptor
            activo={!!b.incluirMateriales}
            onCambio={(v) => setB((x) => ({ ...x, incluirMateriales: v }))}
            etiqueta="Agregar lista de materiales al PDF"
            ayuda="Apagado, la lista es solo para ti (botón “Lista para la ferretería”)."
          />
        )}
      </Tarjeta>

      <ResumenBar
        t={totales}
        moneda={moneda}
        itbisActivo={config.itbisActivo}
        itbisPct={config.itbisPct}
        anticipoPct={config.anticipoPct}
        textoBoton={edicion ? "Guardar" : "Guardar"}
        onBoton={guardar}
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
