"use client";

import { useEffect, useState } from "react";

const PASOS = ["Medidas", "Metros cuadrados", "Planchas", "Materiales y mano de obra", "PDF con tu logo"];
const TEXTO = "Techo sala · 4.5 × 3.8 m";
// fase 0: escribiendo · 1: botón · 2..6: barras · 7: resultado · 8: pausa
const FASES = 9;

/** Ventana de la app que se anima sola mostrando cómo se hace una cotización. */
export function DemoApp() {
  const [fase, setFase] = useState(0);
  const [letras, setLetras] = useState(0);
  const [reducido, setReducido] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setReducido(true);
      setFase(8);
      setLetras(TEXTO.length);
    }
  }, []);

  useEffect(() => {
    if (reducido) return;
    if (fase === 0) {
      if (letras < TEXTO.length) {
        const t = setTimeout(() => setLetras((l) => l + 1), 55);
        return () => clearTimeout(t);
      }
      const t = setTimeout(() => setFase(1), 400);
      return () => clearTimeout(t);
    }
    const espera = fase === 8 ? 3800 : fase === 1 ? 500 : 520;
    const t = setTimeout(() => {
      if (fase === 8) {
        setLetras(0);
        setFase(0);
      } else setFase((f) => (f + 1) % FASES);
    }, espera);
    return () => clearTimeout(t);
  }, [fase, letras, reducido]);

  const barraLista = (i: number) => fase >= i + 2;
  const resultado = fase >= 7;

  return (
    <div className="overflow-hidden rounded-[1.75rem] border border-white/10 bg-[#17171b] text-left shadow-2xl shadow-black/50">
      <div className="flex items-center gap-2 border-b border-white/10 px-5 py-3.5">
        <span className="h-3 w-3 rounded-full bg-white/15" />
        <span className="h-3 w-3 rounded-full bg-white/15" />
        <span className="h-3 w-3 rounded-full bg-white/15" />
        <span className="ml-3 text-sm font-semibold text-white/60">Cotizador Pro</span>
      </div>

      <div className="space-y-6 p-5">
        <div>
          <p className="mb-3 text-xs font-extrabold uppercase tracking-[0.18em] text-white/50">1 · Pon las medidas</p>
          <div className="flex h-12 items-center rounded-2xl border border-white/10 bg-black/30 px-4 font-medium text-white">
            {TEXTO.slice(0, letras)}
            <span className="ml-0.5 inline-block h-5 w-0.5 animate-pulse bg-amber-300" />
          </div>
          <div
            className={`mt-3 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-amber-300 via-orange-400 to-rose-500 px-5 py-2.5 text-[15px] font-extrabold text-slate-950 transition ${
              fase === 1 ? "scale-95" : ""
            }`}
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" aria-hidden>
              <path d="M4 7h16M4 12h10M4 17h6" />
            </svg>
            Calcular
          </div>
        </div>

        <div>
          <p className="mb-3 text-xs font-extrabold uppercase tracking-[0.18em] text-white/50">2 · El Cotizador calcula</p>
          <ul className="space-y-3">
            {PASOS.map((p, i) => (
              <li key={p} className="grid grid-cols-[minmax(0,9rem)_1fr_1.25rem] items-center gap-3 text-[15px] text-white/85">
                <span className="leading-tight">{p}</span>
                <span className="h-2 overflow-hidden rounded-full bg-white/10">
                  <span
                    className="block h-full rounded-full bg-gradient-to-r from-amber-300 via-orange-400 to-rose-500 transition-[width] duration-500 ease-out"
                    style={{ width: barraLista(i) ? "100%" : "0%" }}
                  />
                </span>
                <span className={`text-lg font-black text-green-400 transition-opacity ${barraLista(i) ? "opacity-100" : "opacity-0"}`}>✓</span>
              </li>
            ))}
          </ul>
        </div>

        <div className={`transition-opacity duration-500 ${resultado ? "opacity-100" : "opacity-30"}`}>
          <p className="mb-3 text-xs font-extrabold uppercase tracking-[0.18em] text-white/50">3 · Tu cotización</p>
          <div className="flex flex-wrap gap-2">
            <div className="rounded-2xl border border-white/10 bg-black/30 px-4 py-3">
              <p className="font-bold text-white">17.1 m²</p>
              <p className="text-sm text-white/60">
                <b className="text-amber-300">7 planchas</b>
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-black/30 px-4 py-3">
              <p className="font-bold text-white">COT-0001</p>
              <p className="text-sm text-white/60">
                Total <b className="text-amber-300">RD$ 14,449.50</b>
              </p>
            </div>
          </div>
          <div className={`mt-3 inline-flex items-center gap-2 rounded-full bg-[#25D366] px-4 py-2 text-sm font-bold text-white transition ${fase === 8 ? "scale-100" : "scale-95 opacity-70"}`}>
            Enviado por WhatsApp ✓
          </div>
        </div>
      </div>
    </div>
  );
}
