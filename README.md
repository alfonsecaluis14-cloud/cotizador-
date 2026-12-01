# Cotizador Pro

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
