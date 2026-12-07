# Obrix

**Cotiza, factura y cobra.** App para maestros constructores (antes se llamaba *Cotizador Pro*).

App web para que instaladores de Sheetrock coticen desde el celular y manden el PDF por WhatsApp.

## Correr en tu computadora

```bash
npm install
npm run dev -- -H 0.0.0.0
```

Abre http://localhost:3000. Para verla en tu celular (misma red WiFi), busca la IP de tu computadora
(`ipconfig` en Windows, `ipconfig getifaddr en0` en Mac) y abre `http://TU-IP:3000` en el celular.

## Comandos

- `npm test`: pruebas de los cálculos y de WhatsApp
- `npm run build`: compila para producción

## Dónde está cada cosa

- `lib/calculos.ts`: m², planchas, materiales, mano de obra, totales (con pruebas)
- `lib/pdf.ts`: el PDF de la cotización
- `lib/whatsapp.ts`: compartir el PDF y normalizar números dominicanos
- `lib/storage.ts`: todo se guarda en el celular (localStorage)
- `app/`: pantallas (Nueva, Historial, Mi negocio, detalle de cotización)

## Códigos de acceso (Supabase)

1. En Supabase → **SQL Editor** → New query, pega `supabase/schema.sql` y dale **Run**.
2. Copia `.env.example` como `.env.local` y llena `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` y `ADMIN_PASSWORD`.
3. Entra a `/admin` con tu contraseña para crear los códigos.

- `lib/licencias.ts`: reglas de los códigos (con pruebas)
- `lib/server/`: Supabase, sesión de admin y límite de intentos (solo servidor)
- `app/api/activar`, `app/api/verificar`, `app/api/admin/*`: rutas del servidor
- `components/Activacion.tsx`: pantallas de activar, renovar y sin internet

## App instalable y sin internet

- `app/manifest.ts` + `public/icons/`: se instala en el celular como app.
- `public/sw.js`: guarda las pantallas para abrir y cotizar sin internet. Las rutas `/api` y `/admin` nunca se guardan.
  Solo se activa en producción (`npm run build && npm start` o Vercel).
- `components/InstalarApp.tsx`: botón "Instalar en mi celular" (Android) y guía para iPhone.
- `components/Bienvenida.tsx`: 3 pantallas la primera vez.
- Link personal de activación: `https://TU-APP/?codigo=OBX-XXXX-XXXX` (el panel /admin lo pone en el mensaje).

## Oficios y facturas

- `lib/oficios.ts`: catálogo de oficios (Sheetrock, pintura, cerámica, PVC, electricidad, plomería, albañilería,
  impermeabilización, ebanistería, aluminio). Cada trabajo se cobra por m², metro lineal o unidad, y puede calcular
  su material (planchas, galones, cajas…) con `material: { nombre, cubre, capas }`.
- Los precios guardados con la versión vieja (`planchasPorUnidad`) se convierten solos al abrir la app.
- `components/FacturaPanel.tsx`: convertir cotización en factura (FAC-0001), registrar pagos y recibos (REC-0001).
  **Sin valor fiscal**: no sustituyen la factura electrónica (e-CF) de la DGII.

## Precio

El precio está en **un solo lugar**: `lib/config.ts` (`PRECIO_USD`, `PRECIO_RD_TEXTO`, "Pago único" y lo que incluye).
Sale en la activación, en la pantalla de código vencido, en los mensajes de WhatsApp, en la página de venta y en /admin.
También se puede cambiar sin tocar código con variables en Vercel: `NEXT_PUBLIC_PRECIO_USD` y `NEXT_PUBLIC_PRECIO_RD`
(vacía = no mostrar pesos), y luego Redeploy. La imagen para compartir (`app/comprar/opengraph-image.png`) tiene el
precio dibujado: hay que regenerarla si cambia.

## Versión 2: cotizador y facturador para maestros constructores

- **Catálogo de servicios** (`components/ServiciosEditor.tsx`, `lib/oficios.ts`): precio por unidad todo incluido
  (m², metro lineal, unidad, día o global), desglose opcional, descripción para el PDF, **adicionales** con su
  propio precio, buscador, duplicar, desactivar. Los ejemplos salen marcados "Ejemplo: pon tu precio".
- **Partidas** (`components/PartidaEditor.tsx`): del catálogo o libres, precio ajustable por cotización,
  adicionales (los de m² usan los m² de la partida; los de unidad piden la cantidad).
- **Documentos**: cotización (Borrador, Enviada, Aprobada, Rechazada, Vencida) y factura como documento propio
  (Borrador editable → emitida; Pendiente, Abonada, Pagada). Nada se borra: se **anula** y el número no se reusa.
  Prefijo y número inicial en Mi negocio. NCF opcional; sin NCF el PDF dice "Documento sin valor fiscal".
- **Calculadora de materiales** (`lib/materiales.ts`): lista para la ferretería (Sheetrock: planchas, parales,
  canales, cinta, masilla, tornillos con rendimientos editables). No sale en el PDF salvo que se pida.
