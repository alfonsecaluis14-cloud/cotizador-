/**
 * Quiz de compra de la página de venta: preguntas, validación y mensaje de WhatsApp.
 * Se usa en el navegador (quiz) y en el servidor (/api/leads), así que no puede importar nada del servidor.
 */
import { NOMBRE_APP, PRECIO_RD_TEXTO, PRECIO_TEXTO, WHATSAPP_VENTAS } from "./config";
import { CATEGORIAS } from "./oficios";
import { linkWhatsApp, normalizarTelefono } from "./whatsapp";

export const OTRO_OFICIO = "Otro";
/** Las mismas categorías de la app (la última ya es "Otro"). */
export const OPCIONES_OFICIO: readonly string[] = CATEGORIAS.includes(OTRO_OFICIO as never) ? CATEGORIAS : [...CATEGORIAS, OTRO_OFICIO];

export const OPCIONES_COMO_COTIZA = [
  "A mano o con calculadora",
  "Por nota de voz o mensaje",
  "En Excel o Word",
  "Ya uso una app",
] as const;

export interface DatosLead {
  nombre: string;
  /** Solo dígitos, con el 1 delante si es dominicano. */
  whatsapp: string;
  oficio: string;
  como_cotiza: string;
}

/** Un interesado como se ve en /admin. */
export interface LeadAdmin extends DatosLead {
  id: number;
  creado_el: string;
  veces: number;
  contactado: boolean;
  notas: string;
}

export type ResultadoValidacion = { ok: true; lead: DatosLead } | { ok: false; campo: keyof DatosLead; error: string };

const limpio = (v: unknown, max: number) =>
  String(v ?? "")
    .replace(/[\u0000-\u001f\u007f<>]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);

/** Mismo chequeo en el quiz y en el servidor. */
export function validarLead(datos: unknown): ResultadoValidacion {
  const d = (datos && typeof datos === "object" ? datos : {}) as Record<string, unknown>;
  const oficio = limpio(d.oficio, 40);
  if (!OPCIONES_OFICIO.includes(oficio)) return { ok: false, campo: "oficio", error: "Escoge a qué te dedicas" };
  const como = limpio(d.como_cotiza, 60);
  if (!(OPCIONES_COMO_COTIZA as readonly string[]).includes(como)) return { ok: false, campo: "como_cotiza", error: "Escoge cómo cotizas hoy" };
  const nombre = limpio(d.nombre, 60);
  if (nombre.length < 2 || !/\p{L}/u.test(nombre)) return { ok: false, campo: "nombre", error: "Escribe tu nombre" };
  const whatsapp = normalizarTelefono(limpio(d.whatsapp, 30));
  if (whatsapp.length < 10 || whatsapp.length > 15) return { ok: false, campo: "whatsapp", error: "Escribe tu WhatsApp completo, por ejemplo 809-555-1234" };
  return { ok: true, lead: { nombre, whatsapp, oficio, como_cotiza: como } };
}

/** Lo que te llega por WhatsApp cuando el interesado termina el quiz. */
export function mensajeLead(l: Pick<DatosLead, "nombre" | "oficio">): string {
  const trabajo = l.oficio === OTRO_OFICIO ? "" : ` Trabajo ${l.oficio}.`;
  return `Hola, soy ${l.nombre}.${trabajo} Quiero ${NOMBRE_APP} (${PRECIO_TEXTO}, pago único)`;
}

export function linkWhatsAppVentas(l: Pick<DatosLead, "nombre" | "oficio">): string {
  return linkWhatsApp(WHATSAPP_VENTAS, mensajeLead(l));
}

/** Para escribirle tú al interesado desde /admin o desde la hoja de Google. */
export function mensajeSeguimiento(): string {
  const precio = PRECIO_RD_TEXTO ? `${PRECIO_RD_TEXTO} (${PRECIO_TEXTO})` : PRECIO_TEXTO;
  return [
    `Saludos, ¿qué tal? Soy Luis Alfonseca, el creador de ${NOMBRE_APP}.`,
    "Con esta herramienta haces cotizaciones con tu logo en 1 minuto, las conviertes en factura y llevas seguimiento de lo que te deben y cuánto dinero has generado, todo desde el celular.",
    `Pago único de ${precio}, sin mensualidades.`,
    "¿Te la activo hoy?",
  ].join("\n\n");
}

export function linkSeguimiento(l: Pick<DatosLead, "whatsapp">): string {
  return linkWhatsApp(l.whatsapp, mensajeSeguimiento());
}

/** "18095551234" → "809-555-1234" (o tal cual si no es dominicano). */
export function telefonoBonito(t: string): string {
  const m = t.match(/^1(\d{3})(\d{3})(\d{4})$/);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : `+${t}`;
}
