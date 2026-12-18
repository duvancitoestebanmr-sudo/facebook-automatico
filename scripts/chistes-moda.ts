// Sketches de moda con monigotes (Vale y la Abuela) para la página de Facebook "Tips & Moda para Ti", 3 al día.
// Cada uno es un chiste corto que deja un tip real. Lo programado queda en chistes/historial.json.
//   --probar   crea un video SIN subirlo (queda en chistes/videos/)
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { pedirJSON } from "./ia";
import { subirReel } from "./facebook";

const HORAS = ["15:00"]; // 1 chiste al día (bajado de 3 el 2026-12-17); no choca con los Reels de 7:30, 12:30 y 19:30
const DIAS = 3; // hoy y 2 más

const SERIE = {
  voces: { jefe: ["Abuela", "Gacrux"], pipe: ["Vale", "Leda"] },
  hashtags: ["moda", "tipsdemoda", "estilo", "humor", "outfit"],
  actuacion: "Abuela: señora mayor colombiana, elegante, tranquila, pícara e irónica. Vale: su nieta joven, dramática y exagerada; arranca alarmada.",
};

// Lo que la página dice que publica
const TEMAS = "cómo combinar prendas y colores, qué ponerse según la ocasión (oficina, cita, matrimonio, fiesta, viaje), qué prenda o zapato va con cuál, errores de estilo que se corrigen fácil, accesorios (bolso, cinturón, aretes, bufanda, gafas), tendencias accesibles, trucos para estilizar un look con lo que ya hay en el clóset, y belleza práctica (peinado, maquillaje suave, uñas)";

const ANIMOS = z.enum(["bravo", "cansado", "sorpresa", "serio", "pillo", "triste", "feliz"]);
const Chiste = z.object({
  titulo: z.string(),
  tip: z.string(),
  lineas: z.array(
    z.object({
      quien: z.enum(["jefe", "pipe"]),
      texto: z.string(),
      plano: z.enum(["general", "jefe", "pipe"]),
      jefe: ANIMOS,
      pipe: ANIMOS,
      golpe: z.boolean(),
      pausaLarga: z.boolean(),
    }),
  ),
});
type TChiste = z.infer<typeof Chiste>;

type Registro = { fecha: string; hora: string; titulo: string; tip: string; chiste: string; facebookId: string };

const palabras = (t: string) => t.trim().split(/\s+/);

function problema(c: TChiste): string | null {
  const total = c.lineas.reduce((a, l) => a + palabras(l.texto).length, 0);
  if (c.titulo.length > 55) return "el título pasa de 55 letras";
  if (c.lineas.length < 8 || c.lineas.length > 15) return "debe tener entre 8 y 15 líneas";
  if (total < 55 || total > 120) return `tiene ${total} palabras (deben ser 55 a 120)`;
  if (c.lineas.some((l) => palabras(l.texto).length > 16)) return "hay una línea de más de 16 palabras";
  if (c.lineas.some((l) => /\d/.test(l.texto))) return "los números se escriben con letras";
  if (c.lineas[0].quien !== "pipe") return 'la primera línea la dice "pipe"';
  return null;
}

async function escribir(cuantos: number, anteriores: Registro[]): Promise<TChiste[]> {
  const sistema = `Eres guionista de la página de Facebook "Tips & Moda para Ti" (mujeres de 25 a 45 años, Colombia y Latinoamérica).
Escribes sketches cómicos de 30 a 40 segundos entre Vale ("pipe": nieta joven y dramática) y su Abuela ("jefe": elegante, pícara, sabe de moda).
Cada sketch da UN tip práctico y correcto sobre: ${TEMAS}.
Reglas:
- La moda es el centro del sketch: la situación, el apuro y el remate giran alrededor de un outfit, una prenda, un accesorio o un look que se ve mejor o peor. El tip tiene que ser de ESTILO (cómo verse mejor o combinar mejor). Los trucos de lavar, planchar o guardar ropa solo en 1 de cada 6 sketches, y nunca dos seguidos.
- Que se vea el look: nombra en el diálogo prendas y colores concretos (blazer negro, falda midi, botines, bolso beige), no solo "ropa".
- La línea 1 la dice "pipe": un grito o un apuro de ropa que obliga a quedarse (gancho), con golpe=true. Máximo 8 palabras, empieza directo por la prenda y el desastre ("¡Mi blazer negro parece un peluche!"), sin "oye", "mira" ni saludos, y deja una pregunta en el aire que solo se resuelve con el tip.
- La Abuela explica el tip con palabras sencillas en la mitad, y el sketch termina con un remate gracioso en las últimas 2 líneas. Antes del remate, pausaLarga=true.
- Tono de amiga experta: nunca se burla de cuerpos, peso, edad ni plata. El remate jamás habla del cuerpo (apretada, gorda, flaca, respirar, barriga, caderas...). Sin marcas reales, sin consejos médicos ni de dietas, sin temas sexuales.
- Frases cortas y habladas. 8 a 15 líneas, 55 a 120 palabras en total, máximo 16 por línea. Números con letras. Sin acotaciones ni emojis en las líneas.
- "titulo": máximo 50 letras, promete el tip con intriga y termina con un emoji.
- "tip": el consejo en una o dos frases claras, para la descripción de la publicación.
- "plano": a quién enfoca la cámara. "jefe" y "pipe" son el ánimo de cada una en esa línea.`;
  const evitar = anteriores.map((a) => `${a.titulo} (${a.tip})`).join("\n- ");
  const buenos: TChiste[] = [];
  let ultimo = "";
  for (let intento = 1; intento <= 3 && buenos.length < cuantos; intento++) {
    const lote = await pedirJSON(
      z.object({ chistes: z.array(Chiste) }),
      sistema,
      `Escribe ${cuantos + 3} sketches nuevos, cada uno con un tip distinto y variando entre los temas.${evitar ? ` No repitas tips ni situaciones de estos:\n- ${evitar}` : ""}${ultimo ? `\n\nEl intento anterior falló porque ${ultimo}.` : ""}`,
      { maxTokens: 24000 },
    );
    for (const c of lote.chistes) {
      const p = problema(c);
      if (p) ultimo = p;
      else buenos.push(c);
    }
  }
  if (!buenos.length) throw new Error(`No salió ningún sketch válido: ${ultimo}`);
  return buenos.slice(0, cuantos);
}

