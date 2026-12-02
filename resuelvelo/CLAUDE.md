@AGENTS.md

# Resuélvelo: notas para Claude Code

App de servicios del hogar en RD. Especificación completa: el PDF "Resuélvelo – Especificación para Claude
Code" (pídeselo al usuario si no está). Se construye **por etapas** (sección 9 del PDF); el estado de cada una
está en `README.md`. Termina una etapa, verifícala y para.

## Reglas del proyecto

- **Todo el texto de la interfaz en español dominicano claro** ("Pedir técnico", "Tu técnico va en camino").
  El código también usa nombres en español, como el resto del repo.
- **Mobile-first:** botones de 48 px o más (`components/ui/button.tsx`), `text-base` en campos, máximo 3 toques
  para pedir un servicio, precios visibles antes de confirmar.
- **Next.js 16 con Cache Components:** leer la sesión (cookies) solo dentro de `<Suspense>`
  (ver `components/AreaPrivada.tsx`). `proxy.ts` es el antiguo middleware. Lee la guía de
  `node_modules/next/dist/docs/` antes de usar una API de Next que no conozcas.
- **Auth:** `obtenerUsuario()` / `exigirRol()` en `lib/auth.ts`. Después de iniciar o cerrar sesión se hace carga
  completa (`window.location.replace`) a propósito.

## Base de datos (Supabase)

- Cada etapa agrega **un archivo nuevo** en `supabase/migrations/` (no edites los ya corridos en producción).
  El usuario los pega en el SQL Editor: cada archivo debe correr completo y solo, y decir arriba en qué orden va.
- **Cada tabla nueva:** `enable row level security` + políticas + `grant` explícitos a `authenticated` /
  `service_role` (los proyectos nuevos de Supabase no los dan solos). Nombres de política de menos de 63 bytes.
- **Escrituras con reglas de negocio** (crear pedido, aceptar oferta, cotizar, completar, calificar, comisión)
  van en funciones `security definer set search_path = ''` que validan en el servidor; el navegador nunca
  manda precios ni estados finales. Hoy `jobs`, `job_offers`, `quotes` y `reviews` no tienen política de escritura.
- Reglas de negocio configurables: tabla `settings` (claves en `supabase/seed.sql`). No las pongas fijas en el código.
- Prueba los cambios con `npm run test:sql` (Postgres temporal con PostGIS; imita `auth.uid()` en
  `test/sql/supabase-stubs.sql`) y agrega pruebas a `test/sql/seguridad.test.ts`.

## Verificar antes de terminar

`npm test`, `npm run test:sql`, `npm run typecheck`, `npm run lint`, `npm run build`.
