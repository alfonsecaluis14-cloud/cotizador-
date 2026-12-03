import { describe, expect, it } from "vitest";
import { linkSeguimiento, linkWhatsAppVentas, mensajeLead, numeroDudoso, OPCIONES_COMO_COTIZA, OPCIONES_OFICIO, telefonoBonito, validarLead } from "./leads";

const bueno = { oficio: "Sheetrock", como_cotiza: OPCIONES_COMO_COTIZA[0], nombre: "  Juan   Pérez ", whatsapp: "809-321-4567" };

describe("quiz de compra", () => {
  it("trae los oficios de la app con Otro una sola vez", () => {
    expect(OPCIONES_OFICIO).toContain("Sheetrock");
    expect(OPCIONES_OFICIO.filter((o) => o === "Otro")).toHaveLength(1);
  });

  it("acepta y limpia un lead correcto", () => {
    const r = validarLead(bueno);
    expect(r).toEqual({ ok: true, lead: { nombre: "Juan Pérez", whatsapp: "18093214567", oficio: "Sheetrock", como_cotiza: "A mano o con calculadora" } });
  });

  it("dice qué campo falta", () => {
    expect(validarLead({ ...bueno, oficio: "Astronauta" })).toMatchObject({ ok: false, campo: "oficio" });
    expect(validarLead({ ...bueno, como_cotiza: "" })).toMatchObject({ ok: false, campo: "como_cotiza" });
    expect(validarLead({ ...bueno, nombre: "J" })).toMatchObject({ ok: false, campo: "nombre" });
    expect(validarLead({ ...bueno, nombre: "1234" })).toMatchObject({ ok: false, campo: "nombre" });
    expect(validarLead({ ...bueno, whatsapp: "555-1234" })).toMatchObject({ ok: false, campo: "whatsapp" });
    expect(validarLead(null)).toMatchObject({ ok: false });
  });

  it("acepta números de otros países", () => {
    expect(validarLead({ ...bueno, whatsapp: "+1 (305) 555-1234" })).toMatchObject({ ok: true, lead: { whatsapp: "13055551234" } });
  });

  it("quita etiquetas y saltos de línea del nombre", () => {
    const r = validarLead({ ...bueno, nombre: "<b>Ana</b>\nRosa" });
    expect(r.ok && r.lead.nombre).toBe("b Ana /b Rosa");
  });

  it("arma el mensaje que te llega y el de seguimiento", () => {
    expect(mensajeLead({ nombre: "Juan", oficio: "Pintura" })).toBe("Hola, soy Juan. Trabajo Pintura. Quiero Obrix (US$47, pago único)");
    expect(mensajeLead({ nombre: "Juan", oficio: "Otro" })).toBe("Hola, soy Juan. Quiero Obrix (US$47, pago único)");
    expect(linkWhatsAppVentas({ nombre: "Juan", oficio: "Pintura" })).toMatch(/^https:\/\/wa\.me\/18097568318\?text=Hola%2C%20soy%20Juan/);
    expect(decodeURIComponent(linkSeguimiento({ whatsapp: "18095551234" }))).toBe(
      "https://wa.me/18095551234?text=Saludos, ¿qué tal? Soy Luis Alfonseca, el creador de Obrix.\n\nCon esta herramienta haces cotizaciones con tu logo en 1 minuto, las conviertes en factura y llevas seguimiento de lo que te deben y cuánto dinero has generado, todo desde el celular.\n\nPago único de RD$2,900 (US$47), sin mensualidades.\n\n¿Te la activo hoy?",
    );
  });

  it("rechaza números inventados", () => {
    for (const n of ["809-800-0000", "809-555-5555", "8091234567", "809-765-4321", "829-000-1234", "849-111-2233", "809 999 9999", "1-111-222-3344"]) {
      const r = validarLead({ ...bueno, whatsapp: n });
      expect(r.ok, n).toBe(false);
      if (!r.ok) expect(r.campo).toBe("whatsapp");
    }
    for (const n of ["809-321-4567", "809-555-1234", "829 347 2861", "(849) 860-1290", "809-756-8318", "+1 305 482 7710", "+34 612 498 731"]) {
      expect(validarLead({ ...bueno, whatsapp: n }).ok, n).toBe(true);
    }
    expect(numeroDudoso("18098000000")).toBe(true);
  });

  it("muestra el teléfono bonito", () => {
    expect(telefonoBonito("18095551234")).toBe("809-555-1234");
    expect(telefonoBonito("34600111222")).toBe("+34600111222");
  });
});
