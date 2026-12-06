import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { Block, Building, CameraRig, Cloud, Dog, Lights, Mat, Tree } from "../three/parts";
import { Pill, Stage, Sticker } from "./common";

// Huella de pata: almohadilla + 3 dedos
const Paw: React.FC<{ position: [number, number, number]; glow: number }> = ({ position, glow }) => {
  const c = "#4dd6a8";
  return (
    <group position={position} rotation={[-Math.PI / 2, 0, -Math.PI / 2]}>
      <mesh>
        <circleGeometry args={[0.2, 12]} />
        <meshBasicMaterial color={c} transparent opacity={glow} />
      </mesh>
      {[-0.17, 0, 0.17].map((x, i) => (
        <mesh key={i} position={[x, 0.24 + (i === 1 ? 0.05 : 0), 0]}>
          <circleGeometry args={[0.08, 10]} />
          <meshBasicMaterial color={c} transparent opacity={glow} />
        </mesh>
      ))}
    </group>
  );
};

export const S4Calle: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  // el perro avanza por la calle (+X) siguiendo el rastro
  const dogX = interpolate(frame, [0, durationInFrames], [-6, 10]);
  const minutes = Math.round(interpolate(frame, [0, durationInFrames], [5, 120]));

  return (
    <AbsoluteFill>
      <Stage sky="#8fd3ff" skyBottom="#e6f6ff">
        <Lights />
        <CameraRig position={[dogX - 3, 3.4, 7]} lookAt={[dogX + 1.2, 0.8, -0.6]} />
        {/* pasto, andenes y calle */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[10, -0.02, 0]}>
          <planeGeometry args={[80, 60]} />
          <Mat color="#7ccf5a" />
        </mesh>
        <Block size={[80, 0.05, 4]} position={[10, 0, 0]} color="#5b5f6b" />
        <Block size={[80, 0.2, 1.6]} position={[10, 0.1, -2.8]} color="#cfc7bb" />
        <Block size={[80, 0.2, 1.6]} position={[10, 0.1, 2.8]} color="#cfc7bb" />
        {Array.from({ length: 16 }).map((_, i) => (
          <Block key={i} size={[1.4, 0.06, 0.18]} position={[-10 + i * 3, 0.03, 1.0]} color="#ffffff" />
        ))}
        {/* edificios */}
        {Array.from({ length: 9 }).map((_, i) => (
          <Building
            key={i}
            position={[-10 + i * 4.2, 0, -6.5]}
            size={[3.2, 4 + ((i * 37) % 5), 3]}
            color={["#f2b880", "#e67a6e", "#8ecae6", "#f6d365", "#b5a1e6"][i % 5]}
          />
        ))}
        {Array.from({ length: 9 }).map((_, i) => (
          <Tree key={i} position={[-8 + i * 4.2, 0.2, -3.4]} scale={0.8} />
        ))}
        <Cloud position={[4, 10, -18]} scale={2} />
        <Cloud position={[18, 11, -18]} scale={1.6} />
        {/* rastro: más viejo = más apagado */}
        {Array.from({ length: 26 }).map((_, i) => {
          const x = -8 + i * 1.05;
          const side = i % 2 ? 0.22 : -0.22;
          const age = Math.max(0, x - dogX); // las huellas por delante del perro se ven más débiles
          const glow = interpolate(age, [0, 14], [0.95, 0.08], { extrapolateRight: "clamp" });
          return <Paw key={i} position={[x, 0.07, -0.6 + side]} glow={glow} />;
        })}
        <Dog t={t} position={[dogX, 0, -0.6]} walk={1} noseDown={0.8} sniff={0.6} wagSpeed={8} />
      </Stage>
      <Sticker text="¿HACE CUÁNTO?" top={250} delay={95} />
      <Pill text={`⏱ hace ${minutes} min`} x={540} y={1600} delay={20} />
    </AbsoluteFill>
  );
};
