import { useApariencia } from "../auto/apariencia";
// Escena estilo "monitos garabateados": papel blanco, trazo negro a mano y toques de color.
// Las líneas "tiemblan" un poco (como animación dibujada a mano) con un filtro que cambia cada 4 fotogramas.
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { Pill, Sticker, ease } from "../scenes/common";
import { Cifra, Corazones } from "../auto/EscenaAuto";
import { useDuracionEscena } from "../auto/duracion";
import { Chispas, Comparacion2D, ROTACION, camara } from "../auto2d/Escena2D";
import type { EscenaGuion } from "../auto/tipos";
import { Dibujo, PAPEL, PISO_G } from "./Dibujos";
import { Mascotita, Monito } from "./Monitos";
import { EmojiProtagonista } from "../auto/EmojiProtagonista";

export const EscenaGarabato: React.FC<{ escena: EscenaGuion; primera: boolean; indice?: number }> = ({ escena, primera, indice = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const durationInFrames = useDuracionEscena();
  const ap = useApariencia();
  const t = frame / fps;
  const k = ease(frame, 0, durationInFrames, 0, 1);

  if (escena.tipo === "comparacion" && escena.comparacion) {
    return <Comparacion2D escena={escena} fondo="#fbfaf4" />;
  }

  const cierre = escena.tipo === "cierre";
  const gancho = escena.tipo === "gancho";
  const dato = escena.tipo === "dato" && escena.cifra;
  const kGancho = ease(frame, 0, fps * 1.2, 0, 1) * 0.7 + 0.3 * k;
  const estilo = gancho ? 1 : cierre ? 0 : ROTACION[(indice - 1 + 4 + ap.camara) % 4];
  const transform = camara(estilo, gancho ? kGancho : k);

  const camina = escena.accion === "caminar";
  const x = camina ? interpolate(frame, [0, durationInFrames], [-240, 240]) : 0;
  const salto = escena.accion === "saltar" ? -Math.abs(Math.sin(t * 5)) * 120 : 0;
  const apartado = dato || escena.tipo === "lista";
  const escala = apartado ? 0.8 : 1.15;
  const posX = apartado ? 290 : 540 + x;
  const mascota = escena.personaje === "perro" || escena.personaje === "gato";
  const id = `garabato-${indice}`;
  const semilla = Math.floor(frame / 4) % 7;

  return (
    <AbsoluteFill style={{ background: PAPEL[escena.entorno] ?? "#fbfaf4", overflow: "hidden" }}>
      <AbsoluteFill style={{ transform, transformOrigin: "50% 72%" }}>
        <svg width={1080} height={1920} viewBox="0 0 1080 1920">
          <defs>
            <filter id={id} x="-5%" y="-5%" width="110%" height="110%">
              <feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves={2} seed={semilla} />
              <feDisplacementMap in="SourceGraphic" scale={7} />
            </filter>
          </defs>
          <g filter={`url(#${id})`}>
            <Dibujo entorno={escena.entorno} t={t} />
            {cierre ? (
              <>
                <g transform={`translate(330 ${PISO_G}) scale(1.05)`}>
                  <Monito t={t} accion="quieto" entorno={escena.entorno} ola />
                </g>
                {mascota ? (
                  <g transform={`translate(820 ${PISO_G - Math.abs(Math.sin(t * 5)) * 100}) scale(-0.95 0.95)`}>
                    <Mascotita t={t} accion="saltar" gato={escena.personaje === "gato"} />
                  </g>
                ) : null}
              </>
            ) : escena.personaje === "ninguno" ? (
              // sin protagonista: un monito pequeño abajo, pensando o sorprendido
              <g transform={`translate(${dato ? 820 : 230} ${PISO_G}) scale(0.72)`}>
                <Monito t={t} accion={dato ? "saltar" : "esperar"} entorno={escena.entorno} cara={dato ? "sorpresa" : undefined} />
              </g>
            ) : escena.personaje === "persona" ? (
              <g transform={`translate(${posX} ${PISO_G + salto}) scale(${escala})`}>
                <Monito t={t} accion={escena.accion} entorno={escena.entorno} cara={gancho ? "sorpresa" : undefined} />
              </g>
            ) : mascota ? (
              <g transform={`translate(${posX - (apartado ? 0 : 60)} ${PISO_G + salto}) scale(${escala * 1.1})`}>
                <Mascotita t={t} accion={escena.accion} gato={escena.personaje === "gato"} />
              </g>
            ) : null}
          </g>
          {escena.tipo === "lista" || dato ? <Chispas t={t} /> : null}
        </svg>
        {escena.personaje === "emoji" && escena.emoji ? (
          <EmojiProtagonista emoji={escena.emoji} t={t} accion={cierre ? "saltar" : escena.accion} avance={k} x={cierre ? 800 : apartado ? 800 : 540} piso={PISO_G} tam={cierre ? 280 : apartado ? 240 : 400} />
        ) : null}
      </AbsoluteFill>
      {escena.rotulo ? <Sticker text={escena.rotulo} top={210} size={escena.rotulo.length > 26 ? 88 : 104} instant={primera} delay={primera ? 0 : 6} /> : null}
      {dato ? <Cifra valor={escena.cifra!.valor} unidad={escena.cifra!.unidad} /> : null}
      {escena.tipo === "lista"
        ? escena.items.slice(0, 4).map((item, i, arr) => (
            <Pill key={item} text={item} x={540} y={560 + i * 140} delay={Math.round(((i + 0.5) / arr.length) * durationInFrames * 0.85)} color="acento" />
          ))
        : null}
      {cierre ? (
        <>
          <Corazones />
          <Sticker text="Cuéntamelo en los comentarios 👇" top={1720} delay={Math.round(durationInFrames * 0.4)} size={58} color="#ffffff" rotate={0} />
        </>
      ) : null}
    </AbsoluteFill>
  );
};
