# Publicaciones automáticas en Facebook

Todos los días, a las **7:30**, **12:30** y **19:30** (hora de Colombia), cada página recibe **un Reel** (solo Reels desde el 7/12/2026; se controla con `"soloReels": true` en `config.json`):

| Página | De dónde sale el contenido |
|---|---|
| Mundo Increíble | Parrilla de diciembre, convertida a Reels |
| Reflexiones | Parrilla de diciembre, convertida a Reels |
| Crea tus manualidades | Parrilla de diciembre, convertida a Reels |
| Tips & Moda para Ti | Parrilla de diciembre (Excel), convertida a Reels |

Cuando se acaba la parrilla (después del 31 de diciembre), Claude escribe el contenido de todas las páginas.

## Cómo funciona

1. GitHub arranca la automatización a las 5:00 a. m., 10:00 a. m. y 5:00 p. m.
2. Para cada página: lee la parrilla → hace el Reel con voz y subtítulos → mejora el texto (gancho en la 1ª línea) → la deja **programada** en Facebook a su hora.
3. Puedes ver lo programado en Meta Business Suite → Planificador, y cambiarlo o borrarlo antes de que salga.

## Cambiar algo

- **Parrilla actual**: `contenido/<pagina>.json` (la copia de antes está en `contenido/antes-solo-reels/`). Se generó con `node --env-file=.env --import tsx herramientas/convertir-a-reels.mts` y se revisa en Excel con `herramientas/parrillas-a-excel.mts`.
- **Nueva parrilla (enero, etc.)**: guarda el Excel en `VIDEOS IA` y pídele a Claude "actualiza la parrilla de Facebook".
- **Colores, voz o tipo de contenido de una página**: `config.json`.
- **Reels de Crea tus manualidades** (`"reel": "tutorial"`): tutorial paso a paso en estilo cuaderno (gancho con el resultado → materiales que se van marcando → pasos numerados → "¡LISTO!" → pregunta). Diseño en `src/fb/ReelTutorial.tsx`, guion en `scripts/tutorial.ts`. Para ver uno sin IA ni Facebook: `node --import tsx herramientas/probar-tutorial.mts [tutorial.json]` → `salida/prueba-tutorial.mp4`.
- **Probar sin publicar** (en el PC): `npm run publicar -- --hora 12:30 --sin-subir` → los archivos quedan en `salida/`.
