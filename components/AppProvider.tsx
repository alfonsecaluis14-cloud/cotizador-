"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { numeroCotizacion, calcularTotales } from "@/lib/calculos";
import { tiposPorDefecto } from "@/lib/defaults";
import { nuevoId } from "@/lib/id";
import { CLAVES, escribir, leer, type Respaldo } from "@/lib/storage";
import type { Borrador, Cotizacion, Negocio, TipoTrabajo } from "@/lib/tipos";

type TipoAviso = "ok" | "error";

interface Ctx {
  cargado: boolean;
  negocio: Negocio | null;
  negocioListo: boolean;
  tipos: TipoTrabajo[];
  preciosEditados: boolean;
  cotizaciones: Cotizacion[];
  guardarNegocio: (n: Negocio) => void;
  guardarTipos: (t: TipoTrabajo[], preciosCambiados?: boolean) => void;
  crearCotizacion: (b: Borrador) => Cotizacion | null;
  actualizarCotizacion: (id: string, cambios: Partial<Cotizacion>) => void;
  borrarCotizacion: (id: string) => void;
  exportarRespaldo: () => Respaldo;
  importarRespaldo: (r: Respaldo) => void;
  aviso: { texto: string; tipo: TipoAviso } | null;
  avisar: (texto: string, tipo?: TipoAviso) => void;
}

const AppCtx = createContext<Ctx | null>(null);

export function useApp(): Ctx {
  const c = useContext(AppCtx);
  if (!c) throw new Error("useApp fuera de AppProvider");
  return c;
}

