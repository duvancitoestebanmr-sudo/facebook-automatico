// Prueba local del Reel hecho con HyperFrames (no sube nada).
// Uso: node --import tsx herramientas/probar-hyperframes.mts pruebas-hf/guion-cano-cristales.json mundo [--medios pruebas-hf/medios-x.json] [--sin-render]
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { generarVoz } from "../scripts/voz";
import { crearProyectoHF, renderHF } from "../scripts/hyperframes";

const [archivoGuion, clave = "mundo"] = process.argv.slice(2);
const cfg = JSON.parse(await readFile("config.json", "utf8"));
const p = cfg.paginas.find((x: { clave: string }) => x.clave === clave);
const guion = JSON.parse(await readFile(archivoGuion, "utf8"));
const carpeta = path.join("pruebas-hf", "salida", `${clave}-${path.basename(archivoGuion, ".json")}`);
await mkdir(carpeta, { recursive: true });

const vozMp3 = path.join(carpeta, "voz.mp3");
const { motor, ...voz } = await generarVoz(guion, vozMp3, { voiceId: "", modelo: "", respaldo: { voz: p.voz, velocidad: p.velocidad }, soloRespaldo: true });
console.log(`voz ${voz.duracion.toFixed(1)} s (${motor})`);
await writeFile(path.join(carpeta, "props.json"), JSON.stringify({ guion, ...voz }, null, 2));

const iMedios = process.argv.indexOf("--medios");
const medios = iMedios > 0 ? JSON.parse(await readFile(process.argv[iMedios + 1], "utf8")) : undefined;
const dir = await crearProyectoHF({ guion, ...voz, medios }, vozMp3, { nombre: p.nombre, tema: p.tema, estilo: process.argv.includes("--misterio") ? "misterio" : undefined }, carpeta, 0);
console.log(`proyecto: ${dir}`);
if (!process.argv.includes("--sin-render")) {
  const mp4 = await renderHF(dir, path.join(carpeta, "reel.mp4"));
  console.log(`listo: ${mp4}`);
}
