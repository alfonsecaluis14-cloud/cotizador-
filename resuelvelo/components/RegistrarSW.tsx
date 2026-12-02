"use client";

import { useEffect } from "react";

/** Registra el service worker (app instalable y pantalla sin conexión). Solo en producción. */
export function RegistrarSW() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    const version = process.env.NEXT_PUBLIC_VERSION || "local";
    navigator.serviceWorker.register(`/sw.js?v=${version}`, { scope: "/" }).catch(() => {
      // Sin service worker la app funciona igual, solo que no abre sin internet.
    });
  }, []);
  return null;
}
