import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { Config, Estado, Fecha, Quincena } from "./tipos";
import { cambiar, leer } from "./datos/db";
import { fechaLocal } from "./logica/fechas";
import { dinero, paisDe, type Pais } from "./logica/moneda";

let hoyFijo: Fecha | null = null;
/** Solo para revisar pantallas en desarrollo. */
export const fijarHoy = (f: Fecha) => {
  hoyFijo = f;
};
export const hoyEs = () => hoyFijo ?? fechaLocal();

interface Contexto {
  estado: Estado;
  hoy: Fecha;
  /**
   * Devuelve false si no se pudo guardar (y ya avisó).
   * Con `alInstante` la pantalla cambia sin esperar al guardado, y vuelve atrás si falla.
   */
  guardar: (fn: (e: Estado) => Estado, alInstante?: boolean) => Promise<boolean>;
  avisar: (texto: string) => void;
}

const Ctx = createContext<Contexto | null>(null);

export function Proveedor({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<Estado | null>(null);
  const [error, setError] = useState(false);
  const [hoy, setHoy] = useState(hoyEs);
  const [aviso, setAviso] = useState("");
  const enCurso = useRef(0);
  const reloj = useRef<ReturnType<typeof setTimeout>>(undefined);

  const avisar = useCallback((t: string) => {
    clearTimeout(reloj.current);
    setAviso(t);
    reloj.current = setTimeout(() => setAviso(""), 4500);
  }, []);

  useEffect(() => {
    const cargar = () => leer().then(setEstado, () => setError(true));
    // Al volver a la app puede ser otro día, o haber cambios de otra ventana.
    const alVolver = () => {
      if (document.visibilityState !== "visible") return;
      setHoy(hoyEs());
      void cargar();
    };
    void cargar();
    document.addEventListener("visibilitychange", alVolver);
    const cada = setInterval(() => setHoy(hoyEs()), 20_000);
    return () => {
      document.removeEventListener("visibilitychange", alVolver);
      clearInterval(cada);
    };
  }, []);

  const guardar = useCallback(
    async (fn: (e: Estado) => Estado, alInstante = false) => {
      enCurso.current++;
      if (alInstante) setEstado((e) => e && fn(e));
      try {
        const nuevo = await cambiar(fn);
        // Con varios toques seguidos, solo el último guardado trae todo.
        if (--enCurso.current === 0 || !alInstante) setEstado(nuevo);
        return true;
      } catch {
        enCurso.current--;
        if (alInstante) leer().then(setEstado, () => {});
        avisar("No se pudo guardar. Revisa si tu teléfono tiene espacio e intenta otra vez.");
        return false;
      }
    },
    [avisar],
  );

  if (error)
    return (
      <main className="mx-auto max-w-md p-6">
        <h1 className="text-2xl font-bold">No pudimos abrir tus datos</h1>
        <p className="mt-3">
          Rinde guarda todo en este teléfono y el navegador no lo está permitiendo. Ábrela fuera del modo incógnito e intenta otra vez.
        </p>
      </main>
    );
  if (!estado) return null;

  return (
    <Ctx.Provider value={{ estado, hoy, guardar, avisar }}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+0.75rem)] z-50 px-4">
        {aviso && <p className="mx-auto max-w-md rounded-2xl bg-tinta px-5 py-4 text-crema shadow-lg">{aviso}</p>}
      </div>
    </Ctx.Provider>
  );
}

export function useApp() {
  const c = useContext(Ctx);
  if (!c) throw new Error("Falta Proveedor");
  return c;
}

/** Para las pantallas que solo existen después de la configuración inicial. */
export function useQuincena() {
  const app = useApp();
  const config = app.estado.config as Config;
  const q = app.estado.quincenas.at(-1) as Quincena;
  const pais: Pais = paisDe(config.pais);
  return {
    ...app,
    config,
    q,
    pais,
    $: (c: number) => dinero(c, pais),
    guardarQuincena: (fn: (q: Quincena) => Quincena, alInstante = false) =>
      app.guardar((e) => ({ ...e, quincenas: [...e.quincenas.slice(0, -1), fn(e.quincenas.at(-1)!)] }), alInstante),
  };
}
