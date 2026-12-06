// Fotos del tema: Claude decide qué buscar en cada diapositiva y se toman de Pixabay
// (fotos gratis, se pueden usar en redes sin dar crédito). Sin clave PIXABAY_KEY, se usan solo íconos.
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";

export type Arte = { objeto?: string; busqueda: string; alternativas?: string[]; iconos: string[]; etiqueta: string | null; foto: string | null };

const ArteSchema = z.object({
  diapositivas: z.array(
    z.object({
      objeto: z.string(),
      busqueda: z.string(),
      alternativas: z.array(z.string()),
      iconos: z.array(z.string()),
      etiqueta: z.string().nullable(),
    }),
  ),
});

export async function planearArte(pagina: string, descripcion: string, tema: string, diapos: { texto: string; imagen?: string; pieza?: string }[]): Promise<Arte[]> {
  const client = new Anthropic();
  const r = await client.beta.messages.parse({
    model: "claude-opus-5-5",
    max_tokens: 4000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "low", format: betaZodOutputFormat(ArteSchema) },
    system: `Eres el diseñador gráfico de la página de Facebook "${pagina}". ${descripcion}
Para cada diapositiva de una publicación decides:
- objeto: UNA palabra en inglés, en singular, del objeto principal que tiene que verse en la foto (ej. "jar", "candle", "coat", "lantern"). La foto se descarta si no lo tiene.
- busqueda: 2 a 4 palabras EN INGLÉS para buscar una foto en un banco de fotos gratis (Pixabay) que muestre exactamente lo que dice esa diapositiva (objetos concretos y visibles, nada abstracto). Ej.: "candle jar coarse salt", "woman beige coat outfit", "paper lantern candle". Nada de marcas ni personas famosas.
- alternativas: 2 búsquedas más generales por si la primera no da resultado, que SIEMPRE incluyan el objeto principal de la diapositiva (ej. para "jute twine jar candle": "candle jar rope", "candle jar").
- iconos: 1 a 3 emojis relacionados con esa diapositiva (se usan si no aparece foto).
- etiqueta: texto corto en MAYÚSCULAS que la identifica ("IDEA 1", "PASO 2", "TIP 3", "MATERIALES"), o null en la portada y en el cierre.
Devuelve exactamente una entrada por diapositiva, en el mismo orden.`,
    messages: [
      {
        role: "user",
        content: `Tema: ${tema}\n\n` + diapos.map((d, i) => `${i + 1}. [${d.pieza ?? ""}] ${d.texto}${d.imagen ? `\n   (imagen sugerida: ${d.imagen})` : ""}`).join("\n"),
      },
    ],
  });
  const lista = r.parsed_output?.diapositivas ?? [];
  return diapos.map((d, i) => ({
    objeto: lista[i]?.objeto,
    busqueda: lista[i]?.busqueda ?? tema,
    alternativas: lista[i]?.alternativas ?? [],
    iconos: lista[i]?.iconos ?? [],
    etiqueta: lista[i]?.etiqueta ?? null,
    foto: null,
  }));
}

type Hit = { id: number; tags: string; largeImageURL: string; imageWidth: number; imageHeight: number };

/** Busca una foto para cada diapositiva sin repetir. Devuelve la URL (vale 24 h: se usa al instante). */
export async function buscarFotos(artes: Arte[], vertical = false): Promise<void> {
  const clave = process.env.PIXABAY_KEY;
  if (!clave) return;
  const usadas = new Set<number>();
  for (const a of artes) {
    const intentos = [a.busqueda, ...(a.alternativas ?? [])].filter(Boolean);
    for (const q of intentos) {
      try {
        const url = `https://pixabay.com/api/?key=${clave}&q=${encodeURIComponent(q)}&image_type=photo&safesearch=true&per_page=12&order=popular${vertical ? "&orientation=vertical" : ""}`;
        const r = await fetch(url);
        if (!r.ok) throw new Error(`Pixabay ${r.status}`);
        const { hits } = (await r.json()) as { hits: Hit[] };
        const obj = a.objeto?.toLowerCase().replace(/s$/, "");
        const buena = hits.find((h) => !usadas.has(h.id) && h.imageWidth >= 1000 && (!obj || h.tags.toLowerCase().includes(obj)));
        if (buena) {
          usadas.add(buena.id);
          a.foto = buena.largeImageURL;
          break;
        }
      } catch (e) {
        console.warn(`   (foto no disponible para "${q}": ${(e as Error).message})`);
        break;
      }
    }
  }
}
