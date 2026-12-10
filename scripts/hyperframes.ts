// Arma un Reel vertical como proyecto HyperFrames (HTML + GSAP) y lo renderiza a MP4.
// Recibe lo mismo que el video de Remotion (guion, palabras, cortes, duración) más los colores de la página.
//
//   const dir = await crearProyectoHF({ guion, palabras, cortes, duracion }, "ruta/voz.mp3", pagina, carpeta, n);
//   await renderHF(dir, "ruta/reel.mp4");
import { execFile } from "node:child_process";
import { copyFile, mkdir, rename, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
import type { EscenaGuion, Guion, Palabra } from "../src/auto/tipos";

export const VERSION_HF = "0.10.23";

type Tema = { fondo: string[]; texto: string; acento: string };
/** estilo "misterio": oscuro, con música de suspenso (como el video del Paso Diátlov). */
export type PaginaHF = { nombre: string; tema: Tema; estilo?: "misterio"; etiqueta?: string; fotosReales?: boolean };
const MUSICA = "public/musica";
/** Foto o clip real (URL de Pixabay o archivo local) para el fondo de una escena. */
export type MedioHF = { tipo: "foto" | "video"; url: string; duracion?: number };
export type DatosHF = { guion: Guion; palabras: Palabra[]; cortes: number[]; duracion: number; medios?: (MedioHF | null)[] };

const W = 1080;
const H = 1920;

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const sinTags = (s: string) => s.replace(/\[[^\]]*\]/g, "").trim();
const EMOJI = /\p{Extended_Pictographic}(\u{FE0F}|\u{200D}\p{Extended_Pictographic})*\u{FE0F}?/gu;
const sinEmoji = (s: string) => s.replace(EMOJI, "").replace(/\s{2,}/g, " ").trim();
const r = (x: number) => Math.round(x * 1000) / 1000;
// Letra oscura sobre acentos claros, blanca sobre acentos oscuros
const sobre = (hex: string) => {
  const [R, G, B] = [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * R + 0.7152 * G + 0.0722 * B > 0.35 ? "#111" : "#fff";
};

// ---------- Fondos por entorno (decoración SVG, sin texto) ----------
type Fondo = { grad: [string, string]; svg: string };
function fondo(entorno: string, i: number): Fondo {
  const id = `f${i}`;
  const estrellas = (n: number, semilla: number, hasta = H) => {
    let s = semilla;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    return Array.from({ length: n }, () => `<circle cx="${(rnd() * W).toFixed(0)}" cy="${(rnd() * hasta).toFixed(0)}" r="${(1 + rnd() * 3).toFixed(1)}" fill="#fff" opacity="${(0.3 + rnd() * 0.7).toFixed(2)}"/>`).join("");
  };
  switch (entorno) {
    case "espacio":
      return { grad: ["#05060f", "#1b1747"], svg: `${estrellas(140, 7 + i)}<circle cx="820" cy="1500" r="260" fill="#6c5ce7"/><circle cx="760" cy="1440" r="260" fill="#a29bfe" opacity=".35"/><ellipse cx="820" cy="1500" rx="420" ry="70" fill="none" stroke="#ffeaa7" stroke-width="14" opacity=".7"/>` };
    case "noche":
      return { grad: ["#0b1026", "#2c3e70"], svg: `${estrellas(90, 11 + i, 1100)}<circle cx="800" cy="520" r="120" fill="#fdf6d8"/><circle cx="850" cy="490" r="110" fill="#1a2550"/><path d="M0 1500 Q270 1380 540 1470 T1080 1440 L1080 1920 L0 1920Z" fill="#14213d"/>` };
    case "oceano":
      return { grad: ["#0a9396", "#03314b"], svg: `<g fill="#fff" opacity=".18">${[0, 1, 2, 3, 4, 5].map((k) => `<circle cx="${150 + k * 160}" cy="${1350 - k * 90}" r="${10 + (k % 3) * 8}"/>`).join("")}</g><path d="M0 1560 Q180 1500 360 1560 T720 1560 T1080 1560 L1080 1920 L0 1920Z" fill="#005f73"/><path d="M0 1660 Q180 1600 360 1660 T720 1660 T1080 1660 L1080 1920 L0 1920Z" fill="#023047"/>` };
    case "cielo":
      return { grad: ["#4facfe", "#c2e9fb"], svg: `<g fill="#fff" opacity=".9"><ellipse cx="230" cy="1420" rx="190" ry="70"/><ellipse cx="330" cy="1380" rx="130" ry="80"/><ellipse cx="820" cy="1560" rx="220" ry="80"/><ellipse cx="900" cy="1510" rx="140" ry="90"/></g><circle cx="880" cy="260" r="110" fill="#ffe066" opacity=".9"/>` };
    case "calle":
      return { grad: ["#ffb88c", "#de6262"], svg: `<g fill="#2d3047" opacity=".85">${[0, 1, 2, 3, 4, 5].map((k) => `<rect x="${k * 185 - 20}" y="${1180 - ((k * 137) % 260)}" width="170" height="${800 + ((k * 137) % 260)}"/>`).join("")}</g><g fill="#ffd166" opacity=".8">${[0, 1, 2, 3, 4, 5].map((k) => `<rect x="${k * 185 + 20}" y="${1260 - ((k * 137) % 260)}" width="34" height="44"/><rect x="${k * 185 + 90}" y="${1340 - ((k * 137) % 260)}" width="34" height="44"/>`).join("")}</g><rect y="1700" width="1080" height="220" fill="#1b1b2f"/>` };
    case "casa":
      return { grad: ["#f6d365", "#fda085"], svg: `<rect x="640" y="1120" width="300" height="360" rx="14" fill="#bde0fe" stroke="#fff" stroke-width="18"/><line x1="790" y1="1120" x2="790" y2="1480" stroke="#fff" stroke-width="12"/><rect y="1650" width="1080" height="270" fill="#8d5524" opacity=".85"/>` };
    case "cocina":
      return { grad: ["#fdfcfb", "#e2d1c3"], svg: `<g fill="none" stroke="#c9b6a3" stroke-width="3" opacity=".6">${Array.from({ length: 12 }, (_, k) => `<line x1="0" y1="${1100 + k * 70}" x2="1080" y2="${1100 + k * 70}"/>`).join("")}${Array.from({ length: 16 }, (_, k) => `<line x1="${k * 70}" y1="1100" x2="${k * 70}" y2="1920"/>`).join("")}</g><rect y="1600" width="1080" height="40" fill="#8d6e63"/>` };
    case "cerebro":
      return { grad: ["#ff9a9e", "#a18cd1"], svg: `<g fill="#fff" opacity=".14">${[0, 1, 2, 3, 4, 5, 6].map((k) => `<circle cx="${100 + ((k * 263) % 900)}" cy="${1150 + ((k * 191) % 650)}" r="${60 + ((k * 37) % 90)}"/>`).join("")}</g>` };
    case "navidad":
      return { grad: ["#134e5e", "#0b2b33"], svg: `${estrellas(70, 19 + i)}<polygon points="860,1180 1000,1560 720,1560" fill="#2d6a4f"/><polygon points="860,1260 1030,1700 690,1700" fill="#1b4332"/><rect x="840" y="1700" width="40" height="80" fill="#6f4518"/><rect y="1760" width="1080" height="160" fill="#f1faee"/>` };
    case "parque":
    default:
      return { grad: ["#a8e063", "#56ab2f"], svg: `<circle cx="860" cy="300" r="100" fill="#fff3b0" opacity=".9"/><path d="M0 1450 Q300 1300 620 1420 T1080 1380 L1080 1920 L0 1920Z" fill="#3a7d22"/><path d="M0 1600 Q400 1480 760 1590 T1080 1560 L1080 1920 L0 1920Z" fill="#2b5e18"/><g><rect x="130" y="1230" width="30" height="190" fill="#6b4226"/><circle cx="145" cy="1200" r="90" fill="#2f6b1d"/></g>` };
  }
}

const PERSONAJE: Record<string, string> = { perro: "🐕", gato: "🐈", persona: "🧑", ninguno: "" };

// ---------- Subtítulos: grupos de hasta 3 palabras ----------
function grupos(palabras: Palabra[]) {
  const ws = palabras.map((p) => ({ ...p, texto: sinEmoji(sinTags(p.texto)) })).filter((p) => p.texto.length > 0);
  const out: { palabras: typeof ws; ini: number; fin: number }[] = [];
  let g: typeof ws = [];
  for (const w of ws) {
    const largo = g.reduce((a, x) => a + x.texto.length + 1, 0) + w.texto.length;
    if (g.length && largo > 16) {
      out.push({ palabras: g, ini: g[0].inicio, fin: g[g.length - 1].fin });
      g = [];
    }
    g.push(w);
    if (g.length === 3 || /[.,;:!?…]$/.test(w.texto)) {
      out.push({ palabras: g, ini: g[0].inicio, fin: g[g.length - 1].fin });
      g = [];
    }
  }
  if (g.length) out.push({ palabras: g, ini: g[0].inicio, fin: g[g.length - 1].fin });
  for (let k = 0; k < out.length; k++) out[k].fin = Math.max(out[k].fin, out[k + 1] ? Math.min(out[k + 1].ini, out[k].fin + 0.4) : out[k].fin + 0.4);
  return out;
}

// ---------- Contenido de cada escena ----------
function cuerpo(e: EscenaGuion, i: number, conMedio: boolean) {
  const p = `e${i}`;
  if (e.tipo === "dato" && e.cifra) {
    return `<div id="${p}-cifra" class="cifra"><span id="${p}-num" class="num">0</span><span class="unidad">${esc(e.cifra.unidad)}</span></div>`;
  }
  if (e.tipo === "comparacion" && e.comparacion) {
    const c = e.comparacion;
    const max = Math.max(c.valorA, c.valorB) || 1;
    const barra = (k: string, et: string, v: number) =>
      `<div class="fila"><div class="etq">${esc(et)}</div><div class="pista"><div id="${p}-b${k}" class="barra" style="width:${r((v / max) * 100)}%"></div></div><div class="val">${v.toLocaleString("es-CO")} ${esc(c.unidad)}</div></div>`;
    return `<div id="${p}-comp" class="comp">${barra("a", c.etiquetaA, c.valorA)}${barra("b", c.etiquetaB, c.valorB)}</div>`;
  }
  if (e.tipo === "lista" && e.items.length) {
    return `<div class="lista">${e.items.slice(0, 4).map((t, k) => `<div id="${p}-i${k}" class="item">${esc(t)}</div>`).join("")}</div>`;
  }
  const emoji = e.personaje === "emoji" ? e.emoji ?? "" : PERSONAJE[e.personaje] ?? "";
  // con foto o video real no hace falta el emoji grande: se ve la cosa de verdad
  return emoji && !conMedio ? `<div id="${p}-pj" class="pj">${esc(emoji)}</div>` : "";
}

function animacion(e: EscenaGuion, i: number, t0: number, d: number, n: number, medio: "foto" | "video" | null) {
  const p = `e${i}`;
  const L: string[] = [];
  // entrada de la escena (rota entre 4 transiciones) y cámara lenta constante
  const tr = (n + i) % 4;
  const desde = [`{ opacity: 0, scale: 1.12 }`, `{ opacity: 0, yPercent: 8 }`, `{ opacity: 0, xPercent: -10 }`, `{ opacity: 0, scale: 0.9 }`][tr];
  const hasta = [`{ opacity: 1, scale: 1 }`, `{ opacity: 1, yPercent: 0 }`, `{ opacity: 1, xPercent: 0 }`, `{ opacity: 1, scale: 1 }`][tr];
  L.push(`tl.fromTo("#${p}-in", ${desde}, { ...${hasta}, duration: 0.3, ease: "power3.out" }, ${r(t0)});`);
  if (medio !== "video") L.push(`tl.fromTo("#${p}-cam", { scale: 1 }, { scale: ${medio === "foto" ? 1.14 : 1.08}, duration: ${r(d)}, ease: "none" }, ${r(t0)});`);
  L.push(`tl.fromTo("#${p}-rot", { opacity: 0, y: 40, rotation: ${i % 2 ? 2 : -2} }, { opacity: 1, y: 0, rotation: ${i % 2 ? 2 : -2}, duration: 0.35, ease: "back.out(1.7)" }, ${r(t0 + 0.1)});`);
  if (e.tipo === "dato" && e.cifra) {
    L.push(`tl.fromTo("#${p}-cifra", { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.3, ease: "back.out(2)" }, ${r(t0 + 0.25)});`);
    L.push(`(() => { const o = { v: 0 }; const el = document.querySelector("#${p}-num"); tl.fromTo(o, { v: 0 }, { v: ${e.cifra.valor}, duration: ${r(Math.min(1.6, d * 0.5))}, ease: "power2.out", onUpdate: () => { el.textContent = Math.round(o.v).toLocaleString("es-CO"); } }, ${r(t0 + 0.3)}); })();`);
  } else if (e.tipo === "comparacion" && e.comparacion) {
    L.push(`tl.fromTo("#${p}-comp", { opacity: 0 }, { opacity: 1, duration: 0.25, ease: "none" }, ${r(t0 + 0.25)});`);
    L.push(`tl.fromTo(["#${p}-ba", "#${p}-bb"], { scaleX: 0 }, { scaleX: 1, transformOrigin: "0% 50%", duration: 0.9, stagger: 0.5, ease: "power3.out" }, ${r(t0 + 0.4)});`);
  } else if (e.tipo === "lista" && e.items.length) {
    const k = Math.min(4, e.items.length);
    const paso = Math.max(0.3, (d * 0.75) / k);
    L.push(`tl.fromTo([${Array.from({ length: k }, (_, j) => `"#${p}-i${j}"`).join(",")}], { opacity: 0, x: -60 }, { opacity: 1, x: 0, duration: 0.3, stagger: ${r(paso)}, ease: "back.out(1.6)" }, ${r(t0 + 0.35)});`);
  } else if (document_pj(e) && !medio) {
    L.push(`tl.fromTo("#${p}-pj", { opacity: 0, scale: 0.3 }, { opacity: 1, scale: 1, duration: 0.35, ease: "back.out(2)" }, ${r(t0 + 0.2)});`);
    const rep = Math.max(1, Math.floor(d / 0.5));
    if (e.accion === "caminar") {
      L.push(`tl.fromTo("#${p}-pj", { x: -140 }, { x: 140, duration: ${r(d)}, ease: "none" }, ${r(t0)});`);
      L.push(`tl.fromTo("#${p}-pj", { y: 0 }, { y: -26, duration: 0.25, yoyo: true, repeat: ${rep * 2 - 1}, ease: "sine.inOut" }, ${r(t0)});`);
    } else if (e.accion === "saltar") {
      L.push(`tl.fromTo("#${p}-pj", { y: 0 }, { y: -120, duration: 0.3, yoyo: true, repeat: ${rep * 2 - 1}, ease: "power2.out" }, ${r(t0 + 0.4)});`);
    } else if (e.accion === "olfatear") {
      L.push(`tl.fromTo("#${p}-pj", { rotation: -8 }, { rotation: 8, duration: 0.3, yoyo: true, repeat: ${rep * 2 - 1}, ease: "sine.inOut" }, ${r(t0 + 0.4)});`);
    } else {
      L.push(`tl.fromTo("#${p}-pj", { y: 0 }, { y: -24, duration: 1.1, yoyo: true, repeat: ${Math.max(1, Math.floor(d / 1.1))}, ease: "sine.inOut" }, ${r(t0 + 0.5)});`);
    }
  }
  if (e.tipo === "cierre") L.push(`tl.fromTo("#${p}-sigue", { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.35, ease: "power3.out" }, ${r(t0 + 0.6)});`);
  return L.join("\n      ");
}
const document_pj = (e: EscenaGuion) => (e.personaje === "emoji" ? !!e.emoji : e.personaje !== "ninguno");

// ---------- Fotos y videos reales ----------
async function bajar(m: MedioHF, destino: string): Promise<boolean> {
  try {
    if (/^https?:/i.test(m.url)) {
      const res = await fetch(m.url, { signal: AbortSignal.timeout(60_000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const clase = res.headers.get("content-type") ?? "";
      if (!clase.startsWith(m.tipo === "video" ? "video/" : "image/") && clase !== "application/octet-stream") throw new Error(`no es ${m.tipo} (${clase})`);
      await writeFile(destino, Buffer.from(await res.arrayBuffer()));
    } else {
      if (!existsSync(m.url)) throw new Error("no existe");
      await copyFile(m.url, destino);
    }
    if (m.tipo === "foto") {
      // JPEG normal siempre (algunas vienen como WebP o con varias imágenes dentro y el render falla)
      const tmp = `${destino}.orig`;
      await rename(destino, tmp);
      await promisify(execFile)("ffmpeg", ["-loglevel", "error", "-y", "-i", tmp, "-frames:v", "1", "-vf", "scale='min(2400,iw)':-2", "-q:v", "3", destino]);
      await rm(tmp);
    }
    return true;
  } catch (e) {
    console.warn(`   (no se pudo bajar ${m.tipo}: ${(e as Error).message})`);
    return false;
  }
}

// ---------- Proyecto completo ----------
export async function crearProyectoHF(datos: DatosHF, voz: string, pagina: PaginaHF, carpeta: string, n = 0): Promise<string> {
  const dir = path.join(carpeta, "hyperframes");
  await mkdir(path.join(dir, "assets"), { recursive: true });
  await copyFile(voz, path.join(dir, "assets", "voz" + path.extname(voz)));
  const { guion, cortes } = datos;
  const total = r(datos.duracion);
  const misterio = pagina.estilo === "misterio";
  const { acento, texto } = misterio ? { acento: "#e8262b", texto: "#f3f3f3" } : pagina.tema;
  if (misterio) for (const f of ["misterio.mp3", "golpe.mp3"]) await copyFile(path.join(MUSICA, f), path.join(dir, "assets", f));

  // Bajar los medios reales; si un clip es muy corto para su escena, se usa como si no hubiera
  const medios: ("foto" | "video" | null)[] = [];
  const tasas: number[] = [];
  for (let i = 0; i < guion.escenas.length; i++) {
    const m = datos.medios?.[i];
    const d = (i + 1 < guion.escenas.length ? cortes[i + 1] : total) - (cortes[i] ?? 0);
    let tipo: "foto" | "video" | null = null;
    let tasa = 1;
    if (m) {
      if (m.tipo === "video" && m.duracion && m.duracion < d * 0.5) {
        tipo = null; // ni a media velocidad alcanza
      } else if (await bajar(m, path.join(dir, "assets", `m${i}.${m.tipo === "video" ? "mp4" : "jpg"}`))) {
        tipo = m.tipo;
        if (m.tipo === "video" && m.duracion && m.duracion < d) tasa = Math.max(0.5, r(m.duracion / d) - 0.01);
      }
    }
    medios.push(tipo);
    tasas.push(tasa);
  }

  const escenas = guion.escenas.map((e, i) => {
    const t0 = cortes[i] ?? 0;
    const t1 = i + 1 < guion.escenas.length ? cortes[i + 1] : total;
    const f = fondo(e.entorno, i);
    const medio = medios[i];
    const fondoHtml =
      medio === "video"
        ? "" // el clip va en la raíz, debajo de la escena
        : `<div id="e${i}-cam" class="capa" style="background: linear-gradient(170deg, ${misterio ? "#1d2229" : f.grad[0]}, ${misterio ? "#050607" : f.grad[1]})">
            ${medio === "foto" ? pagina.fotosReales
              ? `<img class="foto borrosa" src="assets/m${i}.jpg" alt="" /><img class="marco" src="assets/m${i}.jpg" alt="" />`
              : `<img class="foto" src="assets/m${i}.jpg" alt="" />` : misterio ? "" : `<svg class="capa" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${f.svg}</svg>`}
          </div>`;
    const video =
      medio === "video"
        ? `<video id="v${i}" class="clip fondo-video" src="assets/m${i}.mp4" muted playsinline data-start="${r(t0)}" data-duration="${r(t1 - t0)}" data-track-index="0"${tasas[i] < 1 ? ` data-playback-rate="${tasas[i]}"` : ""}></video>`
        : "";
    const html = `${video}
      <div id="e${i}" class="clip escena" data-start="${r(t0)}" data-duration="${r(t1 - t0)}" data-track-index="1">
        <div id="e${i}-in" class="capa">
          ${fondoHtml}
          ${misterio && !pagina.fotosReales ? `<div class="gris"></div><div class="noche"></div>` : ""}
          ${pagina.fotosReales ? "" : `<div class="${medio ? "velo" : "sombra"}"></div>`}
          <div id="e${i}-rot" class="rotulo"><span>${esc(misterio ? sinEmoji(e.rotulo) : e.rotulo)}</span></div>
          <div class="centro">${cuerpo(e, i, !!medio || misterio)}</div>
          ${e.tipo === "cierre" ? `<div id="e${i}-sigue" class="sigue"><span>${misterio ? (pagina.fotosReales ? "SIGUE LA PÁGINA PARA VER MÁS" : "SIGUE EL CANAL PARA VER MÁS") : `Sigue a <b>${esc(pagina.nombre)}</b>`}</span></div>` : ""}
        </div>
      </div>`;
    return { html, anim: animacion(e, i, t0, t1 - t0, n, medio) };
  });

  const subs = grupos(datos.palabras);
  const subsHtml = subs
    .map((g, k) => `<div id="s${k}" class="sub">${g.palabras.map((w, j) => `<span id="s${k}-${j}">${esc(w.texto.toUpperCase())}</span>`).join(" ")}</div>`)
    .join("\n        ");
  const subsAnim = subs
    .map((g, k) => {
      const L = [`tl.fromTo("#s${k}", { opacity: 0, scale: 0.85, visibility: "visible" }, { opacity: 1, scale: 1, duration: 0.1, ease: "back.out(2)" }, ${r(g.ini)});`];
      g.palabras.forEach((w, j) => L.push(`tl.fromTo("#s${k}-${j}", { color: "#ffffff" }, { color: "${acento}", duration: 0.05, ease: "none" }, ${r(w.inicio)});`));
      L.push(`tl.set("#s${k}", { opacity: 0, visibility: "hidden" }, ${r(g.fin)});`);
      return L.join(" ");
    })
    .join("\n      ");

  const indexHtml = `<!doctype html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=${W}, height=${H}" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { width: ${W}px; height: ${H}px; overflow: hidden; background: #000; }
      #root { position: relative; width: 100%; height: 100%; overflow: hidden; font-family: "Montserrat", sans-serif; color: ${texto}; }
      .escena { position: absolute; inset: 0; overflow: hidden; z-index: 1; }
      .fondo-video { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; object-fit: cover; z-index: 0; }
      .foto { position: absolute; left: 0; top: 0; width: 100%; height: 100%; object-fit: cover; }
      .borrosa { filter: blur(28px) brightness(.38); transform: scale(1.1); }
      .marco { position: absolute; left: 0; top: 650px; width: 1080px; height: 420px; object-fit: cover; box-shadow: 0 20px 60px rgba(0,0,0,.7); }
      .velo { position: absolute; inset: 0; background: linear-gradient(180deg, rgba(0,0,0,.55) 0%, rgba(0,0,0,.1) 30%, rgba(0,0,0,.1) 50%, rgba(0,0,0,.6) 75%, rgba(0,0,0,.75) 100%); }
      .capa { position: absolute; inset: 0; }
      .sombra { position: absolute; inset: 0; background: radial-gradient(ellipse 90% 70% at 50% 45%, rgba(0,0,0,0) 50%, rgba(0,0,0,.45) 100%); }
      .rotulo { position: absolute; left: 120px; right: 192px; top: 380px; text-align: center; }
      .rotulo span { display: inline-block; background: ${acento}; color: ${sobre(acento)}; font-weight: 900; font-size: 72px; line-height: 1.08; padding: 18px 30px; border-radius: 18px; box-shadow: 0 14px 0 rgba(0,0,0,.25); }
      .centro { position: absolute; left: 120px; right: 192px; top: 640px; height: 400px; display: flex; align-items: center; justify-content: center; }
      .pj { font-size: 280px; line-height: 1; filter: drop-shadow(0 24px 20px rgba(0,0,0,.35)); }
      .cifra { text-align: center; color: #fff; text-shadow: 0 8px 30px rgba(0,0,0,.45); }
      .cifra .num { display: block; font-size: 240px; font-weight: 900; line-height: 1; }
      .cifra .unidad { display: block; font-size: 54px; font-weight: 800; }
      .lista { display: flex; flex-direction: column; gap: 20px; width: 100%; }
      .item { background: rgba(255,255,255,.92); color: #111; font-size: 52px; font-weight: 800; padding: 14px 28px; border-radius: 16px; }
      .comp { width: 100%; display: flex; flex-direction: column; gap: 40px; color: #fff; text-shadow: 0 4px 16px rgba(0,0,0,.5); }
      .fila .etq { font-size: 44px; font-weight: 800; }
      .fila .pista { height: 56px; background: rgba(255,255,255,.25); border-radius: 28px; overflow: hidden; margin: 10px 0; }
      .fila .barra { height: 100%; background: ${acento}; border-radius: 28px; }
      .fila .val { font-size: 40px; font-weight: 700; }
      .sigue { position: absolute; left: 120px; right: 192px; top: 1000px; text-align: center; font-size: 40px; font-weight: 700; } .sigue span { display: inline-block; color: #fff; background: rgba(0,0,0,.6); padding: 12px 26px; border-radius: 40px; }
      #pagina { position: absolute; left: 120px; right: 192px; top: 296px; text-align: center; font-size: 30px; font-weight: 800; letter-spacing: .08em; } #pagina span { display: inline-block; color: #fff; background: rgba(0,0,0,.55); padding: 8px 20px; border-radius: 30px; }
      #subs { position: absolute; inset: 0; pointer-events: none; }
      .sub { position: absolute; left: 120px; right: 216px; top: 1100px; height: 150px; text-align: center; opacity: 0; overflow: visible;
        font-family: "Montserrat", sans-serif; font-weight: 900; font-size: 74px; line-height: 150px; color: #fff;
        -webkit-text-stroke: 12px #000; paint-order: stroke fill; }
${misterio ? `      #root { background: #050607; }
      .gris { position: absolute; inset: 0; background: #808890; mix-blend-mode: saturation; opacity: .75; }
      .noche { position: absolute; inset: 0; background: radial-gradient(ellipse 80% 62% at 50% 45%, rgba(8,11,18,.45) 35%, rgba(3,4,7,.78) 75%, rgba(0,0,0,.94) 100%); }
      .rotulo span { background: none; box-shadow: none; border-radius: 0; color: #fff; font-family: "Oswald", sans-serif; font-weight: 700; font-size: 92px; text-transform: uppercase; letter-spacing: .02em; padding: 0 10px 22px; border-bottom: 10px solid ${acento}; text-shadow: 0 8px 34px rgba(0,0,0,.9); }
      #pagina { font-family: "Space Mono", monospace; letter-spacing: .28em; } #pagina span { background: none; }
      #punto { display: inline-block; width: 16px; height: 16px; border-radius: 50%; background: ${acento}; margin-right: 16px; }
      .cifra .num { font-family: "Oswald", sans-serif; color: #fff; } .cifra .unidad { font-family: "Space Mono", monospace; font-size: 42px; color: #ff6b6f; }
      .item { background: rgba(10,12,16,.86); color: #f3f3f3; border-left: 12px solid ${acento}; border-radius: 4px; font-family: "Oswald", sans-serif; }
      .sub { font-family: "Oswald", sans-serif; font-size: 82px; }
      .sigue { font-family: "Space Mono", monospace; font-size: 30px; }
` : ""}    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${total}" data-width="${W}" data-height="${H}" data-layout-allow-overlap>
      ${escenas.map((s) => s.html).join("\n")}
      <div id="pagina" class="clip" data-start="0" data-duration="${total}" data-track-index="2" style="z-index: 10"><span>${misterio ? `<i id="punto"></i>${esc(pagina.etiqueta ?? "EXPEDIENTE REAL")}` : esc(pagina.nombre.toUpperCase())}</span></div>
      <div id="subs" class="clip" data-start="0" data-duration="${total}" data-track-index="3" data-track-kind="captions" style="z-index: 20">
        ${subsHtml}
      </div>
      <audio id="voz" class="clip" src="assets/voz${path.extname(voz)}" data-start="0" data-track-index="4" data-volume="1"></audio>${misterio ? `
      <audio id="musica" class="clip" src="assets/misterio.mp3" data-start="0" data-duration="${total}" data-track-index="5" data-volume="0.42"></audio>
      ${guion.escenas.slice(1).map((_, k) => `<audio id="golpe${k}" class="clip" src="assets/golpe.mp3" data-start="${r(Math.max(0, cortes[k + 1] - 0.05))}" data-duration="1.4" data-track-index="${6 + (k % 2)}" data-volume="0.5"></audio>`).join("")}` : ""}
    </div>
    <script>
      window.__timelines = window.__timelines || {};
      const tl = gsap.timeline({ paused: true });
      ${escenas.map((s) => s.anim).join("\n      ")}
      ${subsAnim}
      ${misterio ? `tl.fromTo("#punto", { opacity: 1 }, { opacity: 0.15, duration: 0.6, ease: "power1.inOut", yoyo: true, repeat: ${Math.max(1, Math.floor(total / 0.6) - 1)} }, 0);` : ""}
      window.__timelines["main"] = tl;
    </script>
  </body>
</html>
`;
  await writeFile(path.join(dir, "index.html"), indexHtml);
  await writeFile(path.join(dir, "package.json"), JSON.stringify({ name: "reel", private: true, type: "module" }, null, 2));
  return dir;
}

const npx = process.platform === "win32" ? "npx.cmd" : "npx";

export async function revisarHF(dir: string) {
  const { stdout } = await promisify(execFile)(npx, ["--yes", `hyperframes@${VERSION_HF}`, "lint", "--json"], { cwd: dir, shell: process.platform === "win32", maxBuffer: 20 * 1024 * 1024 }).catch((e) => e);
  return String(stdout ?? "");
}

export async function renderHF(dir: string, salida: string) {
  await promisify(execFile)(npx, ["--yes", `hyperframes@${VERSION_HF}`, "render", "--output", path.relative(dir, path.resolve(salida)), // relativa: sin espacios para el shell de Windows
    "--crf", "23"], {
    cwd: dir,
    shell: process.platform === "win32",
    maxBuffer: 50 * 1024 * 1024,
  });
  return salida;
}
