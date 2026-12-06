// Crea y programa la publicación de un horario (12:30 o 19:30) en cada página de Facebook.
//
// De dónde sale el contenido:
//   1. De la parrilla del mes (contenido/<pagina>.json, exportada de los Excel), si ese día y hora existen.
//   2. Si no hay parrilla (Tips & Moda, o cuando se acabe el mes), Claude escribe una publicación nueva.
//
// Uso:
//   npm run publicar -- --hora 12:30                 hoy a las 12:30, todas las páginas
//   npm run publicar -- --hora 19:30 --fecha 2026-12-07 --pagina mundo
//   npm run publicar -- --hora 12:30 --sin-subir     solo crea los archivos (para revisar)
import { existsSync } from "node:fs";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { bundle } from "@remotion/bundler";
import { renderMedia, renderStill, selectComposition } from "@remotion/renderer";
import { FORMATO_ESCENAS, pedirGuion } from "./guion";
import { generarVoz } from "./voz";
import { subirCarrusel, subirImagen, subirReel } from "./facebook";
import { buscarFotos, buscarVideos, planearArte, type Arte } from "./fotos";
import type { PropsReelVideo } from "../src/fb/ReelVideo";
import type { Guion, PropsVideo } from "../src/auto/tipos";
import type { PropsDiapositiva, Tema } from "../src/fb/Diapositiva";
import { aparienciaDelVideo } from "../src/auto/apariencia-dia";

type Formato = "imagen" | "carrusel" | "reel";
type Pagina = {
  clave: string;
  nombre: string;
  id: string;
  secretoToken: string;
  voz: string;
  velocidad: string;
  estilos: ("3d" | "garabato" | "2d")[];
  rotacion: Formato[];
  tema: Tema;
  diseno: "simple" | "scrapbook" | "revista" | "anime";
  reel?: "animado" | "video";
  descripcion: string;
};
type Config = { horas: string[]; zonaUTC: number; paginas: Pagina[] };
type Diapo = { pieza?: string; texto: string; imagen?: string };
type EscenaParrilla = { tiempo?: string; visual?: string; narracion: string; pantalla?: string };
type Publicacion = {
  formato: Formato;
  serie?: string;
  tema: string;
  idea?: string;
  hashtags?: string;
  descripcion?: string;
  diapositivas?: Diapo[];
  reel?: { titulo?: string; materiales?: string; escenas: EscenaParrilla[] };
};
type Registro = { pagina: string; fecha: string; hora: string; formato: Formato; tema: string; origen: "parrilla" | "claude"; facebookId: string | null; publicarEn: string | null; creado: string };

const args = process.argv.slice(2);
const flag = (n: string) => args.includes(n);
const valor = (n: string) => {
  const i = args.indexOf(n);
  return i >= 0 ? args[i + 1] ?? null : null;
};
const leerJson = async <T,>(archivo: string, porDefecto: T): Promise<T> =>
  existsSync(archivo) ? (JSON.parse(await readFile(archivo, "utf8")) as T) : porDefecto;

const HISTORIAL = "produccion/historial.json";

// ---------- Fechas (hora de Colombia) ----------
function fechaLocal(zona: number, ahora = new Date()) {
  return new Date(ahora.getTime() + zona * 3600_000).toISOString().slice(0, 10);
}
function instante(fecha: string, hora: string, zona: number): Date {
  const [a, m, d] = fecha.split("-").map(Number);
  const [hh, mm] = hora.split(":").map(Number);
  return new Date(Date.UTC(a, m - 1, d, hh - zona, mm));
}
function horaSiguiente(cfg: Config): string {
  const hoy = fechaLocal(cfg.zonaUTC);
  for (const h of [...cfg.horas].sort()) if (instante(hoy, h, cfg.zonaUTC).getTime() > Date.now() + 20 * 60_000) return h;
  return [...cfg.horas].sort()[0];
}
const numeroDia = (fecha: string) => Math.floor(Date.UTC(+fecha.slice(0, 4), +fecha.slice(5, 7) - 1, +fecha.slice(8, 10)) / 86400_000);

