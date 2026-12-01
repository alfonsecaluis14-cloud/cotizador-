"use client";

import { useEffect, useId, useRef, useState } from "react";
import { aNumero } from "@/lib/calculos";

export function Encabezado({ titulo, subtitulo, accion }: { titulo: string; subtitulo?: string; accion?: React.ReactNode }) {
  return (
    <header className="flex items-end justify-between gap-3 px-4 pb-3 pt-5">
      <div className="min-w-0">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">{titulo}</h1>
        {subtitulo && <p className="mt-0.5 truncate text-[15px] text-slate-500">{subtitulo}</p>}
      </div>
      {accion}
    </header>
  );
}

export function Tarjeta({ titulo, children, className = "", accion }: { titulo?: string; children: React.ReactNode; className?: string; accion?: React.ReactNode }) {
  return (
    <section className={`mx-4 mb-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm ${className}`}>
      {(titulo || accion) && (
        <div className="mb-3 flex items-center justify-between gap-2">
          {titulo && <h2 className="text-lg font-bold text-slate-900">{titulo}</h2>}
          {accion}
        </div>
      )}
      {children}
    </section>
  );
}

const claseInput =
  "block h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900 placeholder:text-slate-400 focus:border-primario focus:outline-none focus:ring-2 focus:ring-primario/30";

export function Campo({ etiqueta, ayuda, children, className = "" }: { etiqueta: string; ayuda?: string; children: (id: string) => React.ReactNode; className?: string }) {
  const id = useId();
  return (
    <div className={`mb-3 ${className}`}>
      <label htmlFor={id} className="mb-1 block text-[15px] font-semibold text-slate-700">
        {etiqueta}
      </label>
      {children(id)}
      {ayuda && <p className="mt-1 text-sm text-slate-500">{ayuda}</p>}
    </div>
  );
}

type InputProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange" | "value"> & {
  valor: string;
  onValor: (v: string) => void;
};

export function Texto({ valor, onValor, className = "", ...resto }: InputProps) {
  return <input {...resto} value={valor} onChange={(e) => onValor(e.target.value)} className={`${claseInput} ${className}`} />;
}

/** Campo numérico que guarda el texto tal cual (para borradores). */
export function NumeroTexto({ valor, onValor, className = "", ...resto }: InputProps) {
  return (
    <input
      {...resto}
      type="text"
      inputMode="decimal"
      autoComplete="off"
      value={valor}
      onChange={(e) => onValor(e.target.value.replace(/[^0-9.,]/g, ""))}
      onFocus={(e) => e.currentTarget.select()}
      className={`${claseInput} ${className}`}
    />
  );
}

function mostrarNumero(n: number | null | undefined, decimales: number): string {
  if (!n) return "";
  return String(Math.round(n * 10 ** decimales) / 10 ** decimales);
}

