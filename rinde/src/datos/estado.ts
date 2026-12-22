import type { Config, Estado, Quincena, PagoFijo } from "../tipos";
import { diasValidos, esFecha } from "../logica/fechas";
import { PAISES } from "../logica/moneda";
import { TAREAS } from "../logica/reto";

export const CATEGORIAS_ID = ["comida", "mercado", "transporte", "casa", "salud", "familia", "gustos", "otro"] as const;

export const estadoVacio = (): Estado => ({
  version: 1,
  config: null,
  quincenas: [],
  reto: { hechas: [] },
  avisos: { instalarOculto: false, ultimaCopia: null, copiaPospuesta: null },
});

/* ---------- Copia de seguridad ---------- */

export function crearCopia(estado: Estado): string {
  return JSON.stringify({ app: "rinde", version: 1, estado });
}

type Obj = Record<string, unknown>;

function exigir(ok: boolean): asserts ok {
  if (!ok) throw new Error("copia inválida");
}
const obj = (v: unknown): Obj => {
  exigir(typeof v === "object" && v !== null && !Array.isArray(v));
  return v as Obj;
};
const lista = <T>(v: unknown, leer: (x: Obj) => T): T[] => {
  exigir(Array.isArray(v));
  return v.map((x) => leer(obj(x)));
};
const texto = (v: unknown): string => {
  exigir(typeof v === "string" && v.length <= 200);
  return v;
};
const monto = (v: unknown): number => {
  exigir(typeof v === "number" && Number.isSafeInteger(v) && v >= 0);
  return v;
};
const fecha = (v: unknown): string => {
  exigir(esFecha(v));
  return v;
};
const si = (v: unknown): boolean => {
  exigir(typeof v === "boolean");
  return v;
};
const uno = <T>(v: unknown, opciones: readonly T[]): T => {
  exigir(opciones.includes(v as T));
  return v as T;
};

function leerConfig(v: unknown): Config {
  const c = obj(v);
  const f = obj(c.frecuencia);
  let frecuencia: Config["frecuencia"];
  if (f.tipo === "catorce") frecuencia = { tipo: "catorce", ancla: fecha(f.ancla) };
  else {
    exigir(f.tipo === "dias" && Array.isArray(f.dias) && f.dias.length === 2 && f.dias.every(Number.isInteger));
    const dias = f.dias as [number, number];
    exigir(diasValidos(dias));
    frecuencia = { tipo: "dias", dias };
  }
  return {
    pais: uno(c.pais, PAISES.map((p) => p.id)),
    frecuencia,
    ingreso: monto(c.ingreso),
    ahorro: monto(c.ahorro),
    pagos: lista(c.pagos, (p): PagoFijo => ({
      id: texto(p.id),
      tipo: uno(p.tipo, ["fijo", "deuda"] as const),
      nombre: texto(p.nombre),
      monto: monto(p.monto),
      cuando: uno(p.cuando, [1, 2, "ambas"] as const),
    })),
  };
}

function leerQuincena(q: Obj): Quincena {
  const r: Quincena = {
    id: texto(q.id),
    inicio: fecha(q.inicio),
    desde: fecha(q.desde),
    proximoCobro: fecha(q.proximoCobro),
    numero: uno(q.numero, [1, 2] as const),
    ingreso: monto(q.ingreso),
    ahorro: monto(q.ahorro),
    pagos: lista(q.pagos, (p) => ({
      id: texto(p.id),
      tipo: uno(p.tipo, ["fijo", "deuda"] as const),
      nombre: texto(p.nombre),
      monto: monto(p.monto),
      pagado: si(p.pagado),
    })),
    extras: lista(q.extras, (e) => ({ id: texto(e.id), monto: monto(e.monto), fecha: fecha(e.fecha) })),
    gastos: lista(q.gastos, (g) => ({
      id: texto(g.id),
      monto: monto(g.monto),
      categoria: uno(g.categoria, CATEGORIAS_ID),
      fecha: fecha(g.fecha),
    })),
    desdeMitad: si(q.desdeMitad),
    excluidos: (() => {
      exigir(Array.isArray(q.excluidos));
      return q.excluidos.map(texto);
    })(),
    ahorroYaApartado: si(q.ahorroYaApartado),
  };
  exigir(r.inicio < r.proximoCobro);
  return r;
}

/** Lee una copia campo por campo. Si algo no cuadra lanza un error y no se toca nada. */
export function leerCopia(contenido: string): Estado {
  const raiz = obj(JSON.parse(contenido));
  exigir(raiz.app === "rinde" && raiz.version === 1);
  const e = obj(raiz.estado);
  const reto = obj(e.reto);
  exigir(Array.isArray(reto.hechas) && reto.hechas.length <= TAREAS.length);
  const quincenas = lista(e.quincenas, leerQuincena);
  exigir(quincenas.length > 0);
  const avisos = obj(e.avisos);
  return {
    version: 1,
    config: leerConfig(e.config),
    quincenas,
    reto: { hechas: reto.hechas.map(fecha) },
    avisos: {
      ...estadoVacio().avisos,
      ultimaCopia: avisos.ultimaCopia === null ? null : fecha(avisos.ultimaCopia),
    },
  };
}
