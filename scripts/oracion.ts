// Oración de la mañana: texto escrito de antemano (contenido/oraciones.json), voz, fondos de Pixabay y video.
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { generarVoz } from "./voz";
import type { Guion } from "../src/auto/tipos";
import type { PropsReelOracion } from "../src/fb/ReelOracion";

type Archivo = { fondos: number[]; especiales: string[]; dias: Record<string, string[]> };
const DIA = 86400_000;
const INDICACION = "Lee esta oración de la mañana en español latino de Colombia, con voz serena, cálida y pausada, con fe y ternura:";

export async function prepararOracion(fecha: string) {
  const { fondos, especiales, dias } = JSON.parse(await readFile("contenido/oraciones.json", "utf8")) as Archivo;
  const d = new Date(`${fecha}T12:00:00Z`);
  const nombre = (o: Intl.DateTimeFormatOptions) => d.toLocaleDateString("es-CO", { timeZone: "UTC", ...o });
  const diaSemana = nombre({ weekday: "long" });
  const fechaLarga = `${diaSemana[0].toUpperCase()}${diaSemana.slice(1)} ${d.getUTCDate()} de ${nombre({ month: "long" })}`;
  const n = Math.round((d.getTime() - Date.parse("2026-12-14T12:00:00Z")) / DIA);
  // Cuando se acaban las escritas, se repiten en orden (sin las de fechas especiales): nunca se queda sin publicar
  const repetibles = Object.keys(dias).filter((k) => !especiales.includes(k)).sort();
  const versos = (dias[fecha] ?? dias[repetibles[((n % repetibles.length) + repetibles.length) % repetibles.length]]).map((v) => v.replace("{dia}", diaSemana));
  const elegidos = versos.map((_, i) => fondos[((((n * versos.length + i) % fondos.length) + fondos.length) % fondos.length)]);
  return {
    versos,
    fondos: elegidos,
    fechaLarga,
    titulo: `Oración de la mañana · ${fechaLarga}`,
    texto: `Buenos días 🙏 Que Dios bendiga tu ${diaSemana}. Escribe "Amén" y compártela con quien la necesite.\n\n#OracionDeLaMañana #BuenosDias #Fe #Reflexiones`,
  };
}

async function descargarFondo(id: number, destino: string) {
  const r = await fetch(`https://pixabay.com/api/videos/?key=${process.env.PIXABAY_KEY}&id=${id}`);
  if (!r.ok) throw new Error(`Pixabay respondió ${r.status}`);
  const h = ((await r.json()) as { hits: { videos: Record<string, { url: string; width: number }> }[] }).hits[0];
  const url = h?.videos.medium?.url || h?.videos.large?.url;
  if (!url) throw new Error(`No existe el video ${id} en Pixabay`);
  const v = await fetch(url);
  if (!v.ok) throw new Error(`No se pudo bajar el fondo ${id}`);
  await writeFile(destino, Buffer.from(await v.arrayBuffer()));
}

// Deja la voz y los fondos en public/auto y devuelve lo que necesita la composición ReelOracion
export async function materialOracion(fecha: string): Promise<{ props: PropsReelOracion; titulo: string; texto: string; limpiar: () => Promise<void> }> {
  const o = await prepararOracion(fecha);
  await mkdir("public/auto", { recursive: true });
  const audio = `auto/oracion-${fecha}.mp3`;
  const guion = { escenas: o.versos.map((voz) => ({ voz })) } as unknown as Guion;
  const { motor, ...voz } = await generarVoz(guion, path.join("public", audio), {
    voiceId: "",
    modelo: "",
    soloRespaldo: true,
    gemini: { voz: "Kore", indicacion: INDICACION },
    respaldo: { voz: "en-US-EmmaMultilingualNeural", velocidad: "-5%" },
  });
  console.log(`   voz ${voz.duracion.toFixed(1)} s (${motor})`);
  const fondos = o.fondos.map((id) => `auto/fondo-${id}.mp4`);
  for (let i = 0; i < fondos.length; i++) await descargarFondo(o.fondos[i], path.join("public", fondos[i]));
  return {
    props: { audio, ...voz, fondos, fecha: o.fechaLarga },
    titulo: o.titulo,
    texto: o.texto,
    limpiar: async () => {
      for (const f of [audio, ...fondos]) await rm(path.join("public", f), { force: true });
    },
  };
}
