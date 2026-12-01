"use client";

import { useEffect, useState } from "react";
import { escribir, leer } from "@/lib/storage";
import { Boton } from "./ui";

interface EventoInstalar extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

type Plataforma = "android" | "ios" | "instalada" | "otra";
const CLAVE_OCULTO = "cp_instalar_oculto";

function esIOS(): boolean {
  const ua = navigator.userAgent;
  return /iphone|ipad|ipod/i.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
}

function estaInstalada(): boolean {
  return window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

function usePlataforma() {
  const [plataforma, setPlataforma] = useState<Plataforma>("otra");
  const [evento, setEvento] = useState<EventoInstalar | null>(null);

  useEffect(() => {
    if (estaInstalada()) {
      setPlataforma("instalada");
      return;
    }
    if (esIOS()) setPlataforma("ios");
    const antes = (e: Event) => {
      e.preventDefault(); // nosotros mostramos el botón
      setEvento(e as EventoInstalar);
      setPlataforma("android");
    };
    const instalada = () => {
      setPlataforma("instalada");
      setEvento(null);
    };
    window.addEventListener("beforeinstallprompt", antes);
    window.addEventListener("appinstalled", instalada);
    return () => {
      window.removeEventListener("beforeinstallprompt", antes);
      window.removeEventListener("appinstalled", instalada);
    };
  }, []);

  async function instalar() {
    if (!evento) return;
    await evento.prompt();
    const r = await evento.userChoice;
    if (r.outcome === "accepted") setPlataforma("instalada");
    setEvento(null);
  }

  return { plataforma, instalar };
}

function GuiaIOS() {
  return (
    <ol className="mt-2 space-y-1.5 text-[15px] text-slate-700">
      <li>
        1. Abajo en Safari, toca <b>Compartir</b>{" "}
        <svg viewBox="0 0 24 24" className="inline h-5 w-5 -translate-y-0.5 text-blue-600" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-label="ícono de compartir">
          <path d="M12 3v12M8 7l4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
        </svg>
      </li>
      <li>
        2. Baja y elige <b>“Agregar a pantalla de inicio”</b>.
      </li>
      <li>
        3. Toca <b>“Agregar”</b>. Listo: queda con su ícono como cualquier app.
      </li>
    </ol>
  );
}

/** Tarjeta para Mi negocio: siempre visible hasta que la instalen. */
export function TarjetaInstalar() {
  const { plataforma, instalar } = usePlataforma();
  if (plataforma === "instalada") return <p className="text-[15px] text-green-700">✓ Ya tienes el Cotizador instalado en este celular.</p>;
  return (
    <>
      <p className="text-[15px] text-slate-600">Ponlo en tu pantalla de inicio: abre más rápido, en pantalla completa, y funciona sin internet en la obra.</p>
      {plataforma === "android" && (
        <Boton className="mt-3 w-full" onClick={instalar}>
          Instalar en mi celular
        </Boton>
      )}
      {plataforma === "ios" && <GuiaIOS />}
      {plataforma === "otra" && (
        <p className="mt-2 text-[15px] text-slate-600">
          En Android: menú <b>⋮</b> de Chrome → <b>“Instalar app”</b> o <b>“Agregar a pantalla principal”</b>.
        </p>
      )}
    </>
  );
}

/** Aviso que se puede cerrar, para la pantalla de Nueva cotización. */
export function AvisoInstalar() {
  const { plataforma, instalar } = usePlataforma();
  const [oculto, setOculto] = useState(true);
  const [verGuia, setVerGuia] = useState(false);
  useEffect(() => setOculto(Boolean(leer<boolean>(CLAVE_OCULTO, false))), []);

  if (oculto || (plataforma !== "android" && plataforma !== "ios")) return null;
  const cerrar = () => {
    setOculto(true);
    escribir(CLAVE_OCULTO, true);
  };
  return (
    <div className="mx-4 mb-4 rounded-2xl border border-orange-200 bg-primario-claro p-4">
      <div className="flex items-start gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icons/icon-192.png" alt="" className="h-11 w-11 shrink-0 rounded-xl" />
        <div className="min-w-0 flex-1">
          <p className="font-bold text-slate-900">Instala el Cotizador en tu celular</p>
          <p className="text-sm text-slate-600">Abre con un toque y funciona sin internet.</p>
        </div>
        <button type="button" onClick={cerrar} aria-label="Cerrar" className="-mr-1 -mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-xl text-slate-400 active:bg-orange-100">
          ×
        </button>
      </div>
      {plataforma === "android" ? (
        <Boton className="mt-3 w-full" onClick={instalar}>
          Instalar en mi celular
        </Boton>
      ) : verGuia ? (
        <GuiaIOS />
      ) : (
        <Boton variante="secundario" className="mt-3 w-full" onClick={() => setVerGuia(true)}>
          Ver cómo instalarlo
        </Boton>
      )}
    </div>
  );
}
