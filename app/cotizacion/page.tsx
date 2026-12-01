"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { useApp } from "@/components/AppProvider";
import { CabeceraDocumento, DetalleDocumento } from "@/components/DetalleDocumento";
import { EstadoSelector, EtiquetaEstado } from "@/components/EstadoSelector";
import { ListaFerreteria } from "@/components/ListaFerreteria";
import { useAcciones } from "@/components/useAcciones";
import { Boton, Dialogo, ICONOS, Icono, Tarjeta } from "@/components/ui";
import { calcularTotales, estadoCotizacion, estadoFactura, formatoDinero, formatoFecha, sumarDias } from "@/lib/calculos";

function Detalle() {
  const params = useSearchParams();
  const id = params.get("id");
  const nueva = params.get("nueva") === "1";
  const router = useRouter();
  const { cotizaciones, facturas, actualizarCotizacion, anularCotizacion, facturar, avisar } = useApp();
  const { enviar, descargar, duplicar } = useAcciones();
  const [confirmarAnular, setConfirmarAnular] = useState(false);
  const c = cotizaciones.find((x) => x.id === id);

  if (!c) {
    return (
      <main className="px-4 pt-10 text-center">
        <p className="text-lg text-slate-600">No encontramos esa cotización.</p>
        <Link href="/historial" className="mt-4 inline-block font-semibold text-primario underline">
          Ir al historial
        </Link>
      </main>
    );
  }

  const d = (n: number) => formatoDinero(n, c.config.moneda);
  const t = calcularTotales(c.partidas, c.extras, c.config);
  const estado = estadoCotizacion(c);
  const factura = c.facturaId ? facturas.find((f) => f.id === c.facturaId) : undefined;
  const facturaActiva = factura && !factura.anulada ? factura : undefined;
  const editable = !c.anulada && !facturaActiva;

  return (
    <main className="pb-24">
      <CabeceraDocumento numero={c.numero} subtitulo={`${formatoFecha(c.fecha)} · vence ${formatoFecha(sumarDias(c.fecha, c.config.validezDias))}`}>
        <EtiquetaEstado estado={estado} />
      </CabeceraDocumento>

      {c.anulada && (
        <div className="mx-4 mb-4 rounded-2xl bg-slate-800 p-4 text-[15px] text-white">
          <p className="font-bold">Cotización anulada el {formatoFecha(c.anulada)}</p>
          <p className="text-slate-300">Queda en tu historial y su número no se vuelve a usar.</p>
        </div>
      )}
      {nueva && !c.anulada && (
        <div className="mx-4 mb-4 rounded-2xl bg-green-50 p-4 text-[15px] text-green-800">
          <p className="font-bold">¡Cotización guardada!</p>
          <p>Mándala por WhatsApp. Al enviarla pasa de Borrador a Enviada.</p>
        </div>
      )}

      <Tarjeta className="!bg-primario-claro !border-orange-200">
        <p className="text-sm font-bold uppercase tracking-wide text-slate-500">Total</p>
        <p className="text-3xl font-extrabold text-slate-900">{d(t.total)}</p>
        {t.anticipo > 0 && <p className="text-[15px] text-slate-600">Anticipo {d(t.anticipo)}</p>}
        <div className="mt-4 flex flex-col gap-2">
          <Boton variante={facturaActiva || c.anulada ? "secundario" : "whatsapp"} onClick={() => enviar(c)}>
            <Icono d={ICONOS.whatsapp} />
            {c.anulada ? "Enviar (anulada)" : "Enviar por WhatsApp"}
          </Boton>
          <Boton variante="secundario" onClick={() => descargar(c)}>
            <Icono d={ICONOS.descargar} />
            Descargar PDF
          </Boton>
        </div>
      </Tarjeta>

      {!c.anulada && (
        <Tarjeta titulo="Estado">
          <EstadoSelector
            valor={c.estado}
            onCambio={(e) => {
              actualizarCotizacion(c.id, { estado: e });
              avisar(`Marcada como ${e.toLowerCase()}`);
            }}
          />
          {estado === "Vencida" && <p className="mt-2 text-sm text-amber-700">Pasó su fecha de validez. Si el cliente la acepta igual, márcala como Aprobada.</p>}
        </Tarjeta>
      )}

      {!c.anulada && (
        <Tarjeta titulo="Factura">
          {facturaActiva ? (
            <Link href={`/factura?id=${encodeURIComponent(facturaActiva.id)}`} className="flex min-h-12 items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 active:bg-slate-50">
              <span>
                <span className="block font-bold">Factura {facturaActiva.numero}</span>
                <span className="text-sm text-slate-500">Toca para verla, cobrar y mandar recibos</span>
              </span>
              <EtiquetaEstado estado={estadoFactura(facturaActiva)} />
            </Link>
          ) : c.estado === "Aprobada" ? (
            <>
              <p className="mb-3 text-[15px] text-slate-600">El cliente aprobó. Conviértela en factura con las mismas partidas; la puedes ajustar antes de emitirla.</p>
              <Boton
                className="w-full"
                onClick={() => {
                  const f = facturar(c.id);
                  if (f) {
                    avisar(`Factura ${f.numero} creada`);
                    router.push(`/factura?id=${encodeURIComponent(f.id)}&nueva=1`);
                  }
                }}
              >
                Convertir en factura
              </Boton>
              {factura?.anulada && <p className="mt-2 text-sm text-slate-500">La factura {factura.numero} fue anulada; se creará una nueva con otro número.</p>}
            </>
          ) : (
            <p className="text-[15px] text-slate-600">Cuando el cliente la apruebe, márcala como <b>Aprobada</b> arriba y aquí te sale el botón para convertirla en factura.</p>
          )}
        </Tarjeta>
      )}

      <div className="mx-4 mb-4">
        <ListaFerreteria doc={c} />
      </div>

      <DetalleDocumento d={c} />

      <div className="mx-4 grid grid-cols-2 gap-2">
        {editable && (
          <Link href={`/?editar=${encodeURIComponent(c.id)}&doc=cotizacion`} className="col-span-2 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 font-bold text-slate-800">
            <Icono d={ICONOS.lapiz} />
            Editar cotización
          </Link>
        )}
        <Boton variante="secundario" onClick={() => duplicar(c)}>
          <Icono d={ICONOS.copiar} />
          Duplicar
        </Boton>
        {!c.anulada && (
          <Boton variante="secundario" className="!text-red-600" onClick={() => setConfirmarAnular(true)}>
            <Icono d={ICONOS.basura} />
            Anular
          </Boton>
        )}
      </div>

      <Dialogo
        abierto={confirmarAnular}
        titulo={`¿Anular ${c.numero}?`}
        mensaje={
          <>
            La cotización de {c.cliente.nombre} queda en tu historial marcada como <b>anulada</b>, y su número no se vuelve a usar.
            {facturaActiva ? ` Su factura ${facturaActiva.numero} no se anula: anúlala aparte si hace falta.` : ""}
          </>
        }
        textoConfirmar="Sí, anular"
        peligro
        onCancelar={() => setConfirmarAnular(false)}
        onConfirmar={() => {
          anularCotizacion(c.id);
          setConfirmarAnular(false);
          avisar(`${c.numero} anulada`);
        }}
      />
    </main>
  );
}

export default function Pagina() {
  return (
    <Suspense>
      <Detalle />
    </Suspense>
  );
}
