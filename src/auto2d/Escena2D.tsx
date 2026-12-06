import { useDuracionEscena } from "../auto/duracion";
// Escena en estilo 2D caricatura: mismo guion que la versión 3D, dibujado en SVG.
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { Pill, Sticker, ease } from "../scenes/common";
import { useApariencia } from "../auto/apariencia";
import { Cifra, Corazones, formatear, singular } from "../auto/EscenaAuto";
import type { EscenaGuion } from "../auto/tipos";
import { CIELOS_2D, Fondo2D } from "./Fondos2D";
import { EmojiProtagonista } from "../auto/EmojiProtagonista";
import { LINEA, Mascota, Persona } from "./Personajes2D";

const PISO = 1640; // y donde pisan los personajes

// Chispas y estrellitas que suben (listas, datos, olfateo)
export const Chispas: React.FC<{ t: number }> = ({ t }) => {
  const colores = ["#ff8a3d", "#b46cff", "#4dd6a8", "#ff5f8f", "#ffd23f"];
  return (
    <>
      {Array.from({ length: 18 }).map((_, i) => {
        const f = ((t * 0.35 + i / 18) % 1 + 1) % 1;
        const x = 100 + ((i * 263) % 880) + Math.sin(t * 2 + i) * 30;
        const y = 1500 - f * 1100;
        const s = 10 + 14 * Math.sin(f * Math.PI);
        const c = colores[i % colores.length];
        return i % 2 ? (
          <path
            key={i}
            d={`M ${x} ${y - s} L ${x + s * 0.35} ${y - s * 0.35} L ${x + s} ${y} L ${x + s * 0.35} ${y + s * 0.35} L ${x} ${y + s} L ${x - s * 0.35} ${y + s * 0.35} L ${x - s} ${y} L ${x - s * 0.35} ${y - s * 0.35} Z`}
            fill={c}
            opacity={Math.sin(f * Math.PI)}
          />
        ) : (
          <circle key={i} cx={x} cy={y} r={s * 0.5} fill={c} stroke={LINEA} strokeWidth={4} opacity={Math.sin(f * Math.PI)} />
        );
      })}
    </>
  );
};

// Movimiento de "cámara" (zoom y paneo del dibujo completo), distinto en cada escena
export const camara = (estilo: number, k: number) => {
  switch (estilo) {
    case 1: // empuje rápido (gancho)
      return `scale(${1.3 - 0.18 * k})`;
    case 2: // paneo de derecha a izquierda
      return `scale(1.18) translateX(${50 - 100 * k}px)`;
    case 3: // se aleja
      return `scale(${1.35 - 0.25 * k})`;
    case 4: // sube despacio
      return `scale(1.2) translateY(${60 - 110 * k}px)`;
    default: // se acerca
      return `scale(${1.05 + 0.18 * k})`;
  }
};
export const ROTACION = [2, 4, 3, 0];

export const Comparacion2D: React.FC<{ escena: EscenaGuion; fondo?: string }> = ({ escena, fondo = "linear-gradient(#2b2d6e, #6a3fa0)" }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const ap = useApariencia();
  const durationInFrames = useDuracionEscena();
  const c = escena.comparacion!;
  const max = Math.max(c.valorA, c.valorB, 1e-9);
  const aparecerB = Math.round(durationInFrames * 0.4);
  const wA = Math.max(70, 820 * (c.valorA / max)) * ease(frame, 5, 25, 0, 1);
  const wB = 820 * ease(frame, aparecerB, aparecerB + fps * 1.2, 0, 1);
  const cuentaB = interpolate(frame, [aparecerB, aparecerB + fps * 1.2], [0, c.valorB], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ background: fondo }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute" }}>
        <Chispas t={t} />
        <rect x={130} y={490} width={wA} height={170} rx={40} fill="#ff8fab" stroke={LINEA} strokeWidth={10} />
        <rect x={130} y={780} width={wB} height={170} rx={40} fill={ap.acento} stroke={LINEA} strokeWidth={10} />
        {wB > 200 ? (
          <text x={130 + wB - 30} y={888} textAnchor="end" fontFamily={ap.fuente} fontSize={64} fontWeight={700} fill={LINEA}>
            {`×${Math.max(1, Math.round(c.valorB / Math.max(c.valorA, 1e-9)))}`}
          </text>
        ) : null}
      </svg>
      <Pill text={`${c.etiquetaA}: ${formatear(c.valorA)} ${c.valorA === 1 ? singular(c.unidad) : c.unidad}`} x={540} y={410} delay={5} />
      <Pill text={`${c.etiquetaB}: ${formatear(cuentaB)} ${c.unidad}`} x={540} y={1040} delay={aparecerB} color="acento" />
    </AbsoluteFill>
  );
};

