// Convierte las parrillas de las 4 páginas en SOLO Reels, 3 por día (07:30, 12:30 y 19:30).
// - Los Reels que ya estaban en la parrilla se dejan igual.
// - Las imágenes y carruseles se convierten en Reels sobre el mismo tema.
// - Los espacios vacíos (el nuevo de las 07:30) los escribe Claude con un tema nuevo.
// - Tips & Moda se lee de su Excel ("TIPS Y MODA - Parrilla de contenidos Diciembre 2026.xlsx").
// Guarda una copia de lo anterior en contenido/antes-solo-reels/ y se puede volver a correr: sigue donde quedó.
// Uso: node --env-file=.env --import tsx herramientas/convertir-a-reels.mts [--desde 2026-12-07] [--hasta 2026-12-31] [--pagina mundo]
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { createRequire } from "module";
import { existsSync } from "fs";
import { copyFile, mkdir, readFile, writeFile } from "fs/promises";
import path from "path";

const args = process.argv.slice(2);
const valor = (n: string) => (args.includes(n) ? args[args.indexOf(n) + 1] : null);
const DESDE = valor("--desde") ?? "2026-12-07";
const HASTA = valor("--hasta") ?? "2026-12-31";
const SOLO = valor("--pagina");

type Escena = { tiempo?: string; visual?: string; narracion: string; pantalla?: string };
type Pub = {
  formato: string;
  serie?: string;
  tema: string;
  idea?: string;
  hashtags?: string;
  descripcion?: string;
  diapositivas?: { pieza?: string; texto: string; imagen?: string }[];
  reel?: { titulo?: string; duracion?: string; materiales?: string; escenas: Escena[] };
  desarrollo?: string;
  convertido?: string;
};
type Pagina = { clave: string; nombre: string; descripcion: string };

const cfg = JSON.parse(await readFile("config.json", "utf8")) as { horas: string[]; paginas: Pagina[] };
const HORAS = cfg.horas;

function dias(): string[] {
  const out: string[] = [];
  for (let d = new Date(`${DESDE}T12:00:00Z`); d <= new Date(`${HASTA}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + 1)) out.push(d.toISOString().slice(0, 10));
  return out;
}

// ---------- Tips & Moda desde su Excel ----------
async function leerModa(): Promise<Record<string, Pub>> {
  const require = createRequire(import.meta.url);
  const ExcelJS = require(path.join(process.cwd(), "..", "automatizacion-reels", "node_modules", "exceljs"));
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(path.join("..", "TIPS Y MODA - Parrilla de contenidos Diciembre 2026.xlsx"));
  const ws = wb.getWorksheet("Calendario");
  const t = (v: any): string =>
    v == null ? "" : typeof v === "object" && v.richText ? v.richText.map((x: any) => x.text).join("") : typeof v === "object" && "result" in v ? String(v.result ?? "") : String(v).trim();
  const out: Record<string, Pub> = {};
  ws.eachRow((row: any, n: number) => {
    if (n === 1) return;
    const v = row.values as any[];
    const m = t(v[1]).match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    const h = t(v[3]).match(/(\d{1,2}):(\d{2})/);
    if (!m || !h) return;
    const clave = `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")} ${h[1].padStart(2, "0")}:${h[2]}`;
    out[clave] = { formato: t(v[4]).toLowerCase(), serie: t(v[5]), tema: t(v[7]), idea: t(v[8]), desarrollo: t(v[9]), descripcion: t(v[10]), hashtags: t(v[11]) };
  });
  return out;
}

// ---------- Claude ----------
const REGLAS = `Reglas de cada Reel:
- Vertical, voz en off en español latinoamericano (público colombiano), de 25 a 40 segundos: 5 a 7 escenas y entre 70 y 120 palabras de narración en total.
- Escena 1 = el gancho: máximo 15 palabras, sin saludos. Plantea el misterio, la promesa o la emoción pero NO da la explicación (di QUÉ pasa, no POR QUÉ). Fórmulas que funcionan: contradecir algo que todos creen, hablarle directo a la persona ("tú"), una cifra o dato increíble, un contraste con "pero", o mostrar el resultado antes del cómo.
- Escenas del medio: una idea por escena, frases cortas para el oído. Promete algo en la 2ª escena ("y el último es el mejor") y cúmplelo al final.
- Última escena: una pregunta fácil que invite a comentar (o a etiquetar a alguien / guardar).
- pantalla: texto corto en pantalla (máximo 28 caracteres), puede llevar un emoji. visual: qué se ve (para buscar video o ilustración).
- descripcion: el texto que acompaña el Reel. 1ª línea = gancho con 1 emoji (en Facebook solo se ve eso antes de "Ver más"), luego 1 o 2 frases y una pregunta. Máximo 60 palabras, SIN hashtags.
- hashtags: 3 a 5 específicos separados por espacio (nunca #viral, #parati ni #fyp).
- Nada de salud, medicina, dietas, política ni religión; nada peligroso; nada que imite a marcas o personas reales. Datos solo si son ampliamente aceptados.`;

