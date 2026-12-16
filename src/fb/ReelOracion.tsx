import { loadFont } from "@remotion/google-fonts/Montserrat";
import { AbsoluteFill, Audio, CalculateMetadataFunction, Img, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import type { Palabra } from "../auto/tipos";

// Oración de la mañana: fondos de naturaleza, fecha arriba y subtítulos grandes
const { fontFamily } = loadFont("normal", { weights: ["800", "900"], subsets: ["latin"] });
export const FPS_ORACION = 30;
export type PropsReelOracion = { audio: string; palabras: Palabra[]; cortes: number[]; duracion: number; fondos: string[]; fecha: string; titulo?: string };
export const REEL_ORACION_EJEMPLO: PropsReelOracion = { audio: "", palabras: [{ texto: "Amén.", inicio: 0, fin: 1 }], cortes: [0], duracion: 3, fondos: [], fecha: "Lunes 14 de diciembre" };
export const metadatosReelOracion: CalculateMetadataFunction<PropsReelOracion> = ({ props }) => ({ durationInFrames: Math.ceil(props.duracion * FPS_ORACION) });

const Fondo: React.FC<{ src: string; largo: number }> = ({ src, largo }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ transform: `scale(${interpolate(f, [0, largo], [1, 1.12])})` }}>
      {src.endsWith(".jpg") ? (
        <Img src={staticFile(src)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "center top" }} />
      ) : (
        <OffthreadVideo muted src={staticFile(src)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      )}
    </AbsoluteFill>
  );
};

// Grupos de 1 a 4 palabras, cortando en la puntuación
const agrupar = (ps: Palabra[]) => {
  const grupos: Palabra[][] = [[]];
  for (const p of ps) {
    const g = grupos[grupos.length - 1];
    g.push(p);
    if (g.length === 4 || /[.,?!]$/.test(p.texto)) grupos.push([]);
  }
  return grupos.filter((g) => g.length);
};

export const ReelOracion: React.FC<PropsReelOracion> = ({ audio, palabras, cortes, duracion, fondos, fecha, titulo = "ORACIÓN DE LA MAÑANA" }) => {
  // Con imágenes, el texto va abajo para no tapar el rostro
  const conImagen = fondos[0]?.endsWith(".jpg");
  const t = useCurrentFrame() / FPS_ORACION;
  const grupos = agrupar(palabras);
  const g = [...grupos].reverse().find((x) => t >= x[0].inicio - 0.05) ?? grupos[0];
  return (
    <AbsoluteFill style={{ background: "black", fontFamily, color: "white", textShadow: "0 5px 22px rgba(0,0,0,.9)" }}>
      {fondos.map((src, i) => {
        const desde = Math.round((cortes[i] ?? 0) * FPS_ORACION);
        const largo = Math.max(1, Math.round((cortes[i + 1] ?? duracion) * FPS_ORACION) - desde);
        return <Sequence key={i} from={desde} durationInFrames={largo}><Fondo src={src} largo={largo} /></Sequence>;
      })}
      <AbsoluteFill style={{ background: "rgba(0,0,0,0.38)" }} />
      <AbsoluteFill style={{ justifyContent: conImagen ? "flex-end" : "center", alignItems: "center", padding: conImagen ? "0 110px 460px" : "0 110px" }}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "0 24px", textAlign: "center", fontSize: 88, fontWeight: 900, lineHeight: 1.2, textTransform: "uppercase" }}>
          {g?.map((p, i) => (
            <span key={i} style={{ color: t >= p.inicio && t < p.fin ? "#FFD23F" : "white" }}>{p.texto}</span>
          ))}
        </div>
      </AbsoluteFill>
      <AbsoluteFill style={{ alignItems: "center", paddingTop: 230 }}>
        <div style={{ fontSize: 46, fontWeight: 800, letterSpacing: 6 }}>{titulo}</div>
        <div style={{ marginTop: 28, background: "white", color: "#3B2A14", textShadow: "none", borderRadius: 60, padding: "14px 46px", fontSize: 58, fontWeight: 900 }}>{fecha}</div>
      </AbsoluteFill>
      {audio ? <Audio src={staticFile(audio)} /> : null}
    </AbsoluteFill>
  );
};