const ERROR_GUARDAR = "No se pudo guardar. Puede que tu celular no tenga espacio para el navegador.";

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [cargado, setCargado] = useState(false);
  const [negocio, setNegocio] = useState<Negocio | null>(null);
  const [tipos, setTipos] = useState<TipoTrabajo[]>([]);
  const [preciosEditados, setPreciosEditados] = useState(false);
  const [cotizaciones, setCotizaciones] = useState<Cotizacion[]>([]);
  const [aviso, setAviso] = useState<Ctx["aviso"]>(null);
  const contador = useRef(0);
  const timerAviso = useRef<ReturnType<typeof setTimeout> | null>(null);

  const avisar = useCallback((texto: string, tipo: TipoAviso = "ok") => {
    setAviso({ texto, tipo });
    if (timerAviso.current) clearTimeout(timerAviso.current);
    timerAviso.current = setTimeout(() => setAviso(null), tipo === "error" ? 5000 : 2500);
  }, []);

  const guardar = useCallback(
    (clave: string, valor: unknown) => {
      if (!escribir(clave, valor)) avisar(ERROR_GUARDAR, "error");
    },
    [avisar],
  );

  useEffect(() => {
    const n = leer<Negocio | null>(CLAVES.negocio, null);
    let t = leer<TipoTrabajo[] | null>(CLAVES.tipos, null);
    if (!Array.isArray(t)) {
      t = tiposPorDefecto();
      escribir(CLAVES.tipos, t);
    }
    const cs = leer<Cotizacion[]>(CLAVES.cotizaciones, []);
    contador.current = Number(leer<number>(CLAVES.contador, 0)) || 0;
    setNegocio(n);
    setTipos(t);
    setPreciosEditados(Boolean(leer<boolean>(CLAVES.preciosEditados, false)));
    setCotizaciones(Array.isArray(cs) ? cs : []);
    setCargado(true);
  }, []);

  const guardarNegocio = useCallback(
    (n: Negocio) => {
      setNegocio(n);
      guardar(CLAVES.negocio, n);
    },
    [guardar],
  );

  const guardarTipos = useCallback(
    (t: TipoTrabajo[], preciosCambiados = false) => {
      setTipos(t);
      guardar(CLAVES.tipos, t);
      if (preciosCambiados) {
        setPreciosEditados(true);
        guardar(CLAVES.preciosEditados, true);
      }
    },
    [guardar],
  );

  const guardarCotizaciones = useCallback(
    (cs: Cotizacion[]) => {
      setCotizaciones(cs);
      guardar(CLAVES.cotizaciones, cs);
    },
    [guardar],
  );

  const crearCotizacion = useCallback(
    (b: Borrador): Cotizacion | null => {
      if (!negocio) return null;
      const config = {
        moneda: negocio.moneda,
        itbisActivo: negocio.itbisActivo,
        itbisPct: negocio.itbisPct,
        anticipoPct: negocio.anticipoPct,
        validezDias: negocio.validezDias,
        condiciones: negocio.condiciones,
      };
      const siguiente = contador.current + 1;
      const c: Cotizacion = {
        ...structuredClone(b),
        id: nuevoId(),
        numero: numeroCotizacion(siguiente),
        fecha: new Date().toISOString(),
        estado: "Enviada",
        config,
        total: calcularTotales(b.partidas, b.extras, config).total,
      };
      const lista = [c, ...cotizaciones];
      if (!escribir(CLAVES.cotizaciones, lista)) {
        avisar(ERROR_GUARDAR, "error");
        return null;
      }
      contador.current = siguiente;
      escribir(CLAVES.contador, siguiente);
      setCotizaciones(lista);
      return c;
    },
    [negocio, cotizaciones, avisar],
  );

  const actualizarCotizacion = useCallback(
    (id: string, cambios: Partial<Cotizacion>) => {
      guardarCotizaciones(cotizaciones.map((c) => (c.id === id ? { ...c, ...cambios } : c)));
    },
    [cotizaciones, guardarCotizaciones],
  );

  const borrarCotizacion = useCallback(
    (id: string) => guardarCotizaciones(cotizaciones.filter((c) => c.id !== id)),
    [cotizaciones, guardarCotizaciones],
  );

  const exportarRespaldo = useCallback(
    (): Respaldo => ({
      app: "cotizador-pro",
      version: 1,
      exportadoEl: new Date().toISOString(),
      negocio,
      tipos,
      preciosEditados,
      cotizaciones,
      contador: contador.current,
      borrador: leer<Borrador | null>(CLAVES.borrador, null),
    }),
    [negocio, tipos, preciosEditados, cotizaciones],
  );

  const importarRespaldo = useCallback(
    (r: Respaldo) => {
      const ok = [
        escribir(CLAVES.negocio, r.negocio),
        escribir(CLAVES.tipos, r.tipos),
        escribir(CLAVES.preciosEditados, r.preciosEditados),
        escribir(CLAVES.cotizaciones, r.cotizaciones),
        escribir(CLAVES.contador, r.contador),
        r.borrador ? escribir(CLAVES.borrador, r.borrador) : true,
      ].every(Boolean);
      setNegocio(r.negocio);
      setTipos(r.tipos);
      setPreciosEditados(r.preciosEditados);
      setCotizaciones(r.cotizaciones);
      contador.current = r.contador;
      avisar(ok ? "Respaldo importado" : ERROR_GUARDAR, ok ? "ok" : "error");
    },
    [avisar],
  );

  const negocioListo = !!negocio && negocio.nombre.trim() !== "" && negocio.whatsapp.trim() !== "";

  const valor = useMemo<Ctx>(
    () => ({
      cargado,
      negocio,
      negocioListo,
      tipos,
      preciosEditados,
      cotizaciones,
      guardarNegocio,
      guardarTipos,
      crearCotizacion,
      actualizarCotizacion,
      borrarCotizacion,
      exportarRespaldo,
      importarRespaldo,
      aviso,
      avisar,
    }),
    [cargado, negocio, negocioListo, tipos, preciosEditados, cotizaciones, guardarNegocio, guardarTipos, crearCotizacion, actualizarCotizacion, borrarCotizacion, exportarRespaldo, importarRespaldo, aviso, avisar],
  );

  return <AppCtx.Provider value={valor}>{children}</AppCtx.Provider>;
}
