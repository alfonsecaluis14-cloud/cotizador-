import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { VideoComoFunciona } from "@/components/venta/VideoComoFunciona";
import { PixelMeta } from "@/components/venta/PixelMeta";
import { ProgresoScroll } from "@/components/venta/ProgresoScroll";
import { INCLUYE_TEXTO, LINK_HOTMART, NOMBRE_APP, PAGO_UNICO_TEXTO, PRECIO_CON_PESOS, PRECIO_RD_TEXTO, PRECIO_TEXTO, PRECIO_USD } from "@/lib/config";
import { OFICIOS } from "@/lib/oficios";

/* ------------------------------------------------------------------ */
/*  El PRECIO se cambia en lib/config.ts (un solo lugar para toda la app) */
/* ------------------------------------------------------------------ */
const PRECIO = PRECIO_TEXTO;
const PRECIO_RD = PRECIO_RD_TEXTO;
const PRECIO_DOBLE = PRECIO_CON_PESOS;

/**
 * Tu video de 30 segundos. null = la sección no aparece.
 * YouTube:  { tipo: "youtube", url: "https://youtu.be/XXXXXXXXXXX" }
 * Archivo:  { tipo: "mp4", url: "/venta/video.mp4" }  (pon el archivo en public/venta/)
 */
const VIDEO: { tipo: "youtube" | "mp4"; url: string } | null = null;

/** Formas de pago que aceptas. Vacío = no se muestran. Ej.: ["Transferencia", "PayPal"] */
const FORMAS_PAGO: string[] = ["Tarjeta de crédito o débito"];

/** Días de garantía de Hotmart (Fijación de precios → Plazo para solicitar el reembolso). */
const GARANTIA_DIAS = 7;

/** Aviso de arriba (ej. una oferta o algo que viene). null = no se muestra. */
const AVISO: { etiqueta: string; texto: string } | null = null;

/**
 * Testimonios REALES de instaladores. Déjalo vacío hasta tenerlos:
 * la sección no aparece si no hay ninguno.
 * Ejemplo: { nombre: "Pedro M.", zona: "Santiago", texto: "..." }
 */
const TESTIMONIOS: { nombre: string; zona: string; texto: string }[] = [];

export const metadata: Metadata = {
  title: "Obrix · Cotiza, factura y cobra",
  description:
    "Para contratistas: Sheetrock, pintura, cerámica, PVC, electricidad, plomería y más. Cotizaciones y facturas con tu logo en PDF por WhatsApp. Pago único, acceso de por vida.",
  openGraph: {
    title: "Obrix · Cotiza, factura y cobra",
    description: `Cotizaciones y facturas con tu logo, directo a WhatsApp. Para todos los oficios. Pago único de ${PRECIO_DOBLE}.`,
    type: "website",
  },
};

const DEGRADADO = "bg-orange-500";
const TEXTO_DEGRADADO = "text-orange-500 underline decoration-sky-400 decoration-[6px] underline-offset-[10px]";

