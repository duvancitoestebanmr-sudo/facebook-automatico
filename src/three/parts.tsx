import { useThree } from "@react-three/fiber";
import { useLayoutEffect } from "react";
import * as THREE from "three";

type V3 = [number, number, number];

// Material low-poly mate
export const Mat: React.FC<{ color: string; emissive?: string; opacity?: number }> = ({
  color,
  emissive,
  opacity = 1,
}) => (
  <meshStandardMaterial
    color={color}
    flatShading
    roughness={0.85}
    metalness={0}
    emissive={emissive ?? "#000"}
    emissiveIntensity={emissive ? 0.9 : 0}
    transparent={opacity < 1}
    opacity={opacity}
  />
);

export const Block: React.FC<{
  size: V3;
  position?: V3;
  rotation?: V3;
  color: string;
}> = ({ size, position = [0, 0, 0], rotation = [0, 0, 0], color }) => (
  <mesh position={position} rotation={rotation}>
    <boxGeometry args={size} />
    <Mat color={color} />
  </mesh>
);

// Cámara controlada por fotograma (sin useFrame, para que el render sea determinista)
export const CameraRig: React.FC<{ position: V3; lookAt: V3; fov?: number }> = ({
  position,
  lookAt,
  fov = 40,
}) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => {
    camera.position.set(...position);
    camera.fov = fov;
    camera.updateProjectionMatrix();
    camera.lookAt(new THREE.Vector3(...lookAt));
  });
  return null;
};

export const Lights: React.FC<{ warm?: boolean }> = ({ warm }) => (
  <>
    <hemisphereLight args={[warm ? "#fff2dc" : "#dff1ff", "#7a6a55", 1.3]} />
    <directionalLight position={[6, 10, 6]} intensity={1.6} color={warm ? "#ffe2b8" : "#ffffff"} />
    <directionalLight position={[-6, 4, -4]} intensity={0.4} color="#bcd7ff" />
  </>
);

export const Shadow: React.FC<{ position?: V3; radius?: number; opacity?: number }> = ({
  position = [0, 0.01, 0],
  radius = 1,
  opacity = 0.25,
}) => (
  <mesh position={position} rotation={[-Math.PI / 2, 0, 0]}>
    <circleGeometry args={[radius, 24]} />
    <meshBasicMaterial color="#000" transparent opacity={opacity} depthWrite={false} />
  </mesh>
);

/**
 * Perro low-poly mirando hacia +X.
 * t: tiempo en segundos (para animaciones cíclicas)
 */
