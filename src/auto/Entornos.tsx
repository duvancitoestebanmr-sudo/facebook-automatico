import { Block, Building, Cloud, Mat, Tree } from "../three/parts";
import type { Entorno } from "./tipos";

export const CIELOS: Record<Entorno, { sky: string; skyBottom: string; warm: boolean }> = {
  parque: { sky: "#7cc8ff", skyBottom: "#d8f0ff", warm: false },
  calle: { sky: "#8fd3ff", skyBottom: "#e6f6ff", warm: false },
  casa: { sky: "#f7b58a", skyBottom: "#c98a68", warm: true },
  cocina: { sky: "#ffe7c7", skyBottom: "#ffd09a", warm: true },
  espacio: { sky: "#05061a", skyBottom: "#1d1547", warm: false },
  noche: { sky: "#0f1d45", skyBottom: "#3b2e6e", warm: false },
  cerebro: { sky: "#1a0b3d", skyBottom: "#5b1f6e", warm: false },
  cielo: { sky: "#3d8bff", skyBottom: "#ffd9a8", warm: true },
  navidad: { sky: "#0e2a2a", skyBottom: "#3a1f2e", warm: true },
  oceano: { sky: "#0b4f8a", skyBottom: "#1a9bc4", warm: false },
};

// Pez low-poly que nada de lado a lado
const Pez: React.FC<{ t: number; y: number; z: number; vel: number; fase: number; color: string; tam?: number }> = ({ t, y, z, vel, fase, color, tam = 1 }) => {
  const ida = Math.floor((t * vel + fase) / 2) % 2 === 0;
  const p = ((t * vel + fase) % 2) / 2;
  const x = ida ? -7 + 14 * p : 7 - 14 * p;
  return (
    <group position={[x, y + Math.sin(t * 2 + fase) * 0.3, z]} rotation={[0, ida ? 0 : Math.PI, Math.sin(t * 6 + fase) * 0.08]} scale={tam}>
      <mesh scale={[1, 0.6, 0.35]}>
        <icosahedronGeometry args={[0.6, 0]} />
        <Mat color={color} />
      </mesh>
      <mesh position={[-0.7, 0, 0]} rotation={[0, Math.sin(t * 10 + fase) * 0.4, Math.PI / 2]}>
        <coneGeometry args={[0.35, 0.5, 4]} />
        <Mat color={color} />
      </mesh>
      <mesh position={[0.35, 0.1, 0.2]} scale={0.07}>
        <icosahedronGeometry args={[1, 0]} />
        <meshBasicMaterial color="#111" />
      </mesh>
    </group>
  );
};

const Alga: React.FC<{ x: number; z: number; t: number; alto: number }> = ({ x, z, t, alto }) => (
  <group position={[x, 0, z]}>
    {Array.from({ length: alto }).map((_, i) => (
      <mesh key={i} position={[Math.sin(t * 1.5 + x + i * 0.6) * 0.15 * i, 0.45 + i * 0.75, 0]} rotation={[0, 0, Math.sin(t * 1.5 + x + i) * 0.15]}>
        <coneGeometry args={[0.28 - i * 0.03, 0.9, 5]} />
        <Mat color={i % 2 ? "#2f9e5a" : "#3dbb6c"} />
      </mesh>
    ))}
  </group>
);

