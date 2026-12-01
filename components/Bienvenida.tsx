"use client";

import { useState } from "react";
import { LEMA, NOMBRE_APP } from "@/lib/config";
import { useApp } from "./AppProvider";
import { IconoMarca } from "./Marca";
import { SelectorOficios } from "./SelectorOficios";
import { Boton } from "./ui";

const PANTALLAS = [
  {
    emoji: "🏢",
    titulo: "Pon tu negocio y tu logo",
    texto: "Tu nombre, tu WhatsApp y tu logo salen en cada cotización y factura. Así el cliente ve que eres un negocio serio.",
  },
  {
    emoji: "🧰",
    titulo: "¿Qué trabajos haces?",
    texto: "Escoge uno o varios. Te cargamos sus trabajos con precios de ejemplo; después pones los tuyos.",
    oficios: true,
  },
  {
    emoji: "📲",
    titulo: "Cotiza, factura y cobra",
    texto: "Pon las medidas, manda la cotización por WhatsApp y, cuando te aprueben, conviértela en factura. Si quieres practicar, toca “Hacer cotización de ejemplo”.",
  },
];

/** 3 pantallas cortas la primera vez que se abre la app. */
export function Bienvenida({ onTerminar }: { onTerminar: () => void }) {
  const { tipos } = useApp();
  const [i, setI] = useState(0);
  const p = PANTALLAS[i];
  const ultima = i === PANTALLAS.length - 1;
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-white" role="dialog" aria-modal="true" aria-labelledby="bienvenida-titulo">
      <div className="mx-auto flex min-h-0 w-full max-w-md flex-1 flex-col px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <IconoMarca className="h-11 w-11 text-lg" />
            <div>
              <p className="text-2xl font-black leading-none tracking-[-0.04em] text-slate-900">{NOMBRE_APP}</p>
              <p className="mt-1 text-sm font-semibold text-primario">{LEMA}</p>
            </div>
          </div>
          {!ultima && (
            <button type="button" onClick={onTerminar} className="min-h-12 shrink-0 px-2 text-[15px] font-semibold text-slate-500">
              Saltar
            </button>
          )}
        </div>
        <div className={`flex min-h-0 flex-1 flex-col items-center text-center ${p.oficios ? "overflow-y-auto" : "justify-center"}`}>
          {!p.oficios && (
            <div className="flex h-32 w-32 shrink-0 items-center justify-center rounded-[2rem] bg-primario-claro text-6xl" aria-hidden>
              {p.emoji}
            </div>
          )}
          <p className={`${p.oficios ? "mt-2" : "mt-8"} text-sm font-bold uppercase tracking-wide text-primario`}>
            Paso {i + 1} de {PANTALLAS.length}
          </p>
          <h1 id="bienvenida-titulo" className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
            {p.titulo}
          </h1>
          <p className="mt-3 max-w-xs text-lg text-slate-600">{p.texto}</p>
          {p.oficios && (
            <div className="mt-5 w-full pb-2 text-left">
              <SelectorOficios compacto />
            </div>
          )}
        </div>
        <div className="my-5 flex justify-center gap-2" aria-hidden>
          {PANTALLAS.map((_, j) => (
            <span key={j} className={`h-2.5 rounded-full transition-all ${j === i ? "w-8 bg-primario" : "w-2.5 bg-slate-200"}`} />
          ))}
        </div>
        <Boton className="w-full" onClick={() => (ultima ? onTerminar() : setI(i + 1))}>
          {ultima ? "Empezar" : p.oficios && tipos.length === 0 ? "Lo hago después" : "Siguiente"}
        </Boton>
      </div>
    </div>
  );
}
