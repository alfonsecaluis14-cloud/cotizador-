import type { Metadata } from "next";
import Link from "next/link";
import { DemoApp } from "@/components/venta/DemoApp";
import { ProgresoScroll } from "@/components/venta/ProgresoScroll";
import { WHATSAPP_VENTAS } from "@/lib/licencias";

/* ------------------------------------------------------------------ */
/*  Cambia aquí el precio y los textos de venta                        */
/* ------------------------------------------------------------------ */
const PRECIO = "US$20";
const MENSAJE_COMPRA = `Hola, quiero comprar el Cotizador Pro (${PRECIO}, acceso de por vida)`;
const MENSAJE_DUDA = "Hola, tengo una pregunta sobre el Cotizador Pro";

/** Aviso de arriba (ej. una oferta o algo que viene). null = no se muestra. */
const AVISO: { etiqueta: string; texto: string } | null = null;

/**
 * Testimonios REALES de instaladores. Déjalo vacío hasta tenerlos:
 * la sección no aparece si no hay ninguno.
 * Ejemplo: { nombre: "Pedro M.", zona: "Santiago", texto: "..." }
 */
const TESTIMONIOS: { nombre: string; zona: string; texto: string }[] = [];

export const metadata: Metadata = {
  title: "Cotizador Pro: cotiza Sheetrock en 1 minuto",
  description: "Haz cotizaciones de Sheetrock desde el celular, con tu logo, y mándalas en PDF por WhatsApp. Pago único, acceso de por vida.",
  openGraph: {
    title: "Cotizador Pro: cotiza Sheetrock en 1 minuto",
    description: `Cotizaciones con tu logo en PDF, directo a WhatsApp. Pago único de ${PRECIO}.`,
    type: "website",
  },
};

const DEGRADADO = "bg-orange-500";
const TEXTO_DEGRADADO = "text-orange-500 underline decoration-sky-400 decoration-[6px] underline-offset-[10px]";

function wa(mensaje: string) {
  return `https://wa.me/${WHATSAPP_VENTAS}?text=${encodeURIComponent(mensaje)}`;
}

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
  marca: "M4 4h16v16H4zM4 9h16M9 20V9",
};

function IconoWhatsApp({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z" />
    </svg>
  );
}

