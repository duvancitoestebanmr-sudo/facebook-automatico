// Renderiza un Reel tutorial de prueba desde un JSON (sin IA ni Facebook): voz gratuita de Edge + diseño ReelTutorial.
// Uso: node --import tsx herramientas/probar-tutorial.mts [tutorial.json] [salida.mp4]
import { mkdir, readFile, rm } from "node:fs/promises";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import { generarVoz } from "../scripts/voz";
import { comoGuion, type Tutorial } from "../scripts/tutorial";
import { REEL_TUTORIAL_EJEMPLO, type PropsReelTutorial } from "../src/fb/ReelTutorial";

const [entrada, salida = "salida/prueba-tutorial.mp4"] = process.argv.slice(2);
const tutorial: Tutorial = entrada
  ? JSON.parse(await readFile(entrada, "utf8"))
  : ({ tema: "ejemplo", titulo: "", descripcion: "", hashtags: [], objetoFoto: "", busquedaFoto: "", alternativasFoto: [], escenas: REEL_TUTORIAL_EJEMPLO.escenas } as Tutorial);

await mkdir("public/auto", { recursive: true });
await mkdir(path.dirname(salida), { recursive: true });
const audioRel = `auto/voz-prueba-${Date.now()}.mp3`;
const { motor, ...voz } = await generarVoz(comoGuion(tutorial), path.join("public", audioRel), { voiceId: "", modelo: "", respaldo: { voz: "es-CO-SalomeNeural", velocidad: "+4%" }, soloRespaldo: true });
console.log(`voz ${voz.duracion.toFixed(1)} s (${motor})`);

const props: PropsReelTutorial = { escenas: tutorial.escenas, audio: audioRel, ...voz, foto: process.env.FOTO ?? null, pagina: "Crea tus manualidades" };
const serveUrl = await bundle({ entryPoint: path.join(process.cwd(), "src", "index.ts"), publicDir: path.join(process.cwd(), "public") });
const chromiumOptions = { gl: "angle" as const };
const composition = await selectComposition({ serveUrl, id: "ReelTutorial", inputProps: props, chromiumOptions });
await renderMedia({ composition, serveUrl, codec: "h264", crf: 23, outputLocation: salida, inputProps: props, chromiumOptions, imageFormat: "jpeg" });
await rm(path.join("public", audioRel));
console.log(`listo: ${salida}`);
