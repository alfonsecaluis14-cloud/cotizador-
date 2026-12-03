"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PRECIO_TEXTO } from "@/lib/config";
import { linkWhatsAppVentas, OPCIONES_COMO_COTIZA, OPCIONES_OFICIO, validarLead, type DatosLead } from "@/lib/leads";
import { eventoPixel } from "@/lib/pixel";

/**
 * Quiz corto entre el botón "Comprar" y WhatsApp:
 * 1. ¿A qué te dedicas?  2. ¿Cómo cotizas hoy?  3. Nombre y WhatsApp.
 * Guarda el interesado (/api/leads) y abre WhatsApp con el mensaje ya escrito.
 * Se abre con cualquier elemento que tenga data-evento="Comprar". Sin JavaScript, esos links van directo a WhatsApp.
 */
const PASOS = 3;
const CLAVE_LEAD = "obrix_lead_enviado";

type Estado = { paso: 1 | 2 | 3 | 4; oficio: string; como_cotiza: string; nombre: string; whatsapp: string };
const INICIAL: Estado = { paso: 1, oficio: "", como_cotiza: "", nombre: "", whatsapp: "" };

function yaEnvioLead(): boolean {
  try {
    return sessionStorage.getItem(CLAVE_LEAD) === "1";
  } catch {
    return false;
  }
}
function marcarLead() {
  try {
    sessionStorage.setItem(CLAVE_LEAD, "1");
  } catch {
    /* nada */
  }
}

