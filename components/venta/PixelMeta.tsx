"use client";

import Script from "next/script";
import { useEffect } from "react";
import { PIXEL_META_ID } from "@/lib/config";

/**
 * Píxel de Meta (Facebook/Instagram), solo en la página de venta.
 * El número está en lib/config.ts (PIXEL_META_ID); NEXT_PUBLIC_META_PIXEL_ID en Vercel lo reemplaza.
 *
 * Eventos:
 * - PageView y ViewContent al abrir la página.
 * - Lead al tocar un botón de compra (elementos con data-evento="Lead").
 * - Contact al tocar "tengo una pregunta" (data-evento="Contact").
 * La compra se cierra por WhatsApp, así que Meta no puede ver el pago: Lead es la conversión a optimizar.
 */
const ID = PIXEL_META_ID;
const ID_VALIDO = /^\d{6,20}$/.test(ID);

type Fbq = (accion: string, evento: string, datos?: Record<string, unknown>) => void;

function fbq(...args: Parameters<Fbq>) {
  const f = (window as unknown as { fbq?: Fbq }).fbq;
  if (typeof f === "function") f(...args);
}

export function PixelMeta({ valor, moneda }: { valor: number; moneda: string }) {
  useEffect(() => {
    if (!ID_VALIDO) return;
    const alTocar = (e: MouseEvent) => {
      const el = (e.target as Element | null)?.closest?.("[data-evento]");
      const evento = el?.getAttribute("data-evento");
      if (evento === "Lead") fbq("track", "Lead", { value: valor, currency: moneda, content_name: "Obrix" });
      else if (evento === "Contact") fbq("track", "Contact");
    };
    document.addEventListener("click", alTocar, { capture: true });
    return () => document.removeEventListener("click", alTocar, { capture: true });
  }, [valor, moneda]);

  if (!ID_VALIDO) return null;
  return (
    <>
      <Script id="pixel-meta" strategy="afterInteractive">
        {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
fbq('init','${ID}');fbq('track','PageView');fbq('track','ViewContent',{value:${valor},currency:'${moneda}',content_name:'Obrix'});`}
      </Script>
      <noscript>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img height="1" width="1" style={{ display: "none" }} alt="" src={`https://www.facebook.com/tr?id=${ID}&ev=PageView&noscript=1`} />
      </noscript>
    </>
  );
}
