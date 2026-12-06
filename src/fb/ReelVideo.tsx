// Reel 1080x1920 con clips de video reales (Pixabay) en cada escena, voz, subtítulos
// y el diseño de la página (scrapbook para Manualidades, revista para Moda).
import { AbsoluteFill, CalculateMetadataFunction, Html5Audio, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { loadFont as fuenteTitulo } from "@remotion/google-fonts/AmaticSC";
import { loadFont as fuenteRevista } from "@remotion/google-fonts/PlayfairDisplay";
import { loadFont as fuenteSans } from "@remotion/google-fonts/Montserrat";
import { loadFont as fuenteManga } from "@remotion/google-fonts/Bangers";
import { loadFont as fuenteJapon } from "@remotion/google-fonts/DelaGothicOne";
import { fontFamily } from "../font";
import type { Guion, Palabra } from "../auto/tipos";
import type { Tema } from "./Diapositiva";

const amatic = fuenteTitulo("normal", { weights: ["700"], subsets: ["latin", "latin-ext"] }).fontFamily;
const playfair = fuenteRevista("normal", { weights: ["700", "900"], subsets: ["latin", "latin-ext"] }).fontFamily;
const bangers = fuenteManga("normal", { weights: ["400"], subsets: ["latin", "latin-ext"] }).fontFamily;
const delaGothic = fuenteJapon("normal", { weights: ["400"] }).fontFamily;
const montserrat = fuenteSans("normal", { weights: ["500", "800"], subsets: ["latin", "latin-ext"] }).fontFamily;

export const FPS_REEL = 30;

export type Clip = { url: string; duracion: number } | null;

export type PropsReelVideo = {
  guion: Guion;
  audio: string | null;
  palabras: Palabra[];
  cortes: number[];
  duracion: number;
  clips: Clip[]; // uno por escena
  diseno: "simple" | "scrapbook" | "revista" | "anime";
  pagina: string;
  tema: Tema;
};

export const REEL_VIDEO_EJEMPLO: PropsReelVideo = {
  guion: {
    tema: "ejemplo",
    titulo: "Ejemplo",
    descripcion: "",
    hashtags: [],
    escenas: [
      { tipo: "gancho", voz: "Esta estrella cuesta menos de lo que crees.", rotulo: "⭐ CON PALITOS DE HELADO", entorno: "casa", personaje: "ninguno", accion: "quieto", items: [], comparacion: null, cifra: null, emoji: "⭐" },
    ],
  },
  audio: null,
  palabras: [
    { texto: "Esta", inicio: 0.1, fin: 0.4 },
    { texto: "estrella", inicio: 0.4, fin: 0.9 },
    { texto: "cuesta", inicio: 0.9, fin: 1.3 },
    { texto: "menos", inicio: 1.3, fin: 1.7 },
  ],
  cortes: [0],
  duracion: 3,
  clips: [null],
  diseno: "scrapbook",
  pagina: "Crea tus manualidades",
  tema: { fondo: ["#b33a3a", "#e0794d"], texto: "#fffaf0", acento: "#fff07a", tarjeta: "rgba(0,0,0,0.15)" },
};

export const metadatosReelVideo: CalculateMetadataFunction<PropsReelVideo> = ({ props }) => ({
  durationInFrames: Math.max(30, Math.round(props.duracion * FPS_REEL)),
});

const ROJO = "#b8322a";
const ORO = "#c39a5b";

// ---------- Una escena: clip real con zoom suave ----------
const Escena: React.FC<{ clip: Clip; duracion: number; emoji: string | null; tema: Tema; indice: number }> = ({ clip, duracion, emoji, tema, indice }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const total = Math.max(1, duracion * fps);
  const zoom = interpolate(frame, [0, total], indice % 2 ? [1.12, 1.02] : [1.02, 1.12], { extrapolateRight: "clamp" });
  const entrada = interpolate(frame, [0, 8], [0, 1], { extrapolateRight: "clamp" });
  // Si el clip es más corto que la escena, va un poco más lento para no quedarse quieto
  const velocidad = clip ? Math.max(0.5, Math.min(1, clip.duracion / duracion)) : 1;
  return (
    <AbsoluteFill style={{ opacity: entrada, background: `linear-gradient(160deg, ${tema.fondo[0]}, ${tema.fondo[1]})` }}>
      {clip ? (
        <AbsoluteFill style={{ transform: `scale(${zoom})` }}>
          <OffthreadVideo src={clip.url} muted playbackRate={velocidad} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        </AbsoluteFill>
      ) : (
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", fontSize: 360, transform: `scale(${zoom})` }}>{emoji ?? "✨"}</AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

// ---------- Rótulo de cada escena, con el estilo de la página ----------
const Rotulo: React.FC<{ texto: string; diseno: PropsReelVideo["diseno"]; tema: Tema }> = ({ texto, diseno, tema }) => {
  const frame = useCurrentFrame();
  const sube = interpolate(frame, [0, 10], [40, 0], { extrapolateRight: "clamp" });
  const op = interpolate(frame, [0, 10], [0, 1], { extrapolateRight: "clamp" });
  if (!texto) return null;
  const base: React.CSSProperties = { position: "absolute", top: 230, left: 70, right: 70, display: "flex", justifyContent: "center", transform: `translateY(${sube}px)`, opacity: op };
  if (diseno === "scrapbook") {
    return (
      <div style={base}>
        <div style={{ position: "relative", background: "#fffdf6", padding: "18px 40px 10px", transform: "rotate(-2deg)", boxShadow: "0 12px 30px rgba(0,0,0,0.35)", fontFamily: amatic, fontWeight: 700, fontSize: 92, color: ROJO, textAlign: "center", lineHeight: 1 }}>
          <div style={{ position: "absolute", top: -26, left: "50%", marginLeft: -90, width: 180, height: 46, background: "repeating-linear-gradient(45deg, #e0a526 0 16px, rgba(255,255,255,0.4) 16px 24px)", transform: "rotate(3deg)", opacity: 0.9 }} />
          {texto}
        </div>
      </div>
    );
  }
  if (diseno === "anime") {
    return (
      <div style={{ ...base, flexDirection: "column", alignItems: "center", gap: 6 }}>
        <div style={{ background: "#111", transform: "skewX(-10deg) rotate(-2deg)", padding: "14px 40px", border: "6px solid #fff", boxShadow: "10px 10px 0 #ff2e88" }}>
          <div style={{ transform: "skewX(10deg)", fontFamily: bangers, fontSize: 104, letterSpacing: 3, color: "#ffe600", textAlign: "center", lineHeight: 1, textShadow: "4px 4px 0 #ff2e88" }}>{texto}</div>
        </div>
      </div>
    );
  }
  if (diseno === "revista") {
    return (
      <div style={{ ...base, flexDirection: "column", alignItems: "center", gap: 18 }}>
        <div style={{ width: 110, height: 5, background: ORO }} />
        <div style={{ fontFamily: playfair, fontWeight: 900, fontSize: 84, color: "#fff", textAlign: "center", lineHeight: 1.05, textShadow: "0 6px 24px rgba(0,0,0,0.6)" }}>{texto}</div>
      </div>
    );
  }
  return (
    <div style={base}>
      <div style={{ background: tema.tarjeta, borderRadius: 30, padding: "16px 34px", fontFamily, fontWeight: 700, fontSize: 70, color: tema.texto, textAlign: "center" }}>{texto}</div>
    </div>
  );
};

// ---------- Líneas de velocidad estilo manga al empezar cada escena ----------
const LineasManga: React.FC = () => {
  const frame = useCurrentFrame();
  const op = interpolate(frame, [0, 3, 12], [0, 0.9, 0], { extrapolateRight: "clamp" });
  if (op <= 0) return null;
  const rayos = Array.from({ length: 48 }, (_, i) => i * 7.5);
  return (
    <AbsoluteFill style={{ opacity: op }}>
      <svg width="1080" height="1920" viewBox="-540 -960 1080 1920">
        {rayos.map((a, i) => {
          const r = (a * Math.PI) / 180;
          const ancho = i % 3 === 0 ? 0.035 : 0.018;
          const x1 = Math.cos(r) * 2000, y1 = Math.sin(r) * 2000;
          const x2 = Math.cos(r + ancho) * 2000, y2 = Math.sin(r + ancho) * 2000;
          const ix = Math.cos(r) * 380, iy = Math.sin(r) * 520;
          return <polygon key={i} points={`${ix},${iy} ${x1},${y1} ${x2},${y2}`} fill="#fff" />;
        })}
      </svg>
    </AbsoluteFill>
  );
};

// ---------- Subtítulos: grupos de pocas palabras, la palabra dicha resaltada ----------
const Subtitulos: React.FC<{ palabras: Palabra[]; diseno: PropsReelVideo["diseno"]; acento: string }> = ({ palabras, diseno, acento }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  // Grupos de hasta 4 palabras que se cortan en los signos de puntuación
  const grupos: Palabra[][] = [];
  let g: Palabra[] = [];
  for (const p of palabras) {
    g.push(p);
    if (g.length >= 4 || /[.,!?…]$/.test(p.texto)) {
      grupos.push(g);
      g = [];
    }
  }
  if (g.length) grupos.push(g);
  const actual = grupos.find((gr, i) => t >= gr[0].inicio - 0.05 && t < (grupos[i + 1]?.[0].inicio ?? gr[gr.length - 1].fin + 0.6));
  if (!actual) return null;
  const color = diseno === "anime" ? "#00e5ff" : diseno === "scrapbook" ? "#fff07a" : diseno === "revista" ? "#f2b5c8" : acento;
  return (
    <div style={{ position: "absolute", left: 60, right: 60, bottom: 330, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "6px 24px" }}>
      {actual.map((p, i) => {
        const dicha = t >= p.inicio && t < p.fin + 0.05;
        return (
          <span key={i} style={{ fontFamily: montserrat, fontWeight: 800, fontSize: 70, color: dicha ? color : "#fff", textTransform: "uppercase", WebkitTextStroke: "3px rgba(0,0,0,0.85)", paintOrder: "stroke", textShadow: "0 6px 18px rgba(0,0,0,0.7)" }}>
            {p.texto}
          </span>
        );
      })}
    </div>
  );
};

export const ReelVideo: React.FC<PropsReelVideo> = ({ guion, audio, palabras, cortes, duracion, clips, diseno, pagina, tema }) => {
  const { fps } = useVideoConfig();
  const frame = useCurrentFrame();
  const progreso = frame / Math.max(1, duracion * fps);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {guion.escenas.map((e, i) => {
        const ini = cortes[i] ?? 0;
        const fin = cortes[i + 1] ?? duracion;
        const desde = Math.round(ini * fps);
        const largo = Math.max(1, Math.round((fin - ini) * fps));
        return (
          <Sequence key={i} from={desde} durationInFrames={largo}>
            <Escena clip={clips[i] ?? null} duracion={fin - ini} emoji={e.emoji ?? null} tema={tema} indice={i} />
            {/* sombras para que el texto se lea sobre cualquier video */}
            <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0) 30%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.65) 100%)" }} />
            {diseno === "anime" ? <LineasManga /> : null}
            <Rotulo texto={e.rotulo} diseno={diseno} tema={tema} />
          </Sequence>
        );
      })}
      <Subtitulos palabras={palabras} diseno={diseno} acento={tema.acento} />
      {/* marco y nombre de la página */}
      {diseno === "scrapbook" ? <AbsoluteFill style={{ border: "26px solid #e9d8bd", boxShadow: "inset 0 0 0 4px rgba(184,50,42,0.6)" }} /> : null}
      {diseno === "anime" ? (
        <>
          {/* katakana "anime" vertical y marco neón */}
          <div style={{ position: "absolute", right: 34, top: 560, writingMode: "vertical-rl", fontFamily: delaGothic, fontSize: 92, color: "rgba(255,255,255,0.18)", letterSpacing: 10 }}>アニメ</div>
          <AbsoluteFill style={{ boxShadow: "inset 0 0 0 10px #ff2e88, inset 0 0 60px rgba(0,229,255,0.45)" }} />
        </>
      ) : null}
      <div style={{ position: "absolute", bottom: 120, left: 0, right: 0, textAlign: "center", fontFamily: diseno === "revista" ? montserrat : fontFamily, fontWeight: 500, fontSize: 32, letterSpacing: diseno === "revista" ? 8 : 1, color: "rgba(255,255,255,0.9)", textShadow: "0 2px 8px rgba(0,0,0,0.8)" }}>
        {diseno === "revista" ? pagina.toUpperCase() : diseno === "scrapbook" ? `✂︎ ${pagina}` : pagina}
      </div>
      <div style={{ position: "absolute", left: 0, bottom: 0, height: 10, width: `${progreso * 100}%`, background: diseno === "scrapbook" ? ROJO : diseno === "revista" ? ORO : diseno === "anime" ? "#00e5ff" : tema.acento }} />
      {audio ? <Html5Audio src={staticFile(audio)} /> : null}
    </AbsoluteFill>
  );
};
