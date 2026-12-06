import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { CameraRig, Cloud, Dog, Lights, Mat, Tree } from "../three/parts";
import { Stage, Sticker, ease } from "./common";

const SmellParticles: React.FC<{ t: number; target: [number, number, number] }> = ({ t, target }) => {
  const colors = ["#ff8a3d", "#b46cff", "#4dd6a8", "#ff5f8f", "#ffd23f"];
  return (
    <>
      {Array.from({ length: 26 }).map((_, i) => {
        const phase = ((t * 0.45 + i / 26) % 1 + 1) % 1; // 0 → 1 viaja hacia la nariz
        const angle = i * 2.39;
        const r = 2.4 * (1 - phase);
        const x = target[0] + 2.2 * (1 - phase) + Math.cos(angle) * 0.4 * (1 - phase);
        const y = target[1] + Math.sin(angle) * r * 0.5 + Math.sin(t * 3 + i) * 0.1;
        const z = target[2] + Math.cos(angle) * r;
        const s = 0.07 * Math.sin(phase * Math.PI) + 0.01;
        return (
          <mesh key={i} position={[x, y, z]} scale={s}>
            <icosahedronGeometry args={[1, 0]} />
            <Mat color={colors[i % colors.length]} emissive={colors[i % colors.length]} />
          </mesh>
        );
      })}
    </>
  );
};

export const S1Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  const k = ease(frame, 0, durationInFrames, 0, 1);
  const nose: [number, number, number] = [1.68, 1.43, 0];

  return (
    <AbsoluteFill>
      <Stage sky="#7cc8ff" skyBottom="#d8f0ff">
        <Lights />
        <CameraRig
          position={[5.2 - 1.4 * k, 3.0 - 1.0 * k, 8 - 3.6 * k]}
          lookAt={[0.6 + 0.7 * k, 1.1 + 0.2 * k, 0]}
        />
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[40, 32]} />
          <Mat color="#7ccf5a" />
        </mesh>
        <Dog t={t} sniff={1} wagSpeed={12} />
        <SmellParticles t={t} target={nose} />
        <Tree position={[-4, 0, -5]} scale={1.4} />
        <Tree position={[5, 0, -7]} scale={1.8} />
        <Tree position={[-8, 0, -2]} scale={1.2} />
        <Cloud position={[-3, 8, -12]} scale={1.6} />
        <Cloud position={[6, 9, -14]} scale={1.3} />
      </Stage>
      <Sticker text="Y NO ES MAGIA…" top={230} size={112} color="#ffffff" until={39} instant />
      <Sticker text="¡ES SU NARIZ! 👃" top={230} size={100} delay={39} />
    </AbsoluteFill>
  );
};
