import type { Centavos, Config, Cuando, Fecha, Frecuencia, NumeroCobro, PagoQuincena, Quincena } from "../tipos";
import { periodoDe } from "./fechas";

export const nuevoId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

export const aplica = (cuando: Cuando, numero: NumeroCobro) => cuando === "ambas" || cuando === numero;

function pagosDe(config: Config, numero: NumeroCobro): PagoQuincena[] {
  return config.pagos
    .filter((p) => aplica(p.cuando, numero))
    .map(({ id, tipo, nombre, monto }) => ({ id, tipo, nombre, monto, pagado: false }));
}

/** Solo si no empieza el mismo día del cobro. */
export interface Mitad {
  dineroQueQueda: Centavos;
  /** ids de los pagos que ya hizo */
  yaPagados: string[];
  ahorroYaApartado: boolean;
}

export function abrirQuincena(config: Config, hoy: Fecha, ingreso: Centavos, mitad?: Mitad): Quincena {
  const p = periodoDe(config.frecuencia, hoy);
  const excluidos = mitad?.yaPagados ?? [];
  const ahorroYaApartado = mitad?.ahorroYaApartado ?? false;
  return {
    id: nuevoId(),
    ...p,
    desde: hoy,
    ingreso: mitad ? mitad.dineroQueQueda : ingreso,
    ahorro: ahorroYaApartado ? 0 : config.ahorro,
    pagos: pagosDe(config, p.numero).filter((x) => !excluidos.includes(x.id)),
    extras: [],
    gastos: [],
    desdeMitad: !!mitad,
    excluidos,
    ahorroYaApartado,
  };
}

/**
 * Lleva a la quincena abierta los cambios hechos en Ajustes. Lo que ya se marcó
 * como pagado se queda igual, porque ese dinero ya salió.
 */
export function sincronizar(q: Quincena, antes: Config, ahora: Config): Quincena {
  const pagados = new Map(q.pagos.filter((p) => p.pagado).map((p) => [p.id, p]));
  const vigentes = pagosDe(ahora, q.numero).filter((p) => !q.excluidos.includes(p.id));
  const ids = new Set(vigentes.map((p) => p.id));
  return {
    ...q,
    ingreso: !q.desdeMitad && q.ingreso === antes.ingreso ? ahora.ingreso : q.ingreso,
    ahorro: q.ahorroYaApartado ? 0 : ahora.ahorro,
    pagos: [...vigentes.map((p) => pagados.get(p.id) ?? p), ...[...pagados.values()].filter((p) => !ids.has(p.id))],
  };
}

/** Cambia las fechas de cobro de la quincena abierta sin tocar lo ya anotado. */
export function cambiarFechas(q: Quincena, frecuencia: Frecuencia, hoy: Fecha): Quincena {
  const p = periodoDe(frecuencia, hoy);
  return {
    ...q,
    inicio: p.inicio,
    proximoCobro: p.proximoCobro,
    numero: p.numero,
  };
}
