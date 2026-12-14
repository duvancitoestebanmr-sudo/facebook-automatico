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
import { pedirJSON } from "./ia";
import { z } from "zod";
import { bundle } from "@remotion/bundler";
import { renderMedia, renderStill, selectComposition } from "@remotion/renderer";
import { FORMATO_ESCENAS, pedirGuion } from "./guion";
import { generarVoz } from "./voz";
import { subirCarrusel, subirImagen, subirReel } from "./facebook";
import { subirShort, youtubeListo } from "./youtube";
import { materialOracion } from "./oracion";
import { buscarFotos, buscarVideos, planearArte, type Arte } from "./fotos";
import type { PropsReelVideo } from "../src/fb/ReelVideo";
import type { PropsReelTutorial } from "../src/fb/ReelTutorial";
import { FORMATO_TUTORIAL, comoGuion, pedirTutorial, type Tutorial } from "./tutorial";
import type { Guion, Palabra, PropsVideo } from "../src/auto/tipos";
import type { PropsDiapositiva, Tema } from "../src/fb/Diapositiva";
import { aparienciaDelVideo } from "../src/auto/apariencia-dia";
import { crearProyectoHF, renderHF, type MedioHF } from "./hyperframes";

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
  reel?: "animado" | "video" | "tutorial";
  descripcion: string;
  estiloHF?: "misterio"; // Reels oscuros con música de suspenso (canal de YouTube)
  etiquetaHF?: string; // letrero de arriba en el estilo misterio
  horaOracion?: string; // en este horario publica la oración de la mañana en vez de lo demás
  horas?: string[]; // si se indica, solo publica en esos horarios
  soloParrilla?: boolean; // solo publica lo que esté escrito en la parrilla (nunca inventa)
  pausada?: boolean; // no sube nada a Facebook (con --sin-subir sí se puede probar)
};
type Config = { horas: string[]; zonaUTC: number; paginas: Pagina[]; soloReels?: boolean };
type Diapo = { pieza?: string; texto: string; imagen?: string };
type EscenaParrilla = { tiempo?: string; visual?: string; narracion: string; pantalla?: string; foto?: string };
type Publicacion = {
  formato: Formato;
  serie?: string;
  tema: string;
  idea?: string;
  hashtags?: string;
  descripcion?: string;
  diapositivas?: Diapo[];
  reel?: { titulo?: string; materiales?: string; escenas: EscenaParrilla[] };
  desarrollo?: string;
  creditos?: string;
};
type Registro = { pagina: string; fecha: string; hora: string; formato: Formato; tema: string; origen: "parrilla" | "claude"; facebookId: string | null; publicarEn: string | null; creado: string; youtubeId?: string };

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

// ---------- Ganchos: lo que hace que la gente se detenga en el feed ----------
const REGLAS_GANCHO = `Cómo escribir el gancho (la primera frase que se oye o se lee):
- Máximo 8 palabras: tiene que entenderse en 2 segundos. Empieza directo por lo más fuerte. Nada de saludos, "hola", "hoy te traigo" ni "¿sabías que...?" genéricos.
- Plantea el misterio o la emoción, pero NO da la explicación: di QUÉ pasa, no POR QUÉ. La respuesta llega después, para que haya que seguir viendo o leyendo.
- Fórmulas que funcionan: contradecir algo que todos creen ("El pez gota no es feo: es incomprendido"), hablarle directo a la persona ("Esto te va a cambiar cómo ves a tu mamá"), una cifra o un dato increíble ("Este animal tiene 3 corazones… y sangre azul"), un contraste con "pero", o un resultado antes del cómo ("Este lazo perfecto lo hice con un tenedor").
- En reflexiones, el gancho toca el corazón con algo que la persona ha vivido, sin sonar a frase de calendario.`;