const Oceano: React.FC<{ t: number }> = ({ t }) => (
  <>
    {/* bruma azul: lo lejano se pierde en el agua */}
    <fog attach="fog" args={["#1f8fc0", 7, 26]} />
    <mesh rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[60, 32]} />
      <Mat color="#e3d39f" />
    </mesh>
    {[
      [-5, -4, 4],
      [-3.2, -2, 3],
      [4.5, -3, 5],
      [7, -6, 4],
      [-8, -7, 5],
      [2.5, -8, 3],
    ].map(([x, z, a], i) => (
      <Alga key={i} x={x} z={z} t={t} alto={a} />
    ))}
    {[
      [-6, -3, 1.1, "#8a8f9c"],
      [5.5, -4.5, 1.4, "#7a7f8c"],
      [9, -2, 0.9, "#8a8f9c"],
    ].map(([x, z, s, c], i) => (
      <mesh key={i} position={[x as number, 0.4, z as number]} scale={[s as number, (s as number) * 0.7, s as number]}>
        <icosahedronGeometry args={[1, 0]} />
        <Mat color={c as string} />
      </mesh>
    ))}
    {/* coral */}
    {[0, 1, 2].map((i) => (
      <mesh key={i} position={[3 + i * 0.5, 0.6 + (i % 2) * 0.3, -2.5 - i * 0.3]} rotation={[0, 0, (i - 1) * 0.4]}>
        <cylinderGeometry args={[0.12, 0.18, 1.4 + (i % 2) * 0.5, 6]} />
        <Mat color="#ff7a8a" />
      </mesh>
    ))}
    <Pez t={t} y={3.0} z={-1} vel={0.22} fase={0} color="#ffb020" tam={1.2} />
    <Pez t={t} y={4.3} z={-3} vel={0.16} fase={1.3} color="#ff5f8f" tam={1.5} />
    <Pez t={t} y={2.0} z={-2} vel={0.28} fase={0.6} color="#4dd6ff" />
    <Pez t={t} y={5.4} z={-5} vel={0.12} fase={0.2} color="#ffd23f" tam={1.8} />
    {/* burbujas */}
    {Array.from({ length: 18 }).map((_, i) => {
      const f = ((t * 0.25 + i / 18) % 1 + 1) % 1;
      return (
        <mesh key={i} position={[-6 + ((i * 37) % 12) + Math.sin(t * 2 + i) * 0.3, 0.5 + f * 10, -2 - (i % 5)]} scale={0.08 + (i % 3) * 0.05}>
          <icosahedronGeometry args={[1, 1]} />
          <Mat color="#dff6ff" opacity={0.6} />
        </mesh>
      );
    })}
  </>
);

// Cerebro low-poly: dos hemisferios con surcos y chispas que viajan entre neuronas
const Cerebro: React.FC<{ t: number }> = ({ t }) => {
  const chispas = ["#ffd23f", "#4dd6ff", "#ff7ad9", "#7dffb0"];
  return (
    <group position={[0, 2.6, -0.5]} rotation={[0.1, t * 0.25, 0]} scale={0.62 + 0.02 * Math.sin(t * 3)}>
      {[-1, 1].map((lado) => (
        <group key={lado} position={[lado * 0.95, 0, 0]}>
          <mesh scale={[1.05, 1.25, 1.7]}>
            <icosahedronGeometry args={[1.5, 1]} />
            <Mat color="#ff9fb8" />
          </mesh>
          {Array.from({ length: 5 }).map((_, i) => (
            <mesh key={i} position={[lado * 0.35, 0.9 - i * 0.45, 0]} rotation={[0, Math.PI / 2, 0.3 * lado]} scale={[1.1, 0.5, 1.5]}>
              <torusGeometry args={[1.3, 0.09, 4, 14, Math.PI]} />
              <Mat color="#e5708f" />
            </mesh>
          ))}
        </group>
      ))}
      {Array.from({ length: 26 }).map((_, i) => {
        const fase = ((t * 0.8 + i / 26) % 1 + 1) % 1;
        const a = i * 2.39996;
        const r = 2.6 + fase * 1.6;
        const c = chispas[i % chispas.length];
        return (
          <mesh key={i} position={[Math.cos(a) * r, Math.sin(a * 1.3) * 1.8, Math.sin(a) * r * 0.8]} scale={0.1 * Math.sin(fase * Math.PI) + 0.02}>
            <icosahedronGeometry args={[1, 0]} />
            <Mat color={c} emissive={c} />
          </mesh>
        );
      })}
    </group>
  );
};

