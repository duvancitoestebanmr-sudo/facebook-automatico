// Pide a una IA una respuesta en JSON que cumpla un esquema de zod.
// Primero usa Gemini (gratis, con GEMINI_API_KEY) probando varios modelos si uno está saturado o sin cupo.
// Si Gemini no responde y hay ANTHROPIC_API_KEY con saldo, usa Claude como respaldo.
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";

const MODELOS_GEMINI = (process.env.GEMINI_MODELOS ?? "gemini-3.5-flash,gemini-flash-latest,gemini-3.8-flash,gemini-3.5-flash-lite").split(",");
const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));
// Si todos los modelos están saturados, se espera y se repite la ronda (minutos antes de cada una).
const PAUSAS_MIN = [1, 3, 6];

type Opciones = { esfuerzo?: "low" | "medium" | "high"; maxTokens?: number };

async function conGemini<T extends z.ZodType>(esquema: T, sistema: string, pedido: string, op: Opciones): Promise<z.infer<T>> {
  const clave = process.env.GEMINI_API_KEY!;
  const jsonSchema = z.toJSONSchema(esquema, { target: "draft-2020-12" }) as Record<string, unknown>;
  delete jsonSchema.$schema;
  const errores: string[] = [];
  const descartados = new Set<string>(); // modelos que no existen o rechazan el pedido: no se repiten
  for (let ronda = 0; ronda <= PAUSAS_MIN.length; ronda++) {
    let pasajero = false; // hubo saturación o fallo de red: vale la pena volver a intentar
    if (ronda > 0) {
      console.log(`   Gemini saturado: nuevo intento en ${PAUSAS_MIN[ronda - 1]} min`);
      await espera(PAUSAS_MIN[ronda - 1] * 60_000);
      errores.length = 0;
    }
    for (const modelo of MODELOS_GEMINI.filter((m) => !descartados.has(m))) {
      for (let intento = 1; intento <= 2; intento++) {
        try {
          const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "x-goog-api-key": clave },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: sistema }] },
              contents: [{ role: "user", parts: [{ text: pedido }] }],
              generationConfig: {
                responseMimeType: "application/json",
                responseJsonSchema: jsonSchema,
                maxOutputTokens: Math.max(op.maxTokens ?? 8000, 8000),
                temperature: 1,
              },
            }),
          });
          const datos = (await r.json().catch(() => ({}))) as {
            error?: { message?: string };
            candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] }; finishReason?: string }[];
          };
          if (!r.ok) {
            const msg = `${modelo} ${r.status}: ${(datos.error?.message ?? "").slice(0, 150)}`;
            // 429 = sin cupo / saturado, 5xx = caído: se intenta otra vez o con otro modelo
            if (r.status === 429 || r.status >= 500) {
              errores.push(msg);
              pasajero = true;
              if (intento === 1 && r.status >= 500) { await espera(5000); continue; }
              break;
            }
            errores.push(msg);
            descartados.add(modelo);
            break;
          }
          const c = datos.candidates?.[0];
          const texto = (c?.content?.parts ?? []).filter((p) => !p.thought).map((p) => p.text ?? "").join("").trim();
          if (!texto) { errores.push(`${modelo}: respuesta vacía (${c?.finishReason ?? "?"})`); break; }
          const limpio = texto.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
          const ok = esquema.safeParse(JSON.parse(limpio));
          if (ok.success) return ok.data;
          errores.push(`${modelo}: JSON no cumple el formato (${ok.error.issues[0]?.path.join(".")}: ${ok.error.issues[0]?.message})`);
          if (intento === 1) continue; // un reintento con el mismo modelo
          break;
        } catch (e) {
          errores.push(`${modelo}: ${(e as Error).message.slice(0, 150)}`);
          if (!(e instanceof SyntaxError)) pasajero = true;
          break;
        }
      }
    }
    if (!pasajero) break;
  }
  throw new Error(`Gemini no respondió: ${errores.join(" | ")}`);
}

async function conClaude<T extends z.ZodType>(esquema: T, sistema: string, pedido: string, op: Opciones): Promise<z.infer<T>> {
  const client = new Anthropic();
  const r = await client.beta.messages.parse({
    model: "claude-opus-5-5",
    max_tokens: op.maxTokens ?? 8000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: op.esfuerzo ?? "medium", format: betaZodOutputFormat(esquema as never) },
    system: sistema,
    messages: [{ role: "user", content: pedido }],
  });
  if (r.stop_reason === "refusal") throw new Error("Claude rechazó el pedido.");
  if (r.stop_reason === "max_tokens") throw new Error("La respuesta de Claude se cortó por longitud.");
  if (!r.parsed_output) throw new Error("Claude no devolvió una respuesta válida.");
  return r.parsed_output as z.infer<T>;
}

/** Devuelve un objeto que cumple `esquema`. Usa Gemini y, si falla, Claude. */
export async function pedirJSON<T extends z.ZodType>(esquema: T, sistema: string, pedido: string, op: Opciones = {}): Promise<z.infer<T>> {
  const fallos: string[] = [];
  if (process.env.GEMINI_API_KEY) {
    try {
      return await conGemini(esquema, sistema, pedido, op);
    } catch (e) {
      fallos.push((e as Error).message);
    }
  }
  if (process.env.ANTHROPIC_API_KEY) {
    try {
      return await conClaude(esquema, sistema, pedido, op);
    } catch (e) {
      fallos.push(`Claude: ${(e as Error).message.slice(0, 200)}`);
    }
  }
  if (!fallos.length) throw new Error("Falta GEMINI_API_KEY (o ANTHROPIC_API_KEY).");
  throw new Error(fallos.join(" || "));
}