export function QuizCompra({ valor, moneda }: { valor: number; moneda: string }) {
  const [abierto, setAbierto] = useState(false);
  const [e, setE] = useState<Estado>(INICIAL);
  const [error, setError] = useState<{ campo: keyof DatosLead | ""; texto: string }>({ campo: "", texto: "" });
  const [enviando, setEnviando] = useState(false);
  const [link, setLink] = useState("");
  const panel = useRef<HTMLDivElement>(null);
  const trampa = useRef<HTMLInputElement>(null);
  const volverA = useRef<HTMLElement | null>(null);

  const cerrar = useCallback(() => {
    setAbierto(false);
    volverA.current?.focus?.();
  }, []);

  // Cualquier botón "Comprar" de la página abre el quiz.
  useEffect(() => {
    const alTocar = (ev: MouseEvent) => {
      const el = (ev.target as Element | null)?.closest?.('[data-evento="Comprar"]') as HTMLElement | null;
      if (!el || ev.defaultPrevented || ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey) return;
      ev.preventDefault();
      volverA.current = el;
      setE((x) => (x.paso === 4 ? INICIAL : x));
      setError({ campo: "", texto: "" });
      setEnviando(false);
      setAbierto(true);
      eventoPixel("InitiateCheckout", { value: valor, currency: moneda, content_name: "Obrix" });
    };
    document.addEventListener("click", alTocar);
    return () => document.removeEventListener("click", alTocar);
  }, [valor, moneda]);

  // Bloquea el fondo, cierra con Escape y pone el foco dentro.
  useEffect(() => {
    if (!abierto) return;
    const antes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const tecla = (ev: KeyboardEvent) => ev.key === "Escape" && cerrar();
    document.addEventListener("keydown", tecla);
    return () => {
      document.body.style.overflow = antes;
      document.removeEventListener("keydown", tecla);
    };
  }, [abierto, cerrar]);

  useEffect(() => {
    if (!abierto) return;
    const t = setTimeout(() => {
      const primero = panel.current?.querySelector<HTMLElement>("[data-foco]") ?? panel.current?.querySelector<HTMLElement>("button, input");
      primero?.focus();
    }, 30);
    return () => clearTimeout(t);
  }, [abierto, e.paso]);

  async function enviar(ev: React.FormEvent) {
    ev.preventDefault();
    if (enviando) return;
    const v = validarLead(e);
    if (!v.ok) {
      setError({ campo: v.campo, texto: v.error });
      return;
    }
    setError({ campo: "", texto: "" });
    setEnviando(true);
    const destino = linkWhatsAppVentas(v.lead);
    // Guarda el interesado; si el servidor tarda o falla, igual sigue a WhatsApp.
    try {
      const r = await Promise.race([
        fetch("/api/leads", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...v.lead, sitio_web: trampa.current?.value ?? "" }),
          keepalive: true,
        }),
        new Promise<null>((res) => setTimeout(() => res(null), 3500)),
      ]);
      if (r && r.status === 400) {
        const d = (await r.json().catch(() => ({}))) as { campo?: keyof DatosLead; error?: string };
        if (d.campo) {
          setError({ campo: d.campo, texto: d.error || "Revisa este dato" });
          setE((x) => ({ ...x, paso: d.campo === "oficio" ? 1 : d.campo === "como_cotiza" ? 2 : 3 }));
          setEnviando(false);
          return;
        }
      }
    } catch {
      /* sin conexión: sigue a WhatsApp */
    }
    if (!yaEnvioLead()) {
      eventoPixel("Lead", { value: valor, currency: moneda, content_name: "Obrix", content_category: v.lead.oficio }, `lead-${Date.now()}`);
      marcarLead();
    }
    setLink(destino);
    setE((x) => ({ ...x, paso: 4 }));
    setEnviando(false);
    setTimeout(() => {
      window.location.href = destino;
    }, 400);
  }

  if (!abierto) return null;
  const elegir = (c: Partial<Estado>) => {
    setError({ campo: "", texto: "" });
    setE((x) => ({ ...x, ...c }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4" onClick={cerrar}>
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="quiz-titulo"
        onClick={(ev) => ev.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl bg-white text-slate-900 shadow-2xl sm:rounded-3xl"
      >
        {/* Barra de arriba */}
        <div className="flex items-center gap-2 px-4 pt-4">
          {e.paso > 1 && e.paso < 4 ? (
            <button type="button" onClick={() => elegir({ paso: (e.paso - 1) as Estado["paso"] })} aria-label="Atrás" className="flex h-11 w-11 items-center justify-center rounded-full text-slate-500 active:bg-slate-100">
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>
          ) : (
            <span className="w-11" />
          )}
          <div className="flex-1">
            {e.paso < 4 && (
              <>
                <p className="text-center text-xs font-bold uppercase tracking-wider text-orange-600">
                  Paso {e.paso} de {PASOS}
                </p>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-orange-500 transition-all" style={{ width: `${(e.paso / PASOS) * 100}%` }} />
                </div>
              </>
            )}
          </div>
          <button type="button" onClick={cerrar} aria-label="Cerrar" className="flex h-11 w-11 items-center justify-center rounded-full text-slate-500 active:bg-slate-100">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" aria-hidden>
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>

        <div className="overflow-y-auto px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3">
          {e.paso === 1 && (
            <>
              <h2 id="quiz-titulo" className="text-2xl font-black tracking-tight">¿A qué te dedicas?</h2>
              <p className="mt-1 text-slate-500">Así te dejamos la app lista con tus trabajos.</p>
              <div className="mt-4 grid grid-cols-2 gap-2">
                {OPCIONES_OFICIO.map((o, i) => (
                  <button
                    key={o}
                    type="button"
                    data-foco={i === 0 ? "" : undefined}
                    aria-pressed={e.oficio === o}
                    onClick={() => elegir({ oficio: o, paso: 2 })}
                    className={`min-h-14 rounded-xl border-2 px-3 text-left text-[15px] font-bold leading-tight transition active:scale-[0.98] ${
                      e.oficio === o ? "border-orange-500 bg-orange-50 text-orange-700" : "border-slate-200 text-slate-800"
                    }`}
                  >
                    {o === "Otro" ? "Otro oficio" : o}
                  </button>
                ))}
              </div>
            </>
          )}

          {e.paso === 2 && (
            <>
              <h2 id="quiz-titulo" className="text-2xl font-black tracking-tight">¿Cómo haces tus cotizaciones hoy?</h2>
              <p className="mt-1 text-slate-500">Escoge la que más se parezca.</p>
              <div className="mt-4 space-y-2">
                {OPCIONES_COMO_COTIZA.map((o, i) => (
                  <button
                    key={o}
                    type="button"
                    data-foco={i === 0 ? "" : undefined}
                    aria-pressed={e.como_cotiza === o}
                    onClick={() => elegir({ como_cotiza: o, paso: 3 })}
                    className={`flex min-h-14 w-full items-center rounded-xl border-2 px-4 text-left text-base font-bold transition active:scale-[0.99] ${
                      e.como_cotiza === o ? "border-orange-500 bg-orange-50 text-orange-700" : "border-slate-200 text-slate-800"
                    }`}
                  >
                    {o}
                  </button>
                ))}
              </div>
            </>
          )}

          {e.paso === 3 && (
            <form onSubmit={enviar} noValidate>
              <h2 id="quiz-titulo" className="text-2xl font-black tracking-tight">¿A dónde te escribimos?</h2>
              <p className="mt-1 text-slate-500">Por WhatsApp te damos acceso a la app en minutos.</p>
              <label htmlFor="quiz-nombre" className="mt-4 block text-[15px] font-semibold text-slate-700">
                Tu nombre
              </label>
              <input
                id="quiz-nombre"
                data-foco=""
                autoComplete="name"
                value={e.nombre}
                onChange={(x) => elegir({ nombre: x.target.value })}
                maxLength={60}
                aria-invalid={error.campo === "nombre"}
                aria-describedby={error.campo === "nombre" ? "quiz-error" : undefined}
                placeholder="Ej. Juan Pérez"
                className="mt-1 min-h-14 w-full rounded-xl border-2 border-slate-200 px-4 text-lg outline-none focus:border-orange-500 aria-[invalid=true]:border-red-500"
              />
              <label htmlFor="quiz-whatsapp" className="mt-3 block text-[15px] font-semibold text-slate-700">
                Tu WhatsApp
              </label>
              <input
                id="quiz-whatsapp"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={e.whatsapp}
                onChange={(x) => elegir({ whatsapp: x.target.value })}
                maxLength={30}
                aria-invalid={error.campo === "whatsapp"}
                aria-describedby={error.campo === "whatsapp" ? "quiz-error" : undefined}
                placeholder="809-555-1234"
                className="mt-1 min-h-14 w-full rounded-xl border-2 border-slate-200 px-4 text-lg outline-none focus:border-orange-500 aria-[invalid=true]:border-red-500"
              />
              {/* Campo trampa para robots: las personas no lo ven */}
              <input ref={trampa} name="sitio_web" tabIndex={-1} autoComplete="off" aria-hidden className="absolute left-[-9999px] h-0 w-0 opacity-0" />
              {error.texto && (
                <p id="quiz-error" role="alert" className="mt-3 font-semibold text-red-600">
                  {error.texto}
                </p>
              )}
              <button
                type="submit"
                disabled={enviando}
                className="mt-5 flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 text-lg font-extrabold text-white shadow-lg shadow-green-600/30 active:scale-[0.98] disabled:opacity-70"
              >
                {enviando ? (
                  "Un momento…"
                ) : (
                  <>
                    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden>
                      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21h.01c5.46 0 9.9-4.45 9.9-9.91A9.86 9.86 0 0 0 12.04 2Zm5.8 14.03c-.25.69-1.44 1.33-1.98 1.38-.51.05-.98.24-3.3-.69-2.79-1.1-4.56-3.95-4.7-4.13-.14-.19-1.12-1.49-1.12-2.85 0-1.35.71-2.02.96-2.29.25-.28.55-.35.73-.35l.53.01c.17.01.4-.06.62.48.25.6.84 2.07.92 2.22.07.15.12.32.02.51-.1.19-.15.31-.29.48-.15.17-.31.38-.44.51-.15.15-.3.31-.13.6.17.29.76 1.25 1.63 2.03 1.12 1 2.07 1.31 2.36 1.46.29.15.46.12.63-.07.17-.19.73-.85.92-1.14.19-.29.39-.24.65-.15.27.1 1.7.8 1.99.95.29.15.48.22.55.34.07.12.07.69-.18 1.38Z" />
                    </svg>
                    Quiero Obrix ya
                  </>
                )}
              </button>
              <p className="mt-3 text-center text-sm text-slate-500">
                Se abre WhatsApp para terminar tu compra.
                <br />
                {PRECIO_TEXTO} · Pago único · Sin mensualidades
              </p>
            </form>
          )}

          {e.paso === 4 && (
            <div className="py-6 text-center">
              <p className="text-5xl" aria-hidden>
                ✅
              </p>
              <h2 id="quiz-titulo" className="mt-3 text-2xl font-black tracking-tight">
                ¡Listo, {e.nombre.split(" ")[0]}!
              </h2>
              <p className="mt-2 text-slate-600">Abriendo WhatsApp… Solo toca enviar y te respondemos.</p>
              <a
                href={link}
                data-foco=""
                className="mt-5 flex min-h-14 w-full items-center justify-center rounded-xl bg-[#25D366] px-4 text-lg font-extrabold text-white"
              >
                Abrir WhatsApp
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
