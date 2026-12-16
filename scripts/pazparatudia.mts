// TikTok PazParaTuDia: oración de la mañana, mensaje de paz y oración de la noche, con imágenes y voz gratuita.
// Uso: node --env-file=.env --import tsx scripts/pazparatudia.mts AAAA-MM-DD
// Con --reflexiones hace el mismo estilo con los textos propios de la página de Facebook Reflexiones.
import { execFileSync } from "node:child_process";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { generarVoz } from "./voz";
import { prepararOracion } from "./oracion";
import type { Guion } from "../src/auto/tipos";

const REFLEXIONES = process.argv.includes("--reflexiones");
const SALIDA = REFLEXIONES ? "../PAZ REFLEXIONES" : "../PAZ PARA TU DIA";

// contenido/pazparatudia.json -> fecha: [mensaje de paz, oración de la noche, imágenes mañana, imágenes mediodía, imágenes noche]
// En reflexiones-paz.json hay además un sexto elemento: la oración de la mañana
const todos: Record<string, [string[], string[], number[], number[], number[], string[]?]> = JSON.parse(await readFile(`contenido/${REFLEXIONES ? "reflexiones-paz" : "pazparatudia"}.json`, "utf8"));
const pedida = process.argv[2];
if (!pedida || !todos[pedida]) throw new Error("Indica una fecha que esté en contenido/pazparatudia.json");
const dias = { [pedida]: todos[pedida] };

const videos: { n: string; titulo: string; imagenes: number[]; versos: string[]; fecha: string }[] = [];
for (const [dia, [paz, noche, im1, im2, im3, manana]] of Object.entries(dias)) {
  const o = await prepararOracion(dia);
  const d = dia;
  videos.push(
    { n: `${d}-1 Oracion de la manana`, titulo: "ORACIÓN DE LA MAÑANA", imagenes: im1, versos: manana ? manana.map((v) => v.replace("{dia}", o.fechaLarga.split(" ")[0].toLowerCase())) : o.versos, fecha: o.fechaLarga },
    { n: `${d}-2 Mensaje de paz`, titulo: "UN MENSAJE DE PAZ", imagenes: im2, versos: paz, fecha: o.fechaLarga },
    { n: `${d}-3 Oracion de la noche`, titulo: "ORACIÓN DE LA NOCHE", imagenes: im3, versos: noche, fecha: o.fechaLarga },
  );
}

await mkdir("public/auto", { recursive: true });
await mkdir(SALIDA, { recursive: true });
for (const v of videos) {
  const audio = "auto/ppd.mp3";
  const guion = { escenas: v.versos.map((voz) => ({ voz })) } as unknown as Guion;
  const { motor, ...voz } = await generarVoz(guion, path.join("public", audio), {
    voiceId: "", modelo: "", soloRespaldo: true,
    respaldo: { voz: "en-US-EmmaMultilingualNeural", velocidad: "-5%" },
  });
  const fondos: string[] = [];
  for (const id of v.imagenes) {
    const r = await fetch(`https://pixabay.com/api/?key=${process.env.PIXABAY_KEY}&id=${id}`);
    if (!r.ok) throw new Error(`Pixabay respondió ${r.status} con la imagen ${id}`);
    const url = ((await r.json()) as { hits: { largeImageURL: string }[] }).hits[0].largeImageURL;
    const archivo = `auto/ppd-${id}.jpg`;
    await writeFile(path.join("public", archivo), Buffer.from(await (await fetch(url)).arrayBuffer()));
    fondos.push(archivo);
  }
  const props = "public/auto/ppd.json";
  await writeFile(props, JSON.stringify({ audio, ...voz, fondos, fecha: v.fecha, titulo: v.titulo }));
  execFileSync(process.execPath, ["node_modules/@remotion/cli/remotion-cli.js", "render", "src/index.ts", "ReelOracion", path.join(SALIDA, `${v.n}.mp4`), `--props=${props}`, "--crf=25", "--log=error"], { stdio: "inherit" });
  for (const f of [audio, "auto/ppd.json", ...fondos]) await rm(path.join("public", f), { force: true });
  console.log(`LISTO ${v.n} (${voz.duracion.toFixed(1)} s, ${motor})`);
}