const MODELOS_TTS = ["gemini-2.5-flash-preview-tts", "gemini-3.1-flash-tts-preview", "gemini-2.5-pro-preview-tts", "gemini-3.8-flash-tts"];
const ffmpeg = (...args: string[]) => execFileSync("ffmpeg", ["-nostdin", "-v", "error", "-y", ...args]);

/** Una sola petición con el diálogo completo, para que las voces actúen como una conversación. */
async function voces(c: TChiste, dir: string): Promise<string> {
  const s = SERIE;
  const dialogo = c.lineas.map((l) => `${s.voces[l.quien][0]}: ${l.texto}`).join("\n");
  const texto = `Actúen este sketch de comedia en español latino de Colombia. Que suene a conversación real, con mucha expresión y buen ritmo, sin pausas largas. ${s.actuacion}\n\n${dialogo}`;
  const errores: string[] = [];
  for (const modelo of MODELOS_TTS) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY! },
      body: JSON.stringify({
        contents: [{ parts: [{ text: texto }] }],
        generationConfig: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            multiSpeakerVoiceConfig: {
              speakerVoiceConfigs: Object.values(s.voces).map(([speaker, voiceName]) => ({ speaker, voiceConfig: { prebuiltVoiceConfig: { voiceName } } })),
            },
          },
        },
      }),
    });
    const d = (await r.json().catch(() => ({}))) as any;
    const audio = d.candidates?.[0]?.content?.parts?.[0]?.inlineData;
    if (!r.ok || !audio?.data) {
      errores.push(`${modelo} ${r.status}`);
      continue;
    }
    const pcm = path.join(dir, "dialogo.pcm");
    await writeFile(pcm, Buffer.from(audio.data, "base64"));
    const wav = path.join(dir, "dialogo.wav");
    ffmpeg("-f", "s16le", "-ar", audio.mimeType?.match(/rate=(\d+)/)?.[1] ?? "24000", "-ac", "1", "-i", pcm, wav);
    console.log(`   voces: ${modelo}`);
    return wav;
  }
  throw new Error(`Sin voces (${errores.join(", ")})`);
}

