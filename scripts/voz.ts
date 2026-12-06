// Genera la narración con ElevenLabs y calcula el tiempo exacto de cada palabra y escena.
// Si ElevenLabs falla (por ejemplo, sin créditos), usa la voz gratuita de Microsoft Edge (scripts/voz_edge.py).
import { execFile } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import type { Guion, Palabra } from "../src/auto/tipos";

type Alineacion = {
  characters: string[];
  character_start_times_seconds: number[];
  character_end_times_seconds: number[];
};

export type ResultadoVoz = { palabras: Palabra[]; cortes: number[]; duracion: number };

type TiempoDe = (i: number) => [number, number];
export type OpcionesVoz = { voiceId: string; modelo: string; respaldo?: { voz?: string; velocidad?: string }; soloRespaldo?: boolean };

export async function generarVoz(guion: Guion, archivo: string, opciones: OpcionesVoz): Promise<ResultadoVoz & { motor: string }> {
  // Texto completo y dónde empieza cada escena dentro de él
  const inicios: number[] = [];
  let texto = "";
  for (const e of guion.escenas) {
    if (texto) texto += " ";
    inicios.push(texto.length);
    texto += e.voz.trim();
  }

  let tiempoDe: TiempoDe;
  let motor = "elevenlabs";
  try {
    if (opciones.soloRespaldo) throw new Error("se usa directamente la voz gratuita");
    tiempoDe = await conElevenLabs(texto, archivo, opciones);
  } catch (err) {
    console.warn(`   ElevenLabs no disponible (${(err as Error).message.slice(0, 200)})`);
    const voz = opciones.respaldo?.voz ?? "es-CO-SalomeNeural";
    console.warn(`   Usando voz de respaldo gratuita: ${voz}`);
    tiempoDe = await conEdge(texto, archivo, voz, opciones.respaldo?.velocidad ?? "+8%");
    motor = `edge:${voz}`;
  }

  // Palabras: se saltan las etiquetas de tono entre corchetes
  const palabras: Palabra[] = [];
  let actual = "";
  let ini = 0;
  let fin = 0;
  let enEtiqueta = false;
  const cerrar = () => {
    if (actual) palabras.push({ texto: actual, inicio: ini, fin });
    actual = "";
  };
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (c === "[") { enEtiqueta = true; cerrar(); continue; }
    if (c === "]") { enEtiqueta = false; continue; }
    if (enEtiqueta) continue;
    if (/\s/.test(c)) { cerrar(); continue; }
    const [a, b] = tiempoDe(i);
    if (!actual) ini = a;
    actual += c;
    fin = b;
  }
  cerrar();

  // Corte de cada escena: un poco antes de su primera palabra hablada
  const cortes = inicios.map((pos, k) => {
    if (k === 0) return 0;
    let i = pos;
    while (i < texto.length && (/\s/.test(texto[i]) || texto[i] === "[")) {
      if (texto[i] === "[") i = texto.indexOf("]", i) + 1;
      else i++;
    }
    return Math.max(0, tiempoDe(Math.min(i, texto.length - 1))[0] - 0.12);
  });
  for (let k = 1; k < cortes.length; k++) cortes[k] = Math.max(cortes[k], cortes[k - 1] + 0.8);

  const ultimo = palabras.length ? palabras[palabras.length - 1].fin : 3;
  return { palabras, cortes, duracion: ultimo + 1.6, motor };
}

async function conElevenLabs(texto: string, archivo: string, opciones: OpcionesVoz): Promise<TiempoDe> {
  const clave = process.env.ELEVENLABS_API_KEY;
  if (!clave) throw new Error("Falta ELEVENLABS_API_KEY.");
  const url = `https://api.elevenlabs.io/v1/text-to-speech/${opciones.voiceId}/with-timestamps?output_format=mp3_44100_128`;
  const r = await fetch(url, {
    method: "POST",
    headers: { "xi-api-key": clave, "Content-Type": "application/json" },
    body: JSON.stringify({ text: texto, model_id: opciones.modelo }),
  });
  if (!r.ok) throw new Error(`ElevenLabs respondió ${r.status}: ${(await r.text()).slice(0, 300)}`);
  const datos = (await r.json()) as { audio_base64: string; alignment: Alineacion | null };
  if (!datos.alignment) throw new Error("ElevenLabs no devolvió los tiempos de la voz.");
  await writeFile(archivo, Buffer.from(datos.audio_base64, "base64"));

  const al = datos.alignment;
  const chars = al.characters;
  // Si la alineación no coincide letra a letra con el texto, se reparte proporcionalmente
  const exacta = chars.join("") === texto;
  return (i) => {
    const j = exacta ? i : Math.min(chars.length - 1, Math.round((i / texto.length) * chars.length));
    return [al.character_start_times_seconds[j], al.character_end_times_seconds[j]];
  };
}

async function conEdge(texto: string, archivo: string, voz: string, velocidad: string): Promise<TiempoDe> {
  // Edge no entiende las etiquetas de tono: se tapan (misma longitud, para no mover las posiciones)
  const tapado = texto.replace(/\[[^\]]*\]/g, (m) => "\u0000".repeat(m.length));
  const hablado = tapado.replace(/\u0000+\s*/g, "").trim();

  const dir = await mkdtemp(path.join(os.tmpdir(), "voz-"));
  try {
    const entrada = path.join(dir, "texto.txt");
    await writeFile(entrada, hablado, "utf8");
    const python = process.env.PYTHON ?? (process.platform === "win32" ? "python" : "python3");
    const script = path.join(process.cwd(), "scripts", "voz_edge.py");
    const { stdout } = await promisify(execFile)(python, [script, entrada, archivo, voz, velocidad], { maxBuffer: 10 * 1024 * 1024 });
    const marcas = JSON.parse(stdout) as { texto: string; inicio: number; fin: number }[];
    if (!marcas.length) throw new Error("La voz de respaldo no devolvió los tiempos de las palabras.");

    // Tiempo de cada letra del texto original, ubicando cada palabra dicha en orden
    const ini = new Array<number>(texto.length).fill(NaN);
    const fin = new Array<number>(texto.length).fill(NaN);
    let cursor = 0;
    for (const m of marcas) {
      const pos = tapado.indexOf(m.texto, cursor);
      if (pos < 0 || pos - cursor > 80) continue;
      const n = m.texto.length;
      for (let k = 0; k < n; k++) {
        ini[pos + k] = m.inicio + ((m.fin - m.inicio) * k) / n;
        fin[pos + k] = m.inicio + ((m.fin - m.inicio) * (k + 1)) / n;
      }
      cursor = pos + n;
    }
    // Lo que no se ubicó (puntuación, espacios) toma el tiempo de lo anterior; el inicio, el de lo siguiente
    let ultimo = NaN;
    for (let i = 0; i < texto.length; i++) {
      if (Number.isNaN(ini[i])) { ini[i] = ultimo; fin[i] = ultimo; } else ultimo = fin[i];
    }
    let siguiente = marcas[0].inicio;
    for (let i = texto.length - 1; i >= 0; i--) {
      if (Number.isNaN(ini[i])) { ini[i] = siguiente; fin[i] = siguiente; } else siguiente = ini[i];
    }
    return (i) => [ini[i], fin[i]];
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
