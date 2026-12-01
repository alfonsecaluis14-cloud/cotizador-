"use client";

import { useRouter } from "next/navigation";
import { useCallback } from "react";
import { generarPdf, mensajeWhatsApp, nombreArchivoPdf, type QueGenerar } from "@/lib/pdf";
import { CLAVES, escribir } from "@/lib/storage";
import { esFactura, type Borrador, type Documento } from "@/lib/tipos";
import { descargarArchivo, enviarPorWhatsApp } from "@/lib/whatsapp";
import { useApp } from "./AppProvider";

const DOCUMENTO: QueGenerar = { tipo: "documento" };

/** Enviar, descargar y duplicar cotizaciones, facturas y recibos. */
export function useAcciones() {
  const { negocio, avisar, marcarEnviado } = useApp();
  const router = useRouter();

  const pdf = useCallback(
    (d: Documento, q: QueGenerar): Blob | null => {
      if (!negocio) return null;
      try {
        return generarPdf(d, negocio, q);
      } catch {
        avisar("No se pudo crear el PDF. Intenta de nuevo.", "error");
        return null;
      }
    },
    [negocio, avisar],
  );

  /** Al mandar el documento: la cotización Borrador pasa a Enviada; la factura queda emitida. */
  const marcar = useCallback(
    (d: Documento, q: QueGenerar) => {
      if (q.tipo === "documento" && !d.anulada) marcarEnviado(esFactura(d) ? "factura" : "cotizacion", d.id);
    },
    [marcarEnviado],
  );

  const enviar = useCallback(
    async (d: Documento, q: QueGenerar = DOCUMENTO) => {
      const blob = pdf(d, q);
      if (!blob || !negocio) return;
      const r = await enviarPorWhatsApp({ blob, nombreArchivo: nombreArchivoPdf(d, q), telefono: d.cliente.telefono, mensaje: mensajeWhatsApp(d, negocio, q) });
      if (r !== "cancelado") marcar(d, q);
      if (r === "descargado") avisar("PDF descargado. Adjúntalo en el chat de WhatsApp.");
    },
    [pdf, negocio, avisar, marcar],
  );

  const descargar = useCallback(
    (d: Documento, q: QueGenerar = DOCUMENTO) => {
      const blob = pdf(d, q);
      if (!blob) return;
      descargarArchivo(blob, nombreArchivoPdf(d, q));
      marcar(d, q);
      avisar("PDF descargado");
    },
    [pdf, avisar, marcar],
  );

  /** Copia el documento a una cotización nueva (borrador del editor). */
  const duplicar = useCallback(
    (d: Documento) => {
      const b: Borrador = structuredClone({ cliente: d.cliente, partidas: d.partidas, extras: d.extras, desglosado: d.desglosado, incluirMateriales: d.incluirMateriales });
      escribir(CLAVES.borrador, b);
      avisar(`Copia de ${d.numero} lista para editar`);
      router.push("/");
    },
    [router, avisar],
  );

  return { enviar, descargar, duplicar };
}
