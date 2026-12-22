import type { Categoria, Centavos, Fecha, Quincena } from "../tipos";
import { diasEntre } from "./fechas";

const sumar = (xs: { monto: Centavos }[]) => xs.reduce((t, x) => t + x.monto, 0);

export interface Calculo {
  terminada: boolean;
  /** Días hasta el próximo cobro, contando hoy y sin contar el día de cobro. */
  dias: number;
  /** Puede ser negativo. */
  disponible: Centavos;
  /** Cuánto falta para cubrir todo. 0 si alcanza. */
  falta: Centavos;
  /** Nunca es negativo. */
  limiteHoy: Centavos;
  gastadoHoy: Centavos;
  /** Nunca es negativo: si se pasó, ver `pasado`. */
  teQuedaHoy: Centavos;
  pasado: Centavos;
  /** null si mañana es día de cobro. */
  limiteManana: Centavos | null;
  /** Dinero libre después de lo gastado hoy. Puede ser negativo. */
  libre: Centavos;
}

/**
 * Reparte el dinero entre los días. Redondea hacia abajo al `paso` de la moneda
 * (100 = sin centavos) para no mostrar nunca más de lo que hay.
 */
function repartir(dinero: Centavos, dias: number, paso: number): Centavos {
  if (dinero <= 0 || dias <= 0) return 0;
  return Math.floor(dinero / dias / paso) * paso;
}

export function calcular(q: Quincena, hoy: Fecha, paso = 1): Calculo {
  const dias = Math.max(0, diasEntre(hoy, q.proximoCobro));
  const deHoy = q.gastos.filter((g) => g.fecha === hoy);
  // Si el reloj del teléfono se atrasó puede haber gastos "del futuro": también se restan.
  const deOtroDia = q.gastos.filter((g) => g.fecha !== hoy);

  // Que un pago esté marcado como pagado no cambia nada aquí: ya se restó desde el inicio.
  const disponible = q.ingreso + sumar(q.extras) - sumar(q.pagos) - q.ahorro - sumar(deOtroDia);
  const gastadoHoy = sumar(deHoy);
  const limiteHoy = repartir(disponible, dias, paso);
  const libre = disponible - gastadoHoy;

  return {
    terminada: dias === 0,
    dias,
    disponible,
    falta: Math.max(0, -disponible),
    limiteHoy,
    gastadoHoy,
    teQuedaHoy: Math.max(0, limiteHoy - gastadoHoy),
    pasado: Math.max(0, gastadoHoy - limiteHoy),
    limiteManana: dias > 1 ? repartir(libre, dias - 1, paso) : null,
    libre,
  };
}

export type Animo = "falta" | "pasado" | "cerca" | "bien";

export function animo(c: Calculo): Animo {
  if (c.falta > 0) return "falta";
  if (c.pasado > 0) return "pasado";
  if (c.gastadoHoy > 0 && c.gastadoHoy >= c.limiteHoy * 0.8) return "cerca";
  return "bien";
}

export interface Totales {
  entradas: Centavos;
  fijos: Centavos;
  deudas: Centavos;
  ahorro: Centavos;
  gastos: Centavos;
  /** Positivo si sobró, negativo si faltó. */
  resultado: Centavos;
  porCategoria: { categoria: Categoria; monto: Centavos }[];
}

export function totales(q: Quincena): Totales {
  const entradas = q.ingreso + sumar(q.extras);
  const fijos = sumar(q.pagos.filter((p) => p.tipo === "fijo"));
  const deudas = sumar(q.pagos.filter((p) => p.tipo === "deuda"));
  const gastos = sumar(q.gastos);
  const mapa = new Map<Categoria, Centavos>();
  for (const g of q.gastos) mapa.set(g.categoria, (mapa.get(g.categoria) ?? 0) + g.monto);
  return {
    entradas,
    fijos,
    deudas,
    ahorro: q.ahorro,
    gastos,
    resultado: entradas - fijos - deudas - q.ahorro - gastos,
    porCategoria: [...mapa].map(([categoria, monto]) => ({ categoria, monto })).sort((a, b) => b.monto - a.monto),
  };
}