export const Dog: React.FC<{
  t: number;
  position?: V3;
  rotationY?: number;
  scale?: number;
  wagSpeed?: number;
  sniff?: number; // 0..1 intensidad de olfateo
  noseDown?: number; // 0..1 baja la cabeza al suelo
  jump?: number; // altura extra
  walk?: number; // 0..1 intensidad de caminar
  sitting?: boolean;
  gato?: boolean; // misma base, con colores y orejas de gato
}> = ({
  t,
  position = [0, 0, 0],
  rotationY = 0,
  scale = 1,
  wagSpeed = 10,
  sniff = 0,
  noseDown = 0,
  jump = 0,
  walk = 0,
  sitting = false,
  gato = false,
}) => {
  const fur = gato ? "#9aa3ad" : "#d99a5b";
  const dark = gato ? "#5d6670" : "#8a5530";
  const light = gato ? "#eceff2" : "#f3d4a8";
  const wag = Math.sin(t * wagSpeed) * 0.6;
  const sniffBob = Math.sin(t * 22) * 0.035 * sniff;
  const headTilt = noseDown * 0.55;
  const step = Math.sin(t * 9) * 0.45 * walk;
  const bodyTilt = sitting ? 0.45 : 0;

  return (
    <group position={[position[0], position[1] + jump, position[2]]} rotation={[0, rotationY, 0]} scale={scale}>
      <Shadow radius={1.1} opacity={0.22 / (1 + jump)} position={[0, -jump + 0.01, 0]} />
      <group rotation={[0, 0, bodyTilt]} position={[0, sitting ? 0.15 : 0, 0]}>
        {/* cuerpo */}
        <Block size={[1.5, 0.75, 0.75]} position={[0, 0.95, 0]} color={fur} />
        <Block size={[1.1, 0.2, 0.6]} position={[0.05, 0.6, 0]} color={light} />
        {/* cola */}
        <group position={[-0.75, 1.15, 0]} rotation={[gato ? wag * 0.4 : wag, 0, gato ? 0.15 : 0.7]}>
          <Block size={[0.12, gato ? 0.9 : 0.6, 0.12]} position={[0, gato ? 0.45 : 0.3, 0]} color={dark} />
        </group>
        {/* patas traseras */}
        <group position={[-0.5, 0.65, 0.25]} rotation={[0, 0, sitting ? -1.2 : -step]}>
          <Block size={[0.24, 0.65, 0.24]} position={[0, -0.32, 0]} color={fur} />
        </group>
        <group position={[-0.5, 0.65, -0.25]} rotation={[0, 0, sitting ? -1.2 : step]}>
          <Block size={[0.24, 0.65, 0.24]} position={[0, -0.32, 0]} color={fur} />
        </group>
      </group>
      {/* patas delanteras */}
      <group position={[0.5, 0.65, 0.25]} rotation={[0, 0, step]}>
        <Block size={[0.24, 0.65, 0.24]} position={[0, -0.32, 0]} color={fur} />
      </group>
      <group position={[0.5, 0.65, -0.25]} rotation={[0, 0, -step]}>
        <Block size={[0.24, 0.65, 0.24]} position={[0, -0.32, 0]} color={fur} />
      </group>
      {/* cabeza */}
      <group position={[0.8, 1.45 + (sitting ? 0.25 : 0) + sniffBob, 0]} rotation={[0, 0, -headTilt]}>
        <Block size={[0.7, 0.65, 0.7]} position={[0.1, 0, 0]} color={fur} />
        {/* hocico */}
        <Block size={gato ? [0.16, 0.22, 0.36] : [0.45, 0.32, 0.45]} position={[gato ? 0.48 : 0.62, -0.12, 0]} color={light} />
        {/* nariz */}
        <mesh position={[gato ? 0.58 : 0.86, (gato ? -0.06 : -0.02) + sniffBob, 0]} scale={1 + sniff * 0.15 * Math.abs(Math.sin(t * 11))}>
          <boxGeometry args={gato ? [0.06, 0.08, 0.12] : [0.12, 0.14, 0.2]} />
          <meshStandardMaterial color={gato ? "#e88a9a" : "#1b1b1b"} roughness={0.3} />
        </mesh>
        {/* ojos */}
        <Block size={[0.06, 0.13, 0.1]} position={[0.46, 0.13, 0.19]} color="#1b1b1b" />
        <Block size={[0.06, 0.13, 0.1]} position={[0.46, 0.13, -0.19]} color="#1b1b1b" />
        {/* orejas */}
        {gato ? (
          <>
            {[0.22, -0.22].map((z) => (
              <mesh key={z} position={[0.05, 0.45, z]}>
                <coneGeometry args={[0.15, 0.32, 4]} />
                <Mat color={dark} />
              </mesh>
            ))}
            {/* bigotes */}
            <Block size={[0.02, 0.02, 0.8]} position={[0.56, -0.12, 0]} color="#f5f5f5" />
            <Block size={[0.02, 0.02, 0.8]} position={[0.56, -0.18, 0]} rotation={[0.15, 0, 0]} color="#f5f5f5" />
          </>
        ) : (
          <>
            <Block size={[0.22, 0.45, 0.12]} position={[-0.05, 0.05, 0.42]} rotation={[0.25 + Math.sin(t * 6) * 0.08 * walk, 0, 0]} color={dark} />
            <Block size={[0.22, 0.45, 0.12]} position={[-0.05, 0.05, -0.42]} rotation={[-0.25 - Math.sin(t * 6) * 0.08 * walk, 0, 0]} color={dark} />
            {/* lengua */}
            <Block size={[0.12, 0.04, 0.14]} position={[0.62, -0.3, 0]} color="#e86a7a" />
          </>
        )}
      </group>
      {/* collar */}
      <Block size={[0.16, 0.22, 0.78]} position={[0.62, 1.18, 0]} rotation={[0, 0, -0.5]} color="#e0393e" />
    </group>
  );
};

