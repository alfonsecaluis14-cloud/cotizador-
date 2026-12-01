import { aNumero, calcularPartida, cantidadPartida, formatoNumero, materialDe } from "./calculos";
import type { Documento, Partida, RendimientosSheetrock } from "./tipos";

/**
 * Calculadora de materiales (herramienta aparte; no sale en el PDF del cliente salvo que el maestro lo pida).
 * Para Sheetrock calcula la lista completa con rendimientos editables; para otros oficios usa
 * el material de cada servicio (galones, cajas, láminas…).
 */

export const RENDIMIENTOS_POR_DEFECTO: RendimientosSheetrock = {
  m2PorPlancha: 2.97, // plancha 4×8 pies
  paralesPorM2: 0.8, // paral de 10 pies cada 61 cm (16")
  canalesPorM2: 0.35, // canal (track) de 10 pies
  cintaMetrosPorM2: 1.3, // metros de cinta de papel por m² de plancha
  metrosPorRolloCinta: 76, // rollo de 250 pies
  m2PorCubetaMasilla: 25, // cubeta de 5 galones
  tornillosPorM2: 25,
};

export const NOMBRES_RENDIMIENTOS: Record<keyof RendimientosSheetrock, string> = {
  m2PorPlancha: "m² que cubre una plancha",
  paralesPorM2: "Parales por m²",
  canalesPorM2: "Canales (tracks) por m²",
  cintaMetrosPorM2: "Metros de cinta por m² de plancha",
  metrosPorRolloCinta: "Metros por rollo de cinta",
  m2PorCubetaMasilla: "m² por cubeta de masilla",
  tornillosPorM2: "Tornillos por m² de plancha",
};

export function rendimientosDe(r?: Partial<RendimientosSheetrock> | null): RendimientosSheetrock {
  const base = { ...RENDIMIENTOS_POR_DEFECTO };
  for (const k of Object.keys(base) as (keyof RendimientosSheetrock)[]) {
    const v = aNumero(r?.[k]);
    if (v > 0) base[k] = v;
  }
  return base;
}

/** ¿Es una partida de Sheetrock? (categoría Sheetrock y material en planchas, cobrada por m²). */
export function esSheetrock(p: Partida): boolean {
  const mat = materialDe(p.tipo);
  return !p.libre && p.tipo.unidad === "m2" && (p.tipo.oficio ?? "").toLowerCase() === "sheetrock" && !!mat && mat.nombre.toLowerCase().startsWith("plancha");
}

export interface LineaMaterial {
  nombre: string;
  cantidad: number;
  unidad: string; // "planchas", "rollos"…
}

const arriba = (n: number) => (n > 0 ? Math.ceil(n - 1e-9) : 0);

/** Lista de materiales de un documento, sumando todas sus partidas. */
export function listaMateriales(partidas: Partida[], rend?: Partial<RendimientosSheetrock> | null): LineaMaterial[] {
  const r = rendimientosDe(rend);
  const totales = new Map<string, LineaMaterial>();
  const sumar = (nombre: string, unidad: string, cantidad: number) => {
    if (cantidad <= 0) return;
    const k = `${nombre}|${unidad}`;
    const previo = totales.get(k);
    totales.set(k, { nombre, unidad, cantidad: (previo?.cantidad ?? 0) + cantidad });
  };

  let m2Estructura = 0; // superficie con estructura (parales/canales)
  let m2Plancha = 0; // superficie de plancha (cuenta las dos caras)
  for (const p of partidas) {
    if (esSheetrock(p)) {
      const m2 = cantidadPartida(p);
      const mat = materialDe(p.tipo)!;
      const factor = 1 + aNumero(p.tipo.desperdicioPct) / 100;
      m2Estructura += m2 * factor;
      m2Plancha += m2 * mat.capas * factor;
      continue;
    }
    const calc = calcularPartida(p);
    if (calc.piezas !== null && calc.piezas > 0 && calc.nombreMaterial) sumar(calc.nombreMaterial, calc.nombreMaterial, calc.piezas);
  }

  const lista: LineaMaterial[] = [];
  if (m2Plancha > 0) {
    lista.push({ nombre: "Planchas de Sheetrock 4×8", unidad: "planchas", cantidad: arriba(m2Plancha / r.m2PorPlancha) });
    lista.push({ nombre: "Parales de 10 pies", unidad: "parales", cantidad: arriba(m2Estructura * r.paralesPorM2) });
    lista.push({ nombre: "Canales (tracks) de 10 pies", unidad: "canales", cantidad: arriba(m2Estructura * r.canalesPorM2) });
    lista.push({ nombre: "Cinta de papel", unidad: "rollos", cantidad: arriba((m2Plancha * r.cintaMetrosPorM2) / r.metrosPorRolloCinta) });
    lista.push({ nombre: "Masilla", unidad: "cubetas", cantidad: arriba(m2Plancha / r.m2PorCubetaMasilla) });
    lista.push({ nombre: "Tornillos", unidad: "tornillos", cantidad: arriba(m2Plancha * r.tornillosPorM2) });
  }
  for (const l of totales.values()) lista.push({ ...l, nombre: l.nombre.charAt(0).toUpperCase() + l.nombre.slice(1), cantidad: arriba(l.cantidad) });
  return lista;
}

/** Texto para mandar por WhatsApp a la ferretería. */
export function textoFerreteria(doc: Pick<Documento, "numero" | "cliente" | "partidas">, rend?: Partial<RendimientosSheetrock> | null): string {
  const lista = listaMateriales(doc.partidas, rend);
  if (!lista.length) return "";
  const lineas = lista.map((l) => `• ${formatoNumero(l.cantidad, 0)} ${l.unidad === l.nombre.toLowerCase() ? "" : `${l.unidad} - `}${l.nombre}`.replace("  ", " "));
  return `Lista de materiales (${doc.numero}${doc.cliente.direccion ? `, ${doc.cliente.direccion}` : ""}):\n\n${lineas.join("\n")}\n\nCantidades aproximadas.`;
}