function BotonComprar({ texto = `Comprar Cotizador · ${PRECIO}`, className = "", chico = false }: { texto?: string; className?: string; chico?: boolean }) {
  return (
    <a
      href={wa(MENSAJE_COMPRA)}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center justify-center rounded-xl ${DEGRADADO} font-extrabold text-white shadow-lg shadow-orange-600/30 transition hover:bg-orange-400 active:scale-[0.98] ${
        chico ? "min-h-11 px-5 text-[15px]" : "min-h-16 px-8 text-xl"
      } ${className}`}
    >
      {texto}
    </a>
  );
}

/** Vista previa del PDF que recibe el cliente. */
function PdfDemo() {
  return (
    <div className="mx-auto w-full max-w-sm rounded-xl bg-white p-5 text-left text-slate-900 shadow-2xl shadow-black/60" aria-hidden>
      <div className="flex items-start justify-between gap-3 border-b-2 border-orange-500 pb-3">
        <div className="flex items-center gap-2">
          <div className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-md bg-slate-800 text-[7px] font-black leading-tight text-white"><span>TU</span><span>LOGO</span></div>
          <div>
            <p className="text-[12px] font-extrabold leading-tight">Tu Negocio</p>
            <p className="text-[9px] text-slate-500">WhatsApp: 809-000-0000</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-[12px] font-extrabold text-orange-600">COTIZACIÓN</p>
          <p className="text-[10px] font-bold">COT-0001</p>
          <p className="text-[8px] text-slate-500">Válida 15 días</p>
        </div>
      </div>
      <div className="mt-3 overflow-hidden rounded border border-slate-200 text-[9px]">
        <div className="grid grid-cols-[1.4fr_1.3fr_0.7fr_1.1fr] bg-orange-600 px-2 py-1 font-bold text-white">
          <span>Descripción</span>
          <span>Medida</span>
          <span className="text-center">Planchas</span>
          <span className="text-right">Precio</span>
        </div>
        {[
          ["Techo sala", "4.5 × 3.8 m", "~7", "RD$ 14,449.50"],
          ["División cuarto", "3 × 2.6 m", "~6", "RD$ 10,725.00"],
        ].map((f) => (
          <div key={f[0]} className="grid grid-cols-[1.4fr_1.3fr_0.7fr_1.1fr] border-t border-slate-100 px-2 py-1">
            <span className="font-bold">{f[0]}</span>
            <span>{f[1]}</span>
            <span className="text-center">{f[2]}</span>
            <span className="text-right">{f[3]}</span>
          </div>
        ))}
      </div>
      <div className="ml-auto mt-3 w-40 text-[9px]">
        <div className="flex justify-between bg-orange-600 px-2 py-1 font-extrabold text-white">
          <span>TOTAL</span>
          <span>RD$ 25,174.50</span>
        </div>
        <div className="flex justify-between px-2 pt-1 font-bold">
          <span>Anticipo 50%</span>
          <span>RD$ 12,587.25</span>
        </div>
      </div>
      <p className="mt-3 text-[8px] text-slate-400">Condiciones: el anticipo se paga antes de empezar el trabajo…</p>
    </div>
  );
}

const FUNCIONES = [
  { i: I.regla, t: "Largo × ancho y listo", d: "Pones las medidas de cada área y salen los m², las planchas (4×8, con tu % de desperdicio), los materiales y la mano de obra. También por metro lineal." },
  { i: I.dinero, t: "Con tus precios", d: "Tu mano de obra y tus materiales por tipo de trabajo: techo, pared, división, plafón, masilla, cornisa… Agregas los que quieras." },
  { i: I.marca, t: "Tu logo y tu marca", d: "El PDF sale con tu logo, tu nombre, tu WhatsApp, número de cotización, fecha de vencimiento y tus condiciones." },
  { i: I.capas, t: "ITBIS, anticipo y descuentos", d: "RD$ o US$. ITBIS si lo cobras, anticipo para empezar, transporte, otros cargos y descuento en monto o %." },
  { i: I.historial, t: "Historial de todo", d: "Busca por cliente, marca cuál se aprobó, duplica una para otro cliente y mira cuánto te aprobaron en el mes." },
  { i: I.escudo, t: "Tus datos en tu celular", d: "Tus clientes y tus precios se guardan en tu teléfono, no en una nube ajena. Sacas un respaldo cuando quieras." },
];

const PASOS_COMPRA = [
  { t: "Escríbenos", d: "Toca “Comprar”. El mensaje de WhatsApp ya va escrito." },
  { t: "Paga", d: `${PRECIO} una sola vez. Te pasamos los datos de pago.` },
  { t: "Recibe tu código", d: "Te llega el link y tu código personal por WhatsApp." },
  { t: "Cotiza", d: "Pones el código, tu logo y tus precios. Listo." },
];

const PREGUNTAS = [
  { p: "¿Es un pago mensual?", r: `No. Pagas ${PRECIO} una sola vez y lo usas para siempre.` },
  { p: "¿Tengo que descargar algo?", r: "No. Se abre con un link desde el navegador del celular. Funciona en Android y en iPhone." },
  { p: "¿Puedo poner mis propios precios?", r: "Sí. Trae precios de ejemplo para que veas cómo funciona y tú pones los tuyos: por m² o por metro lineal, con tu % de desperdicio." },
  { p: "¿Cómo calcula las planchas?", r: "Con la plancha estándar de 4×8 pies (2.97 m²), le suma tu desperdicio y redondea hacia arriba. Las divisiones de dos caras cuentan doble." },
  { p: "¿Puedo pasarle mi código a otra persona?", r: "No. Cada código es personal y se queda en tu celular. Si cambias de teléfono, nos escribes y te lo pasamos al nuevo." },
  { p: "¿Cuánto tardo en recibir mi código?", r: "En cuanto confirmamos tu pago te lo mandamos por WhatsApp." },
];

export default function Comprar() {
  return (
    <div className="min-h-dvh bg-[#0a1322] text-white antialiased">
      {/* Barra superior fija */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0a1322]/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4">
          <span className="flex items-center gap-2.5">
            <span className={`flex h-10 w-10 items-center justify-center rounded-lg ${DEGRADADO} text-[15px] font-black text-white`}>CP</span>
            <span className="text-xl font-extrabold tracking-tight">Cotizador</span>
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
            Para instaladores de Sheetrock · RD
          </p>
          <h1 className="mt-7 text-[2.7rem] font-black leading-[1.05] tracking-[-0.03em] md:text-7xl">
            De la medida
            <br />a la <span className={TEXTO_DEGRADADO}>cotización</span>,
            <br />en un minuto.
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-white/65 md:text-xl">
            Pon el largo y el ancho de cada área. El Cotizador saca los metros, las planchas y el total, y le manda al cliente un PDF con tu logo por WhatsApp. Tú solo cobras.
          </p>
          <div className="mx-auto mt-9 flex max-w-sm flex-col gap-3">
            <BotonComprar />
            <a href="#como-funciona" className="inline-flex min-h-14 items-center justify-center rounded-xl border border-sky-400/30 bg-sky-400/5 px-8 text-lg font-extrabold transition hover:bg-white/10">
              Ver cómo funciona
            </a>
          </div>

          <a
            href="#pdf"
            className="mx-auto mt-8 flex max-w-xl items-center gap-4 rounded-2xl border border-sky-400/40 bg-sky-400/10 px-5 py-4 text-left transition hover:bg-sky-400/15"
          >
            <span className="shrink-0 rounded-md bg-sky-400 px-3 py-1 text-xs font-black uppercase tracking-widest text-slate-950">Nuevo</span>
            <span className="text-[16px] font-bold leading-snug">El cliente recibe un PDF profesional con tu logo, el anticipo y tus condiciones →</span>
          </a>

          <ul className="mx-auto mt-9 inline-flex flex-col gap-3.5 text-left text-[17px] text-white/70">
            {[
              [I.infinito, "Pago único, sin mensualidad"],
              [I.celular, "Todo desde tu celular"],
              [I.pdf, "PDF con tu marca"],
              [I.chat, "Soporte por WhatsApp"],
            ].map(([d, t]) => (
              <li key={t} className="flex items-center gap-3">
                <Ico d={d} className="h-6 w-6 text-sky-300" />
                {t}
              </li>
            ))}
          </ul>
        </div>

        {/* Demo animada */}
        <div id="como-funciona" className="relative mx-auto max-w-xl scroll-mt-24 px-4 pb-20">
          <DemoApp />
        </div>
      </section>

      {/* PDF */}
      <section id="pdf" className="mx-auto max-w-5xl scroll-mt-20 px-4 py-16">
        <p className="text-sm font-black uppercase tracking-[0.2em] text-sky-300">Lo mejor del Cotizador</p>
        <h2 className="mt-4 max-w-2xl text-4xl font-black leading-[1.08] tracking-[-0.02em] md:text-5xl">Una cotización que se ve de empresa grande</h2>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-white/60">
          Tu cliente recibe esto en su WhatsApp, antes de que tú te vayas de la obra: tu logo, cada área con su medida y sus planchas, el total, el anticipo y tus condiciones. Se lee bien en el celular y se puede imprimir.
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
              <p className="mt-2 font-semibold text-white/60">Un solo pago. Sin mensualidades.</p>
              <ul className="mt-7 space-y-3 text-left text-[17px] text-white/80">
                {[
                  "Cotizaciones ilimitadas",
                  "PDF con tu logo y tu marca",
                  "Envío directo por WhatsApp",
                  "Tus precios por m² y metro lineal",
                  "Historial y resumen del mes",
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
        <p className="mt-8 text-center text-white/60">
          ¿Otra pregunta?{" "}
          <a href={wa(MENSAJE_DUDA)} target="_blank" rel="noopener noreferrer" className="font-bold text-sky-300 underline underline-offset-4">
            Escríbenos por WhatsApp
          </a>
        </p>
      </section>

      {/* Cierre */}
      <section className="border-t border-white/10 px-4 py-20 text-center">
        <h2 className="mx-auto max-w-2xl text-4xl font-black leading-[1.08] tracking-[-0.02em] md:text-5xl">
          Tu próxima cotización, <span className={TEXTO_DEGRADADO}>en un minuto</span>.
        </h2>
        <p className="mt-4 text-lg text-white/60">{PRECIO} una sola vez. Lo usas para siempre.</p>
        <BotonComprar className="mt-8 w-full max-w-sm" />
      </section>

      <footer className="px-4 pb-28 pt-6 text-center text-sm text-white/40">
        <p>© {new Date().getFullYear()} Cotizador Pro · Hecho en República Dominicana</p>
        <p className="mt-2">
          <Link href="/" className="underline underline-offset-4 hover:text-white/70">
            ¿Ya tienes tu código? Abre tu Cotizador
          </Link>
        </p>
      </footer>

      {/* Botón flotante de WhatsApp */}
      <a
        href={wa(MENSAJE_COMPRA)}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Comprar por WhatsApp"
        className="fixed bottom-5 right-5 z-40 flex h-16 w-16 items-center justify-center rounded-full bg-[#25D366] text-white shadow-xl shadow-black/40 transition active:scale-95"
      >
        <IconoWhatsApp className="h-9 w-9" />
      </a>
    </div>
  );
}
