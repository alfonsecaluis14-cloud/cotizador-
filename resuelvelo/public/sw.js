/*
 * Resuélvelo: service worker.
 * - Hace la app instalable y la abre rápido (guarda JS, CSS e íconos).
 * - Sin internet muestra /sin-conexion en vez del dinosaurio de Chrome.
 * - NUNCA guarda pantallas con datos personales (cliente, técnico, admin) ni
 *   nada de Supabase: eso siempre viene de internet.
 */
const VERSION = new URL(self.location.href).searchParams.get("v") || "local";
const CACHE = "resuelvelo-" + VERSION;
const PAGINAS_PUBLICAS = ["/", "/entrar", "/sin-conexion"];
const EXTRAS = ["/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png", "/icon.svg"];
const ESPERA_RED_MS = 5000; // con señal mala, no esperar más que esto por una página pública

async function precargar() {
  const cache = await caches.open(CACHE);
  const archivos = new Set(EXTRAS);
  await Promise.all(
    PAGINAS_PUBLICAS.map(async (ruta) => {
      try {
        const r = await fetch(ruta, { cache: "reload", credentials: "same-origin" });
        // Si redirige (ej. /entrar con sesión abierta) no se guarda: podría ser una pantalla privada.
        if (!r.ok || r.redirected) return;
        const html = await r.clone().text();
        await cache.put(ruta, r);
        for (const m of html.matchAll(/\/_next\/static\/[^"'\s)\\]+/g)) archivos.add(m[0]);
      } catch {
        /* sin internet al instalar: se llena después */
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
      await Promise.all(nombres.filter((n) => n.startsWith("resuelvelo-") && n !== CACHE).map((n) => caches.delete(n)));
      await self.clients.claim();
    })(),
  );
});

function conTiempo(promesa, ms) {
  return new Promise((ok, mal) => {
    const t = setTimeout(() => mal(new Error("tiempo")), ms);
    promesa.then(
      (r) => (clearTimeout(t), ok(r)),
      (e) => (clearTimeout(t), mal(e)),
    );
  });
}

async function paginaSinConexion() {
  const cache = await caches.open(CACHE);
  return (
    (await cache.match("/sin-conexion")) ||
    new Response("<h1>No hay conexión</h1>", { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } })
  );
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // Supabase, Google Maps, etc.: directo a internet
  if (req.headers.get("RSC") === "1" || url.searchParams.has("_rsc")) return; // datos internos de Next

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

  if (req.mode !== "navigate") return;

  // Páginas públicas: primero internet; si no hay, la copia guardada.
  if (PAGINAS_PUBLICAS.includes(url.pathname)) {
    e.respondWith(
      (async () => {
        try {
          const r = await conTiempo(fetch(req), ESPERA_RED_MS);
          if (r.ok && r.type === "basic" && !r.redirected) {
            const cache = await caches.open(CACHE);
            cache.put(url.pathname, r.clone());
          }
          return r;
        } catch {
          const cache = await caches.open(CACHE);
          return (await cache.match(url.pathname)) || paginaSinConexion();
        }
      })(),
    );
    return;
  }

  // Pantallas privadas: siempre de internet. Sin conexión → aviso.
  e.respondWith(fetch(req).catch(() => paginaSinConexion()));
});
