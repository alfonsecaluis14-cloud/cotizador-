"use client";

import { useRef, useState } from "react";
import { NUMERACION_POR_DEFECTO, useApp } from "@/components/AppProvider";
import { TarjetaInstalar } from "@/components/InstalarApp";
import { Respaldo } from "@/components/Respaldo";
import { Soporte } from "@/components/Soporte";
import { ServiciosEditor } from "@/components/ServiciosEditor";
import { NOMBRES_RENDIMIENTOS, RENDIMIENTOS_POR_DEFECTO, rendimientosDe } from "@/lib/materiales";
import type { RendimientosSheetrock } from "@/lib/tipos";
import { AreaTexto, Boton, Campo, Encabezado, Interruptor, Numero, Segmentado, Tarjeta, Texto } from "@/components/ui";
import { CONDICIONES_EJEMPLO, NEGOCIO_VACIO } from "@/lib/defaults";
import { comprimirImagen } from "@/lib/imagen";
import type { Negocio } from "@/lib/tipos";
import Link from "next/link";

export default function MiNegocio() {
  const { negocio, negocioListo, guardarNegocio, avisar, proximos } = useApp();
  const n: Negocio = { ...NEGOCIO_VACIO, ...(negocio ?? {}) };
  const set = (c: Partial<Negocio>) => guardarNegocio({ ...n, ...c });
  const num = { ...NUMERACION_POR_DEFECTO, ...(n.numeracion ?? {}) };
  const setNum = (c: Partial<typeof num>) => set({ numeracion: { ...num, ...c } });
  const rend = rendimientosDe(n.rendimientos);
  const inputLogo = useRef<HTMLInputElement>(null);
  const [cargandoLogo, setCargandoLogo] = useState(false);

  async function subirLogo(f: File | undefined) {
    if (!f) return;
    setCargandoLogo(true);
    try {
      const { dataUrl, ancho, alto } = await comprimirImagen(f, 400);
      set({ logo: dataUrl, logoAncho: ancho, logoAlto: alto });
      avisar("Logo guardado");
    } catch (e) {
      avisar(e instanceof Error ? e.message : "No se pudo cargar el logo", "error");
    } finally {
      setCargandoLogo(false);
      if (inputLogo.current) inputLogo.current.value = "";
    }
  }

  return (
    <main className="pb-24">
      <Encabezado titulo="Mi negocio" subtitulo="Esto sale en tus cotizaciones. Se guarda solo." />

      {!negocioListo && (
        <div className="mx-4 mb-4 rounded-2xl bg-primario-claro p-4 text-[15px] text-slate-800">
          <p className="font-bold">¡Bienvenido a Obrix! 👷</p>
          <p>Primero pon el nombre de tu negocio y tu WhatsApp. Después ajusta tus precios y listo para cotizar.</p>
        </div>
      )}

      <Tarjeta titulo="Tu negocio">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-20 w-28 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
            {n.logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={n.logo} alt="Tu logo" className="max-h-full max-w-full object-contain" />
            ) : (
              <span className="text-sm text-slate-400">Sin logo</span>
            )}
          </div>
          <div className="flex flex-1 flex-col gap-1">
            <Boton variante="secundario" onClick={() => inputLogo.current?.click()} disabled={cargandoLogo}>
              {cargandoLogo ? "Cargando…" : n.logo ? "Cambiar logo" : "Subir logo"}
            </Boton>
            {n.logo && (
              <button type="button" onClick={() => set({ logo: null, logoAncho: 0, logoAlto: 0 })} className="min-h-10 text-sm font-semibold text-red-600">
                Quitar logo
              </button>
            )}
          </div>
          <input ref={inputLogo} type="file" accept="image/*" className="hidden" onChange={(e) => subirLogo(e.target.files?.[0])} />
        </div>
        <Campo etiqueta="Nombre del negocio o tuyo *">{(id) => <Texto id={id} valor={n.nombre} onValor={(v) => set({ nombre: v })} placeholder="Ej. Remodelaciones Pérez" />}</Campo>
        <Campo etiqueta="Especialidad">{(id) => <Texto id={id} valor={n.especialidad} onValor={(v) => set({ especialidad: v })} placeholder="Ej. Sheetrock, pintura y remodelaciones" />}</Campo>
        <Campo etiqueta="RNC o cédula (opcional)" ayuda="Sale en tus cotizaciones, facturas y recibos.">
          {(id) => <Texto id={id} inputMode="numeric" valor={n.rnc ?? ""} onValor={(v) => set({ rnc: v })} placeholder="Ej. 001-0000000-0" maxLength={20} />}
        </Campo>
        <Campo etiqueta="Tu WhatsApp *">{(id) => <Texto id={id} type="tel" inputMode="tel" valor={n.whatsapp} onValor={(v) => set({ whatsapp: v })} placeholder="809-555-1234" />}</Campo>
        <Campo etiqueta="Zona donde trabajas">{(id) => <Texto id={id} valor={n.zona} onValor={(v) => set({ zona: v })} placeholder="Ej. Santo Domingo y Santiago" />}</Campo>
        <Campo etiqueta="Correo (opcional)" className="mb-0">
          {(id) => <Texto id={id} type="email" inputMode="email" valor={n.correo} onValor={(v) => set({ correo: v })} placeholder="tucorreo@gmail.com" />}
        </Campo>
      </Tarjeta>

      <Tarjeta titulo="Cobros">
        <div className="mb-3">
          <p className="mb-1 text-[15px] font-semibold text-slate-700">Moneda</p>
          <Segmentado
            etiqueta="Moneda"
            valor={n.moneda}
            onCambio={(moneda) => set({ moneda })}
            opciones={[
              { valor: "RD$", texto: "RD$ Pesos" },
              { valor: "US$", texto: "US$ Dólares" },
            ]}
          />
        </div>
        <Interruptor activo={n.itbisActivo} onCambio={(v) => set({ itbisActivo: v })} etiqueta="Cobrar ITBIS" ayuda={n.itbisActivo ? "Se suma al total de la cotización." : "Las cotizaciones salen sin ITBIS."} />
        {n.itbisActivo && <Campo etiqueta="ITBIS">{(id) => <Numero id={id} valor={n.itbisPct} onValor={(v) => set({ itbisPct: Math.min(v, 100) })} sufijo="%" />}</Campo>}
        <div className="flex gap-2">
          <Campo etiqueta="Anticipo" className="flex-1">
            {(id) => <Numero id={id} valor={n.anticipoPct} onValor={(v) => set({ anticipoPct: Math.min(v, 100) })} sufijo="%" />}
          </Campo>
          <Campo etiqueta="Validez" className="flex-1">
            {(id) => <Numero id={id} valor={n.validezDias} decimales={0} onValor={(v) => set({ validezDias: Math.round(v) })} sufijo="días" />}
          </Campo>
        </div>
        <Campo etiqueta="Condiciones" className="mb-0">
          {(id) => <AreaTexto id={id} filas={5} valor={n.condiciones} onValor={(v) => set({ condiciones: v })} />}
        </Campo>
        {n.condiciones !== CONDICIONES_EJEMPLO && (
          <button type="button" onClick={() => set({ condiciones: CONDICIONES_EJEMPLO })} className="mt-1 min-h-10 text-sm font-semibold text-primario">
            Usar el texto de ejemplo
          </button>
        )}
      </Tarjeta>

      <div id="tipos" className="scroll-mt-4">
        <Tarjeta titulo="Mis servicios y precios">
          <ServiciosEditor />
        </Tarjeta>
      </div>

      <Tarjeta titulo="Numeración">
        <p className="mb-3 text-[15px] text-slate-600">Si ya venías numerando a mano, pon aquí desde qué número seguir. Un número usado nunca se repite.</p>
        <div className="flex gap-2">
          <Campo etiqueta="Prefijo cotizaciones" className="flex-1">
            {(id) => <Texto id={id} valor={num.prefijoCot} onValor={(v) => setNum({ prefijoCot: v.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8) })} maxLength={8} />}
          </Campo>
          <Campo etiqueta="Empezar en" className="w-28">
            {(id) => <Numero id={id} valor={num.inicioCot} decimales={0} onValor={(v) => setNum({ inicioCot: Math.max(1, Math.round(v)) })} />}
          </Campo>
        </div>
        <div className="flex gap-2">
          <Campo etiqueta="Prefijo facturas" className="flex-1">
            {(id) => <Texto id={id} valor={num.prefijoFac} onValor={(v) => setNum({ prefijoFac: v.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8) })} maxLength={8} />}
          </Campo>
          <Campo etiqueta="Empezar en" className="w-28">
            {(id) => <Numero id={id} valor={num.inicioFac} decimales={0} onValor={(v) => setNum({ inicioFac: Math.max(1, Math.round(v)) })} />}
          </Campo>
        </div>
        <p className="rounded-xl bg-slate-50 p-3 text-[15px] text-slate-700">
          Próxima cotización: <b>{proximos.cot}</b>
          <br />
          Próxima factura: <b>{proximos.fac}</b>
        </p>
      </Tarjeta>

      <Tarjeta titulo="Calculadora de materiales">
        <p className="mb-3 text-[15px] text-slate-600">
          Para la <b>lista de la ferretería</b> de Sheetrock (no sale en el PDF del cliente). Ajusta los rendimientos a como trabajas tú.
        </p>
        {(Object.keys(NOMBRES_RENDIMIENTOS) as (keyof RendimientosSheetrock)[]).map((k) => (
          <Campo key={k} etiqueta={NOMBRES_RENDIMIENTOS[k]}>
            {(id) => <Numero id={id} valor={rend[k]} decimales={3} onValor={(v) => set({ rendimientos: { ...rend, [k]: v || RENDIMIENTOS_POR_DEFECTO[k] } })} />}
          </Campo>
        ))}
        <button type="button" onClick={() => set({ rendimientos: { ...RENDIMIENTOS_POR_DEFECTO } })} className="min-h-10 text-sm font-semibold text-primario">
          Volver a los valores normales
        </button>
      </Tarjeta>

      <Tarjeta titulo="Instalar en el celular">
        <TarjetaInstalar />
      </Tarjeta>

      <Tarjeta titulo="Respaldo">
        <Respaldo />
      </Tarjeta>

      <Tarjeta titulo="Soporte">
        <Soporte />
      </Tarjeta>

      {negocioListo && (
        <div className="mx-4 mb-4">
          <Link href="/" className="flex min-h-12 items-center justify-center rounded-xl bg-primario px-4 text-base font-bold text-white">
            Listo, hacer una cotización
          </Link>
        </div>
      )}
    </main>
  );
}
