/** Base de datos en memoria que imita las consultas de supabase-js que usa la app. */
type Fila = Record<string, unknown>;
type Filtro = (f: Fila) => boolean;

export function crearFakeDb() {
  const tablas: Record<string, Fila[]> = { licencias: [], activaciones: [], intentos_fallidos: [], leads: [] };
  let idSeq = 1;

  function query(tabla: string) {
    const filtros: Filtro[] = [];
    let op: "select" | "insert" | "update" | "delete" | "upsert" = "select";
    let payload: Fila | null = null;
    let conflicto: string[] = [];
    let head = false;
    let uno: "single" | "maybe" | null = null;
    let limite: number | null = null;
    let contar = false;

    const q = {
      select(_c?: string, opc?: { count?: string; head?: boolean }) {
        head = !!opc?.head;
        contar = opc?.count === "exact";
        return q;
      },
      insert(f: Fila) { op = "insert"; payload = f; return q; },
      update(f: Fila) { op = "update"; payload = f; return q; },
      upsert(f: Fila, o: { onConflict: string }) { op = "upsert"; payload = f; conflicto = o.onConflict.split(","); return q; },
      delete() { op = "delete"; return q; },
      eq(c: string, v: unknown) { filtros.push((f) => f[c] === v); return q; },
      gte(c: string, v: string) { filtros.push((f) => String(f[c]) >= v); return q; },
      lt(c: string, v: string) { filtros.push((f) => String(f[c]) < v); return q; },
      maybeSingle() { uno = "maybe"; return q; },
      single() { uno = "single"; return q; },
      limit(n: number) { limite = n; return q; },
      order() { return q; },
      then(ok: (r: unknown) => unknown, mal?: (e: unknown) => unknown) {
        return Promise.resolve(ejecutar()).then(ok, mal);
      },
    };

    function ejecutar() {
      const t = tablas[tabla];
      const coinciden = t.filter((f) => filtros.every((fn) => fn(f)));
      if (op === "insert" || op === "upsert") {
        const fila: Fila = { id: idSeq++, creado_el: new Date().toISOString(), ...payload! };
        if (op === "upsert") {
          const existe = t.find((f) => conflicto.every((c) => f[c] === fila[c]));
          if (existe) { Object.assign(existe, payload); return { data: existe, error: null }; }
        }
        t.push(fila);
        return { data: fila, error: null };
      }
      if (op === "update") { coinciden.forEach((f) => Object.assign(f, payload)); return { data: coinciden[0] ?? null, error: null }; }
      if (op === "delete") { tablas[tabla] = t.filter((f) => !coinciden.includes(f)); return { data: null, error: null }; }
      if (head) return { data: null, count: coinciden.length, error: null };
      if (uno) return { data: coinciden[0] ?? null, error: null };
      if (contar) return { data: coinciden.slice(0, limite ?? undefined), count: coinciden.length, error: null };
      return { data: coinciden, error: null };
    }
    return q;
  }

  return { tablas, cliente: { from: query } };
}