/** Persona de bloques mirando hacia +Z */
export const Person: React.FC<{
  t: number;
  position?: V3;
  rotationY?: number;
  walk?: number;
  wave?: number;
}> = ({ t, position = [0, 0, 0], rotationY = 0, walk = 0, wave = 0 }) => {
  const step = Math.sin(t * 8) * 0.5 * walk;
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <Shadow radius={0.7} />
      {/* piernas */}
      <group position={[0.18, 1.0, 0]} rotation={[step, 0, 0]}>
        <Block size={[0.3, 1.0, 0.3]} position={[0, -0.5, 0]} color="#2f3e66" />
      </group>
      <group position={[-0.18, 1.0, 0]} rotation={[-step, 0, 0]}>
        <Block size={[0.3, 1.0, 0.3]} position={[0, -0.5, 0]} color="#2f3e66" />
      </group>
      {/* torso */}
      <Block size={[0.8, 0.95, 0.42]} position={[0, 1.5, 0]} color="#3fa7d6" />
      {/* brazos */}
      <group position={[0.52, 1.92, 0]} rotation={[-step, 0, wave * (2.4 + Math.sin(t * 12) * 0.3)]}>
        <Block size={[0.24, 0.9, 0.24]} position={[0, -0.42, 0]} color="#3fa7d6" />
        <Block size={[0.22, 0.2, 0.22]} position={[0, -0.92, 0]} color="#f0c49b" />
      </group>
      <group position={[-0.52, 1.92, 0]} rotation={[step, 0, 0]}>
        <Block size={[0.24, 0.9, 0.24]} position={[0, -0.42, 0]} color="#3fa7d6" />
        <Block size={[0.22, 0.2, 0.22]} position={[0, -0.92, 0]} color="#f0c49b" />
      </group>
      {/* cabeza */}
      <Block size={[0.6, 0.6, 0.6]} position={[0, 2.32, 0]} color="#f0c49b" />
      <Block size={[0.64, 0.2, 0.64]} position={[0, 2.66, -0.02]} color="#3b2516" />
      <Block size={[0.08, 0.1, 0.04]} position={[0.13, 2.36, 0.31]} color="#1b1b1b" />
      <Block size={[0.08, 0.1, 0.04]} position={[-0.13, 2.36, 0.31]} color="#1b1b1b" />
      <Block size={[0.22, 0.05, 0.04]} position={[0, 2.18, 0.31]} color="#a0463c" />
    </group>
  );
};

export const Tree: React.FC<{ position: V3; scale?: number }> = ({ position, scale = 1 }) => (
  <group position={position} scale={scale}>
    <Block size={[0.3, 1, 0.3]} position={[0, 0.5, 0]} color="#7a5133" />
    <mesh position={[0, 1.7, 0]}>
      <icosahedronGeometry args={[0.9, 0]} />
      <Mat color="#4caf50" />
    </mesh>
  </group>
);

export const Building: React.FC<{ position: V3; size: V3; color: string }> = ({ position, size, color }) => (
  <group position={position}>
    <Block size={size} position={[0, size[1] / 2, 0]} color={color} />
    {Array.from({ length: Math.floor(size[1] / 1.4) }).map((_, i) => (
      <Block
        key={i}
        size={[size[0] * 0.7, 0.45, size[2] + 0.02]}
        position={[0, 1 + i * 1.4, 0]}
        color="#bfe3f2"
      />
    ))}
  </group>
);

export const Cloud: React.FC<{ position: V3; scale?: number }> = ({ position, scale = 1 }) => (
  <group position={position} scale={scale}>
    {[
      [0, 0, 0, 1],
      [0.9, -0.2, 0, 0.75],
      [-0.9, -0.25, 0, 0.7],
      [0.3, 0.45, 0, 0.7],
    ].map(([x, y, z, r], i) => (
      <mesh key={i} position={[x, y, z]}>
        <icosahedronGeometry args={[r, 0]} />
        <Mat color="#ffffff" />
      </mesh>
    ))}
  </group>
);
