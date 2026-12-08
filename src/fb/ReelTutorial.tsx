// Reel 1080x1920 de "Crea tus manualidades": tutorial paso a paso en estilo cuaderno de manualidades.
// Escenas: gancho (foto del resultado) → materiales (lista que se va marcando) → pasos numerados → resultado → cierre.
// La foto del resultado es opcional (Pixabay); sin foto se arma un collage de emojis.
import { AbsoluteFill, CalculateMetadataFunction, Html5Audio, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { loadFont as fuenteMano } from "@remotion/google-fonts/PatrickHand";
import { loadFont as fuenteTitulo } from "@remotion/google-fonts/AmaticSC";
import { loadFont as fuenteSans } from "@remotion/google-fonts/Montserrat";
import type { Palabra } from "../auto/tipos";

const mano = fuenteMano("normal", { weights: ["400"], subsets: ["latin", "latin-ext"] }).fontFamily;
const amatic = fuenteTitulo("normal", { weights: ["700"], subsets: ["latin", "latin-ext"] }).fontFamily;
const montserrat = fuenteSans("normal", { weights: ["800"], subsets: ["latin", "latin-ext"] }).fontFamily;

export const FPS_TUTORIAL = 30;

export const TIPOS_TUTORIAL = ["gancho", "materiales", "paso", "resultado", "cierre"] as const;
export type TipoTutorial = (typeof TIPOS_TUTORIAL)[number];

export type EscenaTutorial = {
  tipo: TipoTutorial;
  voz: string; // lo que se narra
  texto: string; // lo que se lee en pantalla (corto)
  emojis: string[]; // 1 a 3 emojis que ilustran la escena
  items: { nombre: string; emoji: string }[]; // solo en "materiales"
  cuidado: boolean; // paso con silicona caliente, cuchilla o calor: lo hace un adulto
};

export type PropsReelTutorial = {
  escenas: EscenaTutorial[];
  audio: string | null;
  palabras: Palabra[];
  cortes: number[];
  duracion: number;
  foto: string | null; // foto del resultado (URL o archivo en public/)
  pagina: string;
};

export const REEL_TUTORIAL_EJEMPLO: PropsReelTutorial = {
  escenas: [
    { tipo: "gancho", voz: "Este farol lo hice con una sola hoja de papel.", texto: "FAROL CON UNA SOLA HOJA", emojis: ["🏮", "🕯️", "✨"], items: [], cuidado: false },
    { tipo: "materiales", voz: "Necesitas una hoja de color, tijeras, pegante y una velita LED.", texto: "MATERIALES", emojis: ["✂️"], items: [{ nombre: "Hoja de color", emoji: "📄" }, { nombre: "Tijeras", emoji: "✂️" }, { nombre: "Pegante", emoji: "🧴" }, { nombre: "Velita LED", emoji: "🕯️" }], cuidado: false },
    { tipo: "paso", voz: "Dobla la hoja por la mitad a lo largo.", texto: "Dobla la hoja a lo largo", emojis: ["📄"], items: [], cuidado: false },
    { tipo: "paso", voz: "Haz cortes rectos desde el doblez, sin llegar al borde.", texto: "Corta tiras sin llegar al borde", emojis: ["✂️"], items: [], cuidado: false },
    { tipo: "paso", voz: "Ábrela, enróllala y pega los extremos.", texto: "Enrolla y pega los extremos", emojis: ["🧴"], items: [], cuidado: false },
    { tipo: "resultado", voz: "Pon la velita adentro y listo.", texto: "¡LISTO!", emojis: ["🏮", "✨"], items: [], cuidado: false },
    { tipo: "cierre", voz: "¿De qué color lo harías tú?", texto: "¿De qué color lo harías tú?", emojis: ["🎨"], items: [], cuidado: false },
  ],
  audio: null,
  palabras: [],
  cortes: [0, 2.5, 6, 8.5, 11, 13.5, 15.5],
  duracion: 18,
  foto: null,
  pagina: "Crea tus manualidades",
};

export const metadatosReelTutorial: CalculateMetadataFunction<PropsReelTutorial> = ({ props }) => ({
  durationInFrames: Math.max(30, Math.round(props.duracion * FPS_TUTORIAL)),
});

// ---------- Paleta del cuaderno ----------
const KRAFT = "#e9d8bd";
const TINTA = "#3b2a20";
const ROJO = "#b8322a";
const VERDE = "#2e5e4e";
const DORADO = "#e0a526";
const PAPEL = "#fffdf6";
const POSTIT = "#ffe98a";

const urlFoto = (f: string | null) => (f ? (f.startsWith("http") ? f : staticFile(f)) : null);

const Cinta: React.FC<{ color: string; style: React.CSSProperties }> = ({ color, style }) => (
  <div style={{ position: "absolute", width: 220, height: 58, background: `repeating-linear-gradient(45deg, ${color} 0 18px, rgba(255,255,255,0.35) 18px 26px)`, opacity: 0.9, boxShadow: "0 4px 10px rgba(0,0,0,0.12)", ...style }} />
);

/** Entrada con resorte (0 → 1) que empieza en `desde` frames. */
const useEntrada = (desde = 0, damping = 12) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - desde, fps, config: { damping, mass: 0.7 } });
};

