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

export async function planearArte(pagina: string, descripcion: string, tema: string, diapos: { texto: string; imagen?: string; pieza?: string }[], paraVideo = false): Promise<Arte[]> {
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
Devuelve exactamente una entrada por diapositiva, en el mismo orden.${paraVideo ? "\n\nOJO: aquí se buscan CLIPS DE VIDEO (no fotos), y hay menos videos que fotos. Busca acciones reales y comunes que se vean en movimiento: manos haciendo algo, una persona probándose ropa, algo vertiéndose o encendiéndose (ej. \"hands pouring wax\", \"woman trying on dress\", \"lighting candle\", \"wrapping gift\"). Las alternativas deben ser más generales pero mostrar la misma escena." : ""}`,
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

type HitVideo = { id: number; tags: string; duration: number; videos: Record<"large" | "medium" | "small" | "tiny", { url: string; width: number; height: number }> };

/** Un clip de video real por escena (preferiblemente vertical y que dure lo suficiente). */
export async function buscarVideos(artes: Arte[], duraciones: number[], obligatorio?: string): Promise<({ url: string; duracion: number } | null)[]> {
  const clave = process.env.PIXABAY_KEY;
  const salida: ({ url: string; duracion: number } | null)[] = artes.map(() => null);
  if (!clave) return salida;
  const usados = new Set<number>();
  for (let i = 0; i < artes.length; i++) {
    const a = artes[i];
    const obj = obligatorio ?? a.objeto?.toLowerCase().replace(/s$/, "");
    const conPalabra = (q: string) => (obligatorio && !q.toLowerCase().includes(obligatorio) ? `${obligatorio} ${q}` : q);
    for (const q of [...[a.busqueda, ...(a.alternativas ?? [])].filter(Boolean).map(conPalabra), ...(obligatorio ? [obligatorio] : [])]) {
      try {
        const r = await fetch(`https://pixabay.com/api/videos/?key=${clave}&q=${encodeURIComponent(q)}&safesearch=true&per_page=20`);
        if (!r.ok) throw new Error(`Pixabay ${r.status}`);
        const { hits } = (await r.json()) as { hits: HitVideo[] };
        // Fuera los fondos abstractos: tienen que verse cosas reales
        const abstracto = (h: HitVideo) => /abstract|background|pattern|texture|particles|galaxy|bokeh|loop/i.test(h.tags);
        const validos = hits.filter((h) => !usados.has(h.id) && !abstracto(h) && (!obj || h.tags.toLowerCase().includes(obj)) && h.videos.medium?.url);
        // Primero los verticales y los que alcanzan a cubrir la escena
        const puntaje = (h: HitVideo) => (h.videos.medium.height > h.videos.medium.width ? 2 : 0) + (h.duration >= duraciones[i] ? 1 : 0);
        const mejor = validos.sort((x, y) => puntaje(y) - puntaje(x))[0];
        if (mejor) {
          usados.add(mejor.id);
          salida[i] = { url: mejor.videos.medium.url, duracion: mejor.duration };
          break;
        }
      } catch (e) {
        console.warn(`   (video no disponible para "${q}": ${(e as Error).message})`);
        break;
      }
    }
  }
  return salida;
}