const ReelSchema = z.object({
  hora: z.string(),
  serie: z.string(),
  tema: z.string(),
  idea: z.string(),
  hashtags: z.string(),
  descripcion: z.string(),
  titulo: z.string(),
  materiales: z.string(),
  escenas: z.array(z.object({ tiempo: z.string(), visual: z.string(), narracion: z.string(), pantalla: z.string() })),
});
const DiaSchema = z.object({ reels: z.array(ReelSchema) });

function describir(p: Pub): string {
  if (p.reel?.escenas?.length) return `Reel ya listo: "${p.tema}" (no lo cambies, solo para que no repitas el tema).`;
  const contenido = p.diapositivas?.map((d) => d.texto).join(" | ") ?? p.desarrollo ?? "";
  return `Era ${p.formato || "publicación"} — serie: ${p.serie ?? ""} — tema: ${p.tema}\n  Idea/gancho: ${p.idea ?? ""}\n  Contenido: ${contenido}\n  Texto original: ${p.descripcion ?? ""}\n  Hashtags: ${p.hashtags ?? ""}`;
}

const client = new Anthropic();
async function escribirDia(pg: Pagina, fecha: string, pendientes: { hora: string; base: Pub | null; tema?: string }[], listos: Pub[], temasMes: string[]) {
  const pedido = `Página: "${pg.nombre}". Fecha: ${fecha}.

Necesito ${pendientes.length} Reel(s) para estas horas:
${pendientes.map(({ hora, base, tema }) => `- ${hora}: ${base ? `CONVIERTE esta publicación en Reel, mismo tema e idea (aprovecha su contenido; si es una frase o reflexión, desarróllala con una mini historia o una imagen cotidiana; si es una encuesta o pregunta, plantéala con gancho y cierra pidiendo la respuesta en comentarios):\n  ${describir(base)}` : `Reel NUEVO sobre este tema (ya asignado, úsalo tal cual): "${tema}"${hora === "07:30" ? " — es para la mañana: tono ligero, útil o que alegre el día" : ""}.`}`).join("\n")}
${listos.length ? `\nReels que ya están ese día (no repitas el tema):\n${listos.map((p) => `- ${p.tema}`).join("\n")}` : ""}

Temas de todo el mes en esta página (los nuevos NO pueden repetir ninguno):
${temasMes.map((t) => `- ${t}`).join("\n")}

Devuelve en "reels" exactamente ${pendientes.length} elemento(s), uno por hora pedida (campo hora igual a la pedida). materiales: solo si es una manualidad o un tutorial; si no, vacío. serie: la serie o pilar (con un emoji al inicio).`;
  for (let intento = 1; ; intento++) {
    try {
      const r = await client.beta.messages.parse({
        model: "claude-opus-5-5",
        max_tokens: 12000,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        output_config: { effort: "medium", format: betaZodOutputFormat(DiaSchema) },
        system: `Eres el guionista de los Reels de la página de Facebook "${pg.nombre}". ${pg.descripcion}\n\n${REGLAS}`,
        messages: [{ role: "user", content: pedido }],
      });
      const o = r.parsed_output;
      if (!o || o.reels.length !== pendientes.length) throw new Error(`devolvió ${o?.reels.length ?? 0} reels`);
      return o.reels;
    } catch (e) {
      if (intento >= 3) throw e;
      console.log(`   reintento ${pg.clave} ${fecha}: ${(e as Error).message.slice(0, 100)}`);
    }
  }
}

// Lista de temas nuevos DISTINTOS para los espacios vacíos de una página (una sola llamada, se guarda)
const TemasSchema = z.object({ temas: z.array(z.string()) });
async function planearTemas(pg: Pagina, huecos: string[], existentes: string[]): Promise<string[]> {
  const archivo = `contenido/temas-nuevos-${pg.clave}.json`;
  if (existsSync(archivo)) {
    const guardados = JSON.parse(await readFile(archivo, "utf8")) as string[];
    if (guardados.length >= huecos.length) return guardados;
  }
  const r = await client.beta.messages.parse({
    model: "claude-opus-5-5",
    max_tokens: 6000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "medium", format: betaZodOutputFormat(TemasSchema) },
    system: `Eres el estratega de contenido de la página de Facebook "${pg.nombre}". ${pg.descripcion}`,
    messages: [
      {
        role: "user",
        content: `Necesito ${huecos.length} temas NUEVOS para Reels, uno por cada fecha y hora de esta lista (en el mismo orden):
${huecos.join("\n")}

Reglas: los ${huecos.length} temas deben ser TODOS distintos entre sí (ni el mismo animal, objeto o idea con otras palabras) y distintos de los que ya tiene la página. Variados. Los de las 07:30 son para la mañana (ligeros, útiles o que alegren el día). Aprovecha fechas especiales de Colombia en su día (Velitas 7/12, novenas 16-24/12, Nochebuena, Navidad, Inocentes 28/12, Año Nuevo). Cada tema en una frase corta y concreta.

Temas que ya tiene la página este mes:
${existentes.map((t) => `- ${t}`).join("\n")}`,
      },
    ],
  });
  const temas = r.parsed_output?.temas ?? [];
  if (temas.length < huecos.length) throw new Error(`solo devolvió ${temas.length} temas de ${huecos.length}`);
  await writeFile(archivo, JSON.stringify(temas, null, 2) + "\n");
  return temas;
}

