import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { crearFakeDb } from "./fakeSupabase";

let db = crearFakeDb();
let falla = false;
vi.mock("@/lib/server/supabase", () => ({
  supabaseAdmin: () => {
    if (falla) throw new Error("sin supabase");
    return db.cliente;
  },
  explicarError: (e: unknown) => String(e),
  ipDe: (r: Request) => r.headers.get("x-forwarded-for") || "1.1.1.1",
}));
vi.mock("@/lib/server/admin", () => ({ esAdmin: async () => true, noAutorizado: () => new Response("no", { status: 401 }) }));

const { POST } = await import("@/app/api/leads/route");
const { enviarAHoja, urlHojaValida, fechaRD } = await import("@/lib/server/leads");
const admin = await import("@/app/api/admin/leads/route");
const adminId = await import("@/app/api/admin/leads/[id]/route");

const bueno = { oficio: "Pintura", como_cotiza: "Por nota de voz o mensaje", nombre: "Ana Rosario", whatsapp: "829 347 2861" };
const enviar = (body: object, ip = "1.1.1.1") =>
  POST(new Request("http://x/api/leads", { method: "POST", headers: { "x-forwarded-for": ip }, body: JSON.stringify(body) }));

const URL_HOJA = "https://script.google.com/macros/s/AKfy_abc-123/exec";

beforeEach(() => {
  db = crearFakeDb();
  falla = false;
  delete process.env.GOOGLE_SHEET_WEBHOOK_URL;
  delete process.env.GOOGLE_SHEET_SECRETO;
});
afterEach(() => vi.unstubAllGlobals());

describe("POST /api/leads", () => {
  it("guarda el interesado sin guardar la IP", async () => {
    const r = await enviar(bueno);
    expect(r.status).toBe(200);
    expect(await r.json()).toMatchObject({ ok: true, guardado: true, hoja: "sin_configurar" });
    expect(db.tablas.leads).toHaveLength(1);
    const fila = db.tablas.leads[0];
    expect(fila).toMatchObject({ nombre: "Ana Rosario", whatsapp: "18293472861", oficio: "Pintura", como_cotiza: "Por nota de voz o mensaje" });
    expect(String(fila.ip_hash)).toMatch(/^[0-9a-f]{32}$/);
    expect(JSON.stringify(fila)).not.toContain("1.1.1.1");
  });

  it("si el mismo WhatsApp lo llena otra vez, actualiza en vez de repetir", async () => {
    await enviar(bueno);
    await enviar({ ...bueno, oficio: "Sheetrock", nombre: "Ana R." });
    expect(db.tablas.leads).toHaveLength(1);
    expect(db.tablas.leads[0]).toMatchObject({ veces: 2, oficio: "Sheetrock", nombre: "Ana R." });
  });

  it("rechaza datos malos diciendo el campo", async () => {
    const r = await enviar({ ...bueno, whatsapp: "123" });
    expect(r.status).toBe(400);
    expect(await r.json()).toMatchObject({ ok: false, campo: "whatsapp" });
    expect(db.tablas.leads).toHaveLength(0);
  });

  it("ignora a los robots que llenan el campo trampa", async () => {
    const r = await enviar({ ...bueno, sitio_web: "http://spam" });
    expect(await r.json()).toEqual({ ok: true });
    expect(db.tablas.leads).toHaveLength(0);
  });

  it("frena a quien llena el quiz en bucle (8 por hora por conexión)", async () => {
    for (let i = 0; i < 8; i++) expect((await enviar({ ...bueno, whatsapp: `80962381${String(i).padStart(2, "0")}` }, "9.9.9.9")).status).toBe(200);
    expect((await enviar({ ...bueno, whatsapp: "8096239475" }, "9.9.9.9")).status).toBe(429);
    expect((await enviar({ ...bueno, whatsapp: "8096239475" }, "8.8.8.8")).status).toBe(200);
  });

  it("si Supabase falla, igual responde bien para que el quiz abra WhatsApp", async () => {
    falla = true;
    const r = await enviar(bueno);
    expect(r.status).toBe(200);
    expect(await r.json()).toMatchObject({ ok: true, guardado: false });
  });

  it("manda una copia a la hoja de Google con la clave", async () => {
    process.env.GOOGLE_SHEET_WEBHOOK_URL = URL_HOJA;
    process.env.GOOGLE_SHEET_SECRETO = "clave-larga";
    const fetchFalso = vi.fn(async () => new Response('{"ok":true}'));
    vi.stubGlobal("fetch", fetchFalso);
    const r = await enviar(bueno);
    expect(await r.json()).toMatchObject({ ok: true, guardado: true, hoja: "enviado" });
    expect(fetchFalso).toHaveBeenCalledOnce();
    const [url, init] = fetchFalso.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(URL_HOJA);
    const cuerpo = JSON.parse(String(init.body));
    expect(cuerpo).toMatchObject({ secreto: "clave-larga", nombre: "Ana Rosario", whatsapp: "829-347-2861", oficio: "Pintura", repetido: "" });
    expect(cuerpo.escribirle).toMatch(/^https:\/\/wa\.me\/18293472861\?text=/);
    expect(cuerpo.fecha).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/);
  });
});

