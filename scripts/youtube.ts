// Sube un Reel como YouTube Short, programado a la misma hora que en Facebook.
// Necesita 3 secretos: YT_CLIENT_ID, YT_CLIENT_SECRET y YT_REFRESH_TOKEN
// (el último se saca una sola vez con: node --import tsx herramientas/youtube-permiso.mts <archivo-cliente.json>).
//
// Ojo: mientras Google no audite el proyecto de la API, YouTube deja los videos subidos por API en PRIVADO.
import { readFile, stat } from "node:fs/promises";

export const youtubeListo = () => !!(process.env.YT_CLIENT_ID && process.env.YT_CLIENT_SECRET && process.env.YT_REFRESH_TOKEN);

async function tokenDeAcceso(): Promise<string> {
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.YT_CLIENT_ID!,
      client_secret: process.env.YT_CLIENT_SECRET!,
      refresh_token: process.env.YT_REFRESH_TOKEN!,
      grant_type: "refresh_token",
    }),
  });
  const d = (await r.json().catch(() => ({}))) as { access_token?: string; error?: string; error_description?: string };
  if (!r.ok || !d.access_token) throw new Error(`Google no dio permiso (${d.error ?? r.status}: ${d.error_description ?? ""}). Puede que haya que sacar el permiso de nuevo.`);
  return d.access_token;
}

// Títulos de YouTube: máximo 100 caracteres y sin < >
const limpiar = (s: string, max: number) => s.replace(/[<>]/g, "").slice(0, max).trim();

export async function subirShort(archivo: string, titulo: string, descripcion: string, etiquetas: string[], publicarEn: Date | null): Promise<string> {
  const token = await tokenDeAcceso();
  const titulo2 = /#shorts/i.test(titulo) ? titulo : `${titulo} #Shorts`;
  const metadatos = {
    snippet: {
      title: limpiar(titulo2, 100),
      description: limpiar(descripcion, 4900),
      tags: etiquetas.map((t) => t.replace(/^#/, "")).filter(Boolean).slice(0, 15),
      categoryId: "22",
      defaultLanguage: "es",
      defaultAudioLanguage: "es",
    },
    // Programado: queda privado y YouTube lo hace público a la hora indicada
    status: publicarEn
      ? { privacyStatus: "private", publishAt: publicarEn.toISOString(), selfDeclaredMadeForKids: false }
      : { privacyStatus: "public", selfDeclaredMadeForKids: false },
  };
  const { size } = await stat(archivo);
  const inicio = await fetch("https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json; charset=UTF-8",
      "X-Upload-Content-Type": "video/mp4",
      "X-Upload-Content-Length": String(size),
    },
    body: JSON.stringify(metadatos),
  });
  const destino = inicio.headers.get("location");
  if (!inicio.ok || !destino) throw new Error(`YouTube no aceptó el video (${inicio.status}): ${(await inicio.text()).slice(0, 400)}`);
  const subida = await fetch(destino, {
    method: "PUT",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "video/mp4", "Content-Length": String(size) },
    body: await readFile(archivo),
  });
  const d = (await subida.json().catch(() => ({}))) as { id?: string; error?: { message?: string } };
  if (!subida.ok || !d.id) throw new Error(`Falló la subida a YouTube (${subida.status}): ${d.error?.message ?? ""}`);
  return d.id;
}
