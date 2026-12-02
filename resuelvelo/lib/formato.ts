const PESOS = new Intl.NumberFormat("es-DO", { style: "currency", currency: "DOP", maximumFractionDigits: 0 });
const PESOS_CENTAVOS = new Intl.NumberFormat("es-DO", { style: "currency", currency: "DOP" });

/** 2000 → "RD$2,000" · 1234.5 → "RD$1,234.50" */
export function formatearPesos(monto: number | string | null | undefined): string {
  const n = Number(monto ?? 0);
  return Number.isInteger(n) ? PESOS.format(n) : PESOS_CENTAVOS.format(n);
}

/** "María Pérez" → "María" */
export function primerNombre(nombre: string | null | undefined): string {
  return (nombre ?? "").trim().split(/\s+/)[0] ?? "";
}
