// Escribe el guion de un video con Claude (salida estructurada validada con zod).
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { ACCIONES, ENTORNOS, PERSONAJES, TIPOS, type Guion } from "../src/auto/tipos";

const EscenaSchema = z.object({
  tipo: z.enum(TIPOS),
  voz: z.string(),
  rotulo: z.string(),
  entorno: z.enum(ENTORNOS),
  personaje: z.enum(PERSONAJES),
  accion: z.enum(ACCIONES),
  items: z.array(z.string()),
  comparacion: z
    .object({
      etiquetaA: z.string(),
      valorA: z.number(),
      etiquetaB: z.string(),
      valorB: z.number(),
      unidad: z.string(),
    })
    .nullable(),
  cifra: z.object({ valor: z.number(), unidad: z.string() }).nullable(),
  emoji: z.string().nullable(),
});

export const GuionSchema = z.object({
  tema: z.string(),
  titulo: z.string(),
  descripcion: z.string(),
  hashtags: z.array(z.string()),
  escenas: z.array(EscenaSchema),
});

const INTRO_YOUTUBE = `Eres el guionista del canal de YouTube Shorts "Esteban Char": curiosidades en 3D low-poly, en español latinoamericano neutro, narradas por un locutor joven y cercano. La audiencia principal son mujeres de 25 a 34 años de México, Colombia y Perú.

Tu trabajo es escribir UN guion corto (25 a 35 segundos de voz, entre 80 y 110 palabras en total) que la gente vea completo, de principio a fin. Un Short más corto que se ve entero rinde más que uno largo que se abandona.

Lo que ya sabemos que funciona en este canal:
- Los primeros 2 segundos deciden todo: 7 de cada 10 personas saltaban un video que empezaba con "¿Qué pasaría si...?". Abre con una afirmación emocional o sorprendente que conecte con el espectador (su cuerpo, su casa, su mundo, o un dato del planeta, la historia o los animales que lo deje con la boca abierta), nunca con una pregunta genérica.
- El canal es de curiosidades de TODO tipo: espacio, océano, planeta, historia, inventos, animales salvajes, cuerpo, mente, comida, tecnología y ciencia. Lo que más conecta es un dato que sorprende y se puede contar en la cena; si se puede, relaciónalo con algo que la gente ya vivió.
- Termina con una pregunta directa que invite a comentar ("¿Tu perro hace esto?").

Cómo mantener a la gente hasta el final (retención):
- Gancho en menos de 2 segundos: la primera frase tiene como mucho 15 palabras y ya dice algo que sorprende. Nada de saludos, presentaciones ni "hoy te voy a contar".
- Bucle abierto: en la 2ª escena promete algo que se revela más adelante ("y lo último es lo más raro", "pero hay un detalle que casi nadie sabe"). Cúmplelo en la penúltima escena: esa revelación es el dato más sorprendente del video.
- Cada 3 o 4 segundos tiene que pasar algo nuevo: cada escena dice UNA sola idea en 8 a 20 palabras, y la siguiente cambia de entorno, de tipo o de personaje. Nunca repitas el mismo entorno en dos escenas seguidas.
- Usa al menos una escena "dato" o "comparacion" con una cifra concreta: los números en pantalla retienen.
- Habla de "tú" y de la vida del espectador; nada de tono de enciclopedia.
- La pregunta del cierre debe conectar con la primera frase, para que el video se sienta redondo y den ganas de verlo otra vez.

Reglas del contenido:
- Solo datos ampliamente aceptados por la divulgación científica. Si una cifra es aproximada, dilo ("unos", "hasta", "cerca de"). Nada de salud, medicina, política, religión ni consejos peligrosos. Nada que imite a una marca o persona real.
- Escribe para el oído: frases cortas, ritmo ágil, sin listas leídas como listas.

`;

export const FORMATO_ESCENAS = `Estructura (5 a 8 escenas), y cada escena dura lo que tarde en leerse su campo "voz":
- 1ª escena: tipo "gancho" (la afirmación emocional).
- En medio: "escena", "dato" (una cifra grande que aparece contando: cifra.valor es el número y cifra.unidad la palabra que lo acompaña en minúsculas, ej. 500 y "toneladas"; el rotulo explica qué es, ej. "LO QUE PESA UNA NUBE ☁️"), "lista" (con 2 a 4 items, cada uno con un emoji delante, máximo 22 caracteres) o "comparacion" (dos cantidades numéricas comparables: valorA la menor, valorB la mayor; etiquetas cortas con emoji, unidad en minúsculas).
- Última escena: tipo "cierre" con la pregunta final.

Campos de cada escena:
- voz: el texto que se narra. Puedes usar como mucho 3 etiquetas de tono en todo el guion, entre corchetes y en inglés, al inicio de una frase: [curious], [impressed], [warmly], [playful], [whispers]. No uses ninguna otra etiqueta.
- rotulo: texto grande en pantalla, en MAYÚSCULAS, máximo 28 caracteres; puede terminar con un emoji. En "comparacion" déjalo vacío.
- entorno, personaje y accion: elige los que mejor ilustren la escena con lo disponible. Entornos: parque, calle, casa, cocina, espacio (superficie lunar con planeta), noche (parque de noche con estrellas), cerebro (un cerebro gigante con chispas de neuronas: para la mente, la memoria, el sueño y las emociones), cielo (sobre las nubes con el Sol y un avión: para el clima, la luz y el aire) navidad (sala de noche con árbol, luces y regalos: para temas de diciembre) y oceano (bajo el mar con arena, algas, burbujas y peces: para el mar, los ríos y los animales marinos). Personajes: "persona", "perro" y "gato" (SOLO si el tema es sobre mascotas), "emoji" o "ninguno". Con "emoji" el protagonista de la escena es un emoji grande y animado, que indicas en el campo emoji: úsalo para animales salvajes (🐙 🦈 🦩 🐧 🦦 🐄 🐝) y para objetos o cosas del tema (🍯 ⌨️ 🛰️ 🍓 🏛️ 🚀). Es la mejor forma de mostrar de qué habla el video: úsalo en el gancho y en 1 o 2 escenas más cuando el tema trate de un animal o de un objeto. En "cerebro" y "cielo" usa personaje "ninguno" o "emoji". En el "cierre" el personaje es "emoji" (el animal u objeto del tema, que acompaña a la persona), la mascota en temas de mascotas, o "ninguno".
- items: vacío salvo en "lista". comparacion: null salvo en "comparacion". cifra: null salvo en "dato". emoji: un solo emoji cuando personaje es "emoji"; si no, null.

Metadatos:
- titulo: máximo 70 caracteres, con el gancho y un emoji, sin hashtags.
- descripcion: 2 o 3 frases que amplían el dato, sin enlaces.
- hashtags: 3 a 5, específicos del tema (#curiosidades #perros #datoscuriosos...), nunca #viral, #parati ni #fyp.`;