// Mejora el texto que acompaña la publicación: en Facebook solo se ve la primera línea antes de "Ver más"
const TextoSchema = z.object({ texto: z.string() });
async function mejorarTexto(p: Pagina, formato: Formato, tema: string, base: string, hashtags?: string): Promise<string> {
  const original = conHashtags(base, hashtags);
  try {
    const r = await pedirJSON(TextoSchema, `Eres el community manager de la página de Facebook "${p.nombre}". ${p.descripcion}

Reescribe el texto que acompaña una publicación (${formato}) para que más gente nueva se detenga, lea y comente. En Facebook solo se ve la primera línea antes de "Ver más", así que esa línea es el gancho.

${REGLAS_GANCHO}

Formato del texto:
- 1ª línea: el gancho, con 1 emoji.
- Luego 1 o 2 frases cortas y cercanas que den contexto sin repetir todo lo que dice la publicación.
- Luego una pregunta fácil de responder que invite a comentar (o a etiquetar a alguien, o a guardar si es útil).
- Al final, en su propia línea, los hashtags: usa los que te dan (sin inventar otros), nunca #viral, #parati ni #fyp.
- Máximo 60 palabras sin contar los hashtags. Español latinoamericano, sin datos nuevos que no estén en el tema.
- Nada de salud, medicina, política ni religión; nada que imite a marcas o personas reales.`,
      `Tema: ${tema}

Texto actual:
${original}`,
      { esfuerzo: "low", maxTokens: 2000 },
    );
    const t = r.texto?.trim();
    if (!t || t.length < 20) return original;
    return conHashtags(t, hashtags);
  } catch (e) {
    console.log(`   (texto sin mejorar: ${(e as Error).message.slice(0, 120)})`);
    return original;
  }
}

// ---------- IA: publicación nueva de imagen o carrusel ----------
const PublicacionSchema = z.object({
  tema: z.string(),
  diapositivas: z.array(z.object({ texto: z.string() })),
  descripcion: z.string(),
});

async function escribirPublicacion(p: Pagina, formato: "imagen" | "carrusel", recientes: string[]): Promise<Publicacion> {
  const sistema = `Eres el community manager de la página de Facebook "${p.nombre}". ${p.descripcion}

Escribe UNA publicación de tipo ${formato === "imagen" ? "IMAGEN (una sola imagen con texto)" : "CARRUSEL (de 5 a 7 imágenes con texto que la gente desliza)"} en español latinoamericano, que la gente quiera guardar y compartir.

Reglas del texto de cada imagen (campo diapositivas[].texto):
- Letra grande: máximo 25 palabras por imagen. Usa " · " para separar líneas: la primera línea se resalta.
- ${formato === "imagen" ? "Una sola diapositiva: una frase o idea poderosa y completa." : "La 1ª diapositiva es la portada: un título-gancho corto (máximo 10 palabras) con un emoji, que plantee el misterio o la promesa sin resolverla (así dan ganas de deslizar). Las del medio desarrollan la idea con pasos, tips o puntos concretos (uno por diapositiva, con número o emoji). La última cierra con una pregunta para comentar o una invitación a guardar/compartir."}
- Nada que imite a marcas o personas reales. Nada de consejos médicos, de dietas o peligrosos. Datos solo si son ampliamente aceptados.

${REGLAS_GANCHO}

descripcion: el texto que acompaña la publicación. La 1ª línea es un gancho (en Facebook solo se ve eso antes de "Ver más"); luego 1 a 3 frases cercanas con 1 o 2 emojis, una pregunta o llamado a comentar, y al final 3 a 5 hashtags específicos (nunca #viral, #parati ni #fyp).
tema: el tema en pocas palabras.`;
  const pedido =
    `Elige tú un tema nuevo y útil para hoy (${fechaLocal(-5)}). Si hay una fecha especial cercana en Colombia, puedes aprovecharla.` +
    (recientes.length ? `\n\nTemas ya publicados en esta página (no los repitas):\n- ${recientes.join("\n- ")}` : "");
  const o = await pedirJSON(PublicacionSchema, sistema, pedido, { esfuerzo: "medium", maxTokens: 8000 });
  if (!o.diapositivas.length) throw new Error("La IA no devolvió una publicación válida.");
  const diapositivas = formato === "imagen" ? o.diapositivas.slice(0, 1) : o.diapositivas.slice(0, 8);
  return { formato, tema: o.tema, descripcion: o.descripcion, diapositivas: diapositivas.map((d, i) => ({ texto: d.texto, pieza: formato === "carrusel" && i === 0 ? "Portada" : undefined })) };
}

