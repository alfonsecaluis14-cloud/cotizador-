// Se leen con el nombre completo (process.env.NEXT_PUBLIC_...) para que Next
// los incluya al compilar. Están en Vercel → Settings → Environment Variables.
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";

// Clave pública ("Publishable key", empieza con sb_publishable_). Los proyectos
// viejos la llaman "anon key": también sirve.
export const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

export const supabaseConfigurado = Boolean(SUPABASE_URL && SUPABASE_KEY);

/** Mostrar el botón "Recibir por WhatsApp" (necesita WhatsApp configurado en Twilio). */
export const otpPorWhatsApp = process.env.NEXT_PUBLIC_OTP_WHATSAPP === "true";
