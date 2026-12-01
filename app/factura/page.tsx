"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { useApp } from "@/components/AppProvider";
import { CabeceraDocumento, DetalleDocumento } from "@/components/DetalleDocumento";
import { EtiquetaEstado } from "@/components/EstadoSelector";
import { ListaFerreteria } from "@/components/ListaFerreteria";
import { PagosPanel } from "@/components/PagosPanel";
import { useAcciones } from "@/components/useAcciones";
import { Boton, Campo, Dialogo, ICONOS, Icono, Tarjeta, Texto } from "@/components/ui";
import { calcularCobro, estadoFactura, formatoDinero, formatoFecha, totalCotizacion } from "@/lib/calculos";

function Detalle() {
  const params = useSearchParams();
  const id = params.get("id");
  const nueva = params.get("nueva") === "1";
  const { facturas, actualizarFactura, emitirFactura, anularFactura, avisar } = useApp();
  const { enviar, descargar, duplicar } = useAcciones();
  const [confirmarAnular, setConfirmarAnular] = useState(false);
  const [confirmarEmitir, setConfirmarEmitir] = useState(false);
  const f = facturas.find((x) => x.id === id);

  if (!f) {
    return (
      <main className="px-4 pt-10 text-center">
        <p className="text-lg text-slate-600">No encontramos esa factura.</p>
        <Link href="/historial" className="mt-4 inline-block font-semibold text-primario underline">
          Ir al historial
        </Link>
      </main>
    );
  }

  const d = (n: number) => formatoDinero(n, f.config.moneda);
  const estado = estadoFactura(f);
  const cobro = calcularCobro(totalCotizacion(f), f.pagos);
  const borrador = !f.emitida && !f.anulada;

  return (
    <main className="pb-24">
      <CabeceraDocumento numero={f.numero} subtitulo={`${formatoFecha(f.fecha)}${f.cotizacionNumero ? ` · basada en ${f.cotizacionNumero}` : ""}`}>
        <EtiquetaEstado estado={estado} />
      </CabeceraDocumento>

      {f.anulada && (
        <div className="mx-4 mb-4 rounded-2xl bg-slate-800 p-4 text-[15px] text-white">
          <p className="font-bold">Factura anulada el {formatoFecha(f.anulada)}</p>
          <p className="text-slate-300">Queda en tu historial y su número no se vuelve a usar.</p>
        </div>
      )}
      {borrador && (
        <div className="mx-4 mb-4 rounded-2xl bg-amber-50 p-4 text-[15px] text-amber-900">
          <p className="font-bold">{nueva ? `Factura ${f.numero} creada (sin emitir)` : "Factura sin emitir"}</p>
          <p>Revísala: si el trabajo cambió, edítala. Cuando la mandes, registres un pago o toques “Emitir”, queda emitida y ya no se puede editar.</p>
        </div>
      )}

      <Tarjeta className="!bg-primario-claro !border-orange-200">
        <p className="text-sm font-bold uppercase tracking-wide text-slate-500">Total de la factura</p>
        <p className="text-3xl font-extrabold text-slate-900">{d(cobro.total)}</p>
        <p className="text-[15px] text-slate-600">{cobro.pagada ? "Pagada completa" : `Balance pendiente ${d(cobro.pendiente)}`}</p>
        <div className="mt-4 flex flex-col gap-2">
          <Boton variante={f.anulada ? "secundario" : "whatsapp"} onClick={() => enviar(f)}>
            <Icono d={ICONOS.whatsapp} />
            {f.anulada ? "Enviar (anulada)" : "Enviar factura por WhatsApp"}
          </Boton>
          <Boton variante="secundario" onClick={() => descargar(f)}>
            <Icono d={ICONOS.descargar} />
            Descargar PDF
          </Boton>
        </div>
      </Tarjeta>

      {borrador && (
        <div className="mx-4 mb-4 grid grid-cols-2 gap-2">
          <Link href={`/?editar=${encodeURIComponent(f.id)}&doc=factura`} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3 font-bold text-slate-800">
            <Icono d={ICONOS.lapiz} />
            Editar
          </Link>
          <Boton onClick={() => setConfirmarEmitir(true)}>Emitir</Boton>
        </div>
      )}

      <Tarjeta titulo="Datos fiscales">
        {borrador ? (
          <Campo etiqueta="NCF (si tienes comprobantes autorizados)" ayuda="Verifica con tu contador si debes usar factura electrónica (e-CF). Si lo dejas vacío, el PDF dice “Documento sin valor fiscal”.">
            {(id) => (
              <Texto
                id={id}
                valor={f.ncf ?? ""}
                onValor={(v) => actualizarFactura(f.id, { ncf: v.toUpperCase().replace(/\s/g, "").slice(0, 19) })}
                placeholder="Ej. B0100000001"
                autoCapitalize="characters"
              />
            )}
          </Campo>
        ) : (
          <p className="text-[15px] text-slate-700">{f.ncf ? <>NCF: <b>{f.ncf}</b></> : "Sin NCF: el PDF dice “Documento sin valor fiscal”."}</p>
        )}
      </Tarjeta>

      <PagosPanel f={f} />

      <div className="mx-4 mb-4">
        <ListaFerreteria doc={f} />
      </div>

      <DetalleDocumento d={f} />

      <div className="mx-4 grid grid-cols-2 gap-2">
        {f.cotizacionId && (
          <Link href={`/cotizacion?id=${encodeURIComponent(f.cotizacionId)}`} className="col-span-2 inline-flex min-h-12 items-center justify-center rounded-xl border border-slate-300 bg-white px-4 font-bold text-slate-800">
            Ver cotización {f.cotizacionNumero}
          </Link>
        )}
        <Boton variante="secundario" onClick={() => duplicar(f)}>
          <Icono d={ICONOS.copiar} />
          Duplicar
        </Boton>
        {!f.anulada && (
          <Boton variante="secundario" className="!text-red-600" onClick={() => setConfirmarAnular(true)}>
            <Icono d={ICONOS.basura} />
            Anular
          </Boton>
        )}
      </div>

      <Dialogo
        abierto={confirmarEmitir}
        titulo={`¿Emitir ${f.numero}?`}
        mensaje="Después de emitida ya no se puede editar. Si algo cambia más adelante, se anula y se hace otra."
        textoConfirmar="Sí, emitir"
        onCancelar={() => setConfirmarEmitir(false)}
        onConfirmar={() => {
          emitirFactura(f.id);
          setConfirmarEmitir(false);
          avisar(`Factura ${f.numero} emitida`);
        }}
      />
      <Dialogo
        abierto={confirmarAnular}
        titulo={`¿Anular la factura ${f.numero}?`}
        mensaje={
          <>
            Queda en tu historial marcada como <b>anulada</b> y su número no se vuelve a usar.
            {f.pagos.length ? ` Tiene ${f.pagos.length} pago(s) registrados: avísale al cliente.` : ""} Si la cotización sigue aprobada, puedes hacer una factura nueva.
          </>
        }
        textoConfirmar="Sí, anular"
        peligro
        onCancelar={() => setConfirmarAnular(false)}
        onConfirmar={() => {
          anularFactura(f.id);
          setConfirmarAnular(false);
          avisar(`Factura ${f.numero} anulada`);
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
