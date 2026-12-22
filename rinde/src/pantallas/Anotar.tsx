import { Delete, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Categoria } from "../tipos";
import { hoyEs, useQuincena } from "../contexto";
import { animo, calcular } from "../logica/calculo";
import { diasEntre, fechaRelativa, sumarDias } from "../logica/fechas";
import { aCentavos, aCrudo, mostrarCrudo, teclear } from "../logica/moneda";
import { nuevoId } from "../logica/quincena";
import { volver } from "../ruta";
import { CATEGORIAS } from "../ui/categorias";
import { Atras, Boton } from "../ui/piezas";
import { mensaje } from "./Hoy";

const TECLAS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "decimal", "0", "borrar"];

export function Anotar({ id }: { id?: string }) {
  const { q, hoy, pais, $, guardarQuincena, avisar } = useQuincena();
  const original = q.gastos.find((g) => g.id === id);
  const [crudo, setCrudo] = useState(original ? aCrudo(original.monto) : "");
  const [cat, setCat] = useState<Categoria | null>(original?.categoria ?? null);
  const [fecha, setFecha] = useState(original?.fecha ?? null);
  const [error, setError] = useState("");
  const ocupado = useRef(false);

  const pulsar = (t: string) => {
    setError("");
    setCrudo((c) => teclear(c, t, pais));
  };

  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) pulsar(e.key);
      else if (e.key === "." || e.key === ",") pulsar("decimal");
      else if (e.key === "Backspace") pulsar("borrar");
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  });

  const ultimoDia = sumarDias(q.proximoCobro, -1);
  const cerrar = () => volver(id ? "/quincena" : "/");

  const guardar = async () => {
    if (!aCentavos(crudo)) return setError("Escribe cuánto gastaste.");
    if (!cat) return setError("Elige en qué fue.");
    if (ocupado.current) return;
    ocupado.current = true;
    // Si la quincena ya terminó, lo olvidado se anota en su último día.
    const hoyMismo = hoyEs();
    const dia = fecha ?? (hoyMismo > ultimoDia ? ultimoDia : hoyMismo);
    const gasto = { id: original?.id ?? nuevoId(), monto: aCentavos(crudo), categoria: cat, fecha: dia };
    const gastos = original ? q.gastos.map((g) => (g.id === gasto.id ? gasto : g)) : [...q.gastos, gasto];
    const ok = await guardarQuincena((x) => ({
      ...x,
      gastos: original ? x.gastos.map((g) => (g.id === gasto.id ? gasto : g)) : [...x.gastos, gasto],
    }));
    ocupado.current = false;
    if (!ok) return;
    const c = calcular({ ...q, gastos }, hoyMismo, pais.paso);
    const a = animo(c);
    if (original) avisar("Gasto actualizado.");
    else if (c.terminada) avisar("Anotado en la quincena que terminó.");
    else avisar(c.teQuedaHoy > 0 ? `Anotado. Hoy te quedan ${$(c.teQuedaHoy)}.` : `Anotado. ${mensaje(c, a, $)}`);
    cerrar();
  };

  const borrar = async () => {
    if (!(await guardarQuincena((x) => ({ ...x, gastos: x.gastos.filter((g) => g.id !== id) })))) return;
    avisar("Gasto borrado.");
    cerrar();
  };

  const topeFecha = hoy > ultimoDia ? ultimoDia : hoy;
  const dias = Math.max(1, diasEntre(q.desde, topeFecha) + 1);
  const pensado = mostrarCrudo(crudo, pais) || "0";

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-4 pt-[env(safe-area-inset-top)] pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">
      <header className="flex h-13 items-center gap-1 px-1">
        <Atras onClick={cerrar} />
        <h1 className="flex-1 text-lg font-bold">{original ? "Editar gasto" : "¿Cuánto gastaste?"}</h1>
        {original && (
          <button type="button" onClick={borrar} className="flex min-h-12 items-center gap-1.5 rounded-full px-3 font-semibold active:bg-masa"><Trash2 aria-hidden size={20} /> Borrar</button>
        )}
      </header>

      <p aria-live="polite" className={`cifra my-auto truncate py-1 text-center font-extrabold tracking-tight ${pensado.length > 9 ? "text-[2rem]" : "text-[2.9rem]"} leading-tight ${crudo ? "" : "text-suave/60"}`} data-prueba="monto">
        <span className="mr-1 text-[0.6em] font-bold">{pais.simbolo}</span>{pensado}
      </p>

      {original && (
        <label className="mb-3 flex items-center gap-3 font-semibold">
          Día
          <select className="min-h-12 flex-1 rounded-xl border-2 border-linea bg-white px-3 font-normal" value={fecha!} onChange={(e) => setFecha(e.target.value)}>
            {Array.from({ length: dias }, (_, i) => sumarDias(topeFecha, -i)).map((f) => <option key={f} value={f}>{fechaRelativa(f, hoy)}</option>)}
          </select>
        </label>
      )}

      <div role="group" aria-label="¿En qué fue?" className="grid grid-cols-4 gap-1.5">
        {CATEGORIAS.map(({ id: c, nombre, Icono }) => (
          <button
            key={c}
            type="button"
            aria-pressed={cat === c}
            onClick={() => { setCat(c); setError(""); }}
            className="flex min-h-[3.6rem] flex-col items-center justify-center gap-0.5 rounded-2xl border-2 border-transparent bg-masa text-[0.72rem] font-semibold leading-tight aria-pressed:border-verde aria-pressed:bg-hoja"
          >
            <Icono aria-hidden size={24} strokeWidth={2} />
            {nombre}
          </button>
        ))}
      </div>

      <div className="my-2 grid grid-cols-3">
        {TECLAS.map((t) =>
          t === "decimal" && !pais.decimales ? <span key={t} /> : (
            <button
              key={t}
              type="button"
              aria-label={t === "borrar" ? "Borrar número" : t === "decimal" ? "Centavos" : undefined}
              onClick={() => pulsar(t)}
              className="grid min-h-12 place-items-center rounded-2xl text-2xl font-semibold active:bg-masa"
            >
              {t === "borrar" ? <Delete aria-hidden /> : t === "decimal" ? (pais.miles === "," ? "." : ",") : t}
            </button>
          ),
        )}
      </div>

      {error && <p role="alert" className="pb-2 text-center font-semibold text-tostado">{error}</p>}
      <Boton onClick={guardar}>Guardar</Boton>
    </main>
  );
}
