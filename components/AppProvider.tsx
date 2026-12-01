"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { aNumero, calcularCobro, limpiarPrefijo, numeroDocumento, redondear, siguienteNumero, totalCotizacion } from "@/lib/calculos";
import { nuevoId } from "@/lib/id";
import { mayorNumeroUsado, migrarDocumentos, migrarServicios, VERSION_DATOS } from "@/lib/migracion";
import { normalizarCategoria, tiposDeOficio } from "@/lib/oficios";
import { APP_RESPALDO, CLAVES, escribir, leer, leerCrudo, type Respaldo } from "@/lib/storage";
import type { Borrador, Cotizacion, Factura, MetodoPago, Negocio, Numeracion, Pago, TipoTrabajo } from "@/lib/tipos";

type TipoAviso = "ok" | "error";

export const NUMERACION_POR_DEFECTO: Numeracion = { prefijoCot: "COT", inicioCot: 1, prefijoFac: "FAC", inicioFac: 1 };

export interface NuevoPago {
  monto: number;
  nota: string;
  metodo: MetodoPago;
  fecha: string; // ISO
}

interface Ctx {
  cargado: boolean;
  negocio: Negocio | null;
  negocioListo: boolean;
  tipos: TipoTrabajo[];
  preciosEditados: boolean;
  cotizaciones: Cotizacion[];
  facturas: Factura[];
  /** Copia automática de los datos antes de la actualización (texto JSON), o null. */
  respaldoPrevio: string | null;
  guardarNegocio: (n: Negocio) => void;
  guardarTipos: (t: TipoTrabajo[], preciosCambiados?: boolean) => void;
  agregarOficio: (oficioId: string) => number;
  crearCotizacion: (b: Borrador) => Cotizacion | null;
  /** Cambia una cotización (no anulada). Recalcula el total. */
  actualizarCotizacion: (id: string, cambios: Partial<Cotizacion>) => void;
  anularCotizacion: (id: string) => void;
  /** Convierte una cotización en factura (borrador editable, ya con su número). */
  facturar: (cotizacionId: string) => Factura | null;
  /** Cambia una factura que todavía no se ha emitido. */
  actualizarFactura: (id: string, cambios: Partial<Factura>) => boolean;
  emitirFactura: (id: string) => void;
  anularFactura: (id: string) => void;
  registrarPago: (facturaId: string, pago: NuevoPago) => Pago | null;
  borrarPago: (facturaId: string, pagoId: string) => void;
  /** Al enviar o descargar: la cotización Borrador pasa a Enviada; la factura se emite. */
  marcarEnviado: (doc: "cotizacion" | "factura", id: string) => void;
  /** Próximos números (para mostrarlos en Mi negocio). */
  proximos: { cot: string; fac: string };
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

/** Servicios en el formato actual, con su categoría normalizada (nombres viejos → nuevos). */
function prepararServicios(tipos: TipoTrabajo[]): TipoTrabajo[] {
  return migrarServicios(tipos).map((t) => ({ ...t, oficio: normalizarCategoria(t.oficio) }));
}

function numeracionDe(n: Negocio | null): Numeracion {
  return { ...NUMERACION_POR_DEFECTO, ...(n?.numeracion ?? {}) };
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [cargado, setCargado] = useState(false);
  const [negocio, setNegocio] = useState<Negocio | null>(null);
  const [tipos, setTipos] = useState<TipoTrabajo[]>([]);
  const [preciosEditados, setPreciosEditados] = useState(false);
  const [cotizaciones, setCotizaciones] = useState<Cotizacion[]>([]);
  const [facturas, setFacturas] = useState<Factura[]>([]);
  const [respaldoPrevio, setRespaldoPrevio] = useState<string | null>(null);
  const [aviso, setAviso] = useState<Ctx["aviso"]>(null);
  const [contadores, setContadores] = useState({ cot: 0, fac: 0 }); // para mostrar los próximos números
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
      const ok = escribir(clave, valor);
      if (!ok) avisar(ERROR_GUARDAR, "error");
      return ok;
    },
    [avisar],
  );

  const fijarContador = useCallback((tipo: "cot" | "fac", n: number) => {
    if (tipo === "cot") {
      contador.current = n;
      escribir(CLAVES.contador, n);
    } else {
      contadorFac.current = n;
      escribir(CLAVES.contadorFac, n);
    }
    setContadores({ cot: contador.current, fac: contadorFac.current });
  }, []);

  // ---------- Carga y migración ----------
  useEffect(() => {
    const version = Number(leer<number>(CLAVES.version, 1)) || 1;
    const tiposGuardados = leer<TipoTrabajo[] | null>(CLAVES.tipos, null);
    const cotsGuardadas = leer<Cotizacion[]>(CLAVES.cotizaciones, []);
    const facsGuardadas = leer<Factura[]>(CLAVES.facturas, []);
    const hayDatos = Array.isArray(tiposGuardados) || (Array.isArray(cotsGuardadas) && cotsGuardadas.length > 0);

    // Respaldo automático ANTES de tocar nada (una sola vez).
    if (version < VERSION_DATOS && hayDatos && !leerCrudo(CLAVES.respaldoAntesV2)) {
      const copia: Record<string, unknown> = { app: "cotizador-pro", nota: "Copia automática de Obrix antes de actualizar los datos", tipoRespaldo: "automatico-antes-de-actualizar", creadoEl: new Date().toISOString() };
      for (const k of [CLAVES.negocio, CLAVES.tipos, CLAVES.preciosEditados, CLAVES.cotizaciones, CLAVES.contador, CLAVES.contadorFac, CLAVES.contadorRec, CLAVES.borrador]) {
        copia[k] = leerCrudo(k);
      }
      escribir(CLAVES.respaldoAntesV2, copia);
    }

    const t = prepararServicios(Array.isArray(tiposGuardados) ? tiposGuardados : []);
    const { cotizaciones: cs, facturas: fs } = migrarDocumentos(
      Array.isArray(cotsGuardadas) ? cotsGuardadas : [],
      Array.isArray(facsGuardadas) ? facsGuardadas : [],
      nuevoId,
    );

    if (Array.isArray(tiposGuardados) && JSON.stringify(t) !== JSON.stringify(tiposGuardados)) escribir(CLAVES.tipos, t);
    if (version < VERSION_DATOS) {
      escribir(CLAVES.cotizaciones, cs);
      escribir(CLAVES.facturas, fs);
      escribir(CLAVES.version, VERSION_DATOS);
    }

    contador.current = Math.max(Number(leer<number>(CLAVES.contador, 0)) || 0, mayorNumeroUsado(cs.map((c) => c.numero)));
    contadorFac.current = Math.max(Number(leer<number>(CLAVES.contadorFac, 0)) || 0, mayorNumeroUsado(fs.map((f) => f.numero)));
    contadorRec.current = Math.max(Number(leer<number>(CLAVES.contadorRec, 0)) || 0, mayorNumeroUsado(fs.flatMap((f) => f.pagos.map((p) => p.recibo))));
    setContadores({ cot: contador.current, fac: contadorFac.current });

    setNegocio(leer<Negocio | null>(CLAVES.negocio, null));
    setTipos(t);
    setPreciosEditados(Boolean(leer<boolean>(CLAVES.preciosEditados, false)));
    setCotizaciones(cs);
    setFacturas(fs);
    setRespaldoPrevio(leerCrudo(CLAVES.respaldoAntesV2));
    setCargado(true);
  }, []);

  // ---------- Negocio y catálogo ----------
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

  // ---------- Guardado de documentos ----------
  const guardarCotizaciones = useCallback(
    (cs: Cotizacion[]) => {
      if (!guardar(CLAVES.cotizaciones, cs)) return false;
      setCotizaciones(cs);
      return true;
    },
    [guardar],
  );

  const guardarFacturas = useCallback(
    (fs: Factura[]) => {
      if (!guardar(CLAVES.facturas, fs)) return false;
      setFacturas(fs);
      return true;
    },
    [guardar],
  );

  // ---------- Cotizaciones ----------
  const crearCotizacion = useCallback(
    (b: Borrador): Cotizacion | null => {
      if (!negocio) return null;
      const num = numeracionDe(negocio);
      const n = siguienteNumero(contador.current, num.inicioCot);
      const config = {
        moneda: negocio.moneda,
        itbisActivo: negocio.itbisActivo,
        itbisPct: negocio.itbisPct,
        anticipoPct: negocio.anticipoPct,
        validezDias: negocio.validezDias,
        condiciones: negocio.condiciones,
      };
      const c: Cotizacion = {
        ...structuredClone(b),
        doc: "cotizacion",
        id: nuevoId(),
        numero: numeroDocumento(limpiarPrefijo(num.prefijoCot, "COT"), n),
        fecha: new Date().toISOString(),
        estado: "Borrador",
        config,
        total: redondear(totalCotizacion({ ...b, config })),
      };
      if (!guardarCotizaciones([c, ...cotizaciones])) return null;
      fijarContador("cot", n);
      return c;
    },
    [negocio, cotizaciones, guardarCotizaciones, fijarContador],
  );

  const actualizarCotizacion = useCallback(
    (id: string, cambios: Partial<Cotizacion>) => {
      guardarCotizaciones(
        cotizaciones.map((c) => {
          if (c.id !== id || c.anulada) return c;
          const nueva = { ...c, ...cambios };
          return { ...nueva, total: redondear(totalCotizacion(nueva)) };
        }),
      );
    },
    [cotizaciones, guardarCotizaciones],
  );

  const anularCotizacion = useCallback(
    (id: string) => {
      guardarCotizaciones(cotizaciones.map((c) => (c.id === id && !c.anulada ? { ...c, anulada: new Date().toISOString() } : c)));
    },
    [cotizaciones, guardarCotizaciones],
  );

  // ---------- Facturas ----------
  const facturar = useCallback(
    (cotizacionId: string): Factura | null => {
      const c = cotizaciones.find((x) => x.id === cotizacionId);
      if (!c || c.anulada) return null;
      const existente = c.facturaId ? facturas.find((f) => f.id === c.facturaId && !f.anulada) : undefined;
      if (existente) return existente;
      const num = numeracionDe(negocio);
      const n = siguienteNumero(contadorFac.current, num.inicioFac);
      const f: Factura = {
        doc: "factura",
        id: nuevoId(),
        numero: numeroDocumento(limpiarPrefijo(num.prefijoFac, "FAC"), n),
        fecha: new Date().toISOString(),
        cliente: structuredClone(c.cliente),
        partidas: structuredClone(c.partidas),
        extras: structuredClone(c.extras),
        desglosado: c.desglosado,
        incluirMateriales: c.incluirMateriales,
        config: structuredClone(c.config),
        total: c.total,
        cotizacionId: c.id,
        cotizacionNumero: c.numero,
        emitida: false,
        pagos: [],
      };
      if (!guardarFacturas([f, ...facturas])) return null;
      fijarContador("fac", n);
      guardarCotizaciones(cotizaciones.map((x) => (x.id === c.id ? { ...x, estado: "Aprobada", facturaId: f.id, facturaNumero: f.numero } : x)));
      return f;
    },
    [cotizaciones, facturas, negocio, guardarFacturas, guardarCotizaciones, fijarContador],
  );

  const actualizarFactura = useCallback(
    (id: string, cambios: Partial<Factura>) => {
      const f = facturas.find((x) => x.id === id);
      if (!f || f.anulada || f.emitida) return false;
      const nueva: Factura = { ...f, ...cambios, doc: "factura" };
      return guardarFacturas(facturas.map((x) => (x.id === id ? { ...nueva, total: redondear(totalCotizacion(nueva)) } : x)));
    },
    [facturas, guardarFacturas],
  );

  const emitirFactura = useCallback(
    (id: string) => {
      guardarFacturas(facturas.map((f) => (f.id === id && !f.anulada && !f.emitida ? { ...f, emitida: true, fecha: new Date().toISOString() } : f)));
    },
    [facturas, guardarFacturas],
  );

  const anularFactura = useCallback(
    (id: string) => {
      guardarFacturas(facturas.map((f) => (f.id === id && !f.anulada ? { ...f, anulada: new Date().toISOString() } : f)));
    },
    [facturas, guardarFacturas],
  );

  const registrarPago = useCallback(
    (facturaId: string, datos: NuevoPago): Pago | null => {
      const f = facturas.find((x) => x.id === facturaId);
      if (!f || f.anulada) return null;
      const cobro = calcularCobro(totalCotizacion(f), f.pagos);
      const valor = redondear(Math.min(aNumero(datos.monto), cobro.pendiente));
      if (valor <= 0) return null;
      const siguiente = contadorRec.current + 1;
      const pago: Pago = {
        id: nuevoId(),
        recibo: numeroDocumento("REC", siguiente),
        fecha: datos.fecha,
        monto: valor,
        nota: datos.nota.trim().slice(0, 80),
        metodo: datos.metodo,
      };
      // Registrar un pago emite la factura (ya no se puede editar).
      const nueva: Factura = { ...f, emitida: true, pagos: [...f.pagos, pago] };
      if (!guardarFacturas(facturas.map((x) => (x.id === facturaId ? nueva : x)))) return null;
      contadorRec.current = siguiente;
      escribir(CLAVES.contadorRec, siguiente);
      return pago;
    },
    [facturas, guardarFacturas],
  );

  const borrarPago = useCallback(
    (facturaId: string, pagoId: string) => {
      guardarFacturas(facturas.map((f) => (f.id === facturaId ? { ...f, pagos: f.pagos.filter((p) => p.id !== pagoId) } : f)));
    },
    [facturas, guardarFacturas],
  );

  const marcarEnviado = useCallback(
    (doc: "cotizacion" | "factura", id: string) => {
      if (doc === "cotizacion") {
        const c = cotizaciones.find((x) => x.id === id);
        if (c && c.estado === "Borrador" && !c.anulada) guardarCotizaciones(cotizaciones.map((x) => (x.id === id ? { ...x, estado: "Enviada" } : x)));
      } else {
        const f = facturas.find((x) => x.id === id);
        if (f && !f.emitida && !f.anulada) guardarFacturas(facturas.map((x) => (x.id === id ? { ...x, emitida: true } : x)));
      }
    },
    [cotizaciones, facturas, guardarCotizaciones, guardarFacturas],
  );

  // ---------- Respaldo ----------
  const exportarRespaldo = useCallback(
    (): Respaldo => ({
      app: APP_RESPALDO,
      version: VERSION_DATOS,
      exportadoEl: new Date().toISOString(),
      negocio,
      tipos,
      preciosEditados,
      cotizaciones,
      facturas,
      contador: contador.current,
      contadorFac: contadorFac.current,
      contadorRec: contadorRec.current,
      borrador: leer<Borrador | null>(CLAVES.borrador, null),
    }),
    [negocio, tipos, preciosEditados, cotizaciones, facturas],
  );

  const importarRespaldo = useCallback(
    (r: Respaldo) => {
      const servicios = prepararServicios(r.tipos);
      const ok = [
        escribir(CLAVES.negocio, r.negocio),
        escribir(CLAVES.tipos, servicios),
        escribir(CLAVES.preciosEditados, r.preciosEditados),
        escribir(CLAVES.cotizaciones, r.cotizaciones),
        escribir(CLAVES.facturas, r.facturas),
        escribir(CLAVES.contador, r.contador),
        escribir(CLAVES.contadorFac, r.contadorFac),
        escribir(CLAVES.contadorRec, r.contadorRec),
        escribir(CLAVES.version, VERSION_DATOS),
        r.borrador ? escribir(CLAVES.borrador, r.borrador) : true,
      ].every(Boolean);
      setNegocio(r.negocio);
      setTipos(servicios);
      setPreciosEditados(r.preciosEditados);
      setCotizaciones(r.cotizaciones);
      setFacturas(r.facturas);
      contador.current = r.contador;
      contadorFac.current = r.contadorFac;
      contadorRec.current = r.contadorRec;
      setContadores({ cot: r.contador, fac: r.contadorFac });
      avisar(ok ? "Respaldo importado" : ERROR_GUARDAR, ok ? "ok" : "error");
    },
    [avisar],
  );

  const negocioListo = !!negocio && negocio.nombre.trim() !== "" && negocio.whatsapp.trim() !== "";

  const proximos = useMemo(() => {
    const num = numeracionDe(negocio);
    return {
      cot: numeroDocumento(limpiarPrefijo(num.prefijoCot, "COT"), siguienteNumero(contadores.cot, num.inicioCot)),
      fac: numeroDocumento(limpiarPrefijo(num.prefijoFac, "FAC"), siguienteNumero(contadores.fac, num.inicioFac)),
    };
  }, [negocio, contadores]);

  const valor = useMemo<Ctx>(
    () => ({
      cargado,
      negocio,
      negocioListo,
      tipos,
      preciosEditados,
      cotizaciones,
      facturas,
      respaldoPrevio,
      guardarNegocio,
      guardarTipos,
      agregarOficio,
      crearCotizacion,
      actualizarCotizacion,
      anularCotizacion,
      facturar,
      actualizarFactura,
      emitirFactura,
      anularFactura,
      registrarPago,
      borrarPago,
      marcarEnviado,
      proximos,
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
      facturas,
      respaldoPrevio,
      guardarNegocio,
      guardarTipos,
      agregarOficio,
      crearCotizacion,
      actualizarCotizacion,
      anularCotizacion,
      facturar,
      actualizarFactura,
      emitirFactura,
      anularFactura,
      registrarPago,
      borrarPago,
      marcarEnviado,
      proximos,
      exportarRespaldo,
      importarRespaldo,
      aviso,
      avisar,
    ],
  );

  return <AppCtx.Provider value={valor}>{children}</AppCtx.Provider>;
}
