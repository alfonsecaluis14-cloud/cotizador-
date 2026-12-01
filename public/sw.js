/* Obrix: service worker para abrir la app y cotizar sin internet. */
const VERSION = new URL(self.location.href).searchParams.get("v") || "local";
const CACHE = "obrix-" + VERSION;
const PAGINAS = ["/", "/historial", "/negocio", "/cotizacion", "/factura"];
const EXTRAS = ["/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png", "/icons/apple-touch-icon.png"];
const ESPERA_RED_MS = 4000; // con señal mala en la obra, no esperar más que esto

// Guarda las páginas y todos los archivos que usan (JS, CSS) al instalar.
async function precargar() {
  const cache = await caches.open(CACHE);
  const archivos = new Set(EXTRAS);
  await Promise.all(
    PAGINAS.map(async (ruta) => {
      try {
        const r = await fetch(ruta, { cache: "reload", credentials: "same-origin" });
        if (!r.ok) return;
        const html = await r.clone().text();
        await cache.put(ruta, r);
        for (const m of html.matchAll(/\/_next\/static\/[^"'\s)\\]+/g)) archivos.add(m[0]);
      } catch {
        /* sin internet al instalar: se llena luego */
      }
    }),
  );
  await Promise.all([...archivos].map((u) => cache.add(u).catch(() => {})));
}

self.addEventListener("install", (e) => {
  e.waitUntil(precargar().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    (async () => {
      const nombres = await caches.keys();
      await Promise.all(nombres.filter((n) => (n.startsWith("obrix-") || n.startsWith("cotizador-")) && n !== CACHE).map((n) => caches.delete(n)));
      await self.clients.claim();
    })(),
  );
});

function conTiempo(promesa, ms) {
  return new Promise((ok, mal) => {
    const t = setTimeout(() => mal(new Error("tiempo")), ms);
    promesa.then((r) => (clearTimeout(t), ok(r)), (e) => (clearTimeout(t), mal(e)));
  });
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // Nunca guardar las rutas del servidor ni el panel de administrador.
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/admin")) return;
  // Datos internos de navegación de Next: si fallan, Next abre la página completa (que sí está guardada).
  if (req.headers.get("RSC") === "1" || url.searchParams.has("_rsc")) return;

  // Archivos con nombre único (no cambian): primero lo guardado.
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    e.respondWith(
      caches.open(CACHE).then(async (cache) => {
        const guardado = await cache.match(req);
        if (guardado) return guardado;
        const r = await fetch(req);
        if (r.ok) cache.put(req, r.clone());
        return r;
      }),
    );
    return;
  }

  // Páginas: primero internet (para tener lo último); si no hay, la guardada.
  if (req.mode === "navigate") {
    const clave = url.pathname;
    e.respondWith(
      (async () => {
        const cache = await caches.open(CACHE);
        try {
          const r = await conTiempo(fetch(req), ESPERA_RED_MS);
          if (r.ok) cache.put(clave, r.clone());
          return r;
        } catch {
          return (await cache.match(clave)) || (await cache.match("/")) || Response.error();
        }
      })(),
    );
    return;
  }

  // Lo demás (manifest, favicon): lo guardado al momento y se actualiza por detrás.
  e.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const guardado = await cache.match(req);
      const red = fetch(req)
        .then((r) => {
          if (r.ok) cache.put(req, r.clone());
          return r;
        })
        .catch(() => guardado);
      return guardado || red;
    }),
  );
});
