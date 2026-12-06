import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { Block, CameraRig, Lights, Mat } from "../three/parts";
import { Pill, Stage, ease } from "./common";

const RIBBONS = [
  { color: "#ff8a3d", phase: 0, label: "🥕 Zanahoria", appear: 55 },
  { color: "#b46cff", phase: 2.1, label: "🧅 Cebolla", appear: 82 },
  { color: "#f4f4f4", phase: 4.2, label: "🧂 Sal", appear: 108 },
];

const Ribbon: React.FC<{ color: string; phase: number; t: number; grow: number }> = ({ color, phase, t, grow }) => {
  const n = 34;
  return (
    <>
      {Array.from({ length: n }).map((_, i) => {
        const u = i / n;
        if (u > grow) return null;
        const y = 2.3 + u * 5.2;
        const a = phase + u * 7 + t * 1.6;
        const r = 0.35 + u * 1.5;
        return (
          <mesh key={i} position={[Math.cos(a) * r, y, Math.sin(a) * r]} scale={0.17 * (1 - u * 0.45)}>
            <icosahedronGeometry args={[1, 0]} />
            <Mat color={color} emissive={color} opacity={0.95} />
          </mesh>
        );
      })}
    </>
  );
};

export const S3Cocina: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  const k = ease(frame, 0, durationInFrames, 0, 1);

  return (
    <AbsoluteFill>
      <Stage sky="#ffe7c7" skyBottom="#ffd09a">
        <Lights warm />
        <CameraRig position={[Math.sin(k * 1.2) * 4, 5.5 + k * 1.5, 10 - k * 1.5]} lookAt={[0, 3.6, 0]} />
        {/* piso y pared */}
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[40, 40]} />
          <Mat color="#c9a27a" />
        </mesh>
        <Block size={[30, 14, 0.4]} position={[0, 7, -4]} color="#f6e2c4" />
        {Array.from({ length: 6 }).map((_, i) => (
          <Block key={i} size={[1.1, 1.1, 0.05]} position={[-2.75 + i * 1.1, 5, -3.78]} color={i % 2 ? "#ffffff" : "#9fd3e6"} />
        ))}
        {/* mesón */}
        <Block size={[8, 1.8, 3]} position={[0, 0.9, -1.8]} color="#7a5a43" />
        <Block size={[8.2, 0.2, 3.2]} position={[0, 1.85, -1.8]} color="#e8e1d6" />
        {/* estufa */}
        <Block size={[2.4, 2, 2.4]} position={[0, 1, 0]} color="#d8d8d8" />
        <Block size={[2.5, 0.12, 2.5]} position={[0, 2.03, 0]} color="#2c2c2c" />
        {/* olla */}
        <mesh position={[0, 2.6, 0]}>
          <cylinderGeometry args={[0.95, 0.85, 1.1, 14]} />
          <Mat color="#d6453d" />
        </mesh>
        <mesh position={[0, 3.13, 0]}>
          <cylinderGeometry args={[0.85, 0.85, 0.05, 14]} />
          <Mat color="#f0a04b" emissive="#b85a1f" />
        </mesh>
        <Block size={[0.5, 0.12, 0.15]} position={[1.15, 2.95, 0]} color="#2c2c2c" />
        <Block size={[0.5, 0.12, 0.15]} position={[-1.15, 2.95, 0]} color="#2c2c2c" />
        {RIBBONS.map((r) => (
          <Ribbon key={r.color} color={r.color} phase={r.phase} t={t} grow={ease(frame, r.appear - 30, r.appear + 25, 0, 1)} />
        ))}
      </Stage>
      <Pill text="🍲 Sopa" x={540} y={240} delay={20} />
      {RIBBONS.map((r, i) => (
        <Pill key={r.label} text={r.label} x={i === 1 ? 760 : 320} y={430 + i * 150} delay={r.appear} color="#FFD23F" />
      ))}
    </AbsoluteFill>
  );
};
