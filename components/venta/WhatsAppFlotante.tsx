"use client";

import { useEffect, useState } from "react";

/** Botón flotante de WhatsApp para dudas. Se esconde mientras el video está en pantalla para no tapar sus controles. */
export function WhatsAppFlotante({ href, children, etiqueta = "Escríbenos por WhatsApp" }: { href: string; children: React.ReactNode; etiqueta?: string }) {
  const [oculto, setOculto] = useState(false);

  useEffect(() => {
    const video = document.querySelector("[data-video-venta]");
    if (!video || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(([e]) => setOculto(e.isIntersecting), { threshold: 0.1 });
    obs.observe(video);
    return () => obs.disconnect();
  }, []);

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={etiqueta}
      aria-hidden={oculto || undefined}
      tabIndex={oculto ? -1 : undefined}
      data-evento="Contact"
      className={`fixed bottom-5 right-5 z-40 flex h-16 w-16 items-center justify-center rounded-full bg-[#25D366] text-white shadow-xl shadow-black/40 transition duration-300 active:scale-95 ${
        oculto ? "pointer-events-none translate-y-24 opacity-0" : ""
      }`}
    >
      {children}
    </a>
  );
}
