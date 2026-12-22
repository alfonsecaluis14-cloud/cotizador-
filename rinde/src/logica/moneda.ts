import type { Centavos } from "../tipos";

export interface Pais {
  id: string;
  nombre: string;
  moneda: string;
  simbolo: string;
  decimales: 0 | 2;
  miles: "," | ".";
  /** Redondeo del límite diario, en centavos. */
  paso: number;
}

const p = (id: string, nombre: string, moneda: string, simbolo: string, decimales: 0 | 2, miles: "," | ".", paso = 100): Pais =>
  ({ id, nombre, moneda, simbolo, decimales, miles, paso });

export const PAISES: Pais[] = [
  p("DO", "República Dominicana", "peso dominicano", "RD$", 2, ","),
  p("MX", "México", "peso mexicano", "$", 2, ","),
  p("CO", "Colombia", "peso colombiano", "$", 0, "."),
  p("US", "Estados Unidos", "dólar", "US$", 2, ",", 1),
  p("AR", "Argentina", "peso argentino", "$", 2, "."),
  p("BO", "Bolivia", "boliviano", "Bs", 2, ".", 1),
  p("CL", "Chile", "peso chileno", "$", 0, "."),
  p("CR", "Costa Rica", "colón", "₡", 0, "."),
  p("EC", "Ecuador", "dólar", "$", 2, ".", 1),
  p("SV", "El Salvador", "dólar", "$", 2, ",", 1),
  p("GT", "Guatemala", "quetzal", "Q", 2, ",", 1),
  p("HN", "Honduras", "lempira", "L", 2, ","),
  p("NI", "Nicaragua", "córdoba", "C$", 2, ","),
  p("PA", "Panamá", "balboa o dólar", "B/.", 2, ",", 1),
  p("PY", "Paraguay", "guaraní", "₲", 0, "."),
  p("PE", "Perú", "sol", "S/", 2, ",", 1),
  p("UY", "Uruguay", "peso uruguayo", "$U", 2, "."),
  p("VE", "Venezuela", "bolívar", "Bs.", 2, "."),
  p("XX", "Otro país", "dólar", "US$", 2, ",", 1),
];

export const paisDe = (id: string): Pais => PAISES.find((x) => x.id === id) ?? PAISES[0];

const agrupar = (entero: string, miles: string) => entero.replace(/\B(?=(\d{3})+(?!\d))/g, miles);
const separador = (pais: Pais) => (pais.miles === "," ? "." : ",");

/** "RD$1,250". Muestra centavos solo cuando los hay. */
export function dinero(c: Centavos, pais: Pais): string {
  const abs = Math.abs(pais.decimales === 0 ? Math.round(c / 100) * 100 : c);
  const cent = abs % 100;
  const texto = agrupar(String(Math.floor(abs / 100)), pais.miles) + (cent ? separador(pais) + String(cent).padStart(2, "0") : "");
  return `${c < 0 && abs ? "-" : ""}${pais.simbolo}${texto}`;
}

/* Lo que la persona va escribiendo se guarda "crudo": dígitos y un punto decimal. */

const MAX_ENTEROS = 10;

export function limpiar(texto: string, pais: Pais): string {
  const sep = separador(pais);
  const usable = pais.decimales ? texto : texto.split(sep)[0];
  const [ent, ...resto] = usable.split(sep);
  const entero = ent.replace(/\D/g, "").replace(/^0+(?=\d)/, "").slice(0, MAX_ENTEROS);
  if (!resto.length) return entero;
  return `${entero || "0"}.${resto.join("").replace(/\D/g, "").slice(0, 2)}`;
}

export function mostrarCrudo(crudo: string, pais: Pais): string {
  if (!crudo) return "";
  const [ent, dec] = crudo.split(".");
  return agrupar(ent, pais.miles) + (dec !== undefined ? separador(pais) + dec : "");
}

export function aCentavos(crudo: string): Centavos {
  const [ent, dec = ""] = crudo.split(".");
  return Number(ent || 0) * 100 + Number(dec.padEnd(2, "0") || 0);
}

export function aCrudo(c: Centavos): string {
  if (!c) return "";
  const cent = c % 100;
  return `${Math.floor(c / 100)}${cent ? `.${String(cent).padStart(2, "0")}` : ""}`;
}

export function teclear(crudo: string, tecla: string, pais: Pais): string {
  if (tecla === "borrar") return crudo.slice(0, -1);
  if (tecla === "decimal") return pais.decimales && !crudo.includes(".") ? `${crudo || "0"}.` : crudo;
  return limpiar((mostrarCrudo(crudo, pais) + tecla), pais);
}