const Avion: React.FC<{ t: number }> = ({ t }) => {
  const x = -14 + ((t * 3) % 28);
  return (
    <group position={[x, 7.5, -10]} rotation={[0, 0, 0.05]}>
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.35, 0.25, 3.2, 8]} />
        <Mat color="#f4f6fb" />
      </mesh>
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[0.8, 0.08, 3.4]} />
        <Mat color="#d9dde8" />
      </mesh>
      <mesh position={[-1.4, 0.45, 0]}>
        <boxGeometry args={[0.5, 0.8, 0.08]} />
        <Mat color="#e0574a" />
      </mesh>
      {/* estela */}
      {Array.from({ length: 10 }).map((_, i) => (
        <mesh key={i} position={[-2 - i * 0.9, 0, 0]} scale={0.18 + i * 0.03}>
          <icosahedronGeometry args={[1, 0]} />
          <Mat color="#ffffff" opacity={Math.max(0.1, 0.8 - i * 0.07)} />
        </mesh>
      ))}
    </group>
  );
};

const Luces: React.FC<{ t: number; y: number; z: number; ancho: number }> = ({ t, y, z, ancho }) => {
  const colores = ["#ff4d4d", "#ffd23f", "#4dff88", "#4dc3ff", "#ff7ad9"];
  return (
    <>
      {Array.from({ length: 22 }).map((_, i) => {
        const x = -ancho / 2 + (ancho * i) / 21;
        const on = Math.sin(t * 4 + i * 1.7) > -0.3;
        const c = colores[i % colores.length];
        return (
          <mesh key={i} position={[x, y - 0.35 * Math.sin((i / 21) * Math.PI), z]} scale={on ? 0.16 : 0.1}>
            <icosahedronGeometry args={[1, 0]} />
            <Mat color={c} emissive={on ? c : undefined} />
          </mesh>
        );
      })}
    </>
  );
};

const Arbolito: React.FC<{ t: number; position: [number, number, number] }> = ({ t, position }) => (
  <group position={position}>
    <Block size={[0.4, 0.8, 0.4]} position={[0, 0.4, 0]} color="#6b4226" />
    {[0, 1, 2].map((i) => (
      <mesh key={i} position={[0, 1.4 + i * 1.0, 0]}>
        <coneGeometry args={[1.7 - i * 0.45, 1.6, 7]} />
        <Mat color={["#1f7a3f", "#249049", "#2ba554"][i]} />
      </mesh>
    ))}
    <mesh position={[0, 4.3, 0]} rotation={[0, t, 0]} scale={0.35}>
      <octahedronGeometry args={[1, 0]} />
      <Mat color="#ffd23f" emissive="#ffd23f" />
    </mesh>
    {Array.from({ length: 12 }).map((_, i) => {
      const a = i * 2.39996;
      const h = 1.1 + (i % 4) * 0.75;
      const r = 1.45 - (h - 1.1) * 0.38;
      const c = ["#ff4d4d", "#ffd23f", "#4dc3ff"][i % 3];
      return (
        <mesh key={i} position={[Math.cos(a) * r, h, Math.sin(a) * r]} scale={0.14}>
          <icosahedronGeometry args={[1, 0]} />
          <Mat color={c} emissive={Math.sin(t * 3 + i) > 0 ? c : undefined} />
        </mesh>
      );
    })}
  </group>
);