// ---------- Fondo fijo: papel kraft con puntitos y costura ----------
const Fondo: React.FC = () => (
  <AbsoluteFill style={{ background: `radial-gradient(circle at 25% 15%, #f3e6cf 0%, ${KRAFT} 55%, #d6bf9a 100%)` }}>
    <AbsoluteFill style={{ backgroundImage: "radial-gradient(rgba(90,60,30,0.10) 1.6px, transparent 1.7px)", backgroundSize: "24px 24px" }} />
    <div style={{ position: "absolute", inset: 34, border: `5px dashed ${ROJO}`, borderRadius: 34, opacity: 0.5 }} />
  </AbsoluteFill>
);

// ---------- Collage de emojis cuando no hay foto ----------
const Collage: React.FC<{ emojis: string[] }> = ({ emojis }) => {
  const frame = useCurrentFrame();
  const lista = (emojis.length ? emojis : ["✂️"]).slice(0, 3);
  const pos = lista.length === 1 ? [[0, 0, 1]] : lista.length === 2 ? [[-150, 30, 0.85], [150, -30, 0.85]] : [[0, -60, 1], [-210, 170, 0.62], [210, 170, 0.62]];
  return (
    <div style={{ position: "relative", width: "100%", height: "100%", background: `radial-gradient(circle at 50% 40%, #4f8a73, ${VERDE})`, overflow: "hidden" }}>
      {lista.map((e, i) => {
        const flota = Math.sin((frame + i * 20) / 14) * 14;
        return (
          <div key={i} style={{ position: "absolute", left: "50%", top: "50%", fontSize: 330 * pos[i][2], transform: `translate(-50%, -50%) translate(${pos[i][0]}px, ${pos[i][1] + flota}px) rotate(${Math.sin((frame + i * 30) / 22) * 6}deg)`, filter: "drop-shadow(0 14px 18px rgba(0,0,0,0.3))" }}>
            {e}
          </div>
        );
      })}
    </div>
  );
};

