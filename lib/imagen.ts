/** Achica una imagen a un máximo de 400 px de ancho y la devuelve como data URL JPEG. */
export function comprimirImagen(
  archivo: File,
  anchoMax = 400,
): Promise<{ dataUrl: string; ancho: number; alto: number }> {
  return new Promise((resolve, reject) => {
    const lector = new FileReader();
    lector.onerror = () => reject(new Error("No se pudo leer la imagen"));
    lector.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Ese archivo no parece una imagen"));
      img.onload = () => {
        const escala = Math.min(1, anchoMax / img.width);
        const ancho = Math.max(1, Math.round(img.width * escala));
        const alto = Math.max(1, Math.round(img.height * escala));
        const canvas = document.createElement("canvas");
        canvas.width = ancho;
        canvas.height = alto;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("No se pudo procesar la imagen"));
        ctx.fillStyle = "#ffffff"; // los PNG transparentes quedan con fondo blanco
        ctx.fillRect(0, 0, ancho, alto);
        ctx.drawImage(img, 0, 0, ancho, alto);
        resolve({ dataUrl: canvas.toDataURL("image/jpeg", 0.85), ancho, alto });
      };
      img.src = String(lector.result);
    };
    lector.readAsDataURL(archivo);
  });
}
