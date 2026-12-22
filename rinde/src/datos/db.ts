import type { Estado } from "../tipos";
import { estadoVacio } from "./estado";

/** IndexedDB con un solo documento: cada cambio se guarda completo o no se guarda. */
const ALMACEN = "datos";
const CLAVE = "estado";
let nombre = "rinde";

/** Los datos de ejemplo usan otra base para no tocar los reales. */
export const usarBase = (n: string) => {
  nombre = n;
};

function abrir(): Promise<IDBDatabase> {
  return new Promise((ok, mal) => {
    const r = indexedDB.open(nombre, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(ALMACEN);
    r.onsuccess = () => ok(r.result);
    r.onerror = () => mal(r.error);
  });
}

export async function leer(): Promise<Estado> {
  const db = await abrir();
  try {
    return await new Promise((ok, mal) => {
      const r = db.transaction(ALMACEN).objectStore(ALMACEN).get(CLAVE);
      r.onsuccess = () => ok(r.result ?? estadoVacio());
      r.onerror = () => mal(r.error);
    });
  } finally {
    db.close();
  }
}

/** Lee, cambia y guarda en una sola transacción, así dos ventanas no se pisan. */
export async function cambiar(fn: (e: Estado) => Estado): Promise<Estado> {
  const db = await abrir();
  try {
    return await new Promise((ok, mal) => {
      const t = db.transaction(ALMACEN, "readwrite");
      const almacen = t.objectStore(ALMACEN);
      let nuevo: Estado;
      const r = almacen.get(CLAVE);
      r.onsuccess = () => {
        nuevo = fn(r.result ?? estadoVacio());
        almacen.put(nuevo, CLAVE);
      };
      t.oncomplete = () => ok(nuevo);
      t.onerror = t.onabort = () => mal(t.error ?? new Error("no se guardó"));
    });
  } finally {
    db.close();
  }
}