/* ---------- íconos (trazo, como los de la referencia) ---------- */
function Ico({ d, className = "h-6 w-6" }: { d: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}
const I = {
  infinito: "M8 8a4 4 0 1 0 0 8c2 0 3-1.5 4-4s2-4 4-4a4 4 0 1 1 0 8c-2 0-3-1.5-4-4S10 8 8 8z",
  celular: "M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM11 18h2",
  pdf: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M9 13h6M9 17h4",
  chat: "M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z",
  regla: "M3 17 17 3l4 4L7 21zM7 13l2 2M10 10l2 2M13 7l2 2",
  capas: "M12 2 2 7l10 5 10-5zM2 17l10 5 10-5M2 12l10 5 10-5",
  dinero: "M12 2v20M17 6H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6",
  historial: "M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 3",
  escudo: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z",
  candado: "M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4",
  check: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10zM9 12l2 2 4-4",
  marca: "M4 4h16v16H4zM4 9h16M9 20V9",
};

function BotonComprar({ texto = `Comprar ${NOMBRE_APP} · ${PRECIO}`, className = "", chico = false }: { texto?: string; className?: string; chico?: boolean }) {
  return (
    <a
      href={LINK_HOTMART}
      data-evento="Comprar"
      className={`inline-flex items-center justify-center rounded-xl ${DEGRADADO} font-extrabold text-white shadow-lg shadow-orange-600/30 transition hover:bg-orange-400 active:scale-[0.98] ${
        chico ? "min-h-11 whitespace-nowrap px-5 text-[15px]" : "min-h-16 px-5 text-lg sm:px-8 sm:text-xl"
      } ${className}`}
    >
      {texto}
    </a>
  );
}

/** Línea corta bajo los botones de compra: quita el miedo a pagar. */
function Confianza({ className = "" }: { className?: string }) {
  return (
    <p className={`flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[14px] text-white/60 ${className}`}>
      <span className="inline-flex items-center gap-1.5">
        <Ico d={I.candado} className="h-4 w-4 text-green-400" />
        Pago seguro con tarjeta
      </span>
      <span className="inline-flex items-center gap-1.5">
        <Ico d={I.escudo} className="h-4 w-4 text-green-400" />
        Garantía de {GARANTIA_DIAS} días
      </span>
    </p>
  );
}

/** PDF real generado por la app (public/venta/pdf-ejemplo-obrix.webp). */
function PdfDemo() {
  return (
    <div className="mx-auto w-full max-w-md -rotate-1 overflow-hidden rounded-xl bg-white shadow-2xl shadow-black/60 ring-1 ring-white/10">
      <Image src="/venta/pdf-ejemplo-obrix.webp" alt="Ejemplo de cotización en PDF con logo, partidas, total y anticipo" width={900} height={727} className="h-auto w-full" />
    </div>
  );
}

function idYoutube(url: string): string | null {
  const m = url.match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/);
  return m ? m[1] : null;
}

const CAPTURAS = [
  { src: "/venta/app-partidas-obrix.webp", t: "Cotiza con adicionales", d: "Escoges el servicio, pones la medida y marcas los adicionales: pintura, luces LED, cornisa…" },
  { src: "/venta/app-factura-obrix.webp", t: "De cotización a factura", d: "Te aprobaron: la conviertes en factura y anotas cada pago con su recibo." },
  { src: "/venta/app-historial-obrix.webp", t: "Tu historial", d: "Qué enviaste, qué te aprobaron, qué cobraste y qué te deben." },
];

const ANTES_AHORA: [string, string][] = [
  ["Sacas la cuenta a mano o en la calculadora", "Escoges el servicio, pones la medida y sale el total"],
  ["Mandas el precio en una nota de voz o un mensaje", "Mandas un PDF con tu logo y tus condiciones"],
  ["Vuelves otro día a llevar el precio", "El cliente lo recibe antes de que te vayas"],
  ["Haces la factura a mano o no la haces", "Conviertes la cotización en factura con un toque"],
  ["No te acuerdas quién te debe ni cuánto", "Cada pago con su recibo y lo pendiente a la vista"],
];

const FUNCIONES = [
  { i: I.regla, t: "Cobra como cobras tú", d: "Por m² (largo × ancho), metro lineal, unidad, día o precio global. Y si algo no está en tu lista, lo escribes a mano en la cotización." },
  { i: I.dinero, t: "Tu catálogo de servicios", d: "Precio todo incluido (o separado en materiales y mano de obra si quieres), descripción para el PDF y adicionales con su propio precio. Trae ejemplos de varios oficios." },
  { i: I.pdf, t: "Facturas y recibos", d: "La cotización aprobada se convierte en factura con su número. Anotas anticipo y abonos (efectivo o transferencia) y mandas el recibo de cada pago por WhatsApp." },
  { i: I.marca, t: "Tu logo y tu marca", d: "El PDF sale con tu logo, tu nombre, tu WhatsApp, número de cotización, fecha de vencimiento y tus condiciones." },
  { i: I.capas, t: "ITBIS, anticipo y descuentos", d: "RD$ o US$. ITBIS si lo cobras, anticipo para empezar, transporte, otros cargos y descuento en monto o %." },
  { i: I.historial, t: "Historial y cobros", d: "Busca por cliente, marca cuál se aprobó, duplica una para otro cliente y mira lo cobrado del mes y lo que te deben." },
  { i: I.escudo, t: "Tus datos en tu celular", d: "Tus clientes y tus precios se guardan en tu teléfono, no en una nube ajena. Sacas un respaldo cuando quieras." },
];