// ---------- Polaroid con la foto (o el collage) ----------
const Polaroid: React.FC<{ foto: string | null; emojis: string[]; pie: string; top: number; alto: number; giro: number }> = ({ foto, emojis, pie, top, alto, giro }) => {
  const frame = useCurrentFrame();
  const e = useEntrada(0, 13);
  const zoom = interpolate(frame, [0, 200], [1.04, 1.14], { extrapolateRight: "clamp" });
  const url = urlFoto(foto);
  return (
    <div style={{ position: "absolute", left: 110, right: 110, top, height: alto, background: "#fffdf8", padding: "28px 28px 100px", transform: `translateY(${(1 - e) * 500}px) rotate(${giro * e}deg) scale(${0.85 + 0.15 * e})`, boxShadow: "0 22px 50px rgba(60,40,20,0.38)" }}>
      <div style={{ width: "100%", height: "100%", overflow: "hidden" }}>
        {url ? <Img src={url} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${zoom})` }} /> : <Collage emojis={emojis} />}
      </div>
      <div style={{ position: "absolute", bottom: 20, left: 0, right: 0, textAlign: "center", fontFamily: mano, fontSize: 52, color: TINTA }}>{pie}</div>
      <Cinta color={ROJO} style={{ top: -26, left: -56, transform: "rotate(-28deg)" }} />
      <Cinta color={DORADO} style={{ top: -26, right: -56, transform: "rotate(26deg)" }} />
    </div>
  );
};

// ---------- Destellos ----------
const Destellos: React.FC<{ n?: number }> = ({ n = 7 }) => {
  const frame = useCurrentFrame();
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const x = 90 + ((i * 337) % 900);
        const y = 260 + ((i * 523) % 1250);
        const op = Math.max(0, Math.sin((frame + i * 13) / 9));
        return <div key={i} style={{ position: "absolute", left: x, top: y, fontSize: 54, opacity: op, transform: `scale(${0.6 + op * 0.6})` }}>✨</div>;
      })}
    </>
  );
};

// ---------- Gancho ----------
const Gancho: React.FC<{ escena: EscenaTutorial; foto: string | null }> = ({ escena, foto }) => {
  const t = useEntrada(8, 10);
  return (
    <AbsoluteFill>
      <Polaroid foto={foto} emojis={escena.emojis} pie="¡hazlo tú misma! ✂️" top={250} alto={900} giro={-2.5} />
      <div style={{ position: "absolute", left: 70, right: 70, top: 1210, display: "flex", justifyContent: "center", transform: `scale(${0.6 + 0.4 * t}) rotate(${-2 * t}deg)`, opacity: t }}>
        <div style={{ background: PAPEL, padding: "20px 44px 12px", boxShadow: "0 12px 30px rgba(0,0,0,0.25)", fontFamily: amatic, fontWeight: 700, fontSize: escena.texto.length > 24 ? 100 : 120, color: ROJO, textAlign: "center", lineHeight: 1 }}>
          {escena.texto}
        </div>
      </div>
      <Destellos />
    </AbsoluteFill>
  );
};

// ---------- Materiales: hoja de cuaderno con la lista que se va marcando ----------
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-zñ0-9]/g, "");

const Materiales: React.FC<{ escena: EscenaTutorial; palabras: Palabra[]; inicio: number; duracion: number }> = ({ escena, palabras, inicio, duracion }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const e = useEntrada(0, 14);
  const items = escena.items.slice(0, 7);
  // Cada material aparece cuando la voz lo nombra (si no se encuentra, se reparten en el tiempo)
  const enEscena = palabras.filter((p) => p.inicio >= inicio - 0.05 && p.inicio < inicio + duracion);
  let ultimo = 0.2;
  const tiempos = items.map((it, i) => {
    const claves = it.nombre.split(/\s+/).map(norm).filter((w) => w.length > 2);
    const hallada = enEscena.find((p) => p.inicio - inicio >= ultimo - 0.01 && claves.some((c) => norm(p.texto).startsWith(c.slice(0, 5))));
    const t = hallada ? hallada.inicio - inicio : Math.max(ultimo + 0.3, 0.3 + ((duracion * 0.8) / Math.max(1, items.length)) * i);
    ultimo = t;
    return t;
  });
  const tam = items.length > 5 ? 60 : 70;
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 100, right: 100, top: 230, bottom: 470, background: PAPEL, backgroundImage: "repeating-linear-gradient(180deg, transparent 0 109px, rgba(70,120,190,0.28) 109px 112px)", boxShadow: "0 22px 50px rgba(60,40,20,0.35)", transform: `translateX(${(1 - e) * 900}px) rotate(${1.5 * e}deg)`, borderRadius: 8 }}>
        <div style={{ position: "absolute", left: 120, top: 0, bottom: 0, width: 4, background: "rgba(200,60,60,0.45)" }} />
        <Cinta color={VERDE} style={{ top: -28, left: "50%", marginLeft: -110, transform: "rotate(-3deg)" }} />
        <div style={{ textAlign: "center", fontFamily: amatic, fontWeight: 700, fontSize: 130, color: ROJO, marginTop: 40, lineHeight: 1 }}>{escena.texto || "MATERIALES"} ✂️</div>
        <div style={{ display: "flex", flexDirection: "column", gap: items.length > 5 ? 22 : 34, marginTop: 50, paddingLeft: 150, paddingRight: 40 }}>
          {items.map((it, i) => {
            const t0 = Math.round(tiempos[i] * fps);
            const ap = spring({ frame: frame - t0, fps, config: { damping: 12 } });
            const marca = interpolate(frame, [t0 + 8, t0 + 18], [60, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
            return (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 26, opacity: ap, transform: `translateX(${(1 - ap) * 80}px)` }}>
                <svg width="64" height="64" viewBox="0 0 64 64" style={{ flexShrink: 0 }}>
                  <rect x="6" y="6" width="52" height="52" rx="8" fill="none" stroke={TINTA} strokeWidth="5" />
                  <path d="M14 34 L28 47 L54 14" fill="none" stroke={ROJO} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="60" strokeDashoffset={marca} />
                </svg>
                <span style={{ fontSize: tam }}>{it.emoji}</span>
                <span style={{ fontFamily: mano, fontSize: tam, color: TINTA, lineHeight: 1.05 }}>{it.nombre}</span>
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ---------- Paso numerado ----------
const Paso: React.FC<{ escena: EscenaTutorial; numero: number; total: number }> = ({ escena, numero, total }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const e = useEntrada(0, 13);
  const circulo = interpolate(frame, [4, 22], [700, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const nota = spring({ frame: frame - 6, fps, config: { damping: 9, mass: 0.8 } });
  const texto = spring({ frame: frame - 12, fps, config: { damping: 14 } });
  const [principal, ...otros] = escena.emojis.length ? escena.emojis : ["✂️"];
  const lado = numero % 2 ? 1 : -1;
  return (
    <AbsoluteFill>
      {/* puntos de avance: un punto por paso */}
      <div style={{ position: "absolute", top: 200, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 18 }}>
        {Array.from({ length: total }, (_, i) => (
          <div key={i} style={{ width: i + 1 === numero ? 70 : 26, height: 26, borderRadius: 13, background: i + 1 <= numero ? ROJO : "rgba(59,42,32,0.25)" }} />
        ))}
      </div>
      {/* número grande dentro de un círculo dibujado a mano */}
      <div style={{ position: "absolute", top: 270, left: lado > 0 ? 90 : undefined, right: lado < 0 ? 90 : undefined, width: 330, height: 330, transform: `scale(${e}) rotate(${(1 - e) * -40}deg)` }}>
        <svg width="330" height="330" viewBox="0 0 330 330" style={{ position: "absolute", inset: 0 }}>
          <path d="M165 22 C 255 18, 312 90, 306 170 C 300 255, 230 310, 160 306 C 80 302, 22 240, 26 160 C 30 80, 95 28, 180 30" fill="none" stroke={ROJO} strokeWidth="12" strokeLinecap="round" strokeDasharray="700" strokeDashoffset={circulo} />
        </svg>
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: amatic, fontWeight: 700, fontSize: 280, color: ROJO, lineHeight: 1, paddingTop: 16 }}>{numero}</div>
      </div>
      <div style={{ position: "absolute", top: 330, left: lado > 0 ? 470 : 110, width: 500, transform: `translateX(${(1 - e) * 300 * lado}px)`, opacity: e }}>
        <div style={{ display: "inline-block", background: ROJO, color: "#fff", fontFamily: amatic, fontWeight: 700, fontSize: 92, padding: "4px 40px", borderRadius: 50, transform: "rotate(-3deg)" }}>PASO {numero}</div>
        <div style={{ fontFamily: mano, fontSize: 50, color: TINTA, marginTop: 14, marginLeft: 20 }}>de {total}</div>
      </div>
      {/* post-it con los emojis del paso */}
      <div style={{ position: "absolute", left: "50%", top: 650, width: 560, height: 520, marginLeft: -280, background: POSTIT, boxShadow: "0 20px 40px rgba(60,40,20,0.3)", transform: `rotate(${lado * 3}deg) scale(${nota})`, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 60, background: "rgba(0,0,0,0.05)" }} />
        <div style={{ fontSize: 300, transform: `translateY(${Math.sin(frame / 10) * 12}px) rotate(${Math.sin(frame / 16) * 8}deg)`, filter: "drop-shadow(0 14px 14px rgba(0,0,0,0.25))" }}>{principal}</div>
        {otros.slice(0, 2).map((o, i) => (
          <div key={i} style={{ position: "absolute", fontSize: 130, right: i ? undefined : 20, left: i ? 20 : undefined, bottom: 20, transform: `rotate(${Math.sin((frame + i * 40) / 12) * 12}deg)` }}>{o}</div>
        ))}
      </div>
      {/* el paso escrito */}
      <div style={{ position: "absolute", left: 80, right: 80, top: 1215, display: "flex", flexDirection: "column", alignItems: "center", gap: 16, opacity: texto, transform: `translateY(${(1 - texto) * 40}px)` }}>
        <div style={{ background: PAPEL, padding: "18px 40px", boxShadow: "0 10px 24px rgba(0,0,0,0.2)", fontFamily: mano, fontSize: escena.texto.length > 34 ? 66 : 78, color: TINTA, textAlign: "center", lineHeight: 1.1, transform: `rotate(${-lado}deg)` }}>{escena.texto}</div>
        {escena.cuidado ? <div style={{ background: "#fff3c4", border: `4px solid ${ROJO}`, color: ROJO, fontFamily: montserrat, fontWeight: 800, fontSize: 36, padding: "8px 24px", borderRadius: 16 }}>⚠️ ESTE PASO LO HACE UN ADULTO</div> : null}
      </div>
    </AbsoluteFill>
  );
};

// ---------- Resultado: foto y sello "¡LISTO!" ----------
const Resultado: React.FC<{ escena: EscenaTutorial; foto: string | null }> = ({ escena, foto }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sello = spring({ frame: frame - 10, fps, config: { damping: 8, mass: 0.6 } });
  return (
    <AbsoluteFill>
      <Polaroid foto={foto} emojis={escena.emojis} pie="hecho a mano ♥" top={250} alto={960} giro={2} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 1150, display: "flex", justifyContent: "center", opacity: Math.min(1, sello * 1.5) }}>
        <div style={{ border: `10px solid ${ROJO}`, borderRadius: 24, padding: "0 50px", fontFamily: amatic, fontWeight: 700, fontSize: 170, color: ROJO, background: "rgba(255,253,246,0.92)", transform: `rotate(-8deg) scale(${2.2 - 1.2 * sello})`, lineHeight: 1.1 }}>
          {escena.texto && escena.texto.length <= 14 ? escena.texto : "¡LISTO!"}
        </div>
      </div>
      {/* confeti */}
      {Array.from({ length: 26 }, (_, i) => {
        const x = (i * 211) % 1080;
        const y = interpolate(frame, [10, 90], [-80 - ((i * 97) % 400), 1920], { extrapolateRight: "clamp" });
        return <div key={i} style={{ position: "absolute", left: x, top: y, width: 22, height: 34, background: [ROJO, DORADO, VERDE, "#e0794d"][i % 4], transform: `rotate(${frame * (i % 2 ? 9 : -7) + i * 30}deg)`, opacity: frame > 10 ? 1 : 0 }} />;
      })}
    </AbsoluteFill>
  );
};

// ---------- Cierre: pregunta y llamado a guardar ----------
const Cierre: React.FC<{ escena: EscenaTutorial }> = ({ escena }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const e = useEntrada(0, 12);
  const chips = [
    { t: "📌 Guárdalo para después", d: 12 },
    { t: "💬 Cuéntame en comentarios", d: 20 },
  ];
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 280, left: 0, right: 0, textAlign: "center", fontSize: 260, transform: `scale(${e}) translateY(${Math.sin(frame / 10) * 10}px)` }}>{escena.emojis[0] ?? "✂️"}</div>
      <div style={{ position: "absolute", left: 90, right: 90, top: 620, background: PAPEL, padding: "40px 50px", boxShadow: "0 18px 40px rgba(60,40,20,0.3)", transform: `rotate(-2deg) scale(${0.7 + 0.3 * e})`, opacity: e, fontFamily: amatic, fontWeight: 700, fontSize: escena.texto.length > 40 ? 96 : 116, color: ROJO, textAlign: "center", lineHeight: 1.05 }}>
        <Cinta color={DORADO} style={{ top: -26, left: "50%", marginLeft: -110, transform: "rotate(2deg)" }} />
        {escena.texto}
      </div>
      <div style={{ position: "absolute", top: 1120, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 28 }}>
        {chips.map((c, i) => {
          const s = spring({ frame: frame - c.d, fps, config: { damping: 11 } });
          return (
            <div key={i} style={{ background: i ? VERDE : ROJO, color: "#fff", fontFamily: montserrat, fontWeight: 800, fontSize: 46, padding: "18px 40px", borderRadius: 60, transform: `scale(${s}) rotate(${i ? 2 : -2}deg)`, boxShadow: "0 10px 20px rgba(0,0,0,0.2)" }}>{c.t}</div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// ---------- Subtítulos: pocas palabras, la que se dice resaltada ----------
const Subtitulos: React.FC<{ palabras: Palabra[] }> = ({ palabras }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const grupos: Palabra[][] = [];
  let g: Palabra[] = [];
  for (const p of palabras) {
    g.push(p);
    if (g.length >= 4 || /[.,!?…:;]$/.test(p.texto)) {
      grupos.push(g);
      g = [];
    }
  }
  if (g.length) grupos.push(g);
  const actual = grupos.find((gr, i) => t >= gr[0].inicio - 0.05 && t < (grupos[i + 1]?.[0].inicio ?? gr[gr.length - 1].fin + 0.6));
  if (!actual) return null;
  return (
    <div style={{ position: "absolute", left: 70, right: 70, top: 1500, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "6px 30px" }}>
      {actual.map((p, i) => {
        const dicha = t >= p.inicio && t < p.fin + 0.05;
        return (
          <span key={i} style={{ fontFamily: montserrat, fontWeight: 800, fontSize: 62, textTransform: "uppercase", color: dicha ? "#fff07a" : "#fff", WebkitTextStroke: "8px " + TINTA, letterSpacing: 1, paintOrder: "stroke", transform: dicha ? "scale(1.08)" : undefined }}>
            {p.texto}
          </span>
        );
      })}
    </div>
  );
};

export const ReelTutorial: React.FC<PropsReelTutorial> = ({ escenas, audio, palabras, cortes, duracion, foto, pagina }) => {
  const { fps } = useVideoConfig();
  const frame = useCurrentFrame();
  const totalPasos = escenas.filter((e) => e.tipo === "paso").length;
  let paso = 0;
  return (
    <AbsoluteFill style={{ background: KRAFT }}>
      <Fondo />
      {escenas.map((e, i) => {
        const ini = cortes[i] ?? 0;
        const fin = cortes[i + 1] ?? duracion;
        const desde = Math.round(ini * fps);
        const largo = Math.max(1, Math.round((fin - ini) * fps));
        if (e.tipo === "paso") paso++;
        const n = paso;
        return (
          <Sequence key={i} from={desde} durationInFrames={largo}>
            {e.tipo === "gancho" ? <Gancho escena={e} foto={foto} /> : null}
            {e.tipo === "materiales" ? <Materiales escena={e} palabras={palabras} inicio={ini} duracion={fin - ini} /> : null}
            {e.tipo === "paso" ? <Paso escena={e} numero={n} total={totalPasos} /> : null}
            {e.tipo === "resultado" ? <Resultado escena={e} foto={foto} /> : null}
            {e.tipo === "cierre" ? <Cierre escena={e} /> : null}
          </Sequence>
        );
      })}
      <Subtitulos palabras={palabras} />
      {/* nombre de la página arriba */}
      <div style={{ position: "absolute", top: 90, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
        <div style={{ background: ROJO, color: "#fff", fontFamily: amatic, fontWeight: 700, fontSize: 64, padding: "0 40px", borderRadius: 40, transform: "rotate(-1.5deg)" }}>✂︎ {pagina}</div>
      </div>
      <div style={{ position: "absolute", left: 0, bottom: 0, height: 14, width: `${(frame / Math.max(1, duracion * fps)) * 100}%`, background: ROJO }} />
      {audio ? <Html5Audio src={staticFile(audio)} /> : null}
    </AbsoluteFill>
  );
};