// ---------- IA: guion del Reel ----------
function sistemaReel(p: Pagina) {
  return `Eres el guionista de los Reels de la página de Facebook "${p.nombre}". ${p.descripcion}

El Reel es vertical, con voz en off en español latinoamericano y subtítulos. Dura de 15 a 22 segundos (entre 45 y 60 palabras de narración en total, en 4 o 5 escenas cortas; esta regla manda sobre cualquier otra de duración o número de escenas). La 2ª frase abre una intriga que solo se resuelve al final. Los primeros 2 segundos deciden todo: abre con una frase que sorprenda o toque el corazón, sin saludos.

${REGLAS_GANCHO}

Que sea interesante: prefiere historias y datos con emoción o sorpresa (un animal, una persona, algo de la vida diaria) y evita frases genéricas que sirvan para cualquier video.

Engancha a la comunidad: termina con UNA pregunta personal y fácil de responder en una o dos palabras (elegir entre dos opciones, contar a quién le pasó, etiquetar a alguien especial), ligada a lo que se acaba de contar. No pidas "dale like" ni prometas premios.

Escribe para el oído: frases cortas y naturales.

${FORMATO_ESCENAS}`;
}

// ---------- IA: guion del Reel tutorial (Crea tus manualidades) ----------
function sistemaTutorial(p: Pagina) {
  return `Eres el guionista de los Reels de la página de Facebook "${p.nombre}". ${p.descripcion}

El Reel es vertical, con voz en off en español latinoamericano (voz de mujer, cercana) y subtítulos. Los primeros 2 segundos deciden todo.

${REGLAS_GANCHO}

${FORMATO_TUTORIAL}`;
}

function pedidoTutorial(pub: Publicacion | undefined, recientes: string[]) {
  if (!pub) return pedidoNuevo(recientes) + "\n\nQue sea UNA sola manualidad concreta (no una lista de ideas), fácil y con materiales baratos.";
  const r = pub.reel;
  const contenido = r?.escenas?.length
    ? `${r.materiales ? `Materiales: ${r.materiales}\n` : ""}Escenas de la parrilla:\n${r.escenas.map((e, i) => `${i + 1}. Se ve: ${e.visual ?? ""}\n   Narración: ${e.narracion}\n   Texto en pantalla: ${e.pantalla ?? ""}`).join("\n")}`
    : `Contenido planeado (${pub.formato}):\n${(pub.diapositivas ?? []).map((d, i) => `${i + 1}. ${d.texto}`).join("\n") || (pub.desarrollo ?? "")}`;
  return `Convierte esta publicación de la parrilla en el guion del tutorial. Usa sus materiales y pasos (y su narración cuando ya sirva para el oído); completa lo que falte para que se pueda seguir de verdad, sin cambiar el tema. Si trae varias ideas distintas (ej. "5 ideas para..."), elige la más vistosa y fácil y haz el tutorial de esa sola, o, si cada idea se explica en una frase, trata cada idea como un "paso" (máximo 5) y en los materiales pon los que se usan en todas.

Tema: ${pub.tema}
Serie: ${pub.serie ?? ""}
Idea: ${pub.idea ?? ""}
${contenido}

Para el título usa el tema; para la descripción y los hashtags básate en: ${pub.descripcion ?? pub.hashtags ?? ""}`;
}