const Estrellas: React.FC<{ t: number }> = ({ t }) => (
  <>
    {Array.from({ length: 90 }).map((_, i) => {
      const a = i * 2.39996;
      const r = 14 + ((i * 37) % 10);
      const y = 2 + ((i * 53) % 18);
      const s = 0.05 + 0.04 * Math.abs(Math.sin(t * 2 + i));
      return (
        <mesh key={i} position={[Math.cos(a) * r, y, -Math.abs(Math.sin(a)) * r - 6]} scale={s}>
          <icosahedronGeometry args={[1, 0]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
      );
    })}
  </>
);

/** Escenario 3D. Los personajes van cerca del origen; x crece hacia la derecha. */
export const Escenario: React.FC<{ entorno: Entorno; t: number }> = ({ entorno, t }) => {
  switch (entorno) {
    case "parque":
    case "noche":
      return (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[60, 32]} />
            <Mat color={entorno === "noche" ? "#2f5d3a" : "#7ccf5a"} />
          </mesh>
          <Tree position={[-4, 0, -5]} scale={1.4} />
          <Tree position={[5, 0, -7]} scale={1.8} />
          <Tree position={[-8, 0, -2]} scale={1.2} />
          <Tree position={[9, 0, -3]} scale={1.3} />
          {entorno === "noche" ? (
            <>
              <Estrellas t={t} />
              <mesh position={[-5, 11, -20]}>
                <icosahedronGeometry args={[1.6, 1]} />
                <meshBasicMaterial color="#fff6c8" />
              </mesh>
            </>
          ) : (
            <>
              <Cloud position={[-3, 8, -12]} scale={1.6} />
              <Cloud position={[6, 9, -14]} scale={1.3} />
            </>
          )}
        </>
      );
    case "calle":
      return (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[10, -0.02, 0]}>
            <planeGeometry args={[80, 60]} />
            <Mat color="#7ccf5a" />
          </mesh>
          <Block size={[80, 0.05, 4]} position={[10, 0, 0.6]} color="#5b5f6b" />
          <Block size={[80, 0.2, 1.6]} position={[10, 0.1, -2.2]} color="#cfc7bb" />
          {Array.from({ length: 16 }).map((_, i) => (
            <Block key={i} size={[1.4, 0.06, 0.18]} position={[-10 + i * 3, 0.03, 1.4]} color="#ffffff" />
          ))}
          {Array.from({ length: 9 }).map((_, i) => (
            <Building
              key={i}
              position={[-10 + i * 4.2, 0, -6]}
              size={[3.2, 4 + ((i * 37) % 5), 3]}
              color={["#f2b880", "#e67a6e", "#8ecae6", "#f6d365", "#b5a1e6"][i % 5]}
            />
          ))}
          <Cloud position={[4, 10, -18]} scale={2} />
        </>
      );
    case "casa":
      return (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[30, 30]} />
            <Mat color="#b07a4a" />
          </mesh>
          <Block size={[20, 9, 0.3]} position={[0, 4.5, -3]} color="#f1d9b5" />
          <Block size={[2.4, 4.4, 0.2]} position={[-2.5, 2.2, -2.8]} color="#6a3f24" />
          <Block size={[2.0, 4.0, 0.1]} position={[-2.5, 2.0, -2.68]} color="#8b5432" />
          <Block size={[2.2, 2.2, 0.1]} position={[2.6, 4.2, -2.8]} color="#ffffff" />
          <mesh position={[2.6, 4.2, -2.72]}>
            <planeGeometry args={[1.9, 1.9]} />
            <meshBasicMaterial color="#9fd8ff" />
          </mesh>
          {/* sofá */}
          <Block size={[3.2, 0.9, 1.2]} position={[3.8, 0.45, -1.8]} color="#3fa7d6" />
          <Block size={[3.2, 1.0, 0.35]} position={[3.8, 1.2, -2.3]} color="#3592bb" />
          <Block size={[2.6, 0.04, 1.4]} position={[-2.5, 0.02, -1.6]} color="#3c8d6a" />
        </>
      );
    case "cocina":
      return (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[40, 40]} />
            <Mat color="#c9a27a" />
          </mesh>
          <Block size={[30, 14, 0.4]} position={[0, 7, -4]} color="#f6e2c4" />
          {Array.from({ length: 6 }).map((_, i) => (
            <Block key={i} size={[1.1, 1.1, 0.05]} position={[-2.75 + i * 1.1, 5, -3.78]} color={i % 2 ? "#ffffff" : "#9fd3e6"} />
          ))}
          <Block size={[10, 1.8, 2]} position={[0, 0.9, -2.8]} color="#7a5a43" />
          <Block size={[10.2, 0.2, 2.2]} position={[0, 1.85, -2.8]} color="#e8e1d6" />
          <mesh position={[2.5, 2.4, -2.8]}>
            <cylinderGeometry args={[0.7, 0.6, 0.9, 14]} />
            <Mat color="#d6453d" />
          </mesh>
        </>
      );
    case "espacio":
      return (
        <>
          <Estrellas t={t} />
          {/* planeta */}
          <mesh position={[-4, 6, -14]} rotation={[0.3, t * 0.2, 0]}>
            <icosahedronGeometry args={[3.2, 1]} />
            <Mat color="#e0794f" />
          </mesh>
          <mesh position={[-4, 6, -14]} rotation={[1.2, 0, 0.3]}>
            <torusGeometry args={[4.6, 0.25, 4, 32]} />
            <Mat color="#f3c98b" />
          </mesh>
          {/* superficie lunar */}
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[40, 24]} />
            <Mat color="#9b9bab" />
          </mesh>
          {Array.from({ length: 8 }).map((_, i) => (
            <mesh key={i} position={[-8 + i * 2.6, 0.02, -3 - (i % 3) * 2]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.4, 0.7, 12]} />
              <Mat color="#7d7d8c" />
            </mesh>
          ))}
        </>
      );
    case "cerebro":
      return <Cerebro t={t} />;
    case "oceano":
      return <Oceano t={t} />;
    case "cielo":
      return (
        <>
          {/* mar de nubes */}
          {Array.from({ length: 14 }).map((_, i) => (
            <Cloud key={i} position={[-12 + (i % 7) * 4 + ((t * 0.4) % 4), -2.6 - Math.floor(i / 7) * 0.8, -3 - Math.floor(i / 7) * 5]} scale={2} />
          ))}
          <mesh position={[6, 9, -22]}>
            <icosahedronGeometry args={[3, 1]} />
            <meshBasicMaterial color="#fff1b8" />
          </mesh>
          <Cloud position={[-5, 6, -14]} scale={1.4} />
          <Avion t={t} />
        </>
      );
    case "navidad":
      return (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[30, 30]} />
            <Mat color="#7a4a35" />
          </mesh>
          <Block size={[20, 9, 0.3]} position={[0, 4.5, -3.5]} color="#3d5a4a" />
          <Luces t={t} y={6.2} z={-3.3} ancho={14} />
          <Arbolito t={t} position={[-3.2, 0, -1.8]} />
          {[
            [-1.4, "#e0574a", "#ffd23f"],
            [-4.6, "#4dc3ff", "#ffffff"],
            [-2.2, "#ffd23f", "#e0574a"],
          ].map(([x, c, cinta], i) => (
            <group key={i} position={[x as number, 0.35, -0.6 + i * 0.3]}>
              <Block size={[0.8, 0.7, 0.8]} color={c as string} />
              <Block size={[0.82, 0.72, 0.16]} color={cinta as string} />
            </group>
          ))}
          {/* ventana con nieve */}
          <Block size={[2.6, 2.6, 0.1]} position={[3.4, 4.4, -3.3]} color="#ffffff" />
          <mesh position={[3.4, 4.4, -3.22]}>
            <planeGeometry args={[2.3, 2.3]} />
            <meshBasicMaterial color="#1b2d5e" />
          </mesh>
          {Array.from({ length: 12 }).map((_, i) => (
            <mesh key={i} position={[2.4 + (i % 4) * 0.65, 5.4 - (((t * 0.6 + i * 0.37) % 1) * 2), -3.15]} scale={0.06}>
              <icosahedronGeometry args={[1, 0]} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>
          ))}
        </>
      );
  }
};