/** Voces, tiempos por palabra, render y compresión. Devuelve la ruta del mp4. */
async function crearVideo(c: TChiste, marca: string): Promise<string> {
  const rel = `auto/chistes/${marca}`;
  const dir = path.join("public", rel);
  await mkdir(dir, { recursive: true });
  const wav = await voces(c, dir);

  const txt = path.join(dir, "texto.txt");
  await writeFile(txt, c.lineas.map((l) => l.texto).join(" "), "utf8");
  const wav16 = path.join(dir, "dialogo16.wav");
  ffmpeg("-i", wav, "-ar", "16000", "-ac", "1", wav16);
  const marcas: { texto: string; inicio: number; fin: number }[] = JSON.parse(
    execFileSync("python", ["scripts/alinear.py", txt, wav16], { encoding: "utf8", maxBuffer: 1e7 }),
  );

  let k = 0;
  const grupos = c.lineas.map((l) => marcas.slice(k, (k += palabras(l.texto).length)));
  const lineas = c.lineas.map((l, i) => {
    const g = grupos[i];
    const ini = Math.max(i ? grupos[i - 1].at(-1)!.fin : 0, g[0].inicio - 0.1);
    const fin = Math.min(grupos[i + 1]?.[0].inicio - 0.02 || Infinity, g.at(-1)!.fin + 0.3);
    const dur = Math.max(0.3, fin - ini);
    const audio = `${rel}/${String(i).padStart(2, "0")}.wav`;
    ffmpeg("-i", wav, "-ss", String(ini), "-t", String(dur), "-af", "afade=t=in:d=0.02", path.join("public", audio));
    return {
      quien: l.quien, texto: l.texto, plano: l.plano, jefe: l.jefe, pipe: l.pipe, golpe: l.golpe,
      pausa: i === c.lineas.length - 1 ? 1 : l.pausaLarga ? 0.6 : 0.08,
      dur, audio, palabras: g.map((m) => ({ t: m.texto, ini: m.inicio - ini, fin: m.fin - ini })),
    };
  });

  const salida = path.join("chistes", "videos");
  await mkdir(salida, { recursive: true });
  const props = path.join(dir, "props.json");
  await writeFile(props, JSON.stringify({ titulo: c.titulo, serie: "moda", lineas }), "utf8");
  const crudo = path.join(salida, "_crudo.mp4");
  execFileSync("npx", ["remotion", "render", "chistes/src/index.tsx", "Chiste", crudo, `--props=${props}`, "--gl=swangle", "--log=error"], {
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  const mp4 = path.join(salida, `${marca}.mp4`);
  ffmpeg("-i", crudo, "-c:v", "libx264", "-preset", "medium", "-crf", "22", "-maxrate", "1500k", "-bufsize", "3000k", "-pix_fmt", "yuv420p",
    "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", "48000", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", mp4);
  await rm(crudo);
  await rm(dir, { recursive: true, force: true });
  return mp4;
}

const leer = async <T,>(f: string, d: T): Promise<T> => (existsSync(f) ? (JSON.parse(await readFile(f, "utf8")) as T) : d);
const cuando = (fecha: string, hora: string) => new Date(`${fecha}T${hora}:00-05:00`);

async function main() {
  const probar = process.argv.includes("--probar");
  const config = JSON.parse(await readFile("config.json", "utf8"));
  const pagina = config.paginas.find((p: { clave: string }) => p.clave === "moda");
  const token = process.env[pagina.secretoToken];
  if (!probar && !token) throw new Error(`Falta ${pagina.secretoToken}.`);
  const historial = await leer<Registro[]>("chistes/historial.json", []);
  const hoy = Date.now() - 5 * 3600_000; // hora de Colombia
  const fechas = Array.from({ length: DIAS }, (_, d) => new Date(hoy + d * 86400_000).toISOString().slice(0, 10));
  const hechos = new Set(historial.map((h) => `${h.fecha} ${h.hora}`));
  const libres = probar
    ? [{ fecha: "prueba", hora: "10:00" }]
    : fechas.flatMap((fecha) => HORAS.map((hora) => ({ fecha, hora })))
        .filter((x) => !hechos.has(`${x.fecha} ${x.hora}`) && cuando(x.fecha, x.hora).getTime() > Date.now() + 40 * 60_000);
  console.log(`moda: ${libres.length} video(s) por crear`);
  if (!libres.length) return;

  let fallos = 0;
  const chistes = await escribir(libres.length, historial);
  for (const [i, c] of chistes.entries()) {
    const { fecha, hora } = libres[i];
    console.log(`\n== moda ${fecha} ${hora}: ${c.titulo}\nTIP: ${c.tip}\n${c.lineas.map((l) => `${SERIE.voces[l.quien][0]}: ${l.texto}`).join("\n")}`);
    try {
      const mp4 = await crearVideo(c, `moda-${fecha}-${hora.replace(":", "")}`);
      if (probar) continue;
      const descripcion = `${c.titulo}\n\n💡 ${c.tip}\n\n¿Tú ya lo sabías? Cuéntanos 👇\n\n${SERIE.hashtags.map((h) => `#${h}`).join(" ")}`;
      const facebookId = await subirReel({ id: pagina.id, token: token! }, mp4, c.titulo, descripcion, cuando(fecha, hora));
      historial.push({ fecha, hora, titulo: c.titulo, tip: c.tip, chiste: c.lineas.map((l) => l.texto).join(" / "), facebookId });
      await writeFile("chistes/historial.json", JSON.stringify(historial, null, 1));
      console.log(`   programado en Facebook (${facebookId})`);
    } catch (e) {
      fallos++;
      console.log(`::error::moda ${fecha} ${hora}: ${(e as Error).message.slice(0, 300)}`);
    }
  }
  if (fallos) process.exit(2);
}

main().catch((e) => {
  console.log(`::error::${(e as Error).message.slice(0, 500)}`);
  process.exit(1);
});
