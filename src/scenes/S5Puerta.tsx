import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { Block, CameraRig, Dog, Lights, Mat } from "../three/parts";
import { Pill, Stage, Sticker, ease } from "./common";

// Hora del día mostrada en el reloj: de 8:00 a 17:55
const clock = (p: number) => {
  const mins = Math.round(8 * 60 + p * (9 * 60 + 55));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h}:${m.toString().padStart(2, "0")}`;
};

export const S5Puerta: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  const p = ease(frame, 10, durationInFrames - 30, 0, 1);
  const k = ease(frame, 0, durationInFrames, 0, 1);
  const scent = interpolate(p, [0, 1], [1, 0.12]); // tu olor se va debilitando
  // luz de la ventana: de mañana a atardecer
  const sun = interpolate(p, [0, 1], [0, 1]);

  return (
    <AbsoluteFill>
      <Stage sky={sun < 0.5 ? "#ffe9c9" : "#f7b58a"} skyBottom="#c98a68">
        <Lights warm />
        <CameraRig position={[6 - k * 1.2, 3.6, 7 - k * 1.2]} lookAt={[0.2, 1.5, -1]} />
        {/* piso de madera */}
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[30, 30]} />
          <Mat color="#b07a4a" />
        </mesh>
        {Array.from({ length: 12 }).map((_, i) => (
          <Block key={i} size={[0.04, 0.01, 30]} position={[-6 + i * 1.1, 0.005, 0]} color="#8f5f36" />
        ))}
        {/* pared y puerta */}
        <Block size={[20, 9, 0.3]} position={[0, 4.5, -3]} color="#f1d9b5" />
        <Block size={[2.4, 4.4, 0.2]} position={[0, 2.2, -2.8]} color="#6a3f24" />
        <Block size={[2.0, 4.0, 0.1]} position={[0, 2.0, -2.68]} color="#8b5432" />
        <mesh position={[0.75, 2.0, -2.58]}>
          <icosahedronGeometry args={[0.1, 0]} />
          <Mat color="#ffd23f" />
        </mesh>
        {/* ventana con color del cielo */}
        <Block size={[2.2, 2.2, 0.1]} position={[-4.2, 4.2, -2.8]} color="#ffffff" />
        <mesh position={[-4.2, 4.2, -2.72]}>
          <planeGeometry args={[1.9, 1.9]} />
          <meshBasicMaterial color={sun < 0.5 ? "#9fd8ff" : "#ff9a5c"} />
        </mesh>
        {/* tapete */}
        <Block size={[2.6, 0.04, 1.4]} position={[0, 0.02, -1.6]} color="#3c8d6a" />
        {/* tu olor junto a la puerta: nube que se encoge */}
        {Array.from({ length: 14 }).map((_, i) => {
          const a = i * 2.39 + t * 0.6;
          const r = 0.9 * scent + 0.2;
          return (
            <mesh
              key={i}
              position={[Math.cos(a) * r, 1.2 + Math.sin(a * 1.7) * 0.8 * scent + i * 0.12 * scent, -1.8 + Math.sin(a) * 0.4]}
              scale={0.28 * scent + 0.04}
            >
              <icosahedronGeometry args={[1, 0]} />
              <Mat color="#4dd6a8" emissive="#2fae86" opacity={0.25 + 0.6 * scent} />
            </mesh>
          );
        })}
        {/* perro sentado mirando la puerta */}
        <Dog t={t} position={[0.9, 0, 0.6]} rotationY={Math.PI / 2 + 0.35} sitting wagSpeed={4 + p * 10} sniff={0.4} />
      </Stage>
      <Pill text={`🕒 ${clock(p)}`} x={540} y={250} delay={0} />
      <Pill text={`Tu olor: ${Math.round(scent * 100)}%`} x={540} y={1620} delay={15} color="#4dd6a8" />
      <Sticker text="TE ESTÁ ESPERANDO" top={420} delay={Math.round(durationInFrames * 0.62)} size={100} />
    </AbsoluteFill>
  );
};
