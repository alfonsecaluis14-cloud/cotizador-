"use client";

import type { Estado } from "@/lib/tipos";
import { Segmentado } from "./ui";

export const COLOR_ESTADO: Record<Estado, string> = {
  Enviada: "bg-blue-100 text-blue-800",
  Aprobada: "bg-green-100 text-green-800",
  Rechazada: "bg-red-100 text-red-800",
};

export function EstadoSelector({ valor, onCambio }: { valor: Estado; onCambio: (e: Estado) => void }) {
  return (
    <Segmentado
      etiqueta="Estado de la cotización"
      valor={valor}
      onCambio={onCambio}
      opciones={[
        { valor: "Enviada", texto: "Enviada", clase: "bg-blue-600 text-white shadow-sm" },
        { valor: "Aprobada", texto: "Aprobada", clase: "bg-green-600 text-white shadow-sm" },
        { valor: "Rechazada", texto: "Rechazada", clase: "bg-red-600 text-white shadow-sm" },
      ]}
    />
  );
}