// ---------- Claude: publicación nueva de imagen o carrusel ----------
const PublicacionSchema = z.object({
  tema: z.string(),
  diapositivas: z.array(z.object({ texto: z.string() })),
  descripcion: z.string(),
});

async function escribirPublicacion(p: Pagina, formato: "imagen" | "carrusel", recientes: string[]): Promise<Publicacion> {
  const client = new Anthropic();
  const sistema = `Eres el community manager de la página de Facebook "${p.nombre}". ${p.descripcion}

Escribe UNA publicación de tipo ${formato === "imagen" ? "IMAGEN (una sola imagen con texto)" : "CARRUSEL (de 5 a 7 imágenes con texto que la gente desliza)"} en español latinoamericano, que la gente quiera guardar y compartir.

Reglas del texto de cada imagen (campo diapositivas[].texto):
- Letra grande: máximo 25 palabras por imagen. Usa " · " para separar líneas: la primera línea se resalta.
- ${formato === "imagen" ? "Una sola diapositiva: una frase o idea poderosa y completa." : "La 1ª diapositiva es la portada: un título-gancho corto (máximo 10 palabras) con un emoji. Las del medio desarrollan la idea con pasos, tips o puntos concretos (uno por diapositiva, con número o emoji). La última cierra con una pregunta para comentar o una invitación a guardar/compartir."}
- Nada que imite a marcas o personas reales. Nada de consejos médicos, de dietas o peligrosos. Datos solo si son ampliamente aceptados.

descripcion: el texto que acompaña la publicación: 1 a 3 frases cercanas con 1 o 2 emojis, una pregunta o llamado a comentar, y al final 3 a 5 hashtags específicos (nunca #viral, #parati ni #fyp).
tema: el tema en pocas palabras.`;
  const pedido =
    `Elige tú un tema nuevo y útil para hoy (${fechaLocal(-5)}). Si hay una fecha especial cercana en Colombia, puedes aprovecharla.` +
    (recientes.length ? `\n\nTemas ya publicados en esta página (no los repitas):\n- ${recientes.join("\n- ")}` : "");
  const r = await client.beta.messages.parse({
    model: "claude-opus-5-5",
    max_tokens: 8000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "medium", format: betaZodOutputFormat(PublicacionSchema) },
    system: sistema,
    messages: [{ role: "user", content: pedido }],
  });
  if (r.stop_reason === "refusal") throw new Error("Claude rechazó el pedido.");
  const o = r.parsed_output;
  if (!o || !o.diapositivas.length) throw new Error("Claude no devolvió una publicación válida.");
  const diapositivas = formato === "imagen" ? o.diapositivas.slice(0, 1) : o.diapositivas.slice(0, 8);
  return { formato, tema: o.tema, descripcion: o.descripcion, diapositivas: diapositivas.map((d, i) => ({ texto: d.texto, pieza: formato === "carrusel" && i === 0 ? "Portada" : undefined })) };
}

// ---------- Claude: guion del Reel ----------
function sistemaReel(p: Pagina) {
  return `Eres el guionista de los Reels de la página de Facebook "${p.nombre}". ${p.descripcion}

El Reel es vertical, con voz en off en español latinoamericano y subtítulos. Dura de 25 a 40 segundos (entre 70 y 120 palabras de narración en total). Los primeros 2 segundos deciden todo: abre con una frase que sorprenda o toque el corazón (máximo 15 palabras), sin saludos. Termina con una pregunta que invite a comentar. Escribe para el oído: frases cortas y naturales.

${FORMATO_ESCENAS}`;
}

