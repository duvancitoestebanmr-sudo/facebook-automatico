// Sube a mano un video (Reel) o imágenes a una o varias páginas de Facebook.
// Lo usa la skill "publicar-en-redes". Los textos van en un JSON para evitar problemas con comillas y tildes.
// Uso: node --env-file=.env --import tsx herramientas/subir-manual.mts <datos.json> [--prueba]
// datos.json:
// {
//   "archivos": ["C:/ruta/video.mp4"],          // 1 video, o 1..10 imágenes (carrusel)
//   "paginas": ["mundo", "reflexiones"],         // claves de config.json: mundo, reflexiones, manualidades, moda
//   "titulo": "Título corto del Reel",
//   "textos": { "mundo": "texto + hashtags", "reflexiones": "..." },  // o "texto": "igual para todas"
//   "hora": "2026-12-07T12:30"                   // hora Colombia; vacío o ausente = publicar YA
// }
// --prueba: revisa todo (archivos, tokens, hora) pero NO sube nada.
import { existsSync } from "fs";
import { readFile } from "fs/promises";
import path from "path";
import { subirCarrusel, subirImagen, subirReel } from "../scripts/facebook";

type Datos = { archivos: string[]; paginas: string[]; titulo?: string; texto?: string; textos?: Record<string, string>; hora?: string };
type PaginaCfg = { clave: string; nombre: string; id: string; secretoToken: string };

const VIDEO = [".mp4", ".mov", ".m4v"];
const IMAGEN = [".png", ".jpg", ".jpeg", ".webp"];

async function main() {
  const rutaDatos = process.argv[2];
  const prueba = process.argv.includes("--prueba");
  if (!rutaDatos) throw new Error("Falta la ruta del JSON con los datos.");
  const d = JSON.parse(await readFile(rutaDatos, "utf8")) as Datos;
  const cfg = JSON.parse(await readFile("config.json", "utf8")) as { paginas: PaginaCfg[] };

  if (!d.archivos?.length) throw new Error("No hay archivos para subir.");
  for (const a of d.archivos) if (!existsSync(a)) throw new Error(`No existe el archivo: ${a}`);
  const ext = d.archivos.map((a) => path.extname(a).toLowerCase());
  const esVideo = ext.every((e) => VIDEO.includes(e));
  const esImagen = ext.every((e) => IMAGEN.includes(e));
  if (esVideo && d.archivos.length > 1) throw new Error("Solo se puede subir 1 video por publicación.");
  if (!esVideo && !esImagen) throw new Error(`Formato no soportado: ${ext.join(", ")}`);
  if (esImagen && d.archivos.length > 10) throw new Error("Máximo 10 imágenes por carrusel.");

  let cuando: Date | null = null;
  if (d.hora) {
    cuando = new Date(`${d.hora.length === 16 ? d.hora + ":00" : d.hora}-05:00`);
    if (isNaN(cuando.getTime())) throw new Error(`Hora no válida: ${d.hora} (usa 2026-12-07T12:30)`);
    const min = (cuando.getTime() - Date.now()) / 60000;
    if (min < 15) throw new Error("Facebook pide programar con al menos 15 minutos de anticipación. Deja la hora vacía para publicar ya.");
    if (min > 29 * 24 * 60) throw new Error("Facebook solo deja programar hasta ~29 días adelante.");
  }

  const resultados: string[] = [];
  let fallos = 0;
  for (const clave of d.paginas) {
    const p = cfg.paginas.find((x) => x.clave === clave);
    if (!p) throw new Error(`Página desconocida: ${clave}. Opciones: ${cfg.paginas.map((x) => x.clave).join(", ")}`);
    const token = process.env[p.secretoToken];
    if (!token) throw new Error(`Falta el token ${p.secretoToken} en facebook-automatico/.env`);
    const texto = d.textos?.[clave] ?? d.texto ?? "";
    const cuandoTxt = cuando ? `programado ${d.hora} (Colombia)` : "publicado YA";
    if (prueba) {
      resultados.push(`OK (prueba) ${p.nombre}: ${esVideo ? "Reel" : d.archivos.length > 1 ? "carrusel" : "imagen"}, ${cuandoTxt}, ${texto.length} caracteres`);
      continue;
    }
    try {
      const pag = { id: p.id, token };
      const id = esVideo
        ? await subirReel(pag, d.archivos[0], d.titulo ?? texto.split("\n")[0], texto, cuando)
        : d.archivos.length > 1
          ? await subirCarrusel(pag, d.archivos, texto, cuando)
          : await subirImagen(pag, d.archivos[0], texto, cuando);
      resultados.push(`OK ${p.nombre}: ${cuandoTxt} (id ${id})`);
    } catch (e) {
      fallos++;
      resultados.push(`ERROR ${p.nombre}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  console.log(resultados.join("\n"));
  if (fallos) process.exit(1);
}

main().catch((e) => {
  console.error(`ERROR: ${e instanceof Error ? e.message : String(e)}`);
  process.exit(1);
});