/** Campo numérico que devuelve un número (para configuración y precios). */
export function Numero({
  valor,
  onValor,
  decimales = 2,
  id,
  placeholder,
  sufijo,
  prefijo,
  etiqueta,
}: {
  valor: number | null;
  onValor: (n: number) => void;
  decimales?: number;
  id?: string;
  placeholder?: string;
  sufijo?: string;
  prefijo?: string;
  /** Nombre para lectores de pantalla cuando no hay <label> visible. */
  etiqueta?: string;
}) {
  const [txt, setTxt] = useState(mostrarNumero(valor, decimales));
  const ultimo = useRef(valor);
  useEffect(() => {
    // Si el valor cambia desde afuera (botones, importar), actualiza el texto.
    if (valor !== ultimo.current) {
      ultimo.current = valor;
      setTxt(mostrarNumero(valor, decimales));
    }
  }, [valor, decimales]);
  return (
    <div className="relative">
      {prefijo && <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">{prefijo}</span>}
      <input
        id={id}
        aria-label={etiqueta}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        placeholder={placeholder ?? "0"}
        value={txt}
        onFocus={(e) => e.currentTarget.select()}
        onChange={(e) => {
          const t = e.target.value.replace(/[^0-9.,]/g, "");
          setTxt(t);
          const n = aNumero(t);
          ultimo.current = n;
          onValor(n);
        }}
        className={`${claseInput} ${prefijo ? "pl-12" : ""} ${sufijo ? "pr-12" : ""}`}
      />
      {sufijo && <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-500">{sufijo}</span>}
    </div>
  );
}

export function AreaTexto({ valor, onValor, id, filas = 4, placeholder }: { valor: string; onValor: (v: string) => void; id?: string; filas?: number; placeholder?: string }) {
  return (
    <textarea
      id={id}
      rows={filas}
      value={valor}
      placeholder={placeholder}
      onChange={(e) => onValor(e.target.value)}
      className="block w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-primario focus:outline-none focus:ring-2 focus:ring-primario/30"
    />
  );
}

type Variante = "primario" | "secundario" | "peligro" | "whatsapp" | "fantasma";
const variantes: Record<Variante, string> = {
  primario: "bg-primario text-white active:bg-primario-oscuro",
  secundario: "border border-slate-300 bg-white text-slate-800 active:bg-slate-100",
  peligro: "bg-red-600 text-white active:bg-red-700",
  whatsapp: "bg-[#25D366] text-white active:bg-[#1da851]",
  fantasma: "text-primario active:bg-primario-claro",
};

export function Boton({
  variante = "primario",
  className = "",
  children,
  ...resto
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variante?: Variante }) {
  return (
    <button
      type="button"
      {...resto}
      className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 text-base font-bold transition-colors disabled:opacity-50 ${variantes[variante]} ${className}`}
    >
      {children}
    </button>
  );
}

export function Interruptor({ activo, onCambio, etiqueta, ayuda }: { activo: boolean; onCambio: (v: boolean) => void; etiqueta: string; ayuda?: string }) {
  return (
    <button type="button" role="switch" aria-checked={activo} onClick={() => onCambio(!activo)} className="mb-3 flex min-h-12 w-full items-center justify-between gap-3 text-left">
      <span>
        <span className="block text-[15px] font-semibold text-slate-800">{etiqueta}</span>
        {ayuda && <span className="block text-sm text-slate-500">{ayuda}</span>}
      </span>
      <span className={`relative h-8 w-14 shrink-0 rounded-full transition-colors ${activo ? "bg-primario" : "bg-slate-300"}`}>
        <span className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${activo ? "left-7" : "left-1"}`} />
      </span>
    </button>
  );
}

export function Segmentado<T extends string>({
  opciones,
  valor,
  onCambio,
  etiqueta,
}: {
  opciones: { valor: T; texto: string; clase?: string }[];
  valor: T;
  onCambio: (v: T) => void;
  etiqueta?: string;
}) {
  return (
    <div role="radiogroup" aria-label={etiqueta} className="flex w-full rounded-xl bg-slate-100 p-1">
      {opciones.map((o) => {
        const activo = o.valor === valor;
        return (
          <button
            key={o.valor}
            type="button"
            role="radio"
            aria-checked={activo}
            onClick={() => onCambio(o.valor)}
            className={`min-h-10 flex-1 whitespace-nowrap rounded-lg px-1 text-[15px] font-semibold ${
              activo ? (o.clase ?? "bg-white text-slate-900 shadow-sm") : "text-slate-500"
            }`}
          >
            {o.texto}
          </button>
        );
      })}
    </div>
  );
}

export function Dialogo({
  abierto,
  titulo,
  mensaje,
  textoConfirmar = "Sí, seguir",
  textoCancelar = "Cancelar",
  peligro = false,
  onConfirmar,
  onCancelar,
}: {
  abierto: boolean;
  titulo: string;
  mensaje?: React.ReactNode;
  textoConfirmar?: string;
  textoCancelar?: string;
  peligro?: boolean;
  onConfirmar: () => void;
  onCancelar: () => void;
}) {
  useEffect(() => {
    if (!abierto) return;
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && onCancelar();
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [abierto, onCancelar]);
  if (!abierto) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center" onClick={onCancelar}>
      <div role="alertdialog" aria-modal="true" aria-labelledby="dlg-titulo" className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <h2 id="dlg-titulo" className="text-lg font-bold text-slate-900">
          {titulo}
        </h2>
        {mensaje && <div className="mt-2 text-[15px] text-slate-600">{mensaje}</div>}
        <div className="mt-5 flex flex-col gap-2">
          <Boton variante={peligro ? "peligro" : "primario"} onClick={onConfirmar}>
            {textoConfirmar}
          </Boton>
          <Boton variante="secundario" onClick={onCancelar}>
            {textoCancelar}
          </Boton>
        </div>
      </div>
    </div>
  );
}

export function Icono({ d, className = "" }: { d: string; className?: string }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d={d} />
    </svg>
  );
}

export const ICONOS = {
  basura: "M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14",
  arriba: "M12 19V5M5 12l7-7 7 7",
  abajo: "M12 5v14M19 12l-7 7-7-7",
  mas: "M12 5v14M5 12h14",
  descargar: "M12 3v12M7 10l5 5 5-5M5 21h14",
  copiar: "M9 9h11v11H9zM5 15H4V4h11v1",
  lapiz: "M4 20h4L19 9l-4-4L4 16v4z",
  whatsapp:
    "M3 21l1.7-5A9 9 0 1 1 8 19.3L3 21zM9 8.5c0 3.5 3 6.5 6.5 6.5l1.5-1.5-2-1-1 1c-1.2-.5-2.5-1.8-3-3l1-1-1-2L9 8.5z",
};
