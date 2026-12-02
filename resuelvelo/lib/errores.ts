type ErrorConMensaje = { message?: string; status?: number; code?: string; name?: string } | null | undefined;

/** Mensajes claros (en español) para los errores de Supabase al entrar con el teléfono. */
export function mensajeErrorEntrar(error: ErrorConMensaje): string {
  const texto = `${error?.code ?? ""} ${error?.message ?? ""}`.toLowerCase();
  if (error?.name === "TypeError" || texto.includes("failed to fetch") || texto.includes("network")) {
    return "No hay conexión. Revisa tu internet e intenta de nuevo.";
  }
  if (error?.status === 429 || texto.includes("rate limit") || texto.includes("only request this after")) {
    return "Espera un minuto antes de pedir otro código.";
  }
  if (texto.includes("otp_expired") || texto.includes("expired") || (texto.includes("invalid") && texto.includes("token"))) {
    return "El código no es correcto o ya venció. Revísalo o pide uno nuevo.";
  }
  if (texto.includes("whatsapp")) {
    return "No pudimos enviarlo por WhatsApp. Prueba por SMS.";
  }
  if (texto.includes("sms_send_failed") || texto.includes("error sending")) {
    return "No pudimos enviar el código. Revisa el número o intenta de nuevo en un momento.";
  }
  if (
    texto.includes("phone_provider_disabled") ||
    texto.includes("unsupported phone provider") ||
    texto.includes("signups are disabled") ||
    texto.includes("signups not allowed")
  ) {
    return "El acceso por teléfono todavía no está activado en Supabase (paso 4 de la guía).";
  }
  if (texto.includes("invalid phone") || texto.includes("validation_failed")) {
    return "Ese número no es válido. Escríbelo así: 809 555 1234.";
  }
  return "No pudimos completar este paso. Intenta de nuevo en un momento.";
}

/** Errores al guardar datos (RPC / tablas). */
export function mensajeErrorDatos(error: ErrorConMensaje): string {
  const codigo = error?.code ?? "";
  const texto = (error?.message ?? "").toLowerCase();
  // PGRST202: no existe la función · PGRST205 / 42P01: no existe la tabla
  if (codigo === "PGRST202" || codigo === "PGRST205" || codigo === "42P01" || codigo === "42883") {
    return "La base de datos no está lista: corre las migraciones en Supabase (paso 3 de la guía).";
  }
  if (error?.name === "TypeError" || texto.includes("failed to fetch")) {
    return "No hay conexión. Revisa tu internet e intenta de nuevo.";
  }
  // Mensajes escritos por nosotros en las funciones SQL (ya vienen en español).
  if (codigo === "22023" || codigo === "42501") return error?.message ?? "No se pudo guardar.";
  return "No se pudo guardar. Intenta de nuevo en un momento.";
}
