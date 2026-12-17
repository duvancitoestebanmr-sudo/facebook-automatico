// Página de Facebook Reflexiones: tres videos con el mismo estilo de TikTok PazParaTuDia (oración de la
// mañana, mensaje de paz y oración de la noche) pero con textos propios. Programa hoy y los 2 días siguientes.
// Los textos salen de contenido/reflexiones-paz.json; si falta una fecha, la escribe Gemini.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import { z } from "zod";
import { pedirJSON } from "./ia";
import { subirReel } from "./facebook";

export const HORAS = ["07:30", "13:00", "20:00"];
export const NOMBRES = ["Oracion de la manana", "Mensaje de paz", "Oracion de la noche"];
export const TITULOS = ["Oración de la mañana", "Un mensaje de paz", "Oración de la noche"];
export const TEXTOS = [
  'Buenos días 🙏 Escribe "Amén" y compártela. #oracion #buenosdias #fe',
  "Este mensaje es para ti 🕊️ #paz #Dios #fe",
  'Antes de dormir, escribe "Amén" 🌙 #oraciondelanoche #fe #Dios',
];
const CONTENIDO = "contenido/reflexiones-paz.json";
const HISTORIAL = "produccion/historial-paz.json";
type Dia = [string[], string[], number[], number[], number[], string[]];
type Registro = { fecha: string; hora: string; facebookId: string };

const leer = async <T,>(f: string, d: T): Promise<T> => (existsSync(f) ? (JSON.parse(await readFile(f, "utf8")) as T) : d);
const cuando = (fecha: string, hora: string) => new Date(`${fecha}T${hora}:00-05:00`);

async function asegurarTextos(fecha: string) {
  const todos = await leer<Record<string, Dia>>(CONTENIDO, {});
  if (todos[fecha]) return;
  // Se evitan los comienzos propios y los de TikTok, para que las dos cuentas no digan lo mismo
  const tiktok = await leer<Record<string, Dia>>("contenido/pazparatudia.json", {});
  const anteriores = [...Object.values(todos).slice(-20), ...Object.values(tiktok).slice(-10)].map((d) => `${d[0][0]} / ${d[1][0]}`).join("\n- ");
  const Frases = z.array(z.string()).length(5);
  const r = await pedirJSON(
    z.object({ manana: Frases, paz: Frases, noche: Frases }),
    "Escribes mensajes cristianos cálidos y esperanzadores en español de Colombia para videos cortos. Frases sencillas, para leer en voz alta.",
    `Para el ${fecha} (ten en cuenta el calendario: novena del 16 al 24 de diciembre, Navidad, Año Nuevo) escribe:
- "manana": una oración de la mañana de 5 frases. La última es exactamente "En ti confío. Amén. Escribe amén y comparte esta oración con quien la necesite."
- "paz": 5 frases. La primera es un gancho muy fuerte: máximo 10 palabras, le habla directo a alguien que está pasando por algo concreto ("Si hoy no puedes más, escucha esto." o "Lo que perdiste no era para ti."), sin frases genéricas como "Dios te dice" o "recuerda que"; la última es exactamente "Si esto llegó a tu corazón, escribe amén y envíaselo a alguien que ames."
- "noche": una oración de 5 frases. La última es exactamente "En tus manos descanso. Amén. Escribe amén antes de cerrar los ojos."
No repitas estos comienzos:\n- ${anteriores}`,
  );
  // Solo imágenes ya aprobadas (las que ya aparecen en los archivos)
  const banco = [...new Set([...Object.values(todos), ...Object.values(tiktok)].flatMap((d) => [...d[2], ...d[3], ...d[4]]))];
  const cinco = () => [...banco].sort(() => Math.random() - 0.5).slice(0, 5);
  todos[fecha] = [r.paz, r.noche, cinco(), cinco(), cinco(), r.manana];
  await writeFile(CONTENIDO, JSON.stringify(todos, null, 1));
}

async function main() {
  // --probar: genera y renderiza los 3 videos de dentro de 4 días, sin subirlos
  if (process.argv.includes("--probar")) {
    const fecha = new Date(Date.now() - 5 * 3600_000 + 4 * 86400_000).toISOString().slice(0, 10);
    await asegurarTextos(fecha);
    execFileSync("node", ["--import", "tsx", "scripts/pazparatudia.mts", fecha, "--reflexiones"], { stdio: "inherit" });
    return;
  }
  const config = JSON.parse(await readFile("config.json", "utf8"));
  const pagina = config.paginas.find((p: { clave: string }) => p.clave === "reflexiones");
  const token = process.env[pagina.secretoToken];
  if (!token) throw new Error(`Falta ${pagina.secretoToken}.`);
  const historial = await leer<Registro[]>(HISTORIAL, []);
  const hechos = new Set(historial.map((h) => `${h.fecha} ${h.hora}`));
  const hoy = Date.now() - 5 * 3600_000;
  let fallos = 0;

  for (let d = 0; d < 3; d++) {
    const fecha = new Date(hoy + d * 86400_000).toISOString().slice(0, 10);
    const libres = HORAS.map((hora, i) => ({ hora, i })).filter((x) => !hechos.has(`${fecha} ${x.hora}`) && cuando(fecha, x.hora).getTime() > Date.now() + 40 * 60_000);
    console.log(`${fecha}: ${libres.length} video(s) por crear`);
    if (!libres.length) continue;
    try {
      await asegurarTextos(fecha);
      execFileSync("node", ["--import", "tsx", "scripts/pazparatudia.mts", fecha, "--reflexiones"], { stdio: "inherit" });
      for (const { hora, i } of libres) {
        const mp4 = `../PAZ REFLEXIONES/${fecha}-${i + 1} ${NOMBRES[i]}.mp4`;
        const facebookId = await subirReel({ id: pagina.id, token }, mp4, TITULOS[i], TEXTOS[i], cuando(fecha, hora));
        historial.push({ fecha, hora, facebookId });
        await writeFile(HISTORIAL, JSON.stringify(historial, null, 1));
        console.log(`   programado ${fecha} ${hora} (${facebookId})`);
      }
    } catch (e) {
      fallos++;
      console.log(`::error::${fecha}: ${(e as Error).message.slice(0, 400)}`);
    }
  }
  if (fallos) process.exit(2);
}

main();
