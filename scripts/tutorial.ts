// Guion de un Reel tutorial paso a paso (Crea tus manualidades), escrito por la IA y validado con zod.
import { pedirJSON } from "./ia";
import { z } from "zod";
import { TIPOS_TUTORIAL } from "../src/fb/ReelTutorial";
import type { Guion } from "../src/auto/tipos";

const TutorialSchema = z.object({
  tema: z.string(),
  titulo: z.string(),
  descripcion: z.string(),
  hashtags: z.array(z.string()),
  objetoFoto: z.string(),
  busquedaFoto: z.string(),
  alternativasFoto: z.array(z.string()),
  escenas: z.array(
    z.object({
      tipo: z.enum(TIPOS_TUTORIAL),
      voz: z.string(),
      texto: z.string(),
      emojis: z.array(z.string()),
      items: z.array(z.object({ nombre: z.string(), emoji: z.string() })),
      cuidado: z.boolean(),
    }),
  ),
});
export type Tutorial = z.infer<typeof TutorialSchema>;

export const FORMATO_TUTORIAL = `El Reel es un TUTORIAL PASO A PASO: en pantalla se ve una hoja de cuaderno con la lista de materiales y luego cada paso con su número grande. Escenas, en este orden:
1. "gancho" (1 escena): muestra el RESULTADO antes del cómo, en máximo 15 palabras ("Este farol lo hice con una sola hoja"). texto: el nombre de la manualidad en MAYÚSCULAS, máximo 26 caracteres.
2. "materiales" (1 escena): la voz nombra los materiales en el mismo orden que items. items: de 3 a 6 materiales sencillos y baratos, cada uno con nombre corto (máximo 18 caracteres, empezando con mayúscula, ej. "Hoja de color") y un emoji. texto: "MATERIALES".
3. "paso" (de 3 a 5 escenas): UNA acción concreta por paso, en el orden real en que se hace, que alguien pueda seguir sin ver nada más. voz: 8 a 20 palabras. texto: la acción resumida en máximo 34 caracteres, sin número (el diseño ya lo pone), ej. "Dobla la hoja a lo largo". cuidado: true SOLO si el paso usa silicona caliente, cuchilla/bisturí, plancha, horno o fuego; en ese caso la voz dice que lo haga un adulto.
4. "resultado" (1 escena): cómo queda y una idea para usarlo o regalarlo. texto: "¡LISTO!" o algo de máximo 12 caracteres.
5. "cierre" (1 escena): una pregunta fácil de responder que invite a comentar, relacionada con el gancho. texto: la misma pregunta, máximo 45 caracteres.

emojis: de 1 a 3 emojis que muestren lo que se hace en esa escena (el 1º es el más grande; en los pasos, la herramienta o el material de ese paso). items: vacío salvo en "materiales". cuidado: false salvo en los pasos peligrosos.
En total, la narración tiene entre 75 y 130 palabras (25 a 45 segundos). Escribe para el oído: frases cortas, de "tú", cálidas y animadas.

Foto del resultado (se busca en Pixabay; si no hay, se usan los emojis):
- objetoFoto: UNA palabra en inglés y en singular del objeto terminado (ej. "lantern", "wreath", "ornament").
- busquedaFoto: 2 a 4 palabras en inglés para encontrar una foto del objeto terminado hecho a mano (ej. "paper lantern handmade").
- alternativasFoto: 2 búsquedas más generales que siempre incluyan objetoFoto.

Metadatos:
- titulo: máximo 70 caracteres, con el resultado y un emoji, sin hashtags.
- descripcion: 2 o 3 frases que acompañan el Reel, con la pregunta del cierre.
- hashtags: 3 a 5 específicos (#manualidades #reciclaje #navidad...), nunca #viral, #parati ni #fyp.`;

function validar(t: Tutorial) {
  const tipos = t.escenas.map((e) => e.tipo);
  const n = tipos.length;
  if (tipos[0] !== "gancho") throw new Error("La primera escena no es el gancho.");
  if (tipos[1] !== "materiales") throw new Error("La segunda escena no es la de materiales.");
  if (tipos[n - 1] !== "cierre") throw new Error("La última escena no es el cierre.");
  const pasos = tipos.filter((x) => x === "paso").length;
  if (pasos < 2 || pasos > 6) throw new Error(`Hay ${pasos} pasos (se esperan 3 a 5).`);
  const mat = t.escenas[1].items.length;
  if (mat < 2 || mat > 7) throw new Error(`Hay ${mat} materiales (se esperan 3 a 6).`);
  const palabras = t.escenas.map((e) => e.voz).join(" ").split(/\s+/).filter(Boolean).length;
  if (palabras < 55 || palabras > 150) throw new Error(`La narración tiene ${palabras} palabras (se esperan 75 a 130).`);
}

export async function pedirTutorial(sistema: string, pedido: string): Promise<Tutorial> {
  let ultimo = "";
  for (let intento = 1; intento <= 3; intento++) {
    const extra = ultimo ? `\n\nOJO: el intento anterior no sirvió porque: ${ultimo}. Corrígelo.` : "";
    const t = await pedirJSON(TutorialSchema, sistema, pedido + extra, { esfuerzo: "medium", maxTokens: 12000 });
    try {
      validar(t);
      // Textos en pantalla recortados por si la IA se pasa
      t.escenas = t.escenas.map((e) => ({ ...e, texto: e.texto.trim().slice(0, 60), emojis: e.emojis.slice(0, 3), items: e.items.slice(0, 7) }));
      return t;
    } catch (e) {
      ultimo = (e as Error).message;
      console.log(`   (tutorial descartado: ${ultimo})`);
    }
  }
  throw new Error(`No salió un tutorial válido: ${ultimo}`);
}

/** Lo mínimo que necesita generarVoz (solo lee la voz de cada escena). */
export function comoGuion(t: Tutorial): Guion {
  return {
    tema: t.tema,
    titulo: t.titulo,
    descripcion: t.descripcion,
    hashtags: t.hashtags,
    escenas: t.escenas.map((e) => ({ tipo: "escena", voz: e.voz, rotulo: e.texto, entorno: "casa", personaje: "ninguno", accion: "quieto", items: [], comparacion: null, cifra: null, emoji: null })),
  };
}
