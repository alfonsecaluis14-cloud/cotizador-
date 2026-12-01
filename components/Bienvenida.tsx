"use client";

import { useState } from "react";
import { Boton } from "./ui";

const PANTALLAS = [
  {
    emoji: "🏢",
    titulo: "Pon tu negocio y tu logo",
    texto: "Tu nombre, tu WhatsApp y tu logo salen en cada cotización. Así el cliente ve que eres un negocio serio.",
  },
  {
    emoji: "💲",
    titulo: "Ajusta tus precios",
    texto: "La app trae precios de ejemplo. Cámbialos por los tuyos: mano de obra y materiales por m² o metro lineal.",
  },
  {
    emoji: "📲",
    titulo: "Haz tu primera cotización",
    texto: "Pon las medidas, revisa el total y mándala por WhatsApp. Si quieres practicar, toca “Hacer cotización de ejemplo”.",
  },
];

/** 3 pantallas cortas la primera vez que se abre la app. */
export function Bienvenida({ onTerminar }: { onTerminar: () => void }) {
  const [i, setI] = useState(0);
  const p = PANTALLAS[i];
  const ultima = i === PANTALLAS.length - 1;
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-white" role="dialog" aria-modal="true" aria-labelledby="bienvenida-titulo">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-6">
        <div className="flex justify-end">
          {!ultima && (
            <button type="button" onClick={onTerminar} className="min-h-12 px-2 text-[15px] font-semibold text-slate-500">
              Saltar
            </button>
          )}
        </div>
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <div className="flex h-32 w-32 items-center justify-center rounded-[2rem] bg-primario-claro text-6xl" aria-hidden>
            {p.emoji}
          </div>
          <p className="mt-8 text-sm font-bold uppercase tracking-wide text-primario">
            Paso {i + 1} de {PANTALLAS.length}
          </p>
          <h1 id="bienvenida-titulo" className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
            {p.titulo}
          </h1>
          <p className="mt-3 max-w-xs text-lg text-slate-600">{p.texto}</p>
        </div>
        <div className="mb-6 flex justify-center gap-2" aria-hidden>
          {PANTALLAS.map((_, j) => (
            <span key={j} className={`h-2.5 rounded-full transition-all ${j === i ? "w-8 bg-primario" : "w-2.5 bg-slate-200"}`} />
          ))}
        </div>
        <Boton className="w-full" onClick={() => (ultima ? onTerminar() : setI(i + 1))}>
          {ultima ? "Empezar" : "Siguiente"}
        </Boton>
      </div>
    </div>
  );
}
