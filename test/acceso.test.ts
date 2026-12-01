import { beforeEach, describe, expect, it, vi } from "vitest";
import { crearFakeDb } from "./fakeSupabase";

let db = crearFakeDb();
vi.mock("@/lib/server/supabase", () => ({
  supabaseAdmin: () => db.cliente,
  ipDe: (req: Request) => req.headers.get("x-forwarded-for") ?? "ip",
}));

const { POST: activar } = await import("@/app/api/activar/route");
const { POST: verificar } = await import("@/app/api/verificar/route");

function pedir(fn: (r: Request) => Promise<Response>, codigo: string, dispositivo: string, ip = "1.1.1.1") {
  return fn(
    new Request("http://x/api", { method: "POST", headers: { "x-forwarded-for": ip }, body: JSON.stringify({ codigo, dispositivo_id: dispositivo }) }),
  ).then(async (r) => ({ status: r.status, ...(await r.json()) }));
}

beforeEach(() => {
  db = crearFakeDb();
  db.tablas.licencias.push({ codigo: "CP-ABCD-2345", nombre: "Pedro", activa: true, max_dispositivos: 2, vence_el: null });
});

describe("/api/activar y /api/verificar", () => {
  it("activa, acepta el código escrito de cualquier forma y registra el celular", async () => {
    const r = await pedir(activar, "cp abcd 2345", "cel1");
    expect(r).toMatchObject({ ok: true, codigo: "CP-ABCD-2345", nombre: "Pedro" });
    expect(db.tablas.activaciones).toHaveLength(1);
  });

  it("respeta el máximo de celulares, pero un celular ya registrado vuelve a entrar", async () => {
    await pedir(activar, "CP-ABCD-2345", "cel1");
    await pedir(activar, "CP-ABCD-2345", "cel2");
    expect(await pedir(activar, "CP-ABCD-2345", "cel3")).toMatchObject({ ok: false, motivo: "max_dispositivos" });
    expect(await pedir(activar, "CP-ABCD-2345", "cel1")).toMatchObject({ ok: true });
    expect(db.tablas.activaciones).toHaveLength(2);
  });

  it("verificar no registra celulares nuevos", async () => {
    expect(await pedir(verificar, "CP-ABCD-2345", "cel9")).toMatchObject({ ok: false, motivo: "dispositivo_no_registrado" });
    expect(db.tablas.activaciones).toHaveLength(0);
    await pedir(activar, "CP-ABCD-2345", "cel9");
    expect(await pedir(verificar, "CP-ABCD-2345", "cel9")).toMatchObject({ ok: true });
  });

  it("desactivado y vencido", async () => {
    await pedir(activar, "CP-ABCD-2345", "cel1");
    db.tablas.licencias[0].activa = false;
    expect(await pedir(verificar, "CP-ABCD-2345", "cel1")).toMatchObject({ ok: false, motivo: "inactiva" });
    db.tablas.licencias[0].activa = true;
    db.tablas.licencias[0].vence_el = "2020-01-01";
    expect(await pedir(verificar, "CP-ABCD-2345", "cel1")).toMatchObject({ ok: false, motivo: "vencida" });
  });

  it("bloquea una IP después de 10 códigos inventados", async () => {
    for (let i = 0; i < 10; i++) expect(await pedir(activar, "CP-ZZZZ-ZZZZ", "c", "6.6.6.6")).toMatchObject({ ok: false, motivo: "no_existe" });
    expect(await pedir(activar, "CP-ABCD-2345", "c", "6.6.6.6")).toMatchObject({ status: 429, motivo: "demasiados_intentos" });
    // Otra IP sigue entrando normal
    expect(await pedir(activar, "CP-ABCD-2345", "c", "7.7.7.7")).toMatchObject({ ok: true });
  });

  it("rechaza datos rotos sin caerse", async () => {
    const r = await activar(new Request("http://x", { method: "POST", body: "no es json" }));
    expect(r.status).toBe(400);
    expect(await pedir(activar, "CP-ABCD-2345", "")).toMatchObject({ ok: false, motivo: "datos_invalidos" });
  });
});

describe("códigos viejos CP y nuevos OBX conviven", () => {
  it("un código CP vendido antes sigue activando, aunque se escriba sin prefijo", async () => {
    expect(await pedir(activar, "CP-ABCD-2345", "celA")).toMatchObject({ ok: true, codigo: "CP-ABCD-2345" });
    expect(await pedir(verificar, "abcd2345", "celA")).toMatchObject({ ok: true, codigo: "CP-ABCD-2345" });
  });
  it("un código OBX nuevo activa", async () => {
    db.tablas.licencias.push({ codigo: "OBX-WXYZ-6789", nombre: "Ana", activa: true, max_dispositivos: 1, vence_el: null });
    expect(await pedir(activar, "obx wxyz 6789", "celB")).toMatchObject({ ok: true, codigo: "OBX-WXYZ-6789" });
    expect(await pedir(activar, "WXYZ6789", "celB")).toMatchObject({ ok: true, codigo: "OBX-WXYZ-6789" });
  });
});
