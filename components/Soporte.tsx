"use client";

import { useEffect, useState } from "react";
import { NOMBRE_APP, WHATSAPP_VENTAS } from "@/lib/config";
import { leerLicencia } from "@/lib/licenciaCliente";
import { linkWhatsApp } from "@/lib/whatsapp";
import { ICONOS, Icono } from "./ui";

/** Soporte por WhatsApp: solo aparece dentro de la app, o sea, para quien ya compró y activó su código. */
export function Soporte() {
  const [codigo, setCodigo] = useState("");
  useEffect(() => setCodigo(leerLicencia()?.codigo ?? ""), []);
  const mensaje = `Hola, necesito ayuda con ${NOMBRE_APP}.${codigo ? ` Mi código es ${codigo}.` : ""}`;
  return (
    <>
      <p className="mb-3 text-[15px] text-slate-600">¿Tienes una duda o algo no funciona? Escríbenos y te ayudamos.</p>
      <a
        href={linkWhatsApp(WHATSAPP_VENTAS, mensaje)}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 text-base font-bold text-white active:bg-[#1da851]"
      >
        <Icono d={ICONOS.whatsapp} />
        Soporte por WhatsApp
      </a>
    </>
  );
}
