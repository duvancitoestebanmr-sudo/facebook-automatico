import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { Block, CameraRig, Dog, Lights, Mat } from "../three/parts";
import { Pill, Stage, Sticker, ease } from "./common";

// Gancho: el perro mira fijo la puerta justo antes de que llegues.
export const S0Gancho: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  const k = ease(frame, 0, durationInFrames, 0, 1);
  const mins = 57 + Math.floor(ease(frame, 0, durationInFrames, 0, 2.99));

  return (
    <AbsoluteFill>
      <Stage sky="#f7b58a" skyBottom="#c98a68">
        <Lights warm />
        {/* empuje lento de cámara hacia el perro y la puerta */}
        <CameraRig position={[8.6 - k * 1.2, 3.0 - k * 0.2, 3.4 - k * 0.5]} lookAt={[0.5, 1.6, -1]} />
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[30, 30]} />
          <Mat color="#b07a4a" />
        </mesh>
        <Block size={[20, 9, 0.3]} position={[0, 4.5, -3]} color="#f1d9b5" />
        <Block size={[2.4, 4.4, 0.2]} position={[0, 2.2, -2.8]} color="#6a3f24" />
        <Block size={[2.0, 4.0, 0.1]} position={[0, 2.0, -2.68]} color="#8b5432" />
        <mesh position={[0.75, 2.0, -2.58]}>
          <icosahedronGeometry args={[0.1, 0]} />
          <Mat color="#ffd23f" />
        </mesh>
        <Block size={[2.6, 0.04, 1.4]} position={[0, 0.02, -1.6]} color="#3c8d6a" />
        <Dog t={t} position={[0.9, 0, -0.3]} rotationY={Math.PI / 2 + 0.35} sitting wagSpeed={14} sniff={0.5} />
      </Stage>
      <Sticker text="TU PERRO SABE A QUÉ HORA LLEGAS" top={210} size={100} instant />
      <Pill text={`🕒 17:${mins}`} x={540} y={1640} delay={0} />
    </AbsoluteFill>
  );
};
