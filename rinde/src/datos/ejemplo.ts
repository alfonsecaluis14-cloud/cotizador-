import type { Categoria, Config, Estado, Fecha, Gasto } from "../tipos";
import { diasEntre, periodoDe, sumarDias } from "../logica/fechas";
import { calcular } from "../logica/calculo";
import { abrirQuincena } from "../logica/quincena";
import { estadoVacio } from "./estado";

/** Datos de ejemplo para revisar las pantallas. Solo se cargan con `npm run dev` y ?ejemplo=... */
export type Escena = "normal" | "cerca" | "pasado" | "falta" | "cierre";

const config: Config = {
  pais: "DO",
  frecuencia: { tipo: "dias", dias: [15, 31] },
  ingreso: 2_000_000,
  ahorro: 100_000,
  pagos: [
    { id: "f1", tipo: "fijo", nombre: "Alquiler", monto: 700_000, cuando: "ambas" },
    { id: "f2", tipo: "fijo", nombre: "Luz", monto: 120_000, cuando: "ambas" },
    { id: "f3", tipo: "fijo", nombre: "Internet", monto: 80_000, cuando: "ambas" },
    { id: "d1", tipo: "deuda", nombre: "Préstamo de la cooperativa", monto: 200_000, cuando: "ambas" },
  ],
};

const CICLO: [Categoria, number][] = [
  ["comida", 25_000], ["transporte", 10_000], ["mercado", 90_000], ["comida", 18_000], ["gustos", 35_000],
  ["transporte", 10_000], ["salud", 45_000], ["comida", 22_000], ["familia", 30_000], ["otro", 12_000],
];

function gastosEntre(desde: Fecha, hasta: Fecha, salto: number): Gasto[] {
  return Array.from({ length: Math.max(0, diasEntre(desde, hasta)) }, (_, i) => {
    const [categoria, monto] = CICLO[(i + salto) % CICLO.length];
    return { id: `g${salto}-${i}`, categoria, monto, fecha: sumarDias(desde, i) };
  });
}

export function ejemplo(escena: Escena, hoy: Fecha): Estado {
  const p = periodoDe(config.frecuencia, hoy);
  // Para el cierre, la quincena abierta es la que terminó hoy o antes.
  const dia = escena === "cierre" ? sumarDias(p.inicio, -1) : hoy;
  const actual = periodoDe(config.frecuencia, dia);
  const anterior = periodoDe(config.frecuencia, sumarDias(actual.inicio, -1));

  const vieja = abrirQuincena(config, anterior.inicio, config.ingreso);
  vieja.gastos = gastosEntre(anterior.inicio, anterior.proximoCobro, 3);
  vieja.pagos = vieja.pagos.map((x) => ({ ...x, pagado: true }));

  const q = abrirQuincena(config, actual.inicio, escena === "falta" ? 1_100_000 : config.ingreso);
  q.gastos = gastosEntre(actual.inicio, escena === "cierre" ? actual.proximoCobro : hoy, 0);
  q.pagos = q.pagos.map((x, i) => ({ ...x, pagado: escena === "cierre" ? i !== 2 : i === 0 }));

  const limite = calcular(q, dia, 100).limiteHoy;
  const parte = { normal: 0.35, cerca: 0.86, pasado: 1.4, falta: 0, cierre: 0 }[escena];
  if (parte) q.gastos.push({ id: "hoy", categoria: "comida", fecha: hoy, monto: Math.round((limite * parte) / 1000) * 1000 });

  return {
    ...estadoVacio(),
    config,
    quincenas: [vieja, q],
    reto: { hechas: [4, 3, 2, 1].map((n) => sumarDias(hoy, -n)) },
  };
}
