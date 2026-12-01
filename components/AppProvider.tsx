"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { aNumero, calcularCobro, calcularTotales, normalizarTipo, numeroDocumento, redondear, totalCotizacion } from "@/lib/calculos";
import { nuevoId } from "@/lib/id";
import { tiposDeOficio } from "@/lib/oficios";
import { CLAVES, escribir, leer, type Respaldo } from "@/lib/storage";
import type { Borrador, Cotizacion, Negocio, Pago, TipoTrabajo } from "@/lib/tipos";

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
  /** Agrega los trabajos de ejemplo de un oficio (sin repetir los que ya tiene). Devuelve cuántos agregó. */
  agregarOficio: (oficioId: string) => number;
  crearCotizacion: (b: Borrador) => Cotizacion | null;
  actualizarCotizacion: (id: string, cambios: Partial<Cotizacion>) => void;
  borrarCotizacion: (id: string) => void;
  /** Convierte una cotización en factura (sin valor fiscal). */
  facturar: (id: string) => Cotizacion | null;
  registrarPago: (id: string, monto: number, nota: string) => Pago | null;
  borrarPago: (id: string, pagoId: string) => void;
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

function sinAcentos(s: string) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [cargado, setCargado] = useState(false);
  const [negocio, setNegocio] = useState<Negocio | null>(null);
  const [tipos, setTipos] = useState<TipoTrabajo[]>([]);
  const [preciosEditados, setPreciosEditados] = useState(false);
  const [cotizaciones, setCotizaciones] = useState<Cotizacion[]>([]);
  const [aviso, setAviso] = useState<Ctx["aviso"]>(null);
  const contador = useRef(0);
  const contadorFac = useRef(0);
  const contadorRec = useRef(0);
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
    // Los precios guardados con la versión vieja (solo planchas) se pasan al formato nuevo.
    const guardados = leer<TipoTrabajo[] | null>(CLAVES.tipos, null);
    const t = Array.isArray(guardados) ? guardados.map(normalizarTipo) : [];
    if (Array.isArray(guardados) && JSON.stringify(t) !== JSON.stringify(guardados)) escribir(CLAVES.tipos, t);
    const cs = leer<Cotizacion[]>(CLAVES.cotizaciones, []);
    contador.current = Number(leer<number>(CLAVES.contador, 0)) || 0;
    contadorFac.current = Number(leer<number>(CLAVES.contadorFac, 0)) || 0;
    contadorRec.current = Number(leer<number>(CLAVES.contadorRec, 0)) || 0;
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

  const agregarOficio = useCallback(
    (oficioId: string) => {
      const existentes = new Set(tipos.map((t) => sinAcentos(t.nombre)));
      const nuevos = tiposDeOficio(oficioId).filter((t) => !existentes.has(sinAcentos(t.nombre)));
      if (nuevos.length) guardarTipos([...tipos, ...nuevos]);
      return nuevos.length;
    },
    [tipos, guardarTipos],
  );

  /** Guarda la lista completa; si no se puede, avisa y devuelve false. */
  const guardarCotizaciones = useCallback(
    (cs: Cotizacion[]) => {
      if (!escribir(CLAVES.cotizaciones, cs)) {
        avisar(ERROR_GUARDAR, "error");
        return false;
      }
      setCotizaciones(cs);
      return true;
    },
    [avisar],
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
        numero: numeroDocumento("COT", siguiente),
        fecha: new Date().toISOString(),
        estado: "Enviada",
        config,
        total: calcularTotales(b.partidas, b.extras, config).total,
      };
      if (!guardarCotizaciones([c, ...cotizaciones])) return null;
      contador.current = siguiente;
      escribir(CLAVES.contador, siguiente);
      return c;
    },
    [negocio, cotizaciones, guardarCotizaciones],
  );

  const actualizarCotizacion = useCallback(
    (id: string, cambios: Partial<Cotizacion>) => {
      guardarCotizaciones(cotizaciones.map((c) => (c.id === id ? { ...c, ...cambios } : c)));
    },
    [cotizaciones, guardarCotizaciones],
  );

  const borrarCotizacion = useCallback(
    (id: string) => {
      guardarCotizaciones(cotizaciones.filter((c) => c.id !== id));
    },
    [cotizaciones, guardarCotizaciones],
  );

  const facturar = useCallback(
    (id: string): Cotizacion | null => {
      const c = cotizaciones.find((x) => x.id === id);
      if (!c) return null;
      if (c.factura) return c;
      const siguiente = contadorFac.current + 1;
      const nueva: Cotizacion = { ...c, estado: "Aprobada", factura: { numero: numeroDocumento("FAC", siguiente), fecha: new Date().toISOString(), pagos: [] } };
      if (!guardarCotizaciones(cotizaciones.map((x) => (x.id === id ? nueva : x)))) return null;
      contadorFac.current = siguiente;
      escribir(CLAVES.contadorFac, siguiente);
      return nueva;
    },
    [cotizaciones, guardarCotizaciones],
  );

  const registrarPago = useCallback(
    (id: string, monto: number, nota: string): Pago | null => {
      const c = cotizaciones.find((x) => x.id === id);
      if (!c?.factura) return null;
      const cobro = calcularCobro(totalCotizacion(c), c.factura.pagos);
      const valor = redondear(Math.min(aNumero(monto), cobro.pendiente));
      if (valor <= 0) return null;
      const siguiente = contadorRec.current + 1;
      const pago: Pago = { id: nuevoId(), recibo: numeroDocumento("REC", siguiente), fecha: new Date().toISOString(), monto: valor, nota: nota.trim().slice(0, 80) };
      const nueva: Cotizacion = { ...c, factura: { ...c.factura, pagos: [...c.factura.pagos, pago] } };
      if (!guardarCotizaciones(cotizaciones.map((x) => (x.id === id ? nueva : x)))) return null;
      contadorRec.current = siguiente;
      escribir(CLAVES.contadorRec, siguiente);
      return pago;
    },
    [cotizaciones, guardarCotizaciones],
  );

  const borrarPago = useCallback(
    (id: string, pagoId: string) => {
      guardarCotizaciones(
        cotizaciones.map((c) => (c.id === id && c.factura ? { ...c, factura: { ...c.factura, pagos: c.factura.pagos.filter((p) => p.id !== pagoId) } } : c)),
      );
    },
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
      contadorFac: contadorFac.current,
      contadorRec: contadorRec.current,
      borrador: leer<Borrador | null>(CLAVES.borrador, null),
    }),
    [negocio, tipos, preciosEditados, cotizaciones],
  );

  const importarRespaldo = useCallback(
    (r: Respaldo) => {
      const tiposNuevos = r.tipos.map(normalizarTipo);
      const ok = [
        escribir(CLAVES.negocio, r.negocio),
        escribir(CLAVES.tipos, tiposNuevos),
        escribir(CLAVES.preciosEditados, r.preciosEditados),
        escribir(CLAVES.cotizaciones, r.cotizaciones),
        escribir(CLAVES.contador, r.contador),
        escribir(CLAVES.contadorFac, r.contadorFac),
        escribir(CLAVES.contadorRec, r.contadorRec),
        r.borrador ? escribir(CLAVES.borrador, r.borrador) : true,
      ].every(Boolean);
      setNegocio(r.negocio);
      setTipos(tiposNuevos);
      setPreciosEditados(r.preciosEditados);
      setCotizaciones(r.cotizaciones);
      contador.current = r.contador;
      contadorFac.current = r.contadorFac;
      contadorRec.current = r.contadorRec;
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
      agregarOficio,
      crearCotizacion,
      actualizarCotizacion,
      borrarCotizacion,
      facturar,
      registrarPago,
      borrarPago,
      exportarRespaldo,
      importarRespaldo,
      aviso,
      avisar,
    }),
    [
      cargado,
      negocio,
      negocioListo,
      tipos,
      preciosEditados,
      cotizaciones,
      guardarNegocio,
      guardarTipos,
      agregarOficio,
      crearCotizacion,
      actualizarCotizacion,
      borrarCotizacion,
      facturar,
      registrarPago,
      borrarPago,
      exportarRespaldo,
      importarRespaldo,
      aviso,
      avisar,
    ],
  );

  return <AppCtx.Provider value={valor}>{children}</AppCtx.Provider>;
}