export const Escena2D: React.FC<{ escena: EscenaGuion; primera: boolean; indice?: number }> = ({ escena, primera, indice = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const ap = useApariencia();
  const durationInFrames = useDuracionEscena();
  const t = frame / fps;
  const k = ease(frame, 0, durationInFrames, 0, 1);

  if (escena.tipo === "comparacion" && escena.comparacion) return <Comparacion2D escena={escena} />;

  const [cieloArriba, cieloAbajo] = CIELOS_2D[escena.entorno] ?? CIELOS_2D.parque;
  const cierre = escena.tipo === "cierre";
  const gancho = escena.tipo === "gancho";
  const dato = escena.tipo === "dato" && escena.cifra;
  const kGancho = ease(frame, 0, fps * 1.2, 0, 1) * 0.7 + 0.3 * k;
  const estilo = gancho ? 1 : cierre ? 0 : ROTACION[(indice - 1 + 4 + ap.camara) % 4];
  const transform = camara(estilo, gancho ? kGancho : k);

  const camina = escena.accion === "caminar";
  const x = camina ? interpolate(frame, [0, durationInFrames], [-260, 260]) : 0;
  const salto = escena.accion === "saltar" ? -Math.abs(Math.sin(t * 5)) * 130 : 0;
  // con un dato o una lista, el personaje se hace a un lado y más pequeño para dejar sitio a los textos
  const apartado = dato || escena.tipo === "lista";
  const escala = apartado ? 0.85 : 1.25;
  const posX = apartado ? 300 : 540 + x;
  const mascota = escena.personaje === "perro" || escena.personaje === "gato";

  return (
    <AbsoluteFill style={{ background: `linear-gradient(${cieloArriba}, ${cieloAbajo})`, overflow: "hidden" }}>
      <AbsoluteFill style={{ transform, transformOrigin: "50% 72%" }}>
        <svg width={1080} height={1920} viewBox="0 0 1080 1920">
          <Fondo2D entorno={escena.entorno} t={t} />
          {cierre ? (
            <>
              <g transform={`translate(330 ${PISO}) scale(1.05)`}>
                <Persona t={t} accion="quieto" ola />
              </g>
              {mascota ? (
                <g transform={`translate(800 ${PISO + -Math.abs(Math.sin(t * 5)) * 110}) scale(-1 1)`}>
                  <Mascota t={t} accion="saltar" gato={escena.personaje === "gato"} />
                </g>
              ) : null}
            </>
          ) : escena.personaje === "persona" ? (
            <g transform={`translate(${posX} ${PISO + salto}) scale(${escala})`}>
              <Persona t={t} accion={escena.accion} />
            </g>
          ) : mascota ? (
            <g transform={`translate(${posX - (apartado ? 0 : 60)} ${PISO + salto}) scale(${escala})`}>
              <Mascota t={t} accion={escena.accion} gato={escena.personaje === "gato"} />
            </g>
          ) : null}
          {escena.tipo === "lista" || dato || escena.accion === "olfatear" ? <Chispas t={t} /> : null}
        </svg>
        {escena.personaje === "emoji" && escena.emoji ? (
          <EmojiProtagonista emoji={escena.emoji} t={t} accion={cierre ? "saltar" : escena.accion} avance={k} x={cierre ? 790 : apartado ? 800 : 540} piso={cierre ? PISO - 20 : PISO} tam={cierre ? 280 : apartado ? 240 : 400} />
        ) : null}
      </AbsoluteFill>
      {escena.rotulo ? (
        <Sticker text={escena.rotulo} top={210} size={escena.rotulo.length > 26 ? 88 : 104} instant={primera} delay={primera ? 0 : 6} />
      ) : null}
      {dato ? <Cifra valor={escena.cifra!.valor} unidad={escena.cifra!.unidad} /> : null}
      {escena.tipo === "lista"
        ? escena.items.slice(0, 4).map((item, i, arr) => (
            <Pill key={item} text={item} x={540} y={560 + i * 140} delay={Math.round(((i + 0.5) / arr.length) * durationInFrames * 0.85)} color="acento" />
          ))
        : null}
      {cierre ? (
        <>
          <Corazones />
          <Sticker text="Cuéntamelo en los comentarios 👇" top={1640} delay={Math.round(durationInFrames * 0.4)} size={58} color="#ffffff" rotate={0} />
        </>
      ) : null}
    </AbsoluteFill>
  );
};
