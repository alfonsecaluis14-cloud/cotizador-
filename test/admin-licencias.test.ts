import { beforeEach, describe, expect, it, vi } from "vitest";
import { crearFakeDb } from "./fakeSupabase";

let db = crearFakeDb();
vi.mock("@/lib/server/supabase", () => ({ supabaseAdmin: () => db.cliente, explicarError: (e: unknown) => String(e) }));
vi.mock("@/lib/server/admin", () => ({ esAdmin: async () => true, noAutorizado: () => new Response("no", { status: 401 }) }));

const { POST } = await import("@/app/api/admin/licencias/route");
const { PATCH } = await import("@/app/api/admin/licencias/[codigo]/route");

const crear = (body: object) => POST(new Request("http://x", { method: "POST", body: JSON.stringify(body) })).then((r) => r.json());

beforeEach(() => {
  db = crearFakeDb();
});

describe("crear código con monto pagado", () => {
  it("usa el precio actual (US$70) si no se manda monto", async () => {
    const { licencia } = await crear({ nombre: "Pedro" });
    expect(licencia.monto_pagado).toBe(70);
    expect(licencia.codigo).toMatch(/^OBX-/);
    expect(licencia.max_dispositivos).toBe(1);
  });
  it("respeta un descuento", async () => {
    const { licencia } = await crear({ nombre: "Ana", monto_pagado: "55" });
    expect(licencia.monto_pagado).toBe(55);
  });
  it("se puede corregir después", async () => {
    const { licencia } = await crear({ nombre: "Luis" });
    const r = await PATCH(new Request("http://x", { method: "PATCH", body: JSON.stringify({ monto_pagado: 60 }) }), { params: Promise.resolve({ codigo: licencia.codigo }) });
    expect((await r.json()).licencia.monto_pagado).toBe(60);
  });
});
