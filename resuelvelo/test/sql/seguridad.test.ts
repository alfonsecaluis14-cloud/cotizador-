/**
 * Pruebas de las migraciones y de la seguridad por filas (RLS) contra un
 * Postgres real con PostGIS. Se corren con `npm run test:sql`, que levanta un
 * Postgres temporal. Sin SQL_TEST_URL se saltan (así `npm test` no lo necesita).
 */
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const URL_BASE = process.env.SQL_TEST_URL;
const RAIZ = path.resolve(__dirname, "../..");
const leer = (archivo: string) => readFileSync(path.join(RAIZ, archivo), "utf8");

type Fila = Record<string, unknown>;
type Consulta = (sql: string, params?: unknown[]) => Promise<Fila[]>;

describe.skipIf(!URL_BASE)("Base de datos: migraciones y seguridad", () => {
  let db: Client;

  /** Corre `fn` como si fuera una petición del navegador de ese usuario (null = sin sesión). */
  async function como<T>(uid: string | null, fn: (q: Consulta) => Promise<T>): Promise<T> {
    await db.query("begin");
    try {
      await db.query(`set local role ${uid ? "authenticated" : "anon"}`);
      await db.query("select set_config('request.jwt.claim.sub', $1, true)", [uid ?? ""]);
      const r = await fn(async (sql, params) => (await db.query(sql, params)).rows);
      await db.query("commit");
      return r;
    } catch (e) {
      await db.query("rollback");
      throw e;
    }
  }

  /** Como superusuario (SQL Editor de Supabase / funciones del servidor). */
  const sql = async (texto: string, params?: unknown[]) => (await db.query(texto, params)).rows;

  async function crearUsuario(telefono: string): Promise<string> {
    const [u] = await sql("insert into auth.users (phone) values ($1) returning id", [telefono]);
    return u.id as string;
  }

  let cliente: string;
  let clienteB: string;
  let tecnico: string;
  let tecnicoB: string;
  let admin: string;
  let trabajo: string;
  let direccion: string;

  beforeAll(async () => {
    const base = new URL(URL_BASE!);
    const control = new Client({ connectionString: base.toString() });
    await control.connect();
    await control.query("drop database if exists resuelvelo_test");
    await control.query("create database resuelvelo_test");
    await control.end();

    base.pathname = "/resuelvelo_test";
    db = new Client({ connectionString: base.toString() });
    await db.connect();

    await db.query(leer("test/sql/supabase-stubs.sql"));
    const migraciones = readdirSync(path.join(RAIZ, "supabase/migrations")).filter((f) => f.endsWith(".sql")).sort();
    for (const m of migraciones) await db.query(leer(`supabase/migrations/${m}`));
    await db.query(leer("supabase/seed.sql"));
    await db.query(leer("supabase/seed.sql")); // se puede correr dos veces

    cliente = await crearUsuario("18095550001");
    clienteB = await crearUsuario("18095550002");
    tecnico = await crearUsuario("18295550003");
    tecnicoB = await crearUsuario("18495550004");
    admin = await crearUsuario("18095550005");
  });

  afterAll(async () => {
    await db?.end();
  });

  describe("datos iniciales", () => {
    it("crea las 3 categorías de lanzamiento sin duplicar", async () => {
      const filas = await sql("select slug from public.categories order by sort_order");
      expect(filas.map((f) => f.slug)).toEqual(["aire-acondicionado", "plomeria", "electricidad"]);
    });

    it("crea servicios con precio fijo, diagnóstico y cotización", async () => {
      const filas = await sql(
        "select pricing_type, count(*)::int as n, min(base_price)::float as minimo from public.services group by 1 order by 1",
      );
      const porTipo = Object.fromEntries(filas.map((f) => [f.pricing_type, f]));
      expect(porTipo.fixed.n).toBeGreaterThanOrEqual(10);
      expect(porTipo.diagnosis.n).toBe(2);
      expect(porTipo.quote.n).toBeGreaterThanOrEqual(8);
      expect(porTipo.fixed.minimo).toBe(1500);
    });

    it("guarda las reglas de negocio de la sección 4", async () => {
      const filas = await sql("select key, value from public.settings");
      const s = Object.fromEntries(filas.map((f) => [f.key, f.value]));
      expect(Number(s.commission_rate)).toBe(0.12);
      expect(Number(s.search_radius_km)).toBe(8);
      expect(Number(s.expanded_radius_km)).toBe(15);
      expect(Number(s.offer_seconds)).toBe(180);
      expect(Number(s.wallet_min_balance)).toBe(500);
      expect(s.surcharges).toMatchObject({ urgent: 0.3, night: 0.5, sunday_holiday: 0.3 });
    });
  });

  describe("registro y rol", () => {
    it("crea el perfil solo al registrarse, con el teléfono en formato +1", async () => {
      const [p] = await sql("select role, phone from public.profiles where id = $1", [cliente]);
      expect(p).toEqual({ role: null, phone: "+18095550001" });
    });

    it("elige rol cliente con su nombre", async () => {
      const r = await como(cliente, (q) => q("select public.set_my_role('client', '  María   Pérez ') as r"));
      expect(r[0].r).toBe("client");
      const [p] = await sql("select role, full_name from public.profiles where id = $1", [cliente]);
      expect(p).toEqual({ role: "client", full_name: "María Pérez" });
    });

    it("no deja cambiar de cliente a técnico ni hacerse admin", async () => {
      await expect(como(cliente, (q) => q("select public.set_my_role('tech', 'María')"))).rejects.toThrow(
        /ya está registrada como cliente/,
      );
      await expect(como(clienteB, (q) => q("select public.set_my_role('admin', 'Pedro')"))).rejects.toThrow(
        /Elige si eres cliente o técnico/,
      );
    });

    it("pide el nombre", async () => {
      await expect(como(clienteB, (q) => q("select public.set_my_role('client', ' ')"))).rejects.toThrow(/Escribe tu nombre/);
    });

    it("sin sesión no se puede elegir rol", async () => {
      await expect(como(null, (q) => q("select public.set_my_role('client', 'Ana')"))).rejects.toThrow(/permission denied/);
    });

    it("al elegir técnico crea su ficha pendiente y su monedero en 0", async () => {
      await como(tecnico, (q) => q("select public.set_my_role('tech', 'Juan Técnico')"));
      await como(tecnicoB, (q) => q("select public.set_my_role('tech', 'Luis Técnico')"));
      await como(clienteB, (q) => q("select public.set_my_role('client', 'Pedro')"));
      const [t] = await sql("select status, is_available from public.tech_profiles where user_id = $1", [tecnico]);
      expect(t).toEqual({ status: "pending", is_available: false });
      const [w] = await sql("select balance::float as balance from public.wallets where tech_id = $1", [tecnico]);
      expect(w.balance).toBe(0);
    });

    it("el admin se asigna desde el SQL Editor", async () => {
      await sql("update public.profiles set role = 'admin', full_name = 'Luis' where id = $1", [admin]);
      const r = await como(admin, (q) => q("select public.is_admin() as a"));
      expect(r[0].a).toBe(true);
    });
  });

  describe("perfiles", () => {
    it("cada quien ve solo su perfil; el admin ve todos", async () => {
      const mios = await como(cliente, (q) => q("select id from public.profiles"));
      expect(mios.map((f) => f.id)).toEqual([cliente]);
      const todos = await como(admin, (q) => q("select id from public.profiles"));
      expect(todos).toHaveLength(5);
    });

    it("sin sesión no se ve ningún perfil", async () => {
      await expect(como(null, (q) => q("select id from public.profiles"))).rejects.toThrow(/permission denied/);
    });

    it("puedo cambiar mi nombre pero no mi rol ni mi teléfono", async () => {
      await como(cliente, (q) => q("update public.profiles set full_name = 'María P.' where id = $1", [cliente]));
      await expect(
        como(cliente, (q) => q("update public.profiles set role = 'admin' where id = $1", [cliente])),
      ).rejects.toThrow(/No puedes cambiar ese dato/);
      await expect(
        como(cliente, (q) => q("update public.profiles set phone = '+18090000000' where id = $1", [cliente])),
      ).rejects.toThrow(/No puedes cambiar ese dato/);
    });

    it("no puedo editar el perfil de otro", async () => {
      const r = await como(cliente, (q) =>
        q("update public.profiles set full_name = 'X' where id = $1 returning id", [clienteB]),
      );
      expect(r).toHaveLength(0);
    });
  });

  describe("técnicos", () => {
    it("el técnico no se puede aprobar solo ni ponerse disponible si está pendiente", async () => {
      await expect(
        como(tecnico, (q) => q("update public.tech_profiles set status = 'approved' where user_id = $1", [tecnico])),
      ).rejects.toThrow(/solo lo puede cambiar Resuélvelo/);
      await expect(
        como(tecnico, (q) => q("update public.tech_profiles set is_available = true where user_id = $1", [tecnico])),
      ).rejects.toThrow(/todavía no está aprobada/);
    });

    it("el técnico edita su cédula, radio y ubicación", async () => {
      await como(tecnico, (q) =>
        q(
          `update public.tech_profiles
              set cedula = '001-0000000-1', service_radius_km = 10,
                  current_location = extensions.st_point(-69.93, 18.47, 4326)::extensions.geography
            where user_id = $1`,
          [tecnico],
        ),
      );
      const [t] = await sql("select cedula, service_radius_km::float as r from public.tech_profiles where user_id = $1", [
        tecnico,
      ]);
      expect(t).toEqual({ cedula: "001-0000000-1", r: 10 });
    });

    it("el admin aprueba; entonces el técnico puede ponerse disponible", async () => {
      await como(admin, (q) => q("update public.tech_profiles set status = 'approved' where user_id = $1", [tecnico]));
      await como(tecnico, (q) => q("update public.tech_profiles set is_available = true where user_id = $1", [tecnico]));
      const [t] = await sql("select is_available, approved_at is not null as aprobado from public.tech_profiles where user_id = $1", [
        tecnico,
      ]);
      expect(t).toEqual({ is_available: true, aprobado: true });
    });

    it("si el admin lo suspende, deja de estar disponible", async () => {
      await como(admin, (q) => q("update public.tech_profiles set status = 'suspended' where user_id = $1", [tecnico]));
      const [t] = await sql("select is_available from public.tech_profiles where user_id = $1", [tecnico]);
      expect(t.is_available).toBe(false);
      await como(admin, (q) => q("update public.tech_profiles set status = 'approved' where user_id = $1", [tecnico]));
    });

    it("un cliente no ve la cédula de ningún técnico", async () => {
      const r = await como(cliente, (q) => q("select * from public.tech_profiles"));
      expect(r).toHaveLength(0);
    });

    it("el técnico elige sus categorías, pero no las de otro", async () => {
      const [cat] = await sql("select id from public.categories where slug = 'plomeria'");
      await como(tecnico, (q) => q("insert into public.tech_categories values ($1, $2)", [tecnico, cat.id]));
      await expect(
        como(tecnico, (q) => q("insert into public.tech_categories values ($1, $2)", [tecnicoB, cat.id])),
      ).rejects.toThrow(/row-level security/);
    });
  });

  describe("catálogo y configuración", () => {
    it("sin sesión se ven categorías, servicios y reglas", async () => {
      const c = await como(null, (q) => q("select count(*)::int as n from public.categories"));
      const s = await como(null, (q) => q("select count(*)::int as n from public.services"));
      const k = await como(null, (q) => q("select count(*)::int as n from public.settings"));
      expect(c[0].n).toBe(3);
      expect(s[0].n).toBeGreaterThan(20);
      expect(k[0].n).toBeGreaterThan(10);
    });

    it("las categorías inactivas solo las ve el admin", async () => {
      await sql("insert into public.categories (slug, name, active) values ('pintura', 'Pintura', false)");
      const c = await como(cliente, (q) => q("select slug from public.categories where slug = 'pintura'"));
      const a = await como(admin, (q) => q("select slug from public.categories where slug = 'pintura'"));
      expect(c).toHaveLength(0);
      expect(a).toHaveLength(1);
    });

    it("solo el admin cambia precios y reglas", async () => {
      const r = await como(cliente, (q) =>
        q("update public.services set base_price = 1 where pricing_type = 'fixed' returning id"),
      );
      expect(r).toHaveLength(0);
      const k = await como(tecnico, (q) =>
        q("update public.settings set value = '0.01' where key = 'commission_rate' returning key"),
      );
      expect(k).toHaveLength(0);
      const a = await como(admin, (q) =>
        q("update public.settings set value = '0.10' where key = 'commission_rate' returning key"),
      );
      expect(a).toHaveLength(1);
      await sql("update public.settings set value = '0.12' where key = 'commission_rate'");
    });

    it("sin sesión no se puede escribir en el catálogo", async () => {
      await expect(
        como(null, (q) => q("insert into public.categories (slug, name) values ('x', 'X')")),
      ).rejects.toThrow(/permission denied/);
    });
  });

  describe("direcciones y trabajos", () => {
    it("el cliente guarda su dirección y nadie más la ve", async () => {
      const [d] = await como(cliente, (q) =>
        q(
          `insert into public.addresses (user_id, label, address_text, sector, city, location)
           values ($1, 'Casa', 'Calle 1 #23', 'Naco', 'Santo Domingo',
                   extensions.st_point(-69.9312, 18.4762, 4326)::extensions.geography)
           returning id`,
          [cliente],
        ),
      );
      direccion = d.id as string;
      const otro = await como(clienteB, (q) => q("select id from public.addresses"));
      expect(otro).toHaveLength(0);
      await expect(
        como(clienteB, (q) => q("insert into public.addresses (user_id, address_text) values ($1, 'X')", [cliente])),
      ).rejects.toThrow(/row-level security/);
    });

    it("los trabajos todavía no se crean desde el navegador (llega en la Etapa 3)", async () => {
      const [cat] = await sql("select id from public.categories where slug = 'plomeria'");
      await expect(
        como(cliente, (q) =>
          q("insert into public.jobs (client_id, category_id, flow, address_id) values ($1, $2, 'instant', $3)", [
            cliente,
            cat.id,
            direccion,
          ]),
        ),
      ).rejects.toThrow(/row-level security/);
      const [j] = await sql(
        `insert into public.jobs (client_id, category_id, flow, address_id, description, price_quoted)
         values ($1, $2, 'instant', $3, 'Fuga en el fregadero', 1500) returning id`,
        [cliente, cat.id, direccion],
      );
      trabajo = j.id as string;
    });

    it("el cliente ve su trabajo; otro cliente y los técnicos sin oferta no", async () => {
      expect(await como(cliente, (q) => q("select id from public.jobs"))).toHaveLength(1);
      expect(await como(clienteB, (q) => q("select id from public.jobs"))).toHaveLength(0);
      expect(await como(tecnico, (q) => q("select id from public.jobs"))).toHaveLength(0);
    });

    it("con una oferta el técnico ve el trabajo, pero no la dirección exacta", async () => {
      await sql("insert into public.job_offers (job_id, tech_id, distance_km) values ($1, $2, 2.4)", [trabajo, tecnico]);
      expect(await como(tecnico, (q) => q("select id from public.jobs"))).toHaveLength(1);
      expect(await como(tecnico, (q) => q("select id from public.job_offers"))).toHaveLength(1);
      expect(await como(tecnico, (q) => q("select id from public.addresses"))).toHaveLength(0);
      expect(await como(tecnicoB, (q) => q("select id from public.job_offers"))).toHaveLength(0);
      expect(await como(tecnico, (q) => q("select id from public.profiles where id = $1", [cliente]))).toHaveLength(0);
    });

    it("al asignarlo ve la dirección y el contacto del cliente", async () => {
      await sql("update public.jobs set tech_id = $1, status = 'accepted' where id = $2", [tecnico, trabajo]);
      expect(await como(tecnico, (q) => q("select id from public.addresses"))).toHaveLength(1);
      const [p] = await como(tecnico, (q) => q("select phone from public.profiles where id = $1", [cliente]));
      expect(p.phone).toBe("+18095550001");
      expect(await como(cliente, (q) => q("select id from public.profiles where id = $1", [tecnico]))).toHaveLength(1);
    });

    it("el cliente no puede cambiar el estado ni el precio del trabajo", async () => {
      const r = await como(cliente, (q) =>
        q("update public.jobs set status = 'completed', price_final = 1 where id = $1 returning id", [trabajo]),
      );
      expect(r).toHaveLength(0);
    });

    it("cada cambio de estado queda en la línea de tiempo", async () => {
      await sql("update public.jobs set status = 'on_the_way' where id = $1", [trabajo]);
      const eventos = await como(cliente, (q) =>
        q("select status from public.job_events where job_id = $1 order by id", [trabajo]),
      );
      expect(eventos.map((e) => e.status)).toEqual(["requested", "accepted", "on_the_way"]);
      expect(await como(clienteB, (q) => q("select id from public.job_events"))).toHaveLength(0);
    });
  });

  describe("chat", () => {
    it("escriben y leen solo el cliente y el técnico del trabajo", async () => {
      await como(cliente, (q) =>
        q("insert into public.messages (job_id, sender_id, body) values ($1, $2, 'Hola, ¿a qué hora llega?')", [
          trabajo,
          cliente,
        ]),
      );
      await como(tecnico, (q) =>
        q("insert into public.messages (job_id, sender_id, body) values ($1, $2, 'En 20 minutos')", [trabajo, tecnico]),
      );
      await expect(
        como(clienteB, (q) =>
          q("insert into public.messages (job_id, sender_id, body) values ($1, $2, 'hola')", [trabajo, clienteB]),
        ),
      ).rejects.toThrow(/row-level security/);
      await expect(
        como(cliente, (q) =>
          q("insert into public.messages (job_id, sender_id, body) values ($1, $2, 'suplantar')", [trabajo, tecnico]),
        ),
      ).rejects.toThrow(/row-level security/);
      expect(await como(tecnico, (q) => q("select id from public.messages"))).toHaveLength(2);
      expect(await como(tecnicoB, (q) => q("select id from public.messages"))).toHaveLength(0);
    });
  });

  describe("monedero", () => {
    it("el técnico reporta una recarga: queda pendiente y no suma todavía", async () => {
      await como(tecnico, (q) =>
        q("insert into public.wallet_transactions (tech_id, type, amount, proof_url) values ($1, 'topup', 1000, 'x.jpg')", [
          tecnico,
        ]),
      );
      const [w] = await sql("select balance::float as b from public.wallets where tech_id = $1", [tecnico]);
      expect(w.b).toBe(0);
    });

    it("el técnico no puede confirmarse una recarga ni inventarse saldo", async () => {
      await expect(
        como(tecnico, (q) =>
          q("insert into public.wallet_transactions (tech_id, type, amount, status) values ($1, 'topup', 9999, 'confirmed')", [
            tecnico,
          ]),
        ),
      ).rejects.toThrow(/row-level security/);
      const r = await como(tecnico, (q) =>
        q("update public.wallet_transactions set status = 'confirmed' where tech_id = $1 returning id", [tecnico]),
      );
      expect(r).toHaveLength(0);
      const u = await como(tecnico, (q) => q("update public.wallets set balance = 99999 returning tech_id"));
      expect(u).toHaveLength(0);
    });

    it("cuando el admin confirma, suma una sola vez", async () => {
      await como(admin, (q) =>
        q("update public.wallet_transactions set status = 'confirmed' where tech_id = $1 and status = 'pending'", [tecnico]),
      );
      await expect(
        como(admin, (q) => q("update public.wallet_transactions set amount = 5000 where tech_id = $1", [tecnico])),
      ).rejects.toThrow(/no se puede cambiar/);
      const [w] = await sql("select balance::float as b from public.wallets where tech_id = $1", [tecnico]);
      expect(w.b).toBe(1000);
    });

    it("la comisión resta del saldo", async () => {
      await sql(
        "insert into public.wallet_transactions (tech_id, type, amount, job_id, status) values ($1, 'commission', -180, $2, 'confirmed')",
        [tecnico, trabajo],
      );
      const [w] = await sql("select balance::float as b from public.wallets where tech_id = $1", [tecnico]);
      expect(w.b).toBe(820);
      await expect(
        sql("insert into public.wallet_transactions (tech_id, type, amount) values ($1, 'commission', 180)", [tecnico]),
      ).rejects.toThrow(/check constraint/);
    });

    it("cada técnico ve solo su monedero", async () => {
      expect(await como(tecnicoB, (q) => q("select tech_id from public.wallets"))).toEqual([{ tech_id: tecnicoB }]);
      expect(await como(tecnicoB, (q) => q("select id from public.wallet_transactions"))).toHaveLength(0);
      expect(await como(cliente, (q) => q("select tech_id from public.wallets"))).toHaveLength(0);
    });
  });

  describe("disputas", () => {
    it("las abre un participante del trabajo; otro cliente no", async () => {
      await como(cliente, (q) =>
        q("insert into public.disputes (job_id, opened_by, reason) values ($1, $2, 'No terminó')", [trabajo, cliente]),
      );
      await expect(
        como(clienteB, (q) =>
          q("insert into public.disputes (job_id, opened_by, reason) values ($1, $2, 'X')", [trabajo, clienteB]),
        ),
      ).rejects.toThrow(/row-level security/);
      expect(await como(tecnico, (q) => q("select id from public.disputes"))).toHaveLength(1);
    });
  });

  describe("PostGIS", () => {
    it("encuentra técnicos aprobados y disponibles dentro del radio", async () => {
      await como(tecnico, (q) => q("update public.tech_profiles set is_available = true where user_id = $1", [tecnico]));
      const r = await sql(
        `select t.user_id,
                round((extensions.st_distance(t.current_location, a.location) / 1000)::numeric, 1)::float as km
           from public.tech_profiles t, public.addresses a
          where a.id = $1 and t.status = 'approved' and t.is_available
            and extensions.st_dwithin(t.current_location, a.location, 8000)`,
        [direccion],
      );
      expect(r).toHaveLength(1);
      expect(r[0].user_id).toBe(tecnico);
      expect(r[0].km).toBeGreaterThan(0);
      expect(r[0].km).toBeLessThan(8);
    });
  });

  it("ningún nombre de política se recorta (Postgres corta en 63 bytes)", async () => {
    const r = await sql("select policyname from pg_policies where schemaname = 'public' and octet_length(policyname) >= 63");
    expect(r).toEqual([]);
  });

  it("todas las tablas tienen RLS activado", async () => {
    const r = await sql(
      `select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
        where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity`,
    );
    expect(r).toEqual([]);
  });
});