function pedidoDesdeParrilla(pub: Publicacion) {
  const r = pub.reel!;
  return `Convierte este guion de la parrilla de contenidos en el formato de escenas. Mantén la narración casi literal (solo ajusta si algo suena raro al oído); puedes dividir un bloque largo en dos escenas para tener de 5 a 8. Usa el "texto en pantalla" como rotulo (en MAYÚSCULAS, máximo 28 caracteres). Si la escena habla de un animal, planta u objeto, usa personaje "emoji" con ese emoji.

Tema: ${pub.tema}
Serie: ${pub.serie ?? ""}
${r.materiales ? `Materiales: ${r.materiales}\n` : ""}Escenas de la parrilla:
${r.escenas.map((e, i) => `${i + 1}. [${e.tiempo ?? ""}] Se ve: ${e.visual ?? ""}\n   Narración: ${e.narracion}\n   Texto en pantalla: ${e.pantalla ?? ""}`).join("\n")}

Para el título usa el tema; para la descripción y los hashtags básate en: ${pub.descripcion ?? pub.hashtags ?? ""}`;
}

function pedidoNuevo(recientes: string[]) {
  const tema = valor("--tema");
  if (tema) return `Escribe el guion del Reel sobre este tema: ${tema}`;
  return (
    `Elige tú un tema nuevo para el Reel de hoy (${fechaLocal(-5)}) y escribe el guion. Si hay una fecha especial cercana en Colombia, puedes aprovecharla.` +
    (recientes.length ? `\n\nTemas ya publicados en esta página (no los repitas):\n- ${recientes.join("\n- ")}` : "")
  );
}

// ---------- Render ----------
const chromiumOptions = { gl: process.platform === "linux" ? ("swangle" as const) : ("angle" as const) };
let paquete: string | null = null;
async function serveUrl() {
  paquete ??= await bundle({ entryPoint: path.join(process.cwd(), "src", "index.ts"), publicDir: path.join(process.cwd(), "public") });
  return paquete;
}

const primerEmoji = (s: string) => s.match(/\p{Extended_Pictographic}(\u{FE0F}|\u{200D}\p{Extended_Pictographic})*/u)?.[0] ?? null;

async function renderDiapositivas(p: Pagina, pub: Publicacion, carpeta: string): Promise<string[]> {
  const url = await serveUrl();
  const diapos = pub.diapositivas ?? [];
  const emoji = primerEmoji(pub.serie ?? "") ?? primerEmoji(pub.tema);

  // Fotos e íconos del tema para cada diapositiva
  let artes: Arte[] = diapos.map(() => ({ busqueda: "", iconos: [], etiqueta: null, foto: null }));
  try {
    artes = await planearArte(p.nombre, p.descripcion, pub.tema, diapos);
    // En las páginas de diseño simple la foto va solo en la portada o en la imagen única
    const conFoto = p.diseno === "simple" ? artes.slice(0, 1) : artes;
    // En la revista la portada usa foto vertical; las páginas de adentro, horizontal
    if (p.diseno === "revista") {
      await buscarFotos(conFoto.slice(0, 1), true);
      await buscarFotos(conFoto.slice(1), false);
    } else await buscarFotos(conFoto, false);
    console.log(`   fotos: ${artes.filter((a) => a.foto).length} de ${artes.length}`);
  } catch (e) {
    console.warn(`   (sin fotos ni íconos: ${(e as Error).message})`);
  }
  await writeFile(path.join(carpeta, "arte.json"), JSON.stringify(artes, null, 2));

  const archivos: string[] = [];
  for (let i = 0; i < diapos.length; i++) {
    const d = diapos[i];
    const portada = /portada/i.test(d.pieza ?? "") || (pub.formato === "carrusel" && i === 0);
    // Si el texto ya trae emoji, no se repite arriba
    const props: PropsDiapositiva = {
      pagina: p.nombre,
      texto: d.texto,
      emoji: primerEmoji(d.texto) ? null : i === 0 ? emoji : null,
      numero: i + 1,
      total: diapos.length,
      portada,
      tema: p.tema,
      diseno: p.diseno,
      foto: artes[i].foto,
      iconos: artes[i].iconos,
      etiqueta: artes[i].etiqueta,
    };
    const composition = await selectComposition({ serveUrl: url, id: "Diapositiva", inputProps: props, chromiumOptions });
    const salida = path.join(carpeta, `imagen-${String(i + 1).padStart(2, "0")}.png`);
    await renderStill({ composition, serveUrl: url, output: salida, inputProps: props, chromiumOptions });
    archivos.push(salida);
  }
  return archivos;
}