function pedidoDesdeParrilla(pub: Publicacion) {
  const r = pub.reel!;
  return `Convierte este guion de la parrilla de contenidos en el formato de escenas. Acorta la narración a entre 45 y 60 palabras en total, dejando solo lo más interesante, sin cambiar los datos. En la 1ª escena: si su frase no cumple las reglas del gancho (por ejemplo, si da la respuesta de una vez o es floja), reescríbela para que enganche, sin cambiar el tema ni inventar datos, y ajusta su rotulo; deja 4 o 5 escenas. Usa el "texto en pantalla" como rotulo (en MAYÚSCULAS, máximo 28 caracteres). Si la escena habla de un animal, planta u objeto, usa personaje "emoji" con ese emoji.

Tema: ${pub.tema}
Serie: ${pub.serie ?? ""}
${r.materiales ? `Materiales: ${r.materiales}\n` : ""}Escenas de la parrilla:
${r.escenas.map((e, i) => `${i + 1}. [${e.tiempo ?? ""}] Se ve: ${e.visual ?? ""}\n   Narración: ${e.narracion}\n   Texto en pantalla: ${e.pantalla ?? ""}`).join("\n")}

Para el título usa el tema; para la descripción y los hashtags básate en: ${pub.descripcion ?? pub.hashtags ?? ""}`;
}