- **Migración** (`lib/migracion.ts`): al abrir, guarda una copia automática (`cp_respaldo_antes_v2`) y pasa los
  datos viejos al formato nuevo sin cambiar precios ni números.

## Nombre: Obrix (antes Cotizador Pro)

- Nombre, lema y prefijo de códigos en `lib/config.ts` (`NOMBRE_APP`, `LEMA`, `PREFIJO_CODIGO`).
- Códigos nuevos: `OBX-XXXX-XXXX`. Los `CP-XXXX-XXXX` vendidos antes siguen funcionando (`lib/licencias.ts`,
  `candidatosCodigo`): si se escriben sin prefijo, se prueban los dos.
- Las claves de localStorage (`cp_…`) **no se renombraron a propósito**: nadie las ve y así ningún usuario pierde
  datos ni tiene que volver a poner su código.
- Los respaldos nuevos dicen `"app": "obrix"`; "Importar" también acepta los de `"cotizador-pro"`.

## Píxel de Meta (anuncios de Facebook/Instagram)

Solo se carga en la página de venta `/comprar`, nunca dentro de la app.

El número del píxel está en `lib/config.ts` (`PIXEL_META_ID`). Para cambiarlo sin tocar el código,
agrega `NEXT_PUBLIC_META_PIXEL_ID` en Vercel → Settings → Environment Variables y haz Redeploy.

Eventos: `PageView` y `ViewContent` al abrir la página, `InitiateCheckout` al tocar un botón de compra
(va al pago de Hotmart). El WhatsApp solo aparece como soporte dentro de la app, para quien ya compró. El `Purchase` lo manda Hotmart:
conecta este mismo píxel en Hotmart → tu producto → Píxel de seguimiento.

## Venta automática con Hotmart

Los botones "Comprar" llevan al link de pago de Hotmart (`LINK_HOTMART` en `lib/config.ts`,
o `NEXT_PUBLIC_LINK_HOTMART` en Vercel). Cuando Hotmart aprueba el pago:

1. Hotmart avisa a `/api/hotmart` (webhook) y se crea el código solo, con el nombre, correo y número de compra.
   Si el aviso llega repetido no se duplica. Un reembolso, contracargo o cancelación desactiva el código.
2. El comprador vuelve a `/gracias` y ve su código. Si cerró la página, lo busca ahí con su correo y el código de compra (HP…).
3. En **/admin** esos códigos salen con la etiqueta "Hotmart".

Configuración (una sola vez):

1. Corre otra vez `supabase/schema.sql` en Supabase (agrega las columnas `origen`, `correo`, `transaccion`, `vendida_el`).
2. Hotmart → Herramientas → Webhook (API y notificaciones) → versión 2.0.0, URL `https://obrixrd.vercel.app/api/hotmart`,
   eventos: compra aprobada, completa, reembolsada, contracargo y cancelada.
3. Copia el **hottok** de esa pantalla y ponlo en Vercel como `HOTMART_HOTTOK` (nunca en el código ni en un chat). Redeploy.
4. En tu producto de Hotmart, página de agradecimiento: `https://obrixrd.vercel.app/gracias`.
5. Opcional: `HOTMART_PRODUCTO_ID` en Vercel para aceptar solo ese producto.

### Correo con el código (Gmail)

Al crearse el código por Hotmart, Obrix le manda un correo al comprador con su código, el botón "Abrir Obrix",
los pasos para instalar y el enlace a soporte. Se envía una sola vez por compra. Si el correo falla, la compra
queda bien igual y el código sigue en `/gracias`.

1. Crea un Gmail para Obrix y activa la **verificación en 2 pasos**.
2. Ve a myaccount.google.com → Seguridad → **Contraseñas de aplicaciones** y crea una llamada "Obrix".
3. En Vercel agrega `GMAIL_USUARIO` (el Gmail) y `GMAIL_CLAVE_APP` (las 16 letras) y haz Redeploy.
   Nunca las pegues en el código ni en un chat.

Sin esas dos variables no se envía nada (la venta sigue funcionando).

## Interesados (leads)

El quiz de compra se quitó al pasar a Hotmart. Los interesados que ya llenaron el quiz siguen en /admin:

- En **/admin → Interesados** ves a todos, aunque no te hayan escrito, con botón "Escribirle" y "Crear su código".
- Límite: 8 formularios por hora por conexión, y el mismo WhatsApp en 30 días actualiza la fila en vez de repetirla.

### Copia en Google Sheets (opcional)

1. Crea una hoja de Google. Ve a **Extensiones → Apps Script** y pega `docs/google-sheets-leads.gs`.
2. Cambia `CLAVE_SECRETA` por una clave larga inventada por ti.
3. **Implementar → Nueva implementación → Aplicación web** (Ejecutar como: Yo · Acceso: Cualquier usuario) y copia la URL `/exec`.
4. En Vercel agrega `GOOGLE_SHEET_WEBHOOK_URL` (esa URL) y `GOOGLE_SHEET_SECRETO` (la misma clave), y haz Redeploy.
