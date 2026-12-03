/** Envía un evento al píxel de Meta si está cargado (solo existe en /comprar). */
type Fbq = (accion: string, evento: string, datos?: Record<string, unknown>, opciones?: { eventID?: string }) => void;

export function eventoPixel(evento: string, datos?: Record<string, unknown>, eventID?: string): void {
  if (typeof window === "undefined") return;
  const f = (window as unknown as { fbq?: Fbq }).fbq;
  if (typeof f !== "function") return;
  if (eventID) f("track", evento, datos ?? {}, { eventID });
  else if (datos) f("track", evento, datos);
  else f("track", evento);
}
