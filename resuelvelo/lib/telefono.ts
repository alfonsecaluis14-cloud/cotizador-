/** Códigos de área de República Dominicana. */
export const CODIGOS_RD = ["809", "829", "849"] as const;

/**
 * Convierte lo que la persona escribe en un número internacional (+1XXXXXXXXXX).
 * Acepta "809-555-1234", "(829) 555 1234", "18495551234" o "+1 809 555 1234".
 * Devuelve null si no es un celular dominicano.
 */
export function normalizarTelefonoRD(entrada: string): string | null {
  let digitos = (entrada || "").replace(/\D/g, "");
  if (digitos.length === 11 && digitos.startsWith("1")) digitos = digitos.slice(1);
  if (digitos.length !== 10) return null;
  if (!(CODIGOS_RD as readonly string[]).includes(digitos.slice(0, 3))) return null;
  return `+1${digitos}`;
}

/** "+18095551234" → "(809) 555-1234". Si no lo reconoce, lo devuelve igual. */
export function formatearTelefono(telefono: string | null | undefined): string {
  if (!telefono) return "";
  const digitos = telefono.replace(/\D/g, "");
  const local = digitos.length === 11 && digitos.startsWith("1") ? digitos.slice(1) : digitos;
  if (local.length !== 10) return telefono;
  return `(${local.slice(0, 3)}) ${local.slice(3, 6)}-${local.slice(6)}`;
}

/** Formato mientras se escribe en la casilla: "8095551234" → "809 555 1234". */
export function formatearMientrasEscribe(entrada: string): string {
  let digitos = (entrada || "").replace(/\D/g, "");
  if (digitos.length === 11 && digitos.startsWith("1")) digitos = digitos.slice(1);
  digitos = digitos.slice(0, 10);
  const partes = [digitos.slice(0, 3), digitos.slice(3, 6), digitos.slice(6)].filter(Boolean);
  return partes.join(" ");
}