async function renderReel(p: Pagina, guion: Guion, carpeta: string, n: number): Promise<string> {
  await mkdir("public/auto", { recursive: true });
  const audioRel = `auto/voz-${p.clave}-${Date.now()}.mp3`;
  const { motor, ...voz } = await generarVoz(guion, path.join("public", audioRel), {
    voiceId: "",
    modelo: "",
    respaldo: { voz: p.voz, velocidad: p.velocidad },
    soloRespaldo: true,
  });
  console.log(`   voz ${voz.duracion.toFixed(1)} s (${motor})`);
  paquete = null; // el audio nuevo tiene que entrar en el paquete
  const url = await serveUrl();
  let id = "Auto";
  let props: PropsVideo | PropsReelVideo;
  if (p.reel === "video") {
    // Clips de video reales: Claude decide qué buscar en cada escena y se toman de Pixabay
    id = "ReelVideo";
    const duraciones = guion.escenas.map((_, i) => (voz.cortes[i + 1] ?? voz.duracion) - voz.cortes[i]);
    const artes = await planearArte(p.nombre, p.descripcion, guion.tema, guion.escenas.map((e) => ({ texto: `${e.rotulo} — ${e.voz}` })), true);
    const clips = await buscarVideos(artes, duraciones, p.diseno === "anime" ? "anime" : undefined);
    console.log(`   clips de video: ${clips.filter(Boolean).length} de ${clips.length}`);
    props = { guion, audio: audioRel, ...voz, clips, diseno: p.diseno, pagina: p.nombre, tema: p.tema };
  } else {
    const estilo = p.estilos[n % p.estilos.length];
    props = { guion, audio: audioRel, ...voz, estilo, apariencia: aparienciaDelVideo(n) };
  }
  await writeFile(path.join(carpeta, "props.json"), JSON.stringify(props, null, 2));
  const composition = await selectComposition({ serveUrl: url, id, inputProps: props, chromiumOptions });
  const mp4 = path.join(carpeta, "reel.mp4");
  let ultimo = -25;
  await renderMedia({
    composition,
    serveUrl: url,
    codec: "h264",
    crf: 23, // archivos más livianos para Facebook
    outputLocation: mp4,
    inputProps: props,
    chromiumOptions,
    imageFormat: "jpeg",
    onProgress: ({ progress }) => {
      const pct = Math.floor(progress * 100);
      if (pct >= ultimo + 25) {
        ultimo = pct;
        console.log(`   render ${pct}%`);
      }
    },
  });
  await rm(path.join("public", audioRel));
  paquete = null;
  return mp4;
}

const conHashtags = (texto: string, hashtags?: string) => (!hashtags || texto.includes("#") ? texto : `${texto}\n\n${hashtags}`);

