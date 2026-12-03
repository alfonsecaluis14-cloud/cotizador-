"use client";

import { useRef, useState } from "react";

const VIDEO = "/venta/obrix-como-funciona.mp4";
const PORTADA = "/venta/obrix-como-funciona-portada.webp";

/**
 * Video de la app por dentro (con voz). No arranca solo ni se descarga hasta que tocan play,
 * para que la página cargue rápido con datos móviles.
 */
export function VideoComoFunciona() {
  const video = useRef<HTMLVideoElement>(null);
  const [empezado, setEmpezado] = useState(false);

  function reproducir() {
    setEmpezado(true);
    video.current?.play().catch(() => {});
  }

  return (
    <div data-video-venta className="relative mx-auto w-full max-w-[340px] overflow-hidden rounded-[2rem] border border-white/15 bg-slate-900 shadow-2xl shadow-sky-500/10">
      <video
        ref={video}
        src={VIDEO}
        poster={PORTADA}
        controls={empezado}
        playsInline
        preload="none"
        width={720}
        height={1280}
        className="block aspect-[9/16] h-auto w-full bg-slate-900"
      >
        Tu navegador no puede mostrar el video.
      </video>
      {!empezado && (
        <button type="button" onClick={reproducir} aria-label="Ver el video de cómo funciona Obrix" className="group absolute inset-0 flex items-end justify-center pb-10">
          <span className="flex items-center gap-3 rounded-full bg-orange-600 py-3 pl-4 pr-6 text-lg font-extrabold text-white shadow-lg shadow-orange-900/40 transition group-hover:bg-orange-500 group-active:scale-95">
            <svg viewBox="0 0 24 24" className="h-7 w-7" fill="currentColor" aria-hidden>
              <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" />
            </svg>
            Ver video · 1:33
          </span>
        </button>
      )}
    </div>
  );
}
