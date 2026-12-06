// Protagonista "emoji": un animal u objeto grande, tipo sticker, que flota y se mueve.
// Se usa igual en los tres estilos (3D, 2D y garabato).
import { AbsoluteFill } from "remotion";
import type { Accion } from "./tipos";

export const EmojiProtagonista: React.FC<{
  emoji: string;
  t: number;
  accion: Accion;
  x?: number; // centro horizontal (px)
  piso?: number; // y donde "apoya" (px)
  tam?: number; // tamaño de la letra (px)
  espejo?: boolean;
  avance?: number; // 0→1 a lo largo de la escena (para "caminar")
}> = ({ emoji, t, accion, x = 540, piso = 1640, tam = 380, espejo, avance = 0 }) => {
  const camina = accion === "caminar";
  const dx = camina ? -260 + 520 * avance : 0;
  const flota = Math.sin(t * 2.4) * 18;
  const salto = accion === "saltar" ? -Math.abs(Math.sin(t * 5)) * 150 : 0;
  const giro = camina ? Math.sin(t * 9) * 8 : accion === "olfatear" ? Math.sin(t * 14) * 6 : Math.sin(t * 1.8) * 5;
  // se "aplasta" un poco al caer, como un dibujo animado
  const aplasta = accion === "saltar" ? 1 - 0.12 * Math.max(0, Math.cos(t * 10)) : 1 + 0.03 * Math.sin(t * 4.8);
  const borde = 7;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          left: x + dx - 160,
          top: piso - 20,
          width: 320,
          height: 40,
          borderRadius: "50%",
          background: "rgba(0,0,0,0.16)",
          transform: `scale(${1 - Math.abs(salto) / 400})`,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: x + dx,
          top: piso - tam * 0.62 + flota + salto,
          fontSize: tam,
          lineHeight: 1,
          transform: `translate(-50%, -50%) rotate(${giro}deg) scale(${espejo ? -1 : 1}, ${aplasta})`,
          transformOrigin: "50% 90%",
          filter: `drop-shadow(${borde}px 0 0 #fff) drop-shadow(-${borde}px 0 0 #fff) drop-shadow(0 ${borde}px 0 #fff) drop-shadow(0 -${borde}px 0 #fff) drop-shadow(0 14px 12px rgba(0,0,0,0.3))`,
        }}
      >
        {emoji}
      </div>
    </AbsoluteFill>
  );
};
