import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { Block, CameraRig, Dog, Lights, Mat, Person } from "../three/parts";
import { Stage, Sticker, ease } from "./common";

export const S6Llegada: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  const door = ease(frame, 0, 18, 0, 1.6); // la puerta se abre
  const personZ = ease(frame, 8, 45, -3.6, -1.2);
  const walking = frame < 45 ? 1 : 0;
  const jump = frame > 30 ? Math.abs(Math.sin((frame - 30) / 6)) * 0.9 : 0;
  const k = ease(frame, 0, durationInFrames, 0, 1);

  return (
    <AbsoluteFill>
      <Stage sky="#f7b58a" skyBottom="#c98a68">
        <Lights warm />
        <CameraRig position={[4.5 - k * 2, 2.8 + k * 4, 8 - k * 0.5]} lookAt={[0.7, 1.4, -0.5]} />
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[30, 30]} />
          <Mat color="#b07a4a" />
        </mesh>
        {/* pared con hueco de puerta */}
        <Block size={[9, 9, 0.3]} position={[-5.5, 4.5, -3]} color="#f1d9b5" />
        <Block size={[9, 9, 0.3]} position={[5.5, 4.5, -3]} color="#f1d9b5" />
        <Block size={[2, 4.6, 0.3]} position={[0, 6.7, -3]} color="#f1d9b5" />
        {/* exterior luminoso */}
        <mesh position={[0, 2.2, -3.4]}>
          <planeGeometry args={[2, 4.4]} />
          <meshBasicMaterial color="#ffd7a0" />
        </mesh>
        {/* puerta abriéndose sobre su bisagra */}
        <group position={[-1, 0, -2.8]} rotation={[0, door, 0]}>
          <Block size={[2.0, 4.4, 0.12]} position={[1, 2.2, 0]} color="#8b5432" />
        </group>
        <Block size={[2.6, 0.04, 1.4]} position={[0, 0.02, -1.6]} color="#3c8d6a" />
        <Person t={t} position={[0, 0, personZ]} walk={walking} wave={frame > 40 ? 1 : 0} />
        <Dog
          t={t}
          position={[1.4, 0, 0.5]}
          rotationY={2.3}
          jump={jump}
          wagSpeed={22}
          sniff={1}
        />
      </Stage>
      {/* corazones flotando */}
      {Array.from({ length: 8 }).map((_, i) => {
        const start = 30 + i * 9;
        if (frame < start) return null;
        const p = (frame - start) / 50;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: 430 + ((i * 97) % 260),
              top: 980 - p * 420,
              fontSize: 80,
              opacity: interpolate(p, [0, 0.2, 1], [0, 1, 0], { extrapolateRight: "clamp" }),
              transform: `rotate(${Math.sin(p * 6 + i) * 15}deg)`,
            }}
          >
            ❤️
          </div>
        );
      })}
      <Sticker text="¿TU PERRO HACE ESTO? 🐶" top={230} delay={Math.round(durationInFrames * 0.6)} size={100} />
      <Sticker
        text="Cuéntamelo en los comentarios 👇"
        top={1640}
        delay={Math.round(durationInFrames * 0.7)}
        size={58}
        color="#ffffff"
        rotate={0}
      />
    </AbsoluteFill>
  );
};
