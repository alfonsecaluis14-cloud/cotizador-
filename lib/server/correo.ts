import "server-only";
import nodemailer from "nodemailer";
import { NOMBRE_APP, WHATSAPP_VENTAS } from "@/lib/config";

/**
 * Correo con el código de acceso, enviado desde un Gmail.
 * Variables en Vercel (secretas, nunca en el código ni en un chat):
 *   GMAIL_USUARIO   el Gmail de Obrix (ej. obrixrd@gmail.com)
 *   GMAIL_CLAVE_APP contraseña de aplicación de Google (16 letras)
 */

export type EstadoCorreo = "enviado" | "sin_configurar" | "fallo";

export interface DatosCorreo {
  correo: string;
  nombre: string;
  codigo: string;
}

const URL_APP = (process.env.NEXT_PUBLIC_APP_URL || "https://obrixrd.vercel.app").trim().replace(/\/+$/, "");

const escapar = (t: string) => t.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Solo el primer nombre, sin caracteres raros. */
function primerNombre(nombre: string): string {
  return nombre.trim().split(/\s+/)[0]?.replace(/[\r\n]/g, "").slice(0, 40) ?? "";
}

export function armarCorreo({ nombre, codigo }: Omit<DatosCorreo, "correo">) {
  const n = primerNombre(nombre);
  const saludo = n ? `¡Hola, ${n}!` : "¡Hola!";
  const abrir = `${URL_APP}/?codigo=${encodeURIComponent(codigo)}`;
  const gracias = `${URL_APP}/gracias`;
  const soporte = `https://wa.me/${WHATSAPP_VENTAS}?text=${encodeURIComponent(`Hola, necesito ayuda con ${NOMBRE_APP}. Mi código es ${codigo}.`)}`;
  const asunto = `Tu código de acceso a ${NOMBRE_APP}: ${codigo}`;

  const texto = [
    saludo,
    `Gracias por comprar ${NOMBRE_APP}. Este es tu código de acceso personal:`,
    codigo,
    "Cómo empezar:",
    `1. Abre ${URL_APP} en tu celular.`,
    "2. Agrégala a tu pantalla de inicio (iPhone: Compartir → “Agregar a inicio”. Android: menú ⋮ → “Instalar app”).",
    "3. Abre Obrix desde el ícono y escribe tu código.",
    "En iPhone, activa desde el ícono, no desde Safari: cada uno cuenta como un celular.",
    `Si pierdes este correo, recupera tu código en ${gracias}`,
    `Soporte por WhatsApp: ${soporte}`,
  ].join("\n\n");

  const html = `<!doctype html>
<html lang="es"><body style="margin:0;background:#f8fafc;font-family:Arial,Helvetica,sans-serif;color:#0f172a">
<div style="max-width:480px;margin:0 auto;padding:24px 16px">
  <p style="text-align:center;margin:0 0 20px"><span style="display:inline-block;background:#f97316;color:#fff;font-weight:900;font-size:16px;border-radius:12px;padding:10px 12px">Ox</span> <span style="font-size:22px;font-weight:900;vertical-align:middle">${NOMBRE_APP}</span></p>
  <div style="background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:24px;text-align:center">
    <h1 style="font-size:22px;margin:0 0 8px">${escapar(saludo)}</h1>
    <p style="font-size:15px;color:#475569;margin:0 0 16px">Gracias por comprar ${NOMBRE_APP}. Este es tu código de acceso personal:</p>
    <p style="font-family:'Courier New',monospace;font-size:24px;font-weight:900;letter-spacing:3px;background:#fff7ed;border:1px solid #fed7aa;border-radius:12px;padding:16px 8px;margin:0 0 20px">${escapar(codigo)}</p>
    <a href="${escapar(abrir)}" style="display:block;background:#f97316;color:#fff;text-decoration:none;font-weight:800;font-size:17px;border-radius:12px;padding:14px">Abrir ${NOMBRE_APP}</a>
    <div style="text-align:left;background:#f8fafc;border-radius:12px;padding:16px;margin-top:20px;font-size:15px;color:#334155">
      <p style="font-weight:700;margin:0 0 8px;color:#0f172a">Cómo empezar</p>
      <ol style="margin:0;padding-left:20px">
        <li style="margin-bottom:6px">Abre <b>${escapar(URL_APP.replace(/^https?:\/\//, ""))}</b> en tu celular.</li>
        <li style="margin-bottom:6px">Agrégala a tu pantalla de inicio (iPhone: Compartir → “Agregar a inicio”. Android: menú ⋮ → “Instalar app”).</li>
        <li>Abre ${NOMBRE_APP} desde el ícono y escribe tu código.</li>
      </ol>
      <p style="font-size:13px;color:#64748b;margin:10px 0 0">En iPhone, activa desde el ícono, no desde Safari: cada uno cuenta como un celular.</p>
    </div>
    <p style="font-size:14px;color:#64748b;margin:20px 0 0">Si pierdes este correo, recupera tu código en <a href="${escapar(gracias)}" style="color:#ea580c">${escapar(gracias.replace(/^https?:\/\//, ""))}</a></p>
    <p style="font-size:14px;margin:12px 0 0"><a href="${escapar(soporte)}" style="color:#16a34a;font-weight:700">Soporte por WhatsApp</a></p>
  </div>
</div>
</body></html>`;

  return { asunto, texto, html };
}

export async function enviarCodigoPorCorreo(d: DatosCorreo): Promise<EstadoCorreo> {
  const usuario = (process.env.GMAIL_USUARIO || "").trim();
  const clave = (process.env.GMAIL_CLAVE_APP || "").replace(/\s+/g, "");
  if (!usuario || !clave || !d.correo.includes("@")) return "sin_configurar";
  const { asunto, texto, html } = armarCorreo(d);
  const transporte = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: { user: usuario, pass: clave },
    connectionTimeout: 10_000,
    socketTimeout: 15_000,
  });
  await transporte.sendMail({ from: { name: NOMBRE_APP, address: usuario }, to: d.correo, subject: asunto, text: texto, html });
  return "enviado";
}