const PASOS_COMPRA = [
  { t: "Toca “Comprar”", d: "Te lleva a la página de pago segura de Hotmart." },
  { t: "Paga con tarjeta", d: `${PRECIO_DOBLE} una sola vez, con tarjeta de crédito o débito.` },
  { t: "Recibe tu código", d: "Al aprobarse el pago, tu código personal aparece en pantalla al instante." },
  { t: "Cotiza", d: "Pones el código, tu logo y tus precios. Listo." },
];

const PREGUNTAS = [
  { p: "¿Es un pago mensual?", r: `No. Pagas ${PRECIO_DOBLE} una sola vez y lo usas para siempre.` },
  { p: "¿Y si no me sirve?", r: `Tienes ${GARANTIA_DIAS} días de garantía. Pides el reembolso desde el correo de confirmación de tu compra y te devolvemos todo tu dinero.` },
  { p: "¿Tengo que descargar algo?", r: "No hace falta tienda de apps. Abres un link y la instalas en tu pantalla de inicio con un toque. Funciona en Android y en iPhone." },
  { p: "¿Necesito internet en la obra?", r: "No. Una vez instalada, abre y cotiza sin internet. Solo necesitas señal para mandar el PDF por WhatsApp." },
  { p: "¿Para qué oficios sirve?", r: "Sheetrock, pintura, cerámica y porcelanato, plafones, electricidad, plomería, albañilería, impermeabilización, ebanistería, aluminio y herrería. Y puedes crear tus propios trabajos para cualquier otro oficio." },
  { p: "¿Puedo poner mis propios precios?", r: "Sí. Trae servicios de ejemplo marcados “pon tu precio”. Pones el tuyo por m², metro lineal, unidad, día o precio global, y en cada cotización lo puedes ajustar a mano." },
  { p: "¿Calcula los materiales?", r: "Sí, como herramienta aparte: para Sheetrock te saca planchas, parales, canales, cinta, masilla y tornillos (con tus rendimientos), y te los manda en una lista para la ferretería. No sale en el PDF del cliente a menos que tú quieras." },
  { p: "¿Las facturas tienen valor fiscal?", r: "La app no es facturación electrónica (e-CF). Si tienes comprobantes autorizados puedes escribir tu NCF en la factura; si no, el PDF dice “Documento sin valor fiscal”. Verifica con tu contador si debes usar factura electrónica." },
  { p: "¿Puedo pasarle mi código a otra persona?", r: "No. Cada código es personal y se queda en tu celular. Si cambias de teléfono, nos escribes y te lo pasamos al nuevo." },
  { p: "¿Cómo pago?", r: "Con tarjeta de crédito o débito, en la página de pago segura de Hotmart. No tienes que mandar comprobantes ni esperar a nadie." },
  { p: "¿Cuánto tardo en recibir mi código?", r: "Nada: al aprobarse el pago te aparece en pantalla. Si cerraste la página, búscalo en obrixrd.vercel.app/gracias con tu correo y el código de compra que te manda Hotmart." },
];