// ---------- Principal ----------
async function main() {
  const cfg = await leerJson<Config>(valor("--config") ?? "config.json", { horas: [], zonaUTC: -5, paginas: [] });
  const historial = await leerJson<Registro[]>(HISTORIAL, []);
  const hora = valor("--hora") ?? horaSiguiente(cfg);
  const fecha = valor("--fecha") ?? fechaLocal(cfg.zonaUTC);
  const soloPagina = valor("--pagina");
  const subir = !flag("--sin-subir");
  const clave = `${fecha} ${hora}`;
  const momento = instante(fecha, hora, cfg.zonaUTC);
  console.log(`Publicaciones de ${clave} (hora de Colombia)${subir ? "" : " — SIN SUBIR"}`);

  const errores: string[] = [];
  for (const p of cfg.paginas) {
    if (soloPagina && p.clave !== soloPagina) continue;
    if (subir && historial.some((h) => h.pagina === p.clave && h.fecha === fecha && h.hora === hora && h.facebookId)) {
      console.log(`\n· ${p.nombre}: ya estaba hecha, se salta`);
      continue;
    }
    try {
      const token = process.env[p.secretoToken];
      if (subir && !token) throw new Error(`Falta el token ${p.secretoToken}.`);
      const recientes = historial.filter((h) => h.pagina === p.clave).slice(-40).map((h) => h.tema);
      const parrilla = await leerJson<Record<string, Publicacion>>(`contenido/${p.clave}.json`, {});
      const idx = numeroDia(fecha) * cfg.horas.length + Math.max(0, cfg.horas.indexOf(hora));
      const n = historial.filter((h) => h.pagina === p.clave).length;

      let pub = parrilla[clave];
      const origen: Registro["origen"] = pub ? "parrilla" : "claude";
      const formato: Formato = pub?.formato ?? (valor("--formato") as Formato | null) ?? p.rotacion[idx % p.rotacion.length];
      console.log(`\n· ${p.nombre}: ${formato} (${origen === "parrilla" ? `parrilla: ${pub!.tema}` : "Claude escribe uno nuevo"})`);

      const carpeta = path.join("salida", fecha, `${hora.replace(":", "")}-${p.clave}`);
      await mkdir(carpeta, { recursive: true });

      // Programada a su hora; si ya falta muy poco (o pasó), se publica de una vez
      const cuando = momento.getTime() - Date.now() > 15 * 60_000 ? momento : null;
      let facebookId: string | null = null;
      let tema: string;

      if (formato === "reel") {
        const guion =
          pub?.reel?.escenas?.length ? await pedirGuion(sistemaReel(p), pedidoDesdeParrilla(pub)) : await pedirGuion(sistemaReel(p), pedidoNuevo(recientes));
        tema = pub?.tema ?? guion.tema;
        console.log(`   guion: "${guion.titulo}" — ${guion.escenas.length} escenas`);
        await writeFile(path.join(carpeta, "guion.json"), JSON.stringify(guion, null, 2));
        const mp4 = await renderReel(p, guion, carpeta, n);
        const hashtags = guion.hashtags.map((h) => (h.startsWith("#") ? h : `#${h}`)).join(" ");
        const texto = pub?.descripcion ? conHashtags(pub.descripcion, pub.hashtags) : `${guion.titulo}\n\n${guion.descripcion}\n\n${hashtags}`;
        await writeFile(path.join(carpeta, "texto.txt"), texto);
        if (subir) facebookId = await subirReel({ id: p.id, token: token! }, mp4, guion.titulo, texto, cuando);
      } else {
        if (!pub?.diapositivas?.length) pub = await escribirPublicacion(p, formato, recientes);
        tema = pub.tema;
        const imagenes = await renderDiapositivas(p, pub, carpeta);
        console.log(`   ${imagenes.length} imagen(es) listas`);
        const texto = conHashtags(pub.descripcion ?? pub.tema, pub.hashtags);
        await writeFile(path.join(carpeta, "texto.txt"), texto);
        if (subir) facebookId = formato === "imagen" ? await subirImagen({ id: p.id, token: token! }, imagenes[0], texto, cuando) : await subirCarrusel({ id: p.id, token: token! }, imagenes, texto, cuando);
      }
      if (subir) console.log(`   Facebook: ${cuando ? "programada" : "publicada"} (id ${facebookId})`);

      historial.push({ pagina: p.clave, fecha, hora, formato, tema, origen, facebookId, publicarEn: subir ? (cuando ?? new Date()).toISOString() : null, creado: new Date().toISOString() });
      if (subir) {
        await mkdir(path.dirname(HISTORIAL), { recursive: true });
        await writeFile(HISTORIAL, JSON.stringify(historial, null, 2));
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      console.error(`   ERROR en ${p.nombre}: ${msg}`);
      errores.push(`${p.nombre}: ${msg}`);
    }
  }
  if (errores.length) {
    console.error(`\nFallaron ${errores.length}:\n- ${errores.join("\n- ")}`);
    process.exit(2);
  }
}

main().catch((e) => {
  console.error(`ERROR: ${e instanceof Error ? e.message : String(e)}`);
  process.exit(1);
});