describe("hoja de Google", () => {
  it("solo acepta links de Apps Script", () => {
    expect(urlHojaValida(URL_HOJA)).toBe(true);
    expect(urlHojaValida("https://evil.com/macros/s/x/exec")).toBe(false);
    expect(urlHojaValida("https://script.google.com/macros/s/x/exec?y=1")).toBe(false);
  });

  it("no manda nada si el link no es de Google", async () => {
    process.env.GOOGLE_SHEET_WEBHOOK_URL = "https://otro-sitio.com/recibir";
    const f = vi.fn();
    expect(await enviarAHoja({ nombre: "A", whatsapp: "18095551234", oficio: "Pintura", como_cotiza: "x" }, false, f as unknown as typeof fetch)).toBe("error");
    expect(f).not.toHaveBeenCalled();
  });

  it("avisa si la hoja rechaza la clave o no responde", async () => {
    process.env.GOOGLE_SHEET_WEBHOOK_URL = URL_HOJA;
    const lead = { nombre: "A", whatsapp: "18095551234", oficio: "Pintura", como_cotiza: "x" };
    expect(await enviarAHoja(lead, false, (async () => new Response('{"ok":false,"error":"clave"}')) as unknown as typeof fetch)).toBe("error");
    expect(await enviarAHoja(lead, false, (async () => { throw new Error("timeout"); }) as unknown as typeof fetch)).toBe("error");
  });

  it("pone la hora de República Dominicana", () => {
    expect(fechaRD(new Date("2026-12-03T18:05:00Z"))).toBe("2026-12-03 14:05");
  });
});

describe("/admin → Interesados", () => {
  it("lista, marca como contactado, anota y borra", async () => {
    await enviar(bueno);
    const lista = await (await admin.GET()).json();
    expect(lista.leads).toHaveLength(1);
    const id = String(lista.leads[0].id);
    const ctx = { params: Promise.resolve({ id }) };
    const r = await adminId.PATCH(new Request("http://x", { method: "PATCH", body: JSON.stringify({ contactado: true, notas: "Paga el viernes" }) }), ctx);
    expect((await r.json()).lead).toMatchObject({ contactado: true, notas: "Paga el viernes" });
    expect((await adminId.PATCH(new Request("http://x", { method: "PATCH", body: "{}" }), ctx)).status).toBe(400);
    expect((await adminId.PATCH(new Request("http://x", { method: "PATCH", body: "{}" }), { params: Promise.resolve({ id: "abc" }) })).status).toBe(400);
    await adminId.DELETE(new Request("http://x", { method: "DELETE" }), { params: Promise.resolve({ id }) });
    expect(db.tablas.leads).toHaveLength(0);
  });
});