export default function Comprar() {
  return (
    <div className="min-h-dvh bg-[#0a1322] text-white antialiased">
      <PixelMeta valor={PRECIO_USD} moneda="USD" />
      {/* Barra superior fija */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0a1322]/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4">
          <span className="flex items-center gap-2.5">
            <span className={`flex h-10 w-10 items-center justify-center rounded-[28%] ${DEGRADADO} text-[15px] font-black tracking-[-0.06em] text-white`}>Ox</span>
            <span className="hidden text-2xl font-black tracking-[-0.04em] min-[340px]:inline">{NOMBRE_APP}</span>
          </span>
          <BotonComprar chico texto={`Comprar · ${PRECIO}`} />
        </div>
        <ProgresoScroll />
      </header>

      {AVISO && (
        <div className="border-b border-sky-400/30 bg-gradient-to-b from-sky-400/15 to-transparent px-4 py-5 text-center">
          <span className="inline-block rounded-md bg-sky-400 px-4 py-1 text-sm font-black uppercase tracking-widest text-slate-950">{AVISO.etiqueta}</span>
          <p className="mx-auto mt-3 max-w-md text-[17px] font-semibold">{AVISO.texto}</p>
        </div>
      )}

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[40rem] bg-[radial-gradient(ellipse_at_top,rgba(56,189,248,0.16),transparent_65%)]" />
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(125,211,252,0.07)_1px,transparent_1px),linear-gradient(90deg,rgba(125,211,252,0.07)_1px,transparent_1px)] bg-[size:32px_32px] [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" />
        <div className="relative mx-auto max-w-3xl px-4 pb-12 pt-10 text-center md:pt-16">
          <p className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-[15px] text-white/70">
            <span className="h-2.5 w-2.5 rounded-full bg-green-400" />
            Para contratistas e instaladores · RD
          </p>
          <h1 className="mt-7 text-[2.7rem] font-black leading-[1.05] tracking-[-0.03em] md:text-7xl">
            De la medida
            <br />a la <span className={TEXTO_DEGRADADO}>cotización</span>,
            <br />en un minuto.
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-white/65 md:text-xl">
            Pon las medidas de cada trabajo. Obrix saca el total, y le manda al cliente un PDF con tu logo por WhatsApp. Cuando te aprueben, lo conviertes en factura y llevas tus cobros.
          </p>
          <div className="mx-auto mt-9 flex max-w-sm flex-col gap-3">
            <BotonComprar />
            <Confianza className="-mt-0.5 mb-1" />
            <a href="#como-funciona" className="inline-flex min-h-14 items-center justify-center rounded-xl border border-sky-400/30 bg-sky-400/5 px-8 text-lg font-extrabold transition hover:bg-white/10">
              Ver cómo funciona
            </a>
          </div>

          <div className="mx-auto mt-8 flex max-w-xl items-center gap-4 rounded-2xl border border-green-400/40 bg-green-400/10 px-5 py-4 text-left">
            <Ico d={I.check} className="h-10 w-10 shrink-0 text-green-400" />
            <span className="text-[16px] leading-snug text-white/80">
              <b className="text-white">Garantía de {GARANTIA_DIAS} días.</b> Pruébala con tus trabajos. Si no te sirve, pides el reembolso y te devolvemos todo tu dinero.
            </span>
          </div>

          <ul className="mx-auto mt-9 inline-flex flex-col gap-3.5 text-left text-[17px] text-white/70">
            {[
              [I.infinito, "Pago único, sin mensualidad"],
              [I.celular, "Se instala en tu celular y funciona sin internet"],
              [I.pdf, "Cotizaciones, facturas y recibos con tu marca"],
              [I.chat, "Soporte por WhatsApp"],
            ].map(([d, t]) => (
              <li key={t} className="flex items-center gap-3">
                <Ico d={d} className="h-6 w-6 text-sky-300" />
                {t}
              </li>
            ))}
          </ul>
        </div>

        {/* Video de la app por dentro, con voz */}
        <div id="como-funciona" className="relative mx-auto max-w-xl scroll-mt-20 px-4 pb-20 text-center">
          <h2 className="text-3xl font-black leading-tight tracking-[-0.02em] md:text-4xl">Mira cómo funciona por dentro</h2>
          <p className="mx-auto mt-3 max-w-md text-[17px] text-white/65">Desde que la activas y pones tus precios, hasta que cobras. En minuto y medio.</p>
          <div className="mt-8">
            <VideoComoFunciona />
          </div>
          <div className="mx-auto mt-8 max-w-sm">
            <BotonComprar texto="Quiero Obrix ya" />
            <Confianza className="mt-3" />
          </div>
        </div>
      </section>

      {/* Así se ve por dentro: capturas reales */}
      <section className="py-16">
        <div className="mx-auto max-w-5xl px-4">
          <p className="text-sm font-black uppercase tracking-[0.2em] text-sky-300">Así se ve por dentro</p>
          <h2 className="mt-4 max-w-2xl text-4xl font-black leading-[1.08] tracking-[-0.02em] md:text-5xl">Hecha para usarla con una mano, en la obra</h2>
        </div>
        <div className="mt-10 flex snap-x snap-mandatory gap-5 overflow-x-auto px-4 pb-4 md:mx-auto md:grid md:max-w-5xl md:grid-cols-3 md:overflow-visible">
          {CAPTURAS.map((c) => (
            <figure key={c.src} className="w-[72%] max-w-[300px] shrink-0 snap-center md:w-auto md:max-w-none">
              <div className="overflow-hidden rounded-[2.2rem] border-[10px] border-slate-950 bg-white shadow-2xl shadow-black/50 ring-1 ring-white/10">
                <Image src={c.src} alt={c.t} width={540} height={1168} className="h-auto w-full" />
              </div>
              <figcaption className="mt-4 px-1">
                <p className="text-lg font-extrabold">{c.t}</p>
                <p className="text-white/60">{c.d}</p>
              </figcaption>
            </figure>
          ))}
        </div>
        <p className="mt-2 text-center text-sm text-white/40 md:hidden">Desliza para ver más →</p>
      </section>

      {/* Video (solo si hay) */}
      {VIDEO && (
        <section className="mx-auto max-w-3xl px-4 pb-16">
          <p className="text-sm font-black uppercase tracking-[0.2em] text-sky-300">Míralo en acción</p>
          <h2 className="mt-4 text-4xl font-black tracking-[-0.02em]">Una cotización real en 30 segundos</h2>
          <div className="mt-8 overflow-hidden rounded-2xl border border-white/10 bg-black shadow-2xl">
            {VIDEO.tipo === "youtube" && idYoutube(VIDEO.url) ? (
              <div className="relative aspect-video">
                <iframe
                  className="absolute inset-0 h-full w-full"
                  src={`https://www.youtube-nocookie.com/embed/${idYoutube(VIDEO.url)}?rel=0`}
                  title="Video de Obrix"
                  allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  loading="lazy"
                />
              </div>
            ) : (
              <video className="mx-auto max-h-[80vh] w-full" src={VIDEO.url} controls playsInline preload="metadata" />
            )}
          </div>
        </section>
      )}

      {/* PDF */}
      <section id="pdf" className="mx-auto max-w-5xl scroll-mt-20 px-4 py-16">
        <p className="text-sm font-black uppercase tracking-[0.2em] text-sky-300">Lo mejor de Obrix</p>
        <h2 className="mt-4 max-w-2xl text-4xl font-black leading-[1.08] tracking-[-0.02em] md:text-5xl">Una cotización que se ve de empresa grande</h2>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-white/60">
          Tu cliente recibe esto en su WhatsApp, antes de que tú te vayas de la obra: tu logo, cada trabajo con su medida y sus adicionales, el total, el anticipo y tus condiciones. Se lee bien en el celular y se puede imprimir.
        </p>
        <div className="mt-10 grid items-center gap-10 md:grid-cols-[1fr_1.1fr]">
          <PdfDemo />
          <div className="space-y-4">
            {[
              ["Número consecutivo", "COT-0001, COT-0002… para llevar el orden."],
              ["Fecha de vencimiento", "La cotización dice hasta cuándo vale el precio."],
              ["Desglosado o solo el total", "Tú decides si el cliente ve materiales y mano de obra por separado."],
            ].map(([t, d]) => (
              <div key={t} className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
                <h3 className="text-lg font-extrabold">{t}</h3>
                <p className="mt-1 text-white/60">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Oficios */}
      <section id="oficios" className="mx-auto max-w-5xl scroll-mt-20 px-4 pb-16">
        <p className="text-sm font-black uppercase tracking-[0.2em] text-sky-300">Para tu oficio</p>
        <h2 className="mt-4 max-w-2xl text-4xl font-black leading-[1.08] tracking-[-0.02em]">Escoge lo que haces y ya trae tus trabajos</h2>
        <p className="mt-4 max-w-2xl text-lg text-white/60">Cada oficio viene con sus trabajos y su material (planchas, galones, cajas, láminas…). Pones tus precios y agregas los que te falten.</p>
        <ul className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-5">
          {OFICIOS.map((o) => (
            <li key={o.id} className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
              <span className="text-3xl" aria-hidden>
                {o.emoji}
              </span>
              <p className="mt-2 hyphens-auto break-words font-extrabold leading-tight">{o.nombre}</p>
              <p className="mt-1 text-sm text-white/50">{o.descripcion}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Antes / Ahora */}
      <section className="mx-auto max-w-5xl px-4 pb-16">
        <h2 className="text-4xl font-black tracking-[-0.02em]">Antes y ahora</h2>
        <div className="mt-8 overflow-hidden rounded-2xl border border-white/10">
          <div className="grid grid-cols-2 bg-white/[0.06] text-sm font-black uppercase tracking-widest">
            <p className="p-4 text-white/50">Antes</p>
            <p className="border-l border-white/10 p-4 text-orange-400">Con Obrix</p>
          </div>
          {ANTES_AHORA.map(([a, b]) => (
            <div key={a} className="grid grid-cols-2 border-t border-white/10 text-[15px] md:text-[17px]">
              <p className="flex gap-2 p-4 text-white/50">
                <span className="font-black text-rose-400/80">✕</span>
                {a}
              </p>
              <p className="flex gap-2 border-l border-white/10 bg-sky-400/[0.04] p-4 font-semibold text-white">
                <span className="font-black text-green-400">✓</span>
                {b}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Funciones */}
      <section className="mx-auto max-w-5xl px-4 pb-16">
        <div className="grid gap-4 md:grid-cols-2">
          {FUNCIONES.map((f) => (
            <div key={f.t} className="rounded-2xl border border-white/10 bg-gradient-to-b from-white/[0.06] to-white/[0.02] p-6">
              <h3 className="flex items-start gap-3 text-2xl font-extrabold leading-tight tracking-tight">
                <Ico d={f.i} className="mt-0.5 h-7 w-7 shrink-0 text-sky-300" />
                {f.t}
              </h3>
              <p className="mt-3 text-[17px] leading-relaxed text-white/60">{f.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Testimonios (solo si hay reales) */}
      {TESTIMONIOS.length > 0 && (
        <section className="mx-auto max-w-5xl px-4 pb-16">
          <p className="text-sm font-black uppercase tracking-[0.2em] text-sky-300">Instaladores que ya lo usan</p>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {TESTIMONIOS.map((t) => (
              <figure key={t.nombre} className="rounded-2xl border border-white/10 bg-white/[0.04] p-6">
                <blockquote className="text-[17px] leading-relaxed text-white/80">“{t.texto}”</blockquote>
                <figcaption className="mt-4 font-bold">
                  {t.nombre} <span className="font-normal text-white/50">· {t.zona}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* Precio */}
      <section id="precio" className="relative px-4 py-20">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(249,115,22,0.14),transparent_60%)]" />
        <div className="relative mx-auto max-w-md">
          <div className={`rounded-[1.25rem] bg-gradient-to-b from-sky-400 to-orange-500 p-[2px]`}>
            <div className="rounded-[calc(1.25rem-2px)] bg-[#0f1b2e] p-7 text-center">
              <p className="text-sm font-black uppercase tracking-[0.2em] text-sky-300">Acceso de por vida</p>
              <p className="mt-4 text-7xl font-black tracking-tight">{PRECIO}</p>
              {PRECIO_RD && <p className="mt-1 text-2xl font-extrabold text-orange-400">≈ {PRECIO_RD}</p>}
              <p className="mt-2 font-semibold text-white/60">{PAGO_UNICO_TEXTO}. Sin mensualidades.</p>
              <p className="mt-1 text-sm text-white/50">{INCLUYE_TEXTO}</p>
              <p className="mt-5 rounded-xl bg-orange-500/10 px-4 py-3 text-[16px] font-semibold leading-snug text-orange-200 ring-1 ring-orange-400/30">
                Un solo trabajo que cierres por verte más profesional ya pagó Obrix.
              </p>
              <ul className="mt-7 space-y-3 text-left text-[17px] text-white/80">
                {[
                  "Cotizaciones ilimitadas",
                  "Facturas y recibos de pago (sin valor fiscal)",
                  "Todos los oficios, con tus propios trabajos",
                  "PDF con tu logo, directo por WhatsApp",
                  "Precios por m², metro lineal, unidad, día o global",
                  "Historial, cobros y lo que te deben",
                  "Respaldo de tus datos",
                  "Ayuda por WhatsApp para empezar",
                ].map((x) => (
                  <li key={x} className="flex gap-3">
                    <span className="font-black text-green-400">✓</span>
                    {x}
                  </li>
                ))}
              </ul>
              <BotonComprar texto={`Comprar · ${PRECIO}`} className="mt-8 w-full" />
              <div className="mt-6 flex items-start gap-3 rounded-xl border border-green-400/30 bg-green-400/5 p-4 text-left">
                <Ico d={I.check} className="mt-0.5 h-8 w-8 shrink-0 text-green-400" />
                <p className="text-[15px] leading-snug text-white/75">
                  <b className="text-white">Garantía de {GARANTIA_DIAS} días.</b> Si Obrix no te sirve, pides el reembolso desde el correo de tu compra y te devolvemos el 100%. Sin preguntas.
                </p>
              </div>
              {FORMAS_PAGO.length > 0 && <p className="mt-4 text-sm text-white/50">Pago seguro · Aceptamos: {FORMAS_PAGO.join(" · ")}</p>}
            </div>
          </div>
        </div>
      </section>

      {/* Cómo comprar */}
      <section className="mx-auto max-w-5xl px-4 pb-20">
        <p className="text-sm font-black uppercase tracking-[0.2em] text-sky-300">Cómo comprar</p>
        <h2 className="mt-4 text-4xl font-black tracking-[-0.02em]">Lo tienes hoy mismo</h2>
        <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PASOS_COMPRA.map((p, i) => (
            <li key={p.t} className="rounded-2xl border border-white/10 bg-white/[0.04] p-6">
              <span className={`flex h-10 w-10 items-center justify-center rounded-lg ${DEGRADADO} text-lg font-black text-white`}>{i + 1}</span>
              <h3 className="mt-4 text-xl font-extrabold">{p.t}</h3>
              <p className="mt-1 text-white/60">{p.d}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Preguntas */}
      <section className="mx-auto max-w-2xl px-4 pb-20">
        <h2 className="text-center text-4xl font-black tracking-[-0.02em]">Preguntas</h2>
        <div className="mt-8 space-y-3">
          {PREGUNTAS.map((q) => (
            <details key={q.p} className="group rounded-2xl border border-white/10 bg-white/[0.04] p-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-lg font-bold">
                {q.p}
                <span className="text-3xl font-light text-sky-300 transition group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-[17px] leading-relaxed text-white/60">{q.r}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Cierre */}
      <section className="border-t border-white/10 px-4 py-20 text-center">
        <h2 className="mx-auto max-w-2xl text-4xl font-black leading-[1.08] tracking-[-0.02em] md:text-5xl">
          Tu próxima cotización, <span className={TEXTO_DEGRADADO}>en un minuto</span>.
        </h2>
        <p className="mt-4 text-lg text-white/60">{PRECIO_DOBLE} una sola vez. Lo usas para siempre.</p>
        <BotonComprar className="mt-8 w-full max-w-sm" />
        <Confianza className="mt-4" />
      </section>

      <footer className="px-4 pb-10 pt-6 text-center text-sm text-white/40">
        <p>© {new Date().getFullYear()} Obrix · Hecho en República Dominicana</p>
        <p className="mt-2">
          <Link href="/" className="underline underline-offset-4 hover:text-white/70">
            ¿Ya tienes tu código? Abre Obrix
          </Link>
        </p>
        <p className="mt-2">
          <Link href="/gracias" className="underline underline-offset-4 hover:text-white/70">
            ¿Ya compraste? Busca tu código
          </Link>
        </p>
      </footer>

    </div>
  );
}
