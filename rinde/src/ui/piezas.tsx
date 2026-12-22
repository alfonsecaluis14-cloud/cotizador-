import { ArrowLeft } from "lucide-react";
import { useEffect, useId, useRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { limpiar, mostrarCrudo, type Pais } from "../logica/moneda";

type Tono = "verde" | "claro" | "texto" | "alerta";
const TONOS: Record<Tono, string> = {
  verde: "bg-verde text-white active:bg-hondo",
  claro: "border-2 border-verde text-hondo bg-crema active:bg-brote",
  texto: "text-hondo underline underline-offset-4 active:bg-masa",
  alerta: "bg-tostado text-white active:opacity-90",
};

export function Boton({ tono = "verde", className = "", ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { tono?: Tono }) {
  return (
    <button
      type="button"
      {...p}
      className={`flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl px-5 py-3 text-center font-semibold leading-tight disabled:opacity-45 ${TONOS[tono]} ${className}`}
    />
  );
}

export function Titulo({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  // Al cambiar de pantalla el lector de pantalla empieza por el título.
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);
  return (
    <h1 ref={ref} tabIndex={-1} className={`text-balance text-[1.7rem] font-bold leading-[1.12] tracking-tight ${className}`}>
      {children}
    </h1>
  );
}

export function Atras({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label="Volver" className="-ml-3 grid size-12 place-items-center rounded-full active:bg-masa">
      <ArrowLeft aria-hidden />
    </button>
  );
}

export function CampoMonto(p: {
  etiqueta: string;
  valor: string;
  onCambio: (crudo: string) => void;
  pais: Pais;
  grande?: boolean;
  ayuda?: string;
  error?: string;
  autoFocus?: boolean;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-semibold">{p.etiqueta}</label>
      <div className={`flex items-center gap-2 rounded-2xl border-2 bg-white px-4 focus-within:border-verde ${p.error ? "border-tostado" : "border-linea"} ${p.grande ? "min-h-20 text-[2rem] font-bold" : "min-h-14 text-xl"}`}>
        <span aria-hidden className="text-suave">{p.pais.simbolo}</span>
        <input
          id={id}
          className="cifra w-full min-w-0 bg-transparent py-2 outline-none"
          inputMode={p.pais.decimales ? "decimal" : "numeric"}
          autoComplete="off"
          autoFocus={p.autoFocus}
          placeholder="0"
          value={mostrarCrudo(p.valor, p.pais)}
          onChange={(e) => p.onCambio(limpiar(e.target.value, p.pais))}
          aria-invalid={!!p.error}
          aria-describedby={p.error || p.ayuda ? `${id}-a` : undefined}
        />
      </div>
      {(p.error || p.ayuda) && (
        <p id={`${id}-a`} role={p.error ? "alert" : undefined} className={`mt-2 ${p.error ? "font-semibold text-tostado" : "text-suave"}`}>{p.error || p.ayuda}</p>
      )}
    </div>
  );
}

export function CampoTexto(p: { etiqueta: string; valor: string; onCambio: (v: string) => void; placeholder?: string }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-semibold">{p.etiqueta}</label>
      <input
        id={id}
        className="min-h-14 w-full rounded-2xl border-2 border-linea bg-white px-4 text-xl outline-none focus:border-verde"
        autoComplete="off"
        maxLength={40}
        placeholder={p.placeholder}
        value={p.valor}
        onChange={(e) => p.onCambio(e.target.value)}
      />
    </div>
  );
}

/** Opciones grandes de una sola respuesta. */
export function Opciones<T extends string | number>(p: {
  leyenda: string;
  opciones: { valor: T; texto: string; nota?: string }[];
  valor: T | null;
  onCambio: (v: T) => void;
  columnas?: string;
  leyendaVisible?: boolean;
}) {
  const nombre = useId();
  return (
    <fieldset>
      <legend className={p.leyendaVisible ? "mb-1.5 font-semibold" : "sr-only"}>{p.leyenda}</legend>
      <div className={`grid gap-2.5 ${p.columnas ?? ""}`}>
        {p.opciones.map((o) => (
          <label
            key={o.valor}
            className="relative flex min-h-14 cursor-pointer flex-col justify-center rounded-2xl border-2 border-linea bg-white px-4 py-2.5 leading-tight has-checked:border-verde has-checked:bg-brote has-focus-visible:outline-3 has-focus-visible:outline-offset-2"
          >
            <input type="radio" name={nombre} className="absolute inset-0 cursor-pointer opacity-0" checked={p.valor === o.valor} onChange={() => p.onCambio(o.valor)} />
            <span className="font-semibold">{o.texto}</span>
            {o.nota && <span className="text-[0.9rem] text-suave">{o.nota}</span>}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Casilla(p: { marcada: boolean; onCambio: (v: boolean) => void; titulo: string; monto: string; nota?: string; tachar?: boolean }) {
  return (
    <label className="flex min-h-14 cursor-pointer items-center gap-3.5 py-2">
      <input
        type="checkbox"
        checked={p.marcada}
        onChange={(e) => p.onCambio(e.target.checked)}
        className="size-7 shrink-0 accent-verde"
      />
      <span className="min-w-0 flex-1 leading-tight">
        <span className={`break-words ${p.tachar && p.marcada ? "text-suave line-through" : ""}`}>{p.titulo}</span>
        {p.nota && <span className="block text-[0.9rem] text-suave">{p.nota}</span>}
      </span>
      <span className="cifra font-semibold">{p.monto}</span>
    </label>
  );
}

export function Dialogo({ titulo, abierto, onCerrar, children }: { titulo: string; abierto: boolean; onCerrar: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    if (abierto && !ref.current?.open) ref.current?.showModal();
  }, [abierto]);
  if (!abierto) return null;
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault();
        onCerrar();
      }}
      onClose={onCerrar}
      className="mx-auto mt-auto mb-0 w-full max-w-md rounded-t-3xl bg-crema p-6 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] text-tinta sm:mb-auto sm:rounded-3xl"
    >
      <h2 id={id} className="text-2xl font-bold leading-tight">{titulo}</h2>
      <div className="mt-4 grid gap-4">{children}</div>
    </dialog>
  );
}