// ---------- Principal ----------
await mkdir("contenido/antes-solo-reels", { recursive: true });
const paginas = cfg.paginas.filter((p) => !SOLO || p.clave === SOLO);
const parrillas: Record<string, Record<string, Pub>> = {};
for (const pg of paginas) {
  const archivo = `contenido/${pg.clave}.json`;
  const copia = `contenido/antes-solo-reels/${pg.clave}.json`;
  if (existsSync(archivo) && !existsSync(copia)) await copyFile(archivo, copia);
  let datos: Record<string, Pub> = existsSync(archivo) ? JSON.parse(await readFile(archivo, "utf8")) : {};
  if (pg.clave === "moda" && !existsSync(archivo)) {
    datos = await leerModa();
    await writeFile(copia, JSON.stringify(datos, null, 2) + "\n");
  }
  parrillas[pg.clave] = datos;
}

const guardar = async (clave: string) => {
  const d = parrillas[clave];
  const ordenado = Object.fromEntries(Object.keys(d).sort().map((k) => [k, d[k]]));
  await writeFile(`contenido/${clave}.json`, JSON.stringify(ordenado, null, 2) + "\n");
};

// Temas nuevos asignados a cada espacio vacío, planeados de una vez para que no se repitan
const temaAsignado: Record<string, string> = {};
for (const pg of paginas) {
  const d = parrillas[pg.clave];
  const huecos = dias().flatMap((f) => HORAS.map((h) => `${f} ${h}`)).filter((k) => !d[k]);
  if (!huecos.length) continue;
  const temas = await planearTemas(pg, huecos, Object.values(d).map((p) => p.tema));
  huecos.forEach((k, i) => (temaAsignado[`${pg.clave} ${k}`] = temas[i]));
  console.log(`· ${pg.nombre}: ${huecos.length} temas nuevos planeados`);
}

type Tarea = { pg: Pagina; fecha: string };
const tareas: Tarea[] = paginas.flatMap((pg) => dias().map((fecha) => ({ pg, fecha })));
let hechos = 0;
let errores = 0;

async function trabajar(t: Tarea) {
  const d = parrillas[t.pg.clave];
  const pendientes: { hora: string; base: Pub | null; tema?: string }[] = [];
  const listos: Pub[] = [];
  for (const hora of HORAS) {
    const p = d[`${t.fecha} ${hora}`];
    if (p && p.formato === "reel" && p.reel?.escenas?.length) listos.push(p);
    else pendientes.push({ hora, base: p ?? null, tema: temaAsignado[`${t.pg.clave} ${t.fecha} ${hora}`] });
  }
  if (!pendientes.length) return;
  const temasMes = Object.values(d).map((p) => p.tema);
  const reels = await escribirDia(t.pg, t.fecha, pendientes, listos, temasMes);
  for (const r of reels) {
    const base = pendientes.find((x) => x.hora === r.hora)?.base;
    d[`${t.fecha} ${r.hora}`] = {
      formato: "reel",
      serie: r.serie,
      tema: r.tema,
      idea: r.idea,
      hashtags: r.hashtags,
      descripcion: r.descripcion,
      reel: { titulo: r.titulo, duracion: "35 s", ...(r.materiales ? { materiales: r.materiales } : {}), escenas: r.escenas },
      convertido: base ? `antes ${base.formato}` : "nuevo",
    };
  }
  await guardar(t.pg.clave);
  hechos++;
  console.log(`✓ ${t.pg.nombre} ${t.fecha} (${pendientes.map((x) => x.hora).join(", ")}) — ${hechos}/${tareas.length}`);
}

const cola = [...tareas];
await Promise.all(
  Array.from({ length: 6 }, async () => {
    while (cola.length) {
      const t = cola.shift()!;
      try {
        await trabajar(t);
      } catch (e) {
        errores++;
        console.log(`✗ ${t.pg.nombre} ${t.fecha}: ${(e as Error).message.slice(0, 200)}`);
      }
    }
  }),
);
for (const pg of paginas) await guardar(pg.clave);
console.log(`\nListo. ${errores ? `${errores} día(s) con error: vuelve a correrlo para completarlos.` : "Sin errores."}`);
