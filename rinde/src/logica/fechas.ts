import type { Fecha, Frecuencia, NumeroCobro } from "../tipos";

const MS_DIA = 86_400_000;
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

function armar(anio: number, mes: number, dia: number): Fecha {
  return `${String(anio).padStart(4, "0")}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
}

/** El día del calendario que marca el teléfono, no el de UTC. */
export function fechaLocal(d: Date = new Date()): Fecha {
  return armar(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

export function partes(f: Fecha) {
  const [anio, mes, dia] = f.split("-").map(Number);
  return { anio, mes, dia };
}

/**
 * Número de día corrido. Usa Date.UTC solo como calendario: así ningún cambio
 * de horario de verano puede sumar o quitar un día.
 */
function aNumero(f: Fecha): number {
  const { anio, mes, dia } = partes(f);
  return Date.UTC(anio, mes - 1, dia) / MS_DIA;
}

function deNumero(n: number): Fecha {
  const d = new Date(n * MS_DIA);
  return armar(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
}

export function esFecha(v: unknown): v is Fecha {
  return typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && deNumero(aNumero(v)) === v;
}

export const sumarDias = (f: Fecha, n: number): Fecha => deNumero(aNumero(f) + n);
export const diasEntre = (a: Fecha, b: Fecha): number => aNumero(b) - aNumero(a);

export function diasDelMes(anio: number, mes: number): number {
  return new Date(Date.UTC(anio, mes, 0)).getUTCDate();
}

export interface Periodo {
  inicio: Fecha;
  proximoCobro: Fecha;
  numero: NumeroCobro;
}

/** La quincena que contiene a `hoy`. El día de cobro ya pertenece a la quincena nueva. */
export function periodoDe(frecuencia: Frecuencia, hoy: Fecha): Periodo {
  if (frecuencia.tipo === "catorce") {
    const vuelta = Math.floor(diasEntre(frecuencia.ancla, hoy) / 14);
    const inicio = sumarDias(frecuencia.ancla, vuelta * 14);
    return { inicio, proximoCobro: sumarDias(inicio, 14), numero: vuelta % 2 === 0 ? 1 : 2 };
  }

  const dias = [...frecuencia.dias].sort((a, b) => a - b);
  const { anio, mes } = partes(hoy);
  const cobros: { fecha: Fecha; numero: NumeroCobro }[] = [];
  for (let salto = -1; salto <= 1; salto++) {
    const corrido = anio * 12 + (mes - 1) + salto;
    const a = Math.floor(corrido / 12);
    const m = (corrido % 12) + 1;
    dias.forEach((dia, i) =>
      cobros.push({ fecha: armar(a, m, Math.min(dia, diasDelMes(a, m))), numero: (i + 1) as NumeroCobro }),
    );
  }
  const siguiente = cobros.findIndex((c) => c.fecha > hoy);
  const actual = cobros[siguiente - 1];
  return { inicio: actual.fecha, proximoCobro: cobros[siguiente].fecha, numero: actual.numero };
}

/** Dos días de cobro muy pegados pueden caer en la misma fecha en febrero. */
export function diasValidos([a, b]: [number, number]): boolean {
  const [x, y] = a < b ? [a, b] : [b, a];
  return x >= 1 && y <= 31 && y - x >= 5 && x + 30 - y >= 5;
}

/** "30 de enero" */
export function fechaLarga(f: Fecha): string {
  const { mes, dia } = partes(f);
  return `${dia} de ${MESES[mes - 1]}`;
}

export function diaSemana(f: Fecha): string {
  // El 1 de enero de 1970 fue jueves.
  return DIAS[(((aNumero(f) + 4) % 7) + 7) % 7];
}

/** "Hoy", "Ayer" o "lunes 12 de enero" */
export function fechaRelativa(f: Fecha, hoy: Fecha): string {
  const n = diasEntre(f, hoy);
  if (n === 0) return "Hoy";
  if (n === 1) return "Ayer";
  return `${diaSemana(f)} ${fechaLarga(f)}`;
}

export function nombreCobro(frecuencia: Frecuencia, numero: NumeroCobro, hoy: Fecha): string {
  if (frecuencia.tipo === "catorce") {
    const p = periodoDe(frecuencia, hoy);
    return `Cobro del ${fechaLarga(p.numero === numero ? p.inicio : p.proximoCobro)}`;
  }
  const dia = [...frecuencia.dias].sort((a, b) => a - b)[numero - 1];
  return dia === 31 ? "Cobro del último día" : `Cobro del ${dia}`;
}
