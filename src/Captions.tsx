import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { EMPHASIS, FPS, SCENES } from "./timeline";
import { fontFamily } from "./font";

type Word = { text: string; start: number; end: number };

// Reparte las palabras de cada frase dentro de su tramo real de voz, según su largo.
const buildWords = (): Word[] => {
  const words: Word[] = [];
  SCENES.forEach((scene) => {
    scene.voz.forEach(([from, to, text]) => {
      const tokens = text.split(/\s+/).filter(Boolean);
      const weights = tokens.map((t) => t.replace(/[^\p{L}\p{N}]/gu, "").length + 2);
      const total = weights.reduce((a, b) => a + b, 0);
      const span = (to - from) * FPS;
      let cursor = from * FPS;
      tokens.forEach((t, j) => {
        const d = (weights[j] / total) * span;
        // la última palabra de la frase se queda un poco más en pantalla
        const hold = j === tokens.length - 1 ? 0.3 * FPS : 0;
        words.push({ text: t, start: cursor, end: cursor + d + hold });
        cursor += d;
      });
    });
  });
  return words;
};

const WORDS = buildWords();

const clean = (w: string) =>
  w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

export const Captions: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const idx = WORDS.findLastIndex((w) => frame >= w.start && frame < w.end);
  if (idx === -1) return null;
  const word = WORDS[idx];
  const pop = spring({ frame: frame - word.start, fps, config: { damping: 12, mass: 0.5 } });
  const scale = interpolate(pop, [0, 1], [0.7, 1]);
  const emph = EMPHASIS.has(clean(word.text));
  const display = word.text.replace(/[.,:…]+$/g, "").replace(/\.\.\./g, "");

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          top: 1180,
          fontFamily,
          fontWeight: 700,
          fontSize: 118,
          color: emph ? "#FFD23F" : "#FFFFFF",
          WebkitTextStroke: "14px #111",
          paintOrder: "stroke fill",
          textShadow: "0 10px 0 rgba(0,0,0,0.35)",
          transform: `scale(${scale})`,
          letterSpacing: 1,
        }}
      >
        {display}
      </div>
    </AbsoluteFill>
  );
};
