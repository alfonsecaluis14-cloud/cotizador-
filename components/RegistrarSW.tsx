"use client";

import { useEffect } from "react";

/** Registra el service worker (solo en producción) para que la app abra sin internet. */
export function RegistrarSW() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    const registrar = () => navigator.serviceWorker.register(`/sw.js?v=${process.env.NEXT_PUBLIC_VERSION}`, { scope: "/" }).catch(() => {});
    if (document.readyState === "complete") registrar();
    else window.addEventListener("load", registrar, { once: true });
  }, []);
  return null;
}
