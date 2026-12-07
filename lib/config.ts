/**
 * PRECIO Y TEXTOS DE VENTA: cámbialos aquí y se actualizan en toda la app
 * (activación, código vencido, mensajes de WhatsApp, página de venta y /admin).
 *
 * También puedes cambiar el precio sin tocar código, con variables en Vercel
 * (Settings → Environment Variables) y luego Redeploy:
 *   NEXT_PUBLIC_PRECIO_USD=47
 *   NEXT_PUBLIC_PRECIO_RD=RD$3,044      (déjala vacía para no mostrar pesos)
 */

/** Nombre de la app y lema (se usan en pantallas, PDF, mensajes y metadatos). */
export const NOMBRE_APP = "Obrix";
export const LEMA = "Cotiza, factura y cobra.";
/** Prefijo de los códigos de acceso nuevos. Los viejos "CP-" siguen funcionando. */
export const PREFIJO_CODIGO = "OBX";

function numeroEnv(valor: string | undefined, porDefecto: number): number {
  const n = Number(valor);
  return Number.isFinite(n) && n > 0 ? n : porDefecto;
}

/** Precio en dólares (número). */
export const PRECIO_USD = numeroEnv(process.env.NEXT_PUBLIC_PRECIO_USD, 47);

/** "US$47" */
export const PRECIO_TEXTO = `US$${PRECIO_USD.toLocaleString("en-US")}`;

export const PAGO_UNICO_TEXTO = "Pago único";
export const SIN_MENSUALIDADES_TEXTO = "Sin mensualidades";

/**
 * Precio en pesos, solo como texto (opcional). null = no se muestra.
 * Es lo que cobra Hotmart en pesos por US$47 (su tasa, diciembre de 2026). Si Hotmart cambia el monto, cámbialo aquí.
 */
export const PRECIO_RD_TEXTO: string | null =
  process.env.NEXT_PUBLIC_PRECIO_RD !== undefined ? process.env.NEXT_PUBLIC_PRECIO_RD.trim() || null : "RD$3,044";

/** "US$47 (RD$3,044)" o "US$47" */
export const PRECIO_CON_PESOS = PRECIO_RD_TEXTO ? `${PRECIO_TEXTO} (${PRECIO_RD_TEXTO})` : PRECIO_TEXTO;

/** "US$47 · Pago único · Sin mensualidades" */
export const PRECIO_LINEA = `${PRECIO_TEXTO} · ${PAGO_UNICO_TEXTO} · ${SIN_MENSUALIDADES_TEXTO}`;

/** Lo que incluye, en una línea corta. */
export const INCLUYE_TEXTO = "Cotizaciones de cualquier servicio, facturas ilimitadas, pagos y envío por WhatsApp.";

/** Tu WhatsApp de ventas (con el 1 delante). */
export const WHATSAPP_VENTAS = "18097568318";

/** Mensaje para pedir el código desde la app. */
export const MENSAJE_PEDIR_CODIGO = `Hola, quiero ${NOMBRE_APP} (${PRECIO_TEXTO}, pago único)`;

/** Mensaje del botón comprar de la página de venta. */
export const MENSAJE_COMPRA = MENSAJE_PEDIR_CODIGO;

/**
 * Link de pago de Hotmart (tarjeta). Los botones "Comprar" llevan aquí.
 * Se puede cambiar con NEXT_PUBLIC_LINK_HOTMART en Vercel.
 */
export const LINK_HOTMART = (process.env.NEXT_PUBLIC_LINK_HOTMART || "https://pay.hotmart.com/Q108829703C").trim();

/** Píxel de Meta de la página de venta (/comprar). Se puede cambiar con NEXT_PUBLIC_META_PIXEL_ID en Vercel. */
export const PIXEL_META_ID = (process.env.NEXT_PUBLIC_META_PIXEL_ID || "1869330181088622").trim();
