/**
 * Deja solo dígitos. Si es un número dominicano de 10 dígitos
 * (809, 829 u 849) le agrega el 1 delante.
 */
export function normalizarTelefono(tel: string): string {
  const digitos = (tel || "").replace(/\D/g, "");
  if (digitos.length === 10 && /^(809|829|849)/.test(digitos)) return "1" + digitos;
  return digitos;
}

export function linkWhatsApp(telefono: string, mensaje: string): string {
  const num = normalizarTelefono(telefono);
  return `https://wa.me/${num}?text=${encodeURIComponent(mensaje)}`;
}

export function descargarArchivo(blob: Blob, nombre: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export type ResultadoEnvio = "compartido" | "cancelado" | "descargado";

/**
 * Comparte el PDF directo (el instalador escoge WhatsApp) si el navegador
 * lo permite. Si no, descarga el PDF y abre WhatsApp con el mensaje listo.
 * Se debe llamar directo desde el toque del botón.
 */
export async function enviarPorWhatsApp(opc: {
  blob: Blob;
  nombreArchivo: string;
  telefono: string;
  mensaje: string;
}): Promise<ResultadoEnvio> {
  const archivo = new File([opc.blob], opc.nombreArchivo, { type: "application/pdf" });
  const nav = typeof navigator !== "undefined" ? navigator : undefined;
  let puedeCompartir = false;
  try {
    puedeCompartir = !!nav?.canShare && nav.canShare({ files: [archivo] });
  } catch {
    puedeCompartir = false;
  }

  if (puedeCompartir && nav?.share) {
    try {
      await nav.share({ files: [archivo], text: opc.mensaje });
      return "compartido";
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return "cancelado";
      // otro error: seguimos con el plan B
    }
  }

  descargarArchivo(opc.blob, opc.nombreArchivo);
  const url = linkWhatsApp(opc.telefono, opc.mensaje);
  const ventana = window.open(url, "_blank");
  if (!ventana) window.location.href = url;
  return "descargado";
}
