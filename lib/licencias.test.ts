import { describe, expect, it } from "vitest";
import { ALFABETO_CODIGO, decidirAcceso, estadoLocal, estaVencida, generarCodigo, hoyRD, normalizarCodigo } from "./licencias";

const lic = { activa: true, vence_el: null, max_dispositivos: 2 };
const base = { licencia: lic, dispositivos: [] as string[], dispositivoId: "d1", registrar: true, hoy: "2026-12-01" };

describe("códigos", () => {
  it("genera OBX-XXXX-XXXX sin O, 0, I, 1 en las letras", () => {
    for (let i = 0; i < 200; i++) {
      const c = generarCodigo((m) => Math.floor(Math.random() * m));
      expect(c).toMatch(/^OBX-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/);
    }
    expect(ALFABETO_CODIGO).not.toMatch(/[O0I1]/);
  });
  it("normaliza lo que escribe el usuario", () => {
    expect(normalizarCodigo("cp-abcd-2345")).toBe("CP-ABCD-2345");
    expect(normalizarCodigo(" cp abcd 2345 ")).toBe("CP-ABCD-2345");
    expect(normalizarCodigo("ABCD2345")).toBe("OBX-ABCD-2345");
    expect(normalizarCodigo("CP-ABC")).toBeNull();
    expect(normalizarCodigo("")).toBeNull();
  });
});

describe("decidirAcceso", () => {
  it("código que no existe", () => expect(decidirAcceso({ ...base, licencia: null })).toEqual({ ok: false, motivo: "no_existe" }));
  it("desactivado", () => expect(decidirAcceso({ ...base, licencia: { ...lic, activa: false } })).toEqual({ ok: false, motivo: "inactiva" }));
  it("vencido ayer, válido hoy", () => {
    expect(decidirAcceso({ ...base, licencia: { ...lic, vence_el: "2026-11-30" } })).toEqual({ ok: false, motivo: "vencida" });
    expect(decidirAcceso({ ...base, licencia: { ...lic, vence_el: "2026-12-01" } }).ok).toBe(true);
  });
  it("registra dispositivo nuevo si hay cupo", () => expect(decidirAcceso({ ...base, dispositivos: ["x"] })).toEqual({ ok: true, registrarNuevo: true }));
  it("no pasa del máximo de dispositivos", () =>
    expect(decidirAcceso({ ...base, dispositivos: ["x", "y"] })).toEqual({ ok: false, motivo: "max_dispositivos" }));
  it("un dispositivo ya registrado siempre vuelve a entrar", () =>
    expect(decidirAcceso({ ...base, dispositivos: ["x", "d1", "y"] })).toEqual({ ok: true, registrarNuevo: false }));
  it("verificar no registra dispositivos nuevos", () =>
    expect(decidirAcceso({ ...base, registrar: false })).toEqual({ ok: false, motivo: "dispositivo_no_registrado" }));
});

describe("estadoLocal", () => {
  const ahora = new Date("2026-12-01T12:00:00Z").getTime();
  const hace = (dias: number) => new Date(ahora - dias * 86_400_000).toISOString();
  it("sin código", () => expect(estadoLocal(null, ahora)).toBe("activar"));
  it("menos de 7 días: usar sin verificar", () => expect(estadoLocal(hace(6.9), ahora)).toBe("usar"));
  it("7 a 14 días: usar y verificar si hay internet", () => expect(estadoLocal(hace(10), ahora)).toBe("usar_y_verificar"));
  it("más de 14 días: verificar sí o sí", () => expect(estadoLocal(hace(15), ahora)).toBe("verificar_ya"));
  it("fecha en el futuro: verificar", () => expect(estadoLocal(hace(-3), ahora)).toBe("verificar_ya"));
});

describe("fechas", () => {
  it("hoy en RD (UTC-4)", () => expect(hoyRD(new Date("2026-12-02T02:00:00Z"))).toBe("2026-12-01"));
  it("sin vencimiento nunca vence", () => expect(estaVencida(null, "2099-01-01")).toBe(false));
});

describe("link personal", async () => {
  const { codigoDelLink, linkActivacion, mensajeBienvenida } = await import("./licencias");
  it("arma y lee el link", () => {
    const link = linkActivacion("https://app.com/", "CP-ABCD-2345");
    expect(link).toBe("https://app.com/?codigo=CP-ABCD-2345");
    expect(codigoDelLink(new URL(link).search)).toBe("CP-ABCD-2345");
    expect(codigoDelLink("?codigo=cpabcd2345")).toBe("CP-ABCD-2345");
    expect(codigoDelLink("?codigo=OBX-ABCD-2345")).toBe("OBX-ABCD-2345");
    expect(codigoDelLink("?codigo=basura")).toBeNull();
    expect(codigoDelLink("")).toBeNull();
  });
  it("el mensaje de bienvenida trae el link personal", () => {
    expect(mensajeBienvenida({ nombre: "Pedro Pérez", codigo: "CP-ABCD-2345", link: "https://app.com" })).toContain("https://app.com/?codigo=CP-ABCD-2345");
  });
});

describe("precio y monto pagado", async () => {
  const { leerMonto } = await import("./licencias");
  const cfg = await import("./config");
  it("precio en un solo lugar", () => {
    expect(cfg.PRECIO_USD).toBe(47);
    expect(cfg.PRECIO_TEXTO).toBe("US$47");
    expect(cfg.PRECIO_LINEA).toBe("US$47 · Pago único · Sin mensualidades");
    expect(cfg.MENSAJE_PEDIR_CODIGO).toBe("Hola, quiero Obrix (US$47, pago único)");
  });
  it("monto pagado", () => {
    expect(leerMonto(undefined, 70)).toBe(70);
    expect(leerMonto("", 70)).toBe(70);
    expect(leerMonto("55", 70)).toBe(55);
    expect(leerMonto("US$ 49.999", 70)).toBe(50);
    expect(leerMonto(-5, 70)).toBe(0);
    expect(leerMonto("abc", 70)).toBe(0);
  });
});

describe("Obrix: códigos OBX nuevos y CP viejos", async () => {
  const { candidatosCodigo, generarCodigo, normalizarCodigo } = await import("./licencias");
  it("los códigos nuevos salen OBX-XXXX-XXXX", () => {
    for (let i = 0; i < 50; i++) expect(generarCodigo((m) => Math.floor(Math.random() * m))).toMatch(/^OBX-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/);
  });
  it("entiende OBX y CP escritos de cualquier forma", () => {
    expect(normalizarCodigo("obx abcd 2345")).toBe("OBX-ABCD-2345");
    expect(normalizarCodigo("OBXABCD2345")).toBe("OBX-ABCD-2345");
    expect(normalizarCodigo("cp-abcd-2345")).toBe("CP-ABCD-2345");
    expect(normalizarCodigo("ABCD2345")).toBe("OBX-ABCD-2345");
    expect(normalizarCodigo("OBX-ABC")).toBeNull();
  });
  it("sin prefijo busca los dos", () => {
    expect(candidatosCodigo("abcd2345")).toEqual(["OBX-ABCD-2345", "CP-ABCD-2345"]);
    expect(candidatosCodigo("CP-ABCD-2345")).toEqual(["CP-ABCD-2345"]);
    expect(candidatosCodigo("basura")).toEqual([]);
  });
});
