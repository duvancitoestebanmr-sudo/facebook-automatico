import { useDuracionEscena } from "./duracion";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { CameraRig, Dog, Lights, Mat, Person } from "../three/parts";
import { Pill, Stage, Sticker, ease } from "../scenes/common";
import { useApariencia } from "./apariencia";
import { CIELOS, Escenario } from "./Entornos";
import { EmojiProtagonista } from "./EmojiProtagonista";
import type { Accion, EscenaGuion, Personaje } from "./tipos";

const Protagonista: React.FC<{ personaje: Personaje; accion: Accion; t: number; x: number }> = ({
  personaje,
  accion,
  t,
  x,
}) => {
  const jump = accion === "saltar" ? Math.abs(Math.sin(t * 5)) * 0.8 : 0;
  if (personaje === "ninguno" || personaje === "emoji") return null; // el emoji se dibuja encima, fuera del 3D
  if (personaje === "persona") {
    return <Person t={t} position={[x, jump, 0]} rotationY={0.7} walk={accion === "caminar" ? 1 : 0} wave={accion === "saltar" ? 1 : 0} />;
  }
  return (
    <Dog
      t={t}
      gato={personaje === "gato"}
      position={[x, 0, 0]}
      jump={jump}
      walk={accion === "caminar" ? 1 : 0}
      sniff={accion === "olfatear" ? 1 : 0.3}
      noseDown={accion === "olfatear" ? 0.6 : 0}
      scale={personaje === "gato" ? 0.85 : 1}
      wagSpeed={accion === "saltar" ? 20 : accion === "esperar" ? 4 : 10}
    />
  );
};

const Particulas: React.FC<{ t: number }> = ({ t }) => {
  const colores = ["#ff8a3d", "#b46cff", "#4dd6a8", "#ff5f8f", "#ffd23f"];
  return (
    <>
      {Array.from({ length: 22 }).map((_, i) => {
        const fase = ((t * 0.35 + i / 22) % 1 + 1) % 1;
        const a = i * 2.39 + t;
        return (
          <mesh
            key={i}
            position={[Math.cos(a) * 2.2, 0.6 + fase * 4.5, Math.sin(a) * 1.6]}
            scale={0.09 * Math.sin(fase * Math.PI) + 0.01}
          >
            <icosahedronGeometry args={[1, 0]} />
            <Mat color={colores[i % colores.length]} emissive={colores[i % colores.length]} />
          </mesh>
        );
      })}
    </>
  );
};

export const formatear = (n: number) => Math.round(n).toLocaleString("es-ES");
// "presas" → "presa", "palabras" → "palabra", "millones" → "millón"
export const singular = (u: string) => (u.endsWith("ones") ? u.slice(0, -4) + "ón" : u.endsWith("s") ? u.slice(0, -1) : u);

const Comparacion: React.FC<{ escena: EscenaGuion }> = ({ escena }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const durationInFrames = useDuracionEscena();
  const c = escena.comparacion!;
  const max = Math.max(c.valorA, c.valorB, 1e-9);
  const rA = 0.5 + 2.0 * Math.sqrt(c.valorA / max);
  const rB = 0.5 + 2.0 * Math.sqrt(c.valorB / max);
  const aparecerB = Math.round(durationInFrames * 0.4);
  const inA = ease(frame, 0, 15, 0, 1);
  const inB = ease(frame, aparecerB, aparecerB + 15, 0, 1);
  const cuentaB = interpolate(frame, [aparecerB, aparecerB + fps * 1.5], [0, c.valorB], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const sway = Math.sin(frame / fps) * 0.12;
  const k = ease(frame, 0, durationInFrames, 0, 1);
  const disco = (r: number, color: string, borde: string, puntos: string, n: number) => (
    <>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[r + 0.15, r + 0.15, 0.3, 40]} />
        <Mat color={borde} />
      </mesh>
      <mesh position={[0, 0, 0.16]}>
        <circleGeometry args={[r, 40]} />
        <Mat color={color} />
      </mesh>
      {Array.from({ length: n }).map((_, i) => {
        const rr = (r - 0.15) * Math.sqrt((i + 0.5) / n);
        const a = i * 2.39996;
        return (
          <mesh key={i} position={n === 1 ? [0, 0, 0.2] : [Math.cos(a) * rr, Math.sin(a) * rr, 0.2]} scale={Math.min(0.32, r / Math.sqrt(n) / 2.2)}>
            <icosahedronGeometry args={[1, 0]} />
            <Mat color={puntos} emissive={puntos} />
          </mesh>
        );
      })}
    </>
  );
  // Con cantidades pequeñas se dibuja exactamente un punto por unidad; si no, a escala
  const exacto = max <= 240 && Number.isInteger(c.valorA) && Number.isInteger(c.valorB);
  const nA = exacto ? Math.max(1, c.valorA) : Math.max(3, Math.round(240 * (c.valorA / max)));
  const nB = exacto ? Math.max(1, c.valorB) : Math.max(3, Math.round(240 * (c.valorB / max)));
  return (
    <AbsoluteFill>
      <Stage sky="#2b2d6e" skyBottom="#6a3fa0">
        <Lights />
        <CameraRig position={[0, 0.6, 17 - 1.2 * k]} lookAt={[0, 0.6, 0]} />
        <group position={[0, 3.4, 0]} rotation={[0.15, sway, 0]} scale={inA}>
          {disco(Math.min(rA, 1.3), "#f6c7b6", "#d99a86", "#ff6b6b", Math.min(nA, 120))}
        </group>
        <group position={[0, -1.7, 0]} rotation={[0.15, -sway, 0]} scale={inB}>
          {disco(Math.max(rB, 1.0), "#3a2a22", "#1b1b1b", "#ffd23f", nB)}
        </group>
      </Stage>
      <Pill text={`${c.etiquetaA}: ${formatear(c.valorA)} ${c.valorA === 1 ? singular(c.unidad) : c.unidad}`} x={540} y={160} delay={5} />
      <Pill text={`${c.etiquetaB}: ${formatear(cuentaB)} ${c.unidad}`} x={540} y={1760} delay={aparecerB} color="acento" />
    </AbsoluteFill>
  );
};

