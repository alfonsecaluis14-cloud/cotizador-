"use client";

import { useRouter } from "next/navigation";
import { useCallback } from "react";
import { generarPdf, mensajeWhatsApp, nombreArchivoPdf, type Documento } from "@/lib/pdf";
import { CLAVES, escribir } from "@/lib/storage";
import type { Borrador, Cotizacion } from "@/lib/tipos";
import { descargarArchivo, enviarPorWhatsApp } from "@/lib/whatsapp";
import { useApp } from "./AppProvider";

const COTIZACION: Documento = { tipo: "cotizacion" };

/** Acciones que se usan en el historial y en el detalle: cotización, factura o recibo. */
export function useAcciones() {
  const { negocio, avisar } = useApp();
  const router = useRouter();

  const pdf = useCallback(
    (c: Cotizacion, d: Documento): Blob | null => {
      if (!negocio) return null;
      try {
        return generarPdf(c, negocio, d);
      } catch {
        avisar("No se pudo crear el PDF. Intenta de nuevo.", "error");
        return null;
      }
    },
    [negocio, avisar],
  );

  const enviar = useCallback(
    async (c: Cotizacion, d: Documento = COTIZACION) => {
      const blob = pdf(c, d);
      if (!blob || !negocio) return;
      const r = await enviarPorWhatsApp({
        blob,
        nombreArchivo: nombreArchivoPdf(c, d),
        telefono: c.cliente.telefono,
        mensaje: mensajeWhatsApp(c, negocio, d),
      });
      if (r === "descargado") avisar("PDF descargado. Adjúntalo en el chat de WhatsApp.");
    },
    [pdf, negocio, avisar],
  );

  const descargar = useCallback(
    (c: Cotizacion, d: Documento = COTIZACION) => {
      const blob = pdf(c, d);
      if (!blob) return;
      descargarArchivo(blob, nombreArchivoPdf(c, d));
      avisar("PDF descargado");
    },
    [pdf, avisar],
  );

  const duplicar = useCallback(
    (c: Cotizacion) => {
      const b: Borrador = structuredClone({
        cliente: c.cliente,
        partidas: c.partidas,
        extras: c.extras,
        desglosado: c.desglosado,
      });
      escribir(CLAVES.borrador, b);
      avisar(`Copia de ${c.numero} lista para editar`);
      router.push("/");
    },
    [router, avisar],
  );

  return { enviar, descargar, duplicar };
}
