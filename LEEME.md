# Publicaciones automáticas en Facebook

Todos los días, a las **12:30** y a las **19:30** (hora de Colombia), cada página recibe una publicación:

| Página | De dónde sale el contenido |
|---|---|
| Mundo Increíble | Parrilla de diciembre (Excel) |
| Reflexiones | Parrilla de diciembre (Excel) |
| Crea tus manualidades | Parrilla de diciembre (Excel) |
| Tips & Moda para Ti | Claude escribe una nueva cada vez |

Cuando se acaba la parrilla (después del 31 de diciembre), Claude escribe el contenido de todas las páginas.

## Cómo funciona

1. GitHub arranca la automatización a las 10:00 a. m. y a las 5:00 p. m.
2. Para cada página: lee la parrilla → hace las imágenes (o el Reel con voz y subtítulos) → la deja **programada** en Facebook a su hora.
3. Puedes ver lo programado en Meta Business Suite → Planificador, y cambiarlo o borrarlo antes de que salga.

## Cambiar algo

- **Nueva parrilla (enero, etc.)**: guarda el Excel en `VIDEOS IA` y pídele a Claude "actualiza la parrilla de Facebook".
- **Colores, voz o tipo de contenido de una página**: `config.json`.
- **Probar sin publicar** (en el PC): `npm run publicar -- --hora 12:30 --sin-subir` → los archivos quedan en `salida/`.