export const Corazones: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <>
      {Array.from({ length: 8 }).map((_, i) => {
        const start = 15 + i * 9;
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
            }}
          >
            ❤️
          </div>
        );
      })}
    </>
  );
};

// Cifra grande que cuenta hacia arriba (escena "dato")
const formatoCifra = (n: number, decimales: number) => {
  const [ent, dec] = n.toFixed(decimales).split(".");
  return ent.replace(/\B(?=(\d{3})+(?!\d))/g, ".") + (dec ? `,${dec}` : "");
};

export const Cifra: React.FC<{ valor: number; unidad: string }> = ({ valor, unidad }) => {
  const frame = useCurrentFrame();
  const ap = useApariencia();
  const { fps } = useVideoConfig();
  const decimales = Number.isInteger(valor) ? 0 : 1;
  const cuenta = ease(frame, 4, 4 + fps * 1.3, 0, valor);
  const llego = frame >= 4 + fps * 1.3;
  const golpe = llego ? 1 + 0.12 * Math.exp(-(frame - (4 + fps * 1.3)) / 5) : 1;
  const entra = ease(frame, 0, 8, 0, 1);
  const texto = formatoCifra(cuenta, decimales);
  return (
    <AbsoluteFill style={{ alignItems: "center", pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          top: 470,
          textAlign: "center",
          fontFamily: ap.fuente,
          fontWeight: 700,
          transform: `scale(${entra * golpe})`,
        }}
      >
        <div
          style={{
            fontSize: texto.length > 7 ? 190 : 250,
            lineHeight: 1,
            color: ap.acento,
            WebkitTextStroke: "20px #111",
            paintOrder: "stroke fill",
            textShadow: "0 16px 0 rgba(0,0,0,0.35)",
          }}
        >
          {texto}
        </div>
        <div
          style={{
            fontSize: 96,
            color: "#fff",
            WebkitTextStroke: "14px #111",
            paintOrder: "stroke fill",
            marginTop: 10,
            opacity: ease(frame, 10, 20, 0, 1),
          }}
        >
          {unidad}
        </div>
      </div>
    </AbsoluteFill>
  );
};

type V3 = [number, number, number];

// Movimiento de cámara distinto en cada escena para que la imagen nunca se sienta quieta
const camara = (estilo: number, k: number, x: number, foco: number): { position: V3; lookAt: V3 } => {
  const mira: V3 = [x, foco, 0];
  switch (estilo) {
    case 1: // empuje frontal rápido (ganchos)
      return { position: [x + 0.8, foco + 1.2, 13 - 4 * k], lookAt: mira };
    case 2: {
      // órbita alrededor del protagonista
      const a = -0.7 + 1.4 * k;
      return { position: [x + Math.sin(a) * 8, foco + 1.6, Math.cos(a) * 8], lookAt: mira };
    }
    case 3: // picado: baja desde arriba
      return { position: [x + 1, foco + 8 - 4.5 * k, 6.5], lookAt: [x, foco - 0.4, 0] };
    case 4: // contrapicado: desde abajo, deslizándose
      return { position: [x - 4 + 2.5 * k, 0.4, 7 - 1.5 * k], lookAt: [x, foco + 0.9, 0] };
    default: // diagonal clásica
      return { position: [x + 5.6 - 1.4 * k, foco + 1.8 - 0.8 * k, 8.5 - 2.2 * k], lookAt: [x + 0.6, foco, 0] };
  }
};
const ROTACION = [2, 4, 3, 0];

