// Publica en una página de Facebook: Reels, una imagen o un carrusel (varias imágenes).
// Con `cuando` la publicación queda PROGRAMADA a esa hora; sin él se publica de inmediato.
import { readFile, stat } from "node:fs/promises";
import path from "node:path";

const VERSION = process.env.FB_GRAPH_VERSION ?? "v24.0";
const GRAPH = `https://graph.facebook.com/${VERSION}`;

export type Pagina = { id: string; token: string };

async function graph(url: string, init: RequestInit): Promise<Record<string, unknown>> {
  const r = await fetch(url, init);
  const datos = (await r.json().catch(() => ({}))) as Record<string, unknown>;
  if (!r.ok || datos.error) {
    const e = datos.error as { message?: string; error_user_msg?: string } | undefined;
    throw new Error(`Facebook respondió ${r.status}: ${e?.error_user_msg ?? e?.message ?? JSON.stringify(datos).slice(0, 300)}`);
  }
  return datos;
}

const segundos = (d: Date) => String(Math.floor(d.getTime() / 1000));

// Cierre que se agrega al final de cada publicación nueva
const CIERRE = "no olvides seguirme";
const conCierre = (t: string) => `${t}\n\n${CIERRE}`;

export async function subirReel(p: Pagina, archivo: string, titulo: string, descripcion: string, cuando: Date | null): Promise<string> {
  const inicio = await graph(`${GRAPH}/${p.id}/video_reels`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ upload_phase: "start", access_token: p.token }),
  });
  const videoId = String(inicio.video_id);
  const { size } = await stat(archivo);
  await graph(String(inicio.upload_url), {
    method: "POST",
    headers: { Authorization: `OAuth ${p.token}`, offset: "0", file_size: String(size) },
    body: await readFile(archivo),
  });
  const params: Record<string, string> = {
    upload_phase: "finish",
    video_id: videoId,
    access_token: p.token,
    title: titulo.slice(0, 100),
    description: conCierre(descripcion),
    video_state: cuando ? "SCHEDULED" : "PUBLISHED",
  };
  if (cuando) params.scheduled_publish_time = segundos(cuando);
  await graph(`${GRAPH}/${p.id}/video_reels`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(params),
  });
  return videoId;
}

async function foto(p: Pagina, archivo: string, campos: Record<string, string>): Promise<string> {
  const form = new FormData();
  form.append("access_token", p.token);
  for (const [k, v] of Object.entries(campos)) form.append(k, v);
  form.append("source", new Blob([await readFile(archivo)], { type: "image/png" }), path.basename(archivo));
  const r = await graph(`${GRAPH}/${p.id}/photos`, { method: "POST", body: form });
  return String(r.post_id ?? r.id);
}

export async function subirImagen(p: Pagina, archivo: string, texto: string, cuando: Date | null): Promise<string> {
  const campos: Record<string, string> = { caption: conCierre(texto), published: cuando ? "false" : "true" };
  if (cuando) campos.scheduled_publish_time = segundos(cuando);
  return foto(p, archivo, campos);
}

export async function subirCarrusel(p: Pagina, archivos: string[], texto: string, cuando: Date | null): Promise<string> {
  if (archivos.length === 1) return subirImagen(p, archivos[0], texto, cuando);
  // Cada imagen se sube sin publicar y luego se juntan en una sola publicación
  const ids: string[] = [];
  for (const a of archivos) ids.push(await foto(p, a, { published: "false", temporary: cuando ? "true" : "false" }));
  const params: Record<string, string> = { access_token: p.token, message: conCierre(texto), published: cuando ? "false" : "true" };
  ids.forEach((id, i) => (params[`attached_media[${i}]`] = JSON.stringify({ media_fbid: id })));
  if (cuando) params.scheduled_publish_time = segundos(cuando);
  const r = await graph(`${GRAPH}/${p.id}/feed`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(params),
  });
  return String(r.id);
}
