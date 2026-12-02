import { describe, expect, it } from "vitest";
import { mensajeErrorDatos, mensajeErrorEntrar } from "./errores";

describe("mensajeErrorEntrar", () => {
  it("código vencido o incorrecto", () => {
    expect(mensajeErrorEntrar({ code: "otp_expired", message: "Token has expired or is invalid" })).toMatch(/no es correcto/);
  });
  it("demasiados intentos", () => {
    expect(
      mensajeErrorEntrar({ status: 429, message: "For security purposes, you can only request this after 42 seconds." }),
    ).toMatch(/Espera un minuto/);
  });
  it("teléfono no activado en Supabase", () => {
    expect(mensajeErrorEntrar({ code: "phone_provider_disabled", message: "Phone signups are disabled" })).toMatch(
      /no está activado/,
    );
  });
  it("no se pudo enviar el SMS", () => {
    expect(mensajeErrorEntrar({ code: "sms_send_failed", message: "Error sending confirmation OTP to provider" })).toMatch(
      /No pudimos enviar/,
    );
  });
  it("sin internet", () => {
    expect(mensajeErrorEntrar({ name: "TypeError", message: "Failed to fetch" })).toMatch(/No hay conexión/);
  });
  it("número inválido", () => {
    expect(mensajeErrorEntrar({ code: "validation_failed", message: "Invalid phone number format" })).toMatch(/no es válido/);
  });
});

describe("mensajeErrorDatos", () => {
  it("avisa si faltan las migraciones", () => {
    expect(mensajeErrorDatos({ code: "PGRST202", message: "Could not find the function" })).toMatch(/migraciones/);
  });
  it("usa los mensajes en español de las funciones SQL", () => {
    expect(mensajeErrorDatos({ code: "22023", message: "Escribe tu nombre" })).toBe("Escribe tu nombre");
  });
});
