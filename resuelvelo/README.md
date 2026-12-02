# Resuélvelo

Plataforma de servicios del hogar para República Dominicana (Gran Santo Domingo): aire acondicionado,
plomería y electricidad. Una sola web app instalable (PWA) con tres modos: **Cliente**, **Técnico** y **Admin**.

Esta carpeta es una app aparte de Obrix (que está en la raíz del repositorio). Tiene su propio
`package.json` y se publica como **otro proyecto** en Vercel.

## Estado: Etapas 0 y 1 listas

| Etapa | Qué incluye | Estado |
| --- | --- | --- |
| 0 · Proyecto base | Next.js + TypeScript + Tailwind + componentes shadcn/ui, PWA (manifest, íconos, service worker), conexión a Supabase, áreas `/cliente`, `/tecnico`, `/admin`, textos en español | ✅ |
| 1 · Base de datos y login | Las 16 tablas de la sección 6 con PostGIS y Row Level Security, login con código por SMS (o WhatsApp), elegir Cliente o Técnico, datos iniciales (3 categorías, 25 servicios, reglas de la sección 4) | ✅ |
| 2 · Registro y aprobación de técnicos | | Siguiente |

### Qué puedes probar en tu celular

1. Abre la app → pantalla de inicio pública → **Pedir técnico**.
2. Escribe tu celular (809/829/849) → te llega un código por SMS → lo escribes.
3. La primera vez te pide tu nombre y si eres **Cliente** o **Técnico**.
4. Cliente: ves las 3 categorías con sus precios "desde" (vienen de la base de datos).
5. Técnico: ves "pendiente de aprobación" y tu monedero en RD$0.
6. Admin (tú): ves cuántos técnicos hay por aprobar, técnicos, clientes y trabajos.
7. Instálala: en Android, Chrome → menú ⋮ → **Instalar app**. En iPhone, Safari → Compartir → **Agregar a inicio**.
8. Pon el celular en modo avión y ábrela: sale "No hay conexión" en vez de un error.

---

## Paso a paso: Supabase + Vercel

### 1. Crear el proyecto en Supabase

