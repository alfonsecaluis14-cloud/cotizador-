"use client";

import { useRouter } from "next/navigation";
import { useCallback } from "react";
import { generarPdf, mensajeWhatsApp, nombreArchivoPdf } from "@/lib/pdf";
import { CLAVES, escribir } from "@/lib/storage";
import type { Borrador, Cotizacion } from "@/lib/tipos";
import { descargarArchivo, enviarPorWhatsApp } from "@/lib/whatsapp";
import { useApp } from "./AppProvider";

/** Acciones que se usan en el historial y en el detalle de una cotización. */
export function useAcciones() {
  const { negocio, avisar } = useApp();
  const router = useRouter();

  const pdf = useCallback(
    (c: Cotizacion): Blob | null => {
      if (!negocio) return null;
      try {
        return generarPdf(c, negocio);
      } catch {
        avisar("No se pudo crear el PDF. Intenta de nuevo.", "error");
        return null;
      }
    },
    [negocio, avisar],
  );

  const enviar = useCallback(
    async (c: Cotizacion) => {
      const blob = pdf(c);
      if (!blob || !negocio) return;
      const r = await enviarPorWhatsApp({
        blob,
        nombreArchivo: nombreArchivoPdf(c),
        telefono: c.cliente.telefono,
        mensaje: mensajeWhatsApp(c, negocio),
      });
      if (r === "descargado") avisar("PDF descargado. Adjúntalo en el chat de WhatsApp.");
    },
    [pdf, negocio, avisar],
  );

  const descargar = useCallback(
    (c: Cotizacion) => {
      const blob = pdf(c);
      if (!blob) return;
      descargarArchivo(blob, nombreArchivoPdf(c));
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