// Publicación de la parrilla que era imagen o carrusel: se convierte en Reel sobre el mismo tema
function pedidoDesdeIdea(pub: Publicacion) {
  const textos = (pub.diapositivas ?? []).map((d, i) => `${i + 1}. ${d.texto}`).join("\n") || (pub.desarrollo ?? "");
  return `Esta publicación estaba planeada como ${pub.formato || "imagen"}, pero la página ahora publica SOLO Reels. Conviértela en el guion de un Reel sobre el mismo tema y con la misma idea: aprovecha su contenido (cada punto o paso puede ser una escena), escríbelo para el oído, y sin inventar datos nuevos que no sean ampliamente aceptados. Si es una frase o reflexión, desarróllala con una mini historia o una imagen cotidiana que toque el corazón. Si es una pregunta para la comunidad, plantéala con un gancho y cierra invitando a responder en los comentarios.

Tema: ${pub.tema}
Serie: ${pub.serie ?? ""}
Idea: ${pub.idea ?? ""}
Contenido planeado:
${textos}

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

// Guion ya revisado y con foto en cada escena: se usa tal cual, sin pasar por la IA
const guionExacto = (pub?: Publicacion) => (pub?.reel?.escenas?.length && pub.reel.escenas.every((e) => e.foto) ? pub.reel.escenas : null);
function guionDeParrilla(pub: Publicacion): Guion {
  const escenas = pub.reel!.escenas;
  return {
    tema: pub.tema,
    titulo: pub.reel!.titulo ?? pub.tema,
    descripcion: pub.descripcion ?? "",
    hashtags: (pub.hashtags ?? "").split(/\s+/).filter(Boolean),
    escenas: escenas.map((e, i) => ({ tipo: i === 0 ? "gancho" : i === escenas.length - 1 ? "cierre" : "escena", voz: e.narracion, rotulo: e.pantalla ?? "", entorno: "noche", personaje: "ninguno", accion: "quieto", items: [], comparacion: null })),
  };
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

type VozReel = { palabras: Palabra[]; cortes: number[]; duracion: number };

async function reelHyperFrames(p: Pagina, guion: Guion, voz: VozReel, audio: string, carpeta: string, n: number, fotos?: string[]): Promise<string> {
  if (fotos) {
    const medios: MedioHF[] = fotos.map((url) => ({ tipo: "foto", url }));
    const dir = await crearProyectoHF({ guion, ...voz, medios }, audio, { nombre: p.nombre, tema: p.tema, estilo: p.estiloHF, etiqueta: p.etiquetaHF, fotosReales: true }, carpeta, n);
    const mp4 = await renderHF(dir, path.join(carpeta, "reel.mp4"));
    await rm(path.join(dir, "assets"), { recursive: true, force: true });
    return mp4;
  }
  // La IA decide qué buscar en cada escena; primero clips de video reales y, si no hay, una foto real (Pixabay)
  const duraciones = guion.escenas.map((_, i) => (voz.cortes[i + 1] ?? voz.duracion) - voz.cortes[i]);
  const artes = await planearArte(p.nombre, p.descripcion, guion.tema, guion.escenas.map((e) => ({ texto: `${e.rotulo} — ${e.voz}` })), true);
  const clips = await buscarVideos(artes, duraciones, p.diseno === "anime" ? "anime" : undefined);
  const sinClip = artes.filter((_, i) => !clips[i]);
  await buscarFotos(sinClip, true);
  await buscarFotos(sinClip.filter((a) => !a.foto), false);
  const medios: (MedioHF | null)[] = artes.map((a, i) => {
    const c = clips[i];
    return c ? { tipo: "video", url: c.url, duracion: c.duracion } : a.foto ? { tipo: "foto", url: a.foto } : null;
  });
  console.log(`   HyperFrames: ${clips.filter(Boolean).length} videos y ${sinClip.filter((a) => a.foto).length} fotos reales de ${artes.length} escenas`);
  const dir = await crearProyectoHF({ guion, ...voz, medios }, audio, { nombre: p.nombre, tema: p.tema, estilo: p.estiloHF, etiqueta: p.etiquetaHF }, carpeta, n);
  const mp4 = await renderHF(dir, path.join(carpeta, "reel.mp4"));
  await rm(path.join(dir, "assets"), { recursive: true, force: true }); // no guardar copias pesadas
  return mp4;
}

async function renderReel(p: Pagina, guion: Guion, carpeta: string, n: number, tutorial?: Tutorial, fotos?: string[]): Promise<string> {
  await mkdir("public/auto", { recursive: true });
  const audioRel = `auto/voz-${p.clave}-${Date.now()}.mp3`;
  const { motor, ...voz } = await generarVoz(guion, path.join("public", audioRel), {
    voiceId: "",
    modelo: "",
    respaldo: { voz: p.voz, velocidad: p.velocidad },
    soloRespaldo: true,
  });
  console.log(`   voz ${voz.duracion.toFixed(1)} s (${motor})`);
  // Reels con HyperFrames y fotos/videos reales. Si algo falla, se hace con Remotion como antes.
  if (!tutorial && process.env.SIN_HYPERFRAMES !== "1") {
    try {
      const mp4 = await reelHyperFrames(p, guion, voz, path.join("public", audioRel), carpeta, n, fotos);
      await rm(path.join("public", audioRel));
      return mp4;
    } catch (e) {
      if (fotos) throw e; // sin sus fotos el video no sirve: mejor no publicar
      console.warn(`   HyperFrames falló, se usa Remotion: ${String((e as Error).message).slice(0, 400)}`);
    }
  }
  paquete = null; // el audio nuevo tiene que entrar en el paquete
  const url = await serveUrl();
  let id = "Auto";
  let props: PropsVideo | PropsReelVideo | PropsReelTutorial;
  if (tutorial) {
    // Tutorial paso a paso: solo hace falta (si hay) una foto del resultado
    id = "ReelTutorial";
    const arte: Arte = { objeto: tutorial.objetoFoto, busqueda: tutorial.busquedaFoto, alternativas: tutorial.alternativasFoto, iconos: [], etiqueta: null, foto: null };
    await buscarFotos([arte], true);
    if (!arte.foto) await buscarFotos([arte], false);
    console.log(`   foto del resultado: ${arte.foto ? "sí" : "no (se usan emojis)"}`);
    props = { escenas: tutorial.escenas, audio: audioRel, ...voz, foto: arte.foto, pagina: p.nombre };
  } else if (p.reel === "video") {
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

// ---------- Oración de la mañana ----------
async function renderOracion(fecha: string, carpeta: string) {
  const m = await materialOracion(fecha);
  paquete = null; // la voz y los fondos nuevos tienen que entrar en el paquete
  const url = await serveUrl();
  const composition = await selectComposition({ serveUrl: url, id: "ReelOracion", inputProps: m.props, chromiumOptions });
  const mp4 = path.join(carpeta, "reel.mp4");
  await renderMedia({ composition, serveUrl: url, codec: "h264", crf: 23, outputLocation: mp4, inputProps: m.props, chromiumOptions, imageFormat: "jpeg" });
  await m.limpiar();
  paquete = null;
  await writeFile(path.join(carpeta, "texto.txt"), m.texto);
  return { mp4, titulo: m.titulo, texto: m.texto };
}

// ---------- Canal de YouTube ----------
// Un solo nicho (misterios y curiosidades): cada horario alterna el enfoque, siempre con intriga
const TEMAS_YOUTUBE = [
  { etiqueta: "EXPEDIENTE REAL", tema: "un misterio real sin resolver: un caso, una desaparición o un suceso que nadie ha podido explicar" },
  { etiqueta: "DATO CURIOSO", tema: "una curiosidad real tan extraña que parece mentira, contada con intriga" },
  { etiqueta: "LUGAR EXTRAÑO", tema: "un lugar real del mundo con algo misterioso o inexplicable" },
  { etiqueta: "DATO CURIOSO", tema: "una curiosidad inquietante de la naturaleza, el océano o el universo, con aire de misterio" },
];

const CANAL_YOUTUBE = {
  nombre: "Misterios y curiosidades",
  descripcion: "Canal de un solo nicho: misterios reales y curiosidades que dejan pensando. Todo se cuenta con intriga y suspenso; nada de consejos, moda, manualidades ni temas ligeros. Las imágenes que se buscan deben mostrar justo lo que se cuenta, con ambiente cinematográfico.",
  voz: "es-CO-GonzaloNeural",
  diseno: "simple" as const,
  reel: undefined,
  estiloHF: "misterio" as const,
};

function sistemaYouTube() {
  return `Eres el guionista de un canal de YouTube Shorts. ${CANAL_YOUTUBE.descripcion}

El Short es vertical, con voz en off en español latinoamericano y subtítulos. Dura de 35 a 55 segundos (entre 90 y 150 palabras en total). Abre con lo más sorprendente o inquietante, sin saludos.

Reglas:
- Solo hechos reales y comprobados. Nada inventado: nombres, fechas y cifras deben ser ciertos; si algo es una teoría o leyenda, dilo así.
- Sin detalles gráficos de violencia ni de cadáveres, y nada sobre crímenes recientes o personas vivas.
- Cuéntalo en orden, deja lo mejor (la explicación o la teoría) para el final y termina con una pregunta para comentar.
- No uses emojis en los rótulos. El personaje de todas las escenas es "ninguno".

${FORMATO_ESCENAS}`;
}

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
    if (p.horas && !soloPagina && !p.horas.includes(hora)) continue; // páginas que no publican en todos los horarios
    if (subir && p.pausada) {
      console.log(`\n· ${p.nombre}: en pausa, no se publica`);
      continue;
    }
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

      // La oración reemplaza lo que tocaba en ese horario. Si algo falla, sigue la publicación normal.
      if (p.horaOracion === hora) {
        try {
          const carpetaOracion = path.join("salida", fecha, `${hora.replace(":", "")}-${p.clave}`);
          await mkdir(carpetaOracion, { recursive: true });
          console.log(`\n· ${p.nombre}: oración de la mañana`);
          const o = await renderOracion(fecha, carpetaOracion);
          const cuandoOracion = momento.getTime() - Date.now() > 15 * 60_000 ? momento : null;
          const id = subir ? await subirReel({ id: p.id, token: token! }, o.mp4, o.titulo, o.texto, cuandoOracion) : null;
          if (subir) console.log(`   Facebook: ${cuandoOracion ? "programada" : "publicada"} (id ${id})`);
          historial.push({ pagina: p.clave, fecha, hora, formato: "reel", tema: o.titulo, origen: "parrilla", facebookId: id, publicarEn: subir ? (cuandoOracion ?? new Date()).toISOString() : null, creado: new Date().toISOString() });
          if (subir) await writeFile(HISTORIAL, JSON.stringify(historial, null, 2));
          continue;
        } catch (e) {
          console.warn(`   La oración falló, se publica lo normal: ${String((e as Error).message).slice(0, 300)}`);
        }
      }

      let pub = parrilla[clave];
      if (p.soloParrilla && !pub) {
        // Respaldo para no parar nunca: si se acaba la parrilla, repite en orden los guiones ya verificados
        const claves = Object.keys(parrilla).sort();
        if (!claves.length) {
          console.log(`\n· ${p.nombre}: la parrilla está vacía`);
          continue;
        }
        pub = parrilla[claves[idx % claves.length]];
        console.log(`\n· ${p.nombre}: no hay guion nuevo para ${clave}, se repite uno anterior`);
      }
      const origen: Registro["origen"] = pub ? "parrilla" : "claude";
      const formato: Formato = cfg.soloReels ? "reel" : pub?.formato ?? (valor("--formato") as Formato | null) ?? p.rotacion[idx % p.rotacion.length];
      console.log(`\n· ${p.nombre}: ${formato} (${origen === "parrilla" ? `parrilla: ${pub!.tema}` : "la IA escribe uno nuevo"})`);

      const carpeta = path.join("salida", fecha, `${hora.replace(":", "")}-${p.clave}`);
      await mkdir(carpeta, { recursive: true });

      // Programada a su hora; si ya falta muy poco (o pasó), se publica de una vez
      const cuando = momento.getTime() - Date.now() > 15 * 60_000 ? momento : null;
      let facebookId: string | null = null;
      let tema: string;

      if (formato === "reel") {
        const tutorial = p.reel === "tutorial" ? await pedirTutorial(sistemaTutorial(p), pedidoTutorial(pub, recientes)) : undefined;
        if (tutorial) await writeFile(path.join(carpeta, "tutorial.json"), JSON.stringify(tutorial, null, 2));
        const exacto = guionExacto(pub);
        const guion = tutorial
          ? comoGuion(tutorial)
          : exacto
          ? guionDeParrilla(pub!)
          : pub?.reel?.escenas?.length
            ? await pedirGuion(sistemaReel(p), pedidoDesdeParrilla(pub))
            : pub
              ? await pedirGuion(sistemaReel(p), pedidoDesdeIdea(pub))
              : await pedirGuion(sistemaReel(p), pedidoNuevo(recientes));
        tema = pub?.tema ?? guion.tema;
        console.log(`   guion: "${guion.titulo}" — ${guion.escenas.length} escenas`);
        await writeFile(path.join(carpeta, "guion.json"), JSON.stringify(guion, null, 2));
        const mp4 = await renderReel(p, guion, carpeta, n, tutorial, exacto?.map((e) => e.foto!));
        const hashtags = guion.hashtags.map((h) => (h.startsWith("#") ? h : `#${h}`)).join(" ");
        const texto = exacto
          ? `${pub!.descripcion}

${pub!.hashtags}

${pub!.creditos ?? ""}`
          : pub?.descripcion
          ? await mejorarTexto(p, formato, tema, pub.descripcion, pub.hashtags)
          : `${guion.titulo}\n\n${guion.descripcion}\n\n${hashtags}`;
        await writeFile(path.join(carpeta, "texto.txt"), texto);
        if (subir) facebookId = await subirReel({ id: p.id, token: token! }, mp4, guion.titulo, texto, cuando);
      } else {
        if (!pub?.diapositivas?.length) pub = await escribirPublicacion(p, formato, recientes);
        tema = pub.tema;
        const imagenes = await renderDiapositivas(p, pub, carpeta);
        console.log(`   ${imagenes.length} imagen(es) listas`);
        // Las de la parrilla se pulen; las que Claude acaba de escribir ya siguen las reglas
        const texto =
          origen === "parrilla"
            ? await mejorarTexto(p, formato, tema, pub.descripcion ?? pub.tema, pub.hashtags)
            : conHashtags(pub.descripcion ?? pub.tema, pub.hashtags);
        await writeFile(path.join(carpeta, "texto.txt"), texto);
        if (subir) facebookId = formato === "imagen" ? await subirImagen({ id: p.id, token: token! }, imagenes[0], texto, cuando) : await subirCarrusel({ id: p.id, token: token! }, imagenes, texto, cuando);
      }
      if (subir) console.log(`   Facebook: ${cuando ? "programada" : "publicada"} (id ${facebookId})`);

      const registro: Registro = { pagina: p.clave, fecha, hora, formato, tema, origen, facebookId, publicarEn: subir ? (cuando ?? new Date()).toISOString() : null, creado: new Date().toISOString() };
      historial.push(registro);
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
  // ---------- YouTube: misterios y curiosidades, 1 Short por horario (3 al día) ----------
  // Es un Short propio (no el de Facebook), oscuro y con música de suspenso. Para probar solo esto: --pagina youtube
  const yaHecho = historial.some((h) => h.fecha === fecha && h.hora === hora && h.youtubeId);
  if (subir && !youtubeListo()) console.log("\n· YouTube: todavía no está conectado (faltan los secretos YT_*)");
  else if (!yaHecho && (!soloPagina || soloPagina === "youtube")) {
    console.log("");
    console.log("· YouTube");
    try {
      const turno = numeroDia(fecha) * cfg.horas.length + Math.max(0, cfg.horas.indexOf(hora));
      const categoria = TEMAS_YOUTUBE[turno % TEMAS_YOUTUBE.length];
      console.log(`   tema de este horario: ${categoria.etiqueta}`);
      const pYT: Pagina = { ...cfg.paginas[0], clave: "youtube", ...CANAL_YOUTUBE, etiquetaHF: categoria.etiqueta };
      const anteriores = historial.filter((h) => h.pagina === "youtube");
      const carpeta = path.join("salida", fecha, `${hora.replace(":", "")}-youtube`);
      await mkdir(carpeta, { recursive: true });
      const guion = await pedirGuion(sistemaYouTube(), `${pedidoNuevo(anteriores.slice(-90).map((h) => h.tema))}

El tema de este Short tiene que ser: ${categoria.tema}.`);
      console.log(`   guion: "${guion.titulo}" — ${guion.escenas.length} escenas`);
      await writeFile(path.join(carpeta, "guion.json"), JSON.stringify(guion, null, 2));
      const mp4 = await renderReel(pYT, guion, carpeta, anteriores.length);
      const hashtags = guion.hashtags.map((h) => (h.startsWith("#") ? h : `#${h}`));
      const texto = `${guion.titulo}\n\n${guion.descripcion}\n\n${hashtags.join(" ")}`;
      await writeFile(path.join(carpeta, "texto.txt"), texto);
      if (!subir) console.log("   (prueba: no se sube)");
      else {
        const cuando = momento.getTime() - Date.now() > 15 * 60_000 ? momento : null;
        const id = await subirShort(mp4, guion.titulo, texto, guion.hashtags, cuando);
        console.log(`   YouTube: ${cuando ? "programado" : "subido"} (id ${id})`);
        historial.push({ pagina: "youtube", fecha, hora, formato: "reel", tema: guion.tema, origen: "claude", facebookId: null, publicarEn: (cuando ?? new Date()).toISOString(), creado: new Date().toISOString(), youtubeId: id });
        await mkdir(path.dirname(HISTORIAL), { recursive: true });
        await writeFile(HISTORIAL, JSON.stringify(historial, null, 2));
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      console.error(`   ERROR en YouTube: ${msg}`);
      errores.push(`YouTube: ${msg}`);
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