export const EscenaAuto: React.FC<{ escena: EscenaGuion; primera: boolean; indice?: number }> = ({ escena, primera, indice = 0 }) => {
  const frame = useCurrentFrame();
  const ap = useApariencia();
  const { fps } = useVideoConfig();
  const durationInFrames = useDuracionEscena();
  const t = frame / fps;
  const k = ease(frame, 0, durationInFrames, 0, 1);

  if (escena.tipo === "comparacion" && escena.comparacion) {
    return <Comparacion escena={escena} />;
  }

  const cielo = CIELOS[escena.entorno] ?? CIELOS.parque;
  const camina = escena.accion === "caminar";
  const x = camina ? interpolate(frame, [0, durationInFrames], [-2.5, 2.5]) : 0;
  const cierre = escena.tipo === "cierre";
  const dato = escena.tipo === "dato" && escena.cifra;
  const foco = escena.entorno === "cerebro" ? 2.6 : escena.entorno === "cielo" ? 3 : escena.entorno === "oceano" ? 2.2 : 1.2;
  // el gancho entra con un empuje rápido (en 1 segundo) para atrapar desde el primer fotograma
  const kGancho = ease(frame, 0, fps * 1.2, 0, 1) * 0.7 + 0.3 * k;
  const estilo = escena.tipo === "gancho" ? 1 : cierre ? 0 : ROTACION[(indice - 1 + 4 + ap.camara) % 4];
  const cam = camara(estilo, escena.tipo === "gancho" ? kGancho : k, x, foco);
  if (cierre) cam.position[1] += 3 * k;

  return (
    <AbsoluteFill>
      <Stage sky={cielo.sky} skyBottom={cielo.skyBottom}>
        <Lights warm={cielo.warm} />
        <CameraRig position={cam.position} lookAt={cam.lookAt} />
        <Escenario entorno={escena.entorno} t={t} />
        {cierre ? (
          <>
            <Person t={t} position={[-1.2, 0, -0.8]} rotationY={0.5} wave={1} />
            {escena.personaje === "gato" || escena.personaje === "perro" ? (
              <Dog
                t={t}
                gato={escena.personaje === "gato"}
                scale={escena.personaje === "gato" ? 0.85 : 1}
                position={[1.0, 0, 0.6]}
                rotationY={2.4}
                jump={Math.abs(Math.sin(t * 5)) * 0.9}
                wagSpeed={22}
                sniff={1}
              />
            ) : null}
          </>
        ) : (
          <Protagonista personaje={escena.personaje} accion={escena.accion} t={t} x={x} />
        )}
        {escena.tipo === "lista" || escena.tipo === "dato" || escena.accion === "olfatear" ? <Particulas t={t} /> : null}
      </Stage>
      {escena.personaje === "emoji" && escena.emoji ? (
        <EmojiProtagonista
          emoji={escena.emoji}
          t={t}
          accion={cierre ? "saltar" : escena.accion}
          avance={k}
          x={cierre ? 790 : dato || escena.tipo === "lista" ? 820 : 540}
          piso={cierre ? 1560 : dato || escena.tipo === "lista" ? 1650 : 1520}
          tam={cierre ? 280 : dato || escena.tipo === "lista" ? 240 : 400}
        />
      ) : null}
      {dato ? <Cifra valor={escena.cifra!.valor} unidad={escena.cifra!.unidad} /> : null}
      {escena.rotulo ? (
        <Sticker
          text={escena.rotulo}
          top={210}
          size={escena.rotulo.length > 26 ? 88 : 104}
          instant={primera}
          delay={primera ? 0 : 6}
        />
      ) : null}
      {escena.tipo === "lista"
        ? escena.items.slice(0, 4).map((item, i, arr) => (
            <Pill
              key={item}
              text={item}
              x={540}
              y={560 + i * 140}
              delay={Math.round(((i + 0.5) / arr.length) * durationInFrames * 0.85)}
              color="acento"
            />
          ))
        : null}
      {cierre ? (
        <>
          <Corazones />
          <Sticker text="Cuéntamelo en los comentarios 👇" top={1640} delay={Math.round(durationInFrames * 0.4)} size={58} color="#ffffff" rotate={0} />
        </>
      ) : null}
    </AbsoluteFill>
  );
};
