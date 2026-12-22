# Rinde

App instalable para saber cuánto puedes gastar hoy sin quedarte corto antes del próximo cobro.
Los datos viven solo en el teléfono (IndexedDB). No hay servidor.

```bash
npm install
npm run dev      # desarrollo
npm test         # cálculo, fechas, moneda, copia de seguridad
npm run build    # versión para publicar, en dist/
npm run preview  # prueba la versión publicada, con uso sin internet
```

## Revisar pantallas con datos de ejemplo

Solo con `npm run dev`, y en una base aparte de la real:

`/?ejemplo=normal` · `cerca` · `pasado` · `falta` · `cierre`

Agrega `&hoy=2026-03-20` para simular otra fecha.

## Dónde está cada cosa

- `src/logica/`: cálculo, fechas, moneda y reto, sin nada de pantallas (con pruebas)
- `src/datos/`: guardado, copia de seguridad y datos de ejemplo
- `src/pantallas/`: una por archivo
- `src/ui/`: piezas compartidas

## Publicar en Vercel

Proyecto aparte del de Obrix, con **Root Directory** = `rinde`. Vercel detecta Vite solo. No necesita variables de entorno.
