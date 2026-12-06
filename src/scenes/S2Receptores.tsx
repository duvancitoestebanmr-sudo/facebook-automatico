import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { CameraRig, Lights, Mat } from "../three/parts";
import { Pill, Stage, ease } from "./common";

const Dots: React.FC<{
  count: number;
  radius: number;
  dotSize: number;
  color: string;
  appearFrom: number;
  appearTo: number;
  frame: number;
}> = ({ count, radius, dotSize, color, appearFrom, appearTo, frame }) => (
  <>
    {Array.from({ length: count }).map((_, i) => {
      const r = radius * Math.sqrt((i + 0.5) / count);
      const a = i * 2.39996;
      const showAt = appearFrom + (i / count) * (appearTo - appearFrom);
      const s = interpolate(frame, [showAt, showAt + 6], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      if (s === 0) return null;
      return (
        <mesh key={i} position={[Math.cos(a) * r, Math.sin(a) * r, 0.12]} scale={dotSize * s}>
          <icosahedronGeometry args={[1, 0]} />
          <Mat color={color} emissive={color} />
        </mesh>
      );
    })}
  </>
);

const Disc: React.FC<{ radius: number; color: string; rim: string }> = ({ radius, color, rim }) => (
  <>
    <mesh rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[radius + 0.18, radius + 0.18, 0.3, 40]} />
      <Mat color={rim} />
    </mesh>
    <mesh position={[0, 0, 0.16]}>
      <circleGeometry args={[radius, 40]} />
      <Mat color={color} />
    </mesh>
  </>
);

export const S2Receptores: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const sway = Math.sin(frame / fps) * 0.12;
  const humanIn = spring({ frame, fps, config: { damping: 13 } });
  const dogIn = spring({ frame: frame - 85, fps, config: { damping: 12 } });
  const k = ease(frame, 0, durationInFrames, 0, 1);

  // contador de 0 a 300 millones
  const count = Math.round(
    interpolate(frame, [100, 170], [0, 300], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
  );

  return (
    <AbsoluteFill>
      <Stage sky="#2b2d6e" skyBottom="#6a3fa0">
        <Lights />
        <CameraRig position={[0, 0.6, 17 - 1.2 * k]} lookAt={[0, 0.6, 0]} />
        {/* Nariz humana */}
        <group position={[0, 3.4, 0]} rotation={[0.15, sway, 0]} scale={humanIn}>
          <Disc radius={1.0} color="#f6c7b6" rim="#d99a86" />
          <Dots count={6} radius={0.75} dotSize={0.12} color="#ff6b6b" appearFrom={8} appearTo={30} frame={frame} />
        </group>
        {/* Nariz del perro */}
        <group position={[0, -1.7, 0]} rotation={[0.15, -sway, 0]} scale={dogIn}>
          <Disc radius={2.6} color="#3a2a22" rim="#1b1b1b" />
          <Dots count={320} radius={2.45} dotSize={0.075} color="#ffd23f" appearFrom={100} appearTo={170} frame={frame} />
        </group>
      </Stage>
      <Pill text="👃 Tú: 6 millones" x={540} y={160} delay={10} />
      <Pill text={`🐶 Tu perro: ${count} millones`} x={540} y={1760} delay={90} color="#FFD23F" />
    </AbsoluteFill>
  );
};
