import { beforeEach, describe, expect, it, vi } from "vitest";
import { crearFakeDb } from "./fakeSupabase";

let db = crearFakeDb();
vi.mock("@/lib/server/supabase", () => ({
  supabaseAdmin: () => db.cliente,
  explicarError: (e: unknown) => String(e),
  ipDe: (req: Request) => req.headers.get("x-forwarded-for") ?? "ip",
}));

const enviarCorreo = vi.fn(async (_d: { correo: string; nombre: string; codigo: string }) => "enviado");
vi.mock("@/lib/server/correo", () => ({ enviarCodigoPorCorreo: (d: { correo: string; nombre: string; codigo: string }) => enviarCorreo(d) }));

process.env.HOTMART_HOTTOK = "token-de-prueba";
const { POST: webhook } = await import("@/app/api/hotmart/route");
const { POST: gracias } = await import("@/app/api/gracias/route");

function evento(event: string, extra: { transaction?: string; email?: string; price?: object } = {}) {
  return {
    id: "x",
    event,
    version: "2.0.0",
    data: {
      product: { id: 123, name: "Obrix" },
      buyer: { name: "Pedro Martínez", email: extra.email ?? "Pedro@Correo.com", checkout_phone: "8093214567" },
      purchase: { transaction: extra.transaction ?? "HP1234567890", status: "APPROVED", price: extra.price ?? { value: 47, currency_value: "USD" } },
    },
  };
}

const enviar = (cuerpo: object, token = "token-de-prueba") =>
  webhook(new Request("http://x/api/hotmart", { method: "POST", headers: { "X-HOTMART-HOTTOK": token }, body: JSON.stringify(cuerpo) }));

const buscar = (correo: string, transaccion: string, ip = "1.1.1.1") =>
  gracias(new Request("http://x/api/gracias", { method: "POST", headers: { "x-forwarded-for": ip }, body: JSON.stringify({ correo, transaccion }) }));

beforeEach(() => {
  db = crearFakeDb();
  delete process.env.HOTMART_PRODUCTO_ID;
  enviarCorreo.mockReset();
  enviarCorreo.mockResolvedValue("enviado");
});

describe("correo con el código", () => {
  it("se envía una sola vez al crear la licencia, con su código", async () => {
    const j = await (await enviar(evento("PURCHASE_APPROVED"))).json();
    await enviar(evento("PURCHASE_APPROVED"));
    await enviar(evento("PURCHASE_COMPLETE"));
    expect(enviarCorreo).toHaveBeenCalledTimes(1);
    expect(enviarCorreo.mock.calls[0][0]).toEqual({ correo: "pedro@correo.com", nombre: "Pedro Martínez", codigo: j.codigo });
    expect(j.correo).toBe("enviado");
  });

  it("si el correo falla, la compra queda bien y Hotmart recibe 200", async () => {
    enviarCorreo.mockRejectedValue(new Error("Gmail no responde"));
    const r = await enviar(evento("PURCHASE_APPROVED"));
    expect(r.status).toBe(200);
    expect((await r.json()).correo).toBe("fallo");
    expect(db.tablas.licencias).toHaveLength(1);
  });
});

describe("webhook de Hotmart", () => {
  it("rechaza un hottok falso sin tocar la base", async () => {
    const r = await enviar(evento("PURCHASE_APPROVED"), "otro");
    expect(r.status).toBe(401);
    expect(db.tablas.licencias).toHaveLength(0);
  });

  it("crea la licencia al aprobarse la compra", async () => {
    const r = await enviar(evento("PURCHASE_APPROVED"));
    expect(r.status).toBe(200);
    const j = await r.json();
    expect(j.estado).toBe("creada");
    const l = db.tablas.licencias[0];
    expect(l.codigo).toMatch(/^OBX-/);
    expect(l).toMatchObject({ origen: "hotmart", correo: "pedro@correo.com", transaccion: "HP1234567890", nombre: "Pedro Martínez", monto_pagado: 47, max_dispositivos: 1 });
  });

  it("no duplica si Hotmart repite el aviso o manda COMPLETE después", async () => {
    await enviar(evento("PURCHASE_APPROVED"));
    const r = await (await enviar(evento("PURCHASE_COMPLETE"))).json();
    expect(r.estado).toBe("ya_existia");
    expect(db.tablas.licencias).toHaveLength(1);
  });

  it("usa el precio de config si Hotmart cobra en otra moneda", async () => {
    await enviar(evento("PURCHASE_APPROVED", { price: { value: 2900, currency_value: "DOP" } }));
    expect(db.tablas.licencias[0].monto_pagado).toBe(47);
  });

  it("desactiva la licencia con reembolso o contracargo", async () => {
    await enviar(evento("PURCHASE_APPROVED"));
    const r = await (await enviar(evento("PURCHASE_REFUNDED"))).json();
    expect(r.estado).toBe("desactivada");
    expect(db.tablas.licencias[0].activa).toBe(false);
  });

  it("ignora eventos que no importan y otros productos", async () => {
    expect((await (await enviar(evento("PURCHASE_BILLET_PRINTED"))).json()).estado).toBe("ignorado");
    process.env.HOTMART_PRODUCTO_ID = "999";
    expect((await (await enviar(evento("PURCHASE_APPROVED"))).json()).estado).toBe("ignorado");
    expect(db.tablas.licencias).toHaveLength(0);
  });
});

describe("página de gracias", () => {
  it("entrega el código con el correo y la compra correctos", async () => {
    await enviar(evento("PURCHASE_APPROVED"));
    const r = await buscar(" PEDRO@correo.com ", "hp1234567890");
    expect(r.status).toBe(200);
    const j = await r.json();
    expect(j.codigo).toBe(db.tablas.licencias[0].codigo);
  });

  it("no lo entrega con otro correo y cuenta el intento", async () => {
    await enviar(evento("PURCHASE_APPROVED"));
    const r = await buscar("otro@correo.com", "HP1234567890");
    expect(r.status).toBe(404);
    expect(await r.json()).not.toHaveProperty("codigo");
    expect(db.tablas.intentos_fallidos).toHaveLength(1);
  });

  it("dice que fue reembolsada", async () => {
    await enviar(evento("PURCHASE_APPROVED"));
    await enviar(evento("PURCHASE_CHARGEBACK"));
    expect((await buscar("pedro@correo.com", "HP1234567890")).status).toBe(410);
  });

  it("bloquea después de muchos intentos", async () => {
    for (let i = 0; i < 10; i++) await buscar("a@b.com", "HP000" + i, "9.9.9.9");
    expect((await buscar("a@b.com", "HP999", "9.9.9.9")).status).toBe(429);
  });
});