1. Entra a [supabase.com](https://supabase.com) → **New project**.
2. Nombre: `resuelvelo`. Pon una contraseña para la base de datos y guárdala.
3. Región: **East US (North Virginia)**, la más cercana a RD.
4. Espera 1–2 minutos a que termine de crearse.

### 2. Copiar la dirección y la clave pública

En tu proyecto de Supabase, toca el botón **Connect** (arriba) o ve a **Project Settings → API Keys**:

- **Project URL** (algo como `https://abcd1234.supabase.co`) → será `NEXT_PUBLIC_SUPABASE_URL`
- **Publishable key** (empieza con `sb_publishable_…`) → será `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
  (si tu proyecto muestra "anon key" en vez de "publishable", usa esa).

> La **Secret key** (o `service_role`) NO se usa en estas etapas. Nunca la pongas en una variable que
> empiece con `NEXT_PUBLIC_`.

### 3. Crear las tablas (una sola vez)

En Supabase → **SQL Editor** → **New query**. Pega y corre (**Run**) estos archivos, **en este orden**,
uno por uno:

1. `supabase/migrations/20261202000001_modelo_de_datos.sql`
2. `supabase/migrations/20261202000002_seguridad.sql`
3. `supabase/seed.sql` (categorías, servicios, precios iniciales y reglas)

Cada uno debe terminar con "Success". Si uno falla, no se guarda nada de ese archivo: corrige y vuélvelo a correr.
El tercero se puede correr más de una vez sin duplicar nada.

### 4. Activar el login por teléfono

**a) Twilio (envía los SMS).** Crea una cuenta en [twilio.com](https://www.twilio.com), luego en
**Verify → Services** crea un servicio. Anota: **Account SID**, **Auth Token** y **Verify Service SID**.
En la configuración del servicio de Verify, activa el país **República Dominicana** (Geo permissions);
si no, los SMS a números 809/829/849 no salen.

**b) Supabase.** Ve a **Authentication → Sign In / Providers → Phone** → actívalo →
SMS provider: **Twilio Verify** → pega los 3 datos de Twilio → **Save**.
(Si Supabase cambió el nombre de algún menú, busca **Phone** dentro de **Authentication**.)

**Para probar sin gastar SMS:** en esa misma pantalla de Phone hay un campo
**Test Phone Numbers and OTPs**. Pon por ejemplo `18095550000=123456`: al entrar con
`809 555 0000` el código siempre será `123456` y no se envía SMS.

**WhatsApp (opcional):** si configuras un remitente de WhatsApp en Twilio, pon la variable
`NEXT_PUBLIC_OTP_WHATSAPP=true` y aparece el botón **Recibir por WhatsApp**. Si no, déjala vacía.

### 5. Publicar en Vercel (proyecto nuevo, aparte de Obrix)

1. [vercel.com](https://vercel.com) → **Add New… → Project** → importa el repositorio **cotizador-**
   (el mismo de Obrix: se crea un segundo proyecto, Obrix no se toca).
2. **Root Directory** → **Edit** → elige la carpeta **`resuelvelo`**. (Esto es lo más importante:
   si se queda en la raíz, Vercel publicaría Obrix.)
3. Framework: Next.js (lo detecta solo).
4. **Environment Variables** → agrega:

   | Nombre | Valor |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | la Project URL del paso 2 |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | la Publishable key del paso 2 |
   | `NEXT_PUBLIC_OTP_WHATSAPP` | `true` solo si configuraste WhatsApp en Twilio |

5. **Deploy**. Si después cambias una variable: **Deployments → ⋯ → Redeploy** (las variables
   `NEXT_PUBLIC_` se graban al publicar).

> **Rama:** este trabajo está en la rama `claude/focused-bohr-8n8mpv`. Vercel publica en producción la
> rama principal (`main`); las demás ramas salen como **Preview** con su propio enlace, que sirve
> perfecto para probar en el celular. Cuando estés conforme, une la rama a `main`.

### 6. Hacerte administrador

1. Abre la app publicada y entra con **tu** número (puedes elegir cualquier rol en la bienvenida).
2. En Supabase → **SQL Editor**, corre (con tu número, en formato +1 y 10 dígitos):

   ```sql
   update public.profiles set role = 'admin', full_name = 'Luis Alfonseca'
   where phone = '+18095551234';
   ```

3. Cierra sesión en la app y vuelve a entrar: te lleva a `/admin`.

Nadie puede hacerse admin desde la app: solo con ese SQL.

### 7. (Opcional) Dominio y dirección de la app

En Supabase → **Authentication → URL Configuration** → **Site URL**: pon la dirección de Vercel
(o tu dominio cuando lo tengas). En Vercel, puedes agregar la variable `NEXT_PUBLIC_APP_URL` con esa misma
dirección.

---

## Correr en tu computadora

```bash
cd resuelvelo
npm install
cp .env.example .env.local   # y llena las variables de Supabase
npm run dev -- -H 0.0.0.0
```

Abre http://localhost:3000. Para verla en el celular (misma red WiFi): `http://IP-DE-TU-COMPUTADORA:3000`.
El service worker (app instalable / sin conexión) solo se activa con `npm run build && npm start` o en Vercel.

## Comandos

- `npm test` — pruebas de teléfono, rutas por rol, mensajes de error y formato de pesos
- `npm run test:sql` — prueba las migraciones y la seguridad (RLS) en un Postgres temporal
  (necesita PostgreSQL 15+ con PostGIS instalado en la computadora)
- `npm run typecheck` · `npm run lint` · `npm run build`

## Dónde está cada cosa

| Archivo | Qué es |
| --- | --- |
| `supabase/migrations/…01_modelo_de_datos.sql` | Las tablas de la sección 6 |
| `supabase/migrations/…02_seguridad.sql` | RLS, funciones (`set_my_role`), triggers (perfil al registrarse, línea de tiempo, monedero) |
| `supabase/seed.sql` | Categorías, servicios con precios iniciales y reglas de negocio (`settings`) |
| `test/sql/seguridad.test.ts` | 41 pruebas de quién puede ver y cambiar qué |
| `proxy.ts` + `lib/supabase/proxy.ts` | Refresca la sesión y manda a `/entrar` si no has entrado |
| `lib/auth.ts` | `obtenerUsuario()` y `exigirRol()` para las páginas del servidor |
| `lib/supabase/` | Clientes de Supabase (navegador y servidor) y lectura de variables |
| `lib/telefono.ts` | Números dominicanos: `809-555-1234` → `+18095551234` |
| `lib/roles.ts` | A dónde va cada rol (`/cliente`, `/tecnico`, `/admin`) |
| `app/entrar/` | Login con código por SMS/WhatsApp |
| `app/bienvenida/` | Nombre + elegir Cliente o Técnico (la primera vez) |
| `app/inicio/route.ts` | Puerta de entrada: manda a cada quien a su área (también abre la app instalada) |
| `app/cliente/`, `app/tecnico/`, `app/admin/` | Las tres áreas, cada una protegida por rol |
| `components/ui/` | Botón, campo, etiqueta y tarjeta (estilo shadcn/ui) |
| `app/manifest.ts`, `public/sw.js`, `public/icons/` | App instalable y pantalla sin conexión |

## Seguridad (cómo está pensada)

- **Row Level Security en todas las tablas.** Un cliente solo ve sus direcciones y trabajos; un técnico
  ve las ofertas enviadas a él y los trabajos asignados; el admin ve todo.
- **Privacidad:** con una oferta el técnico ve el trabajo (servicio, fotos, descripción) pero **no** la
  dirección exacta ni el teléfono del cliente. Al ser asignado, los ve.
- **Nadie se cambia el rol** ni el teléfono desde la app; un técnico **no se aprueba solo** ni se pone
  "disponible" si no está aprobado.
- **Monedero:** el técnico solo puede *reportar* una recarga (queda pendiente). El saldo cambia únicamente
  cuando el admin la confirma, y un movimiento confirmado no se puede editar.
- **Lo que aún no tiene pantalla está cerrado:** crear pedidos, aceptar ofertas, cotizar y calificar se
  abrirán en sus etapas con funciones del servidor que calculan precios y validan estados.
- La app instalada **nunca guarda** pantallas privadas en el celular.

## Decisiones tomadas en estas etapas

- **Next.js 16** (la versión actual). En esta versión el antiguo `middleware.ts` se llama `proxy.ts`.
- **Componentes shadcn/ui escritos a mano** (botón, campo, etiqueta, tarjeta) con el mismo código que genera
  shadcn. `components.json` ya está: en tu computadora puedes agregar más con `npx shadcn@latest add dialog`.
- **Service worker propio** (como en Obrix), sin `next-pwa`.
- **Rol vacío al registrarse:** la persona elige Cliente o Técnico en `/bienvenida`. El admin se asigna por SQL.
- **Comisión:** `settings.commission_rate = 0.12` es la general. Cada categoría puede tener la suya en
  `categories.commission_rate`; vacía = usa la general.
- **Agregados al modelo de la sección 6** (necesarios para las reglas de la sección 4): estado `rejected` para
  técnicos; `last_job_at` (reparto justo) y `approved_at`; estado `unassigned` del trabajo (nadie aceptó tras
  3 rondas); `distance_km` y `expires_at` en las ofertas (contador de 3 min); estados `invited` y `declined`
  en cotizaciones; `rejected`, `note` y `confirmed_at` en movimientos del monedero; `sort_order` en catálogo.
- **Feriados:** `settings.holidays` está vacío; se llenan desde el admin (Etapa 9) para el recargo de feriado.

## Decisiones pendientes que tocan el código

- **Precios del catálogo:** los de `seed.sql` son iniciales, sacados de los rangos de la sección 1
  (ej. mantenimiento de A/C RD$2,000, diagnóstico RD$1,500, destape RD$5,500). Valídalos con 5–10 técnicos.
- Dominio, logo definitivo, términos y condiciones y política de privacidad (sección 10).

## Siguiente: Etapa 2

Prompt para Claude Code (de la sección 9 del documento):

> Construye el onboarding del técnico (datos, cédula ambos lados, selfie, categorías, zona y radio) y la
> pantalla 'pendiente de aprobación'. En el admin, crea la lista de técnicos por aprobar con botones
> Aprobar/Rechazar/Suspender.
