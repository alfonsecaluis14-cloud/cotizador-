import type { Fecha, Reto } from "../tipos";
import { diasEntre } from "./fechas";

export const TAREAS: { titulo: string; detalle: string }[] = [
  { titulo: "Anota todo lo que gastes hoy", detalle: "Hasta el café. Hoy solo se trata de mirar, no de cambiar nada." },
  { titulo: "Revisa tus gastos fijos", detalle: "Abre Mi quincena y confirma que no falte ninguno y que los montos estén bien." },
  { titulo: "Espera 10 minutos antes de comprar", detalle: "Si después de la pausa todavía lo quieres, decide con calma." },
  { titulo: "Lleva algo de casa", detalle: "Agua, merienda o almuerzo. Con una sola cosa basta." },
  { titulo: "Busca tu gasto sorpresa", detalle: "Mira tu lista de gastos y encuentra el que no esperabas que sumara tanto." },
  { titulo: "Encuentra algo que ya no usas", detalle: "Una suscripción, un plan o un servicio. Decide si lo quieres mantener." },
  { titulo: "Haz una lista antes de ir al mercado", detalle: "Si hoy no te toca comprar, deja la lista empezada." },
  { titulo: "Pregunta el precio en dos lugares", detalle: "Elige algo que compres seguido y compara." },
  { titulo: "Pon tus deudas al día en Rinde", detalle: "Revisa en Ajustes que estén todas, con su monto y su quincena." },
  { titulo: "Cocina con lo que ya tienes", detalle: "Mira la despensa antes de comprar. Algo sale." },
  { titulo: "Pasa el día sin gastos de gusto", detalle: "Solo lo necesario por hoy. Mañana vuelves a elegir." },
  { titulo: "Habla de un gasto que viene", detalle: "Un cumpleaños, la escuela, un arreglo. Coméntalo con alguien de confianza." },
  { titulo: "Compara tus recibos", detalle: "Junta los de hoy y revisa que todos estén anotados." },
  { titulo: "Guarda una copia de seguridad", detalle: "Está en Ajustes. Mándatela a ti para tenerla fuera del teléfono." },
  { titulo: "Quédate con un hábito", detalle: "De estos 15 días, elige el que más te sirvió y síguelo." },
];

export const hechaHoy = (r: Reto, hoy: Fecha) => r.hechas.at(-1) === hoy;

/** Días seguidos cumplidos. Si aún no hace la de hoy, la racha de ayer sigue viva. */
export function racha(r: Reto, hoy: Fecha): number {
  const ultima = r.hechas.at(-1);
  if (!ultima || diasEntre(ultima, hoy) > 1) return 0;
  let n = 1;
  for (let i = r.hechas.length - 1; i > 0 && diasEntre(r.hechas[i - 1], r.hechas[i]) === 1; i--) n++;
  return n;
}