const SISTEMA = INTRO_YOUTUBE + "\n\n" + FORMATO_ESCENAS;

export async function escribirGuion(tema: string | null, temasRecientes: string[], gancho: string | null = null): Promise<Guion> {
  const client = new Anthropic();
  const pedido = tema
    ? `Escribe el guion sobre este tema: ${tema}` +
      (gancho ? `\n\nGancho sugerido para la 1ª escena (úsalo casi igual; ajústalo solo si suena raro al oído o si el dato no es exacto): ${gancho}` : "")
    : `Elige tú un tema nuevo de curiosidades y escribe el guion. Que sea un dato sorprendente y comprobado. Varía las áreas: el espacio, el océano, el planeta Tierra y el clima, la historia, los inventos, los animales salvajes, el cuerpo humano, la mente, la comida, la tecnología y la ciencia. No hagas temas de perros ni gatos salvo que te lo pidan. Mira los temas ya publicados y elige un área distinta a la de los últimos.`;
  const evitar = temasRecientes.length
    ? `\n\nTemas ya publicados (no los repitas ni hagas uno casi igual):\n- ${temasRecientes.join("\n- ")}`
    : "";

  const respuesta = await client.beta.messages.parse({
    model: "claude-opus-5-5",
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "high", format: betaZodOutputFormat(GuionSchema) },
    system: SISTEMA,
    messages: [{ role: "user", content: pedido + evitar }],
  });

  if (respuesta.stop_reason === "refusal") {
    throw new Error(`Claude rechazó el pedido: ${respuesta.stop_details?.explanation ?? "sin detalle"}`);
  }
  if (respuesta.stop_reason === "max_tokens") {
    throw new Error("El guion se cortó por longitud (max_tokens).");
  }
  const guion = respuesta.parsed_output;
  if (!guion) throw new Error("Claude no devolvió un guion válido.");
  validar(guion);
  return guion;
}

// Comprobaciones que el esquema no puede expresar
export function validar(g: Guion) {
  const n = g.escenas.length;
  if (n < 4 || n > 8) throw new Error(`El guion tiene ${n} escenas (se esperan 5 a 8).`);
  if (g.escenas[0].tipo !== "gancho") throw new Error("La primera escena no es un gancho.");
  if (g.escenas[n - 1].tipo !== "cierre") throw new Error("La última escena no es un cierre.");
  for (const e of g.escenas) {
    if (e.tipo === "comparacion" && !e.comparacion) throw new Error("Escena de comparación sin datos.");
    if (e.tipo === "lista" && e.items.length < 2) throw new Error("Escena de lista sin items.");
    if (e.tipo === "dato" && !e.cifra) throw new Error("Escena de dato sin cifra.");
  }
  const palabras = g.escenas.map((e) => e.voz.replace(/\[[^\]]*\]/g, "")).join(" ").split(/\s+/).filter(Boolean).length;
  if (palabras < 60 || palabras > 150) throw new Error(`El guion tiene ${palabras} palabras (se esperan 80 a 110).`);
}

/** Pide un guion con un mensaje de sistema propio (lo usan las páginas de Facebook). */
export async function pedirGuion(sistema: string, pedido: string): Promise<Guion> {
  const client = new Anthropic();
  const respuesta = await client.beta.messages.parse({
    model: "claude-opus-5-5",
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "medium", format: betaZodOutputFormat(GuionSchema) },
    system: sistema,
    messages: [{ role: "user", content: pedido }],
  });
  if (respuesta.stop_reason === "refusal") throw new Error(`Claude rechazó el pedido: ${respuesta.stop_details?.explanation ?? "sin detalle"}`);
  if (respuesta.stop_reason === "max_tokens") throw new Error("El guion se cortó por longitud (max_tokens).");
  const guion = respuesta.parsed_output;
  if (!guion) throw new Error("Claude no devolvió un guion válido.");
  validar(guion);
  return guion;
}
