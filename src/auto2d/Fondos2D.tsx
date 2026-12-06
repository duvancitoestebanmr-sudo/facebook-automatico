// Escenarios 2D (SVG 1080x1920). El suelo empieza cerca de y=1250; los personajes pisan en y≈1640.
import type { Entorno } from "../auto/tipos";
import { LINEA } from "./Personajes2D";

const borde = { stroke: LINEA, strokeWidth: 8, strokeLinejoin: "round" as const };

export const CIELOS_2D: Record<Entorno, [string, string]> = {
  parque: ["#7fd0ff", "#dff4ff"],
  calle: ["#8fd8ff", "#fff1d6"],
  casa: ["#ffd7a8", "#ffc38a"],
  cocina: ["#fff0d4", "#ffd9a6"],
  espacio: ["#0b0b2e", "#2a1760"],
  noche: ["#13204d", "#3d2f75"],
  cerebro: ["#2a0f52", "#7a2a8c"],
  cielo: ["#4aa3ff", "#ffd9b0"],
  navidad: ["#123a36", "#2d1b3a"],
  oceano: ["#0b5c9e", "#2bb3d9"],
};

const Pez2D: React.FC<{ t: number; y: number; vel: number; fase: number; color: string; s?: number }> = ({ t, y, vel, fase, color, s = 1 }) => {
  const ciclo = (t * vel + fase) % 2;
  const ida = ciclo < 1;
  const x = ida ? -150 + 1380 * ciclo : 1230 - 1380 * (ciclo - 1);
  return (
    <g transform={`translate(${x} ${y + Math.sin(t * 2 + fase) * 20}) scale(${ida ? s : -s} ${s})`}>
      <path d={`M -60 0 L -110 ${-40 + Math.sin(t * 10) * 8} L -110 ${40 + Math.sin(t * 10) * 8} Z`} fill={color} {...borde} strokeWidth={6} />
      <ellipse cx={0} cy={0} rx={75} ry={45} fill={color} {...borde} strokeWidth={6} />
      <path d="M 10 -40 Q 0 -10 10 40" fill="none" stroke={LINEA} strokeWidth={5} opacity={0.5} />
      <circle cx={40} cy={-10} r={10} fill="#fff" stroke={LINEA} strokeWidth={4} />
      <circle cx={43} cy={-10} r={5} fill={LINEA} />
    </g>
  );
};

const Nube: React.FC<{ x: number; y: number; s?: number; t: number; vel?: number }> = ({ x, y, s = 1, t, vel = 12 }) => {
  const dx = ((x + t * vel + 300) % 1500) - 300;
  return (
    <g transform={`translate(${dx} ${y}) scale(${s})`}>
      <path d="M -110 30 Q -130 -20 -70 -30 Q -60 -90 0 -80 Q 50 -110 90 -50 Q 150 -50 130 30 Z" fill="#fff" stroke="#c9d9ee" strokeWidth={6} strokeLinejoin="round" />
    </g>
  );
};

const Sol: React.FC<{ x: number; y: number; t: number; r?: number }> = ({ x, y, t, r = 85 }) => (
  <g transform={`translate(${x} ${y})`}>
    <g transform={`rotate(${t * 20})`}>
      {Array.from({ length: 10 }).map((_, i) => (
        <rect key={i} x={-10} y={-r - 55} width={20} height={36} rx={10} fill="#ffd23f" transform={`rotate(${i * 36})`} />
      ))}
    </g>
    <circle r={r} fill="#ffd23f" {...borde} />
    <circle cx={-28} cy={-6} r={8} fill={LINEA} />
    <circle cx={28} cy={-6} r={8} fill={LINEA} />
    <path d="M -26 22 Q 0 44 26 22" fill="none" stroke={LINEA} strokeWidth={7} strokeLinecap="round" />
  </g>
);

const Arbol: React.FC<{ x: number; y: number; s?: number; t: number; oscuro?: boolean }> = ({ x, y, s = 1, t, oscuro }) => (
  <g transform={`translate(${x} ${y}) scale(${s}) rotate(${Math.sin(t * 1.5 + x) * 2})`}>
    <rect x={-22} y={-160} width={44} height={170} rx={14} fill={oscuro ? "#5a3a2a" : "#8b5a3c"} {...borde} />
    <circle cx={0} cy={-220} r={110} fill={oscuro ? "#2f6b4a" : "#4cbf6b"} {...borde} />
    <circle cx={-60} cy={-170} r={70} fill={oscuro ? "#2a5f42" : "#43b061"} {...borde} />
    <circle cx={65} cy={-175} r={72} fill={oscuro ? "#2a5f42" : "#43b061"} {...borde} />
  </g>
);

const Estrellas: React.FC<{ t: number; n?: number; alto?: number }> = ({ t, n = 60, alto = 1200 }) => (
  <>
    {Array.from({ length: n }).map((_, i) => {
      const x = (i * 197) % 1080;
      const y = (i * 131) % alto;
      const s = 3 + 3 * Math.abs(Math.sin(t * 2 + i));
      return i % 5 === 0 ? (
        <path key={i} d={`M ${x} ${y - s * 3} L ${x + s} ${y - s} L ${x + s * 3} ${y} L ${x + s} ${y + s} L ${x} ${y + s * 3} L ${x - s} ${y + s} L ${x - s * 3} ${y} L ${x - s} ${y - s} Z`} fill="#fff6c8" />
      ) : (
        <circle key={i} cx={x} cy={y} r={s * 0.7} fill="#ffffff" opacity={0.85} />
      );
    })}
  </>
);

const Colinas: React.FC<{ c1: string; c2: string; suelo: string }> = ({ c1, c2, suelo }) => (
  <>
    <path d="M -50 1300 Q 250 1080 560 1260 Q 820 1120 1130 1240 L 1130 1960 L -50 1960 Z" fill={c1} {...borde} />
    <path d="M -50 1380 Q 300 1250 600 1360 Q 880 1290 1130 1370 L 1130 1960 L -50 1960 Z" fill={c2} {...borde} />
    <rect x={-50} y={1560} width={1180} height={420} fill={suelo} />
  </>
);

const Cerebro: React.FC<{ t: number }> = ({ t }) => {
  const s = 1 + 0.03 * Math.sin(t * 3);
  const colores = ["#ffd23f", "#4dd6ff", "#ff7ad9", "#7dffb0"];
  return (
    <g transform={`translate(540 1080) scale(${s})`}>
      {/* rayos de neuronas */}
      {Array.from({ length: 12 }).map((_, i) => {
        const a = (i / 12) * Math.PI * 2 + t * 0.3;
        const on = Math.sin(t * 5 + i * 1.9) > 0.2;
        const c = colores[i % 4];
        return (
          <g key={i} opacity={on ? 1 : 0.25}>
            <line x1={Math.cos(a) * 340} y1={Math.sin(a) * 300} x2={Math.cos(a) * 470} y2={Math.sin(a) * 420} stroke={c} strokeWidth={10} strokeLinecap="round" />
            <circle cx={Math.cos(a) * 480} cy={Math.sin(a) * 430} r={on ? 22 : 14} fill={c} stroke={LINEA} strokeWidth={6} />
          </g>
        );
      })}
      <path
        d="M -330 40 Q -360 -170 -180 -250 Q -60 -330 40 -270 Q 200 -320 300 -200 Q 380 -90 330 40 Q 340 180 200 220 Q 80 270 -40 230 Q -200 270 -300 170 Q -350 110 -330 40 Z"
        fill="#ff9fb8"
        {...borde}
        strokeWidth={10}
      />
      <path d="M 0 -270 Q -30 -60 0 220" fill="none" stroke="#d9607f" strokeWidth={10} strokeLinecap="round" />
      {[
        "M -250 -120 q 60 -40 100 20 q 40 60 100 0",
        "M -280 40 q 50 -50 110 0 q 50 40 90 -10",
        "M -230 150 q 50 -30 90 10",
        "M 60 -180 q 60 -30 100 20 q 30 40 90 10",
        "M 70 0 q 50 -50 110 0 q 40 40 100 -20",
        "M 90 140 q 50 -30 100 10",
      ].map((d, i) => (
        <path key={i} d={d} fill="none" stroke="#d9607f" strokeWidth={10} strokeLinecap="round" />
      ))}
      {/* carita */}
      <circle cx={-90} cy={40} r={14} fill={LINEA} />
      <circle cx={90} cy={40} r={14} fill={LINEA} />
      <path d="M -40 90 Q 0 130 40 90" fill="none" stroke={LINEA} strokeWidth={9} strokeLinecap="round" />
    </g>
  );
};

const Avion: React.FC<{ t: number }> = ({ t }) => {
  const x = ((t * 180) % 1700) - 300;
  return (
    <g>
      <rect x={x - 900} y={598} width={900} height={14} rx={7} fill="#ffffff" opacity={0.75} />
      <g transform={`translate(${x} 605)`}>
        <path d="M -120 -10 Q -120 -30 -90 -30 L 110 -30 Q 150 -25 160 0 Q 150 25 110 28 L -90 28 Q -120 28 -120 10 Z" fill="#f4f6fb" {...borde} />
        <path d="M -20 -10 L -70 -90 L -30 -90 L 40 -10 Z" fill="#e5484d" {...borde} />
        <path d="M -100 -25 L -125 -85 L -95 -85 L -70 -25 Z" fill="#e5484d" {...borde} />
        {[0, 40, 80].map((d) => (
          <circle key={d} cx={-30 + d} cy={-4} r={9} fill="#8fd3ff" stroke={LINEA} strokeWidth={4} />
        ))}
      </g>
    </g>
  );
};

const Regalo: React.FC<{ x: number; y: number; c: string; cinta: string; s?: number }> = ({ x, y, c, cinta, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-70} y={-120} width={140} height={120} rx={10} fill={c} {...borde} />
    <rect x={-14} y={-120} width={28} height={120} fill={cinta} stroke={LINEA} strokeWidth={6} />
    <path d="M 0 -120 q -50 -50 -60 -10 q 20 20 60 10 q 50 -50 60 -10 q -20 20 -60 10" fill={cinta} {...borde} strokeWidth={6} />
  </g>
);

const Luces: React.FC<{ t: number; y: number }> = ({ t, y }) => {
  const colores = ["#ff4d4d", "#ffd23f", "#4dff88", "#4dc3ff", "#ff7ad9"];
  return (
    <>
      <path d={`M -20 ${y} Q 270 ${y + 90} 540 ${y} Q 810 ${y + 90} 1100 ${y}`} fill="none" stroke={LINEA} strokeWidth={6} />
      {Array.from({ length: 14 }).map((_, i) => {
        const x = -20 + (i * 1120) / 13;
        const tramo = (x + 20) % 560;
        const yy = y + 90 * Math.sin((tramo / 560) * Math.PI) * 0.5 + 18;
        const on = Math.sin(t * 5 + i * 1.7) > -0.2;
        const c = colores[i % 5];
        return (
          <g key={i}>
            {on ? <circle cx={x} cy={yy + 18} r={34} fill={c} opacity={0.3} /> : null}
            <ellipse cx={x} cy={yy + 18} rx={14} ry={20} fill={on ? c : "#555"} stroke={LINEA} strokeWidth={5} />
          </g>
        );
      })}
    </>
  );
};

/** Fondo del escenario. El cielo (degradado) lo pinta Escena2D detrás. */
export const Fondo2D: React.FC<{ entorno: Entorno; t: number }> = ({ entorno, t }) => {
  switch (entorno) {
    case "parque":
      return (
        <>
          <Sol x={830} y={330} t={t} />
          <Nube x={100} y={260} s={1.2} t={t} />
          <Nube x={700} y={520} s={0.9} t={t} vel={8} />
          <Colinas c1="#8bd86a" c2="#6cc653" suelo="#5bb548" />
          <Arbol x={130} y={1380} s={1.1} t={t} />
          <Arbol x={960} y={1420} s={1.3} t={t} />
          {Array.from({ length: 9 }).map((_, i) => (
            <circle key={i} cx={60 + i * 120} cy={1700 + (i % 3) * 60} r={14} fill={["#ff7ad9", "#ffd23f", "#fff"][i % 3]} stroke={LINEA} strokeWidth={4} />
          ))}
        </>
      );
    case "noche":
      return (
        <>
          <Estrellas t={t} />
          <path d="M 860 300 A 110 110 0 1 0 900 470 A 90 90 0 1 1 860 300 Z" fill="#fff3b0" {...borde} />
          <Colinas c1="#2f6b4a" c2="#255a3d" suelo="#1f4d34" />
          <Arbol x={140} y={1380} s={1.1} t={t} oscuro />
          <Arbol x={950} y={1420} s={1.3} t={t} oscuro />
          {Array.from({ length: 10 }).map((_, i) => {
            const on = Math.sin(t * 3 + i * 2.1) > 0.3;
            return <circle key={i} cx={(i * 211 + Math.sin(t + i) * 40) % 1080} cy={1250 + ((i * 97) % 400)} r={on ? 10 : 4} fill="#fff27a" opacity={on ? 1 : 0.4} />;
          })}
        </>
      );
    case "calle":
      return (
        <>
          <Sol x={880} y={260} t={t} r={70} />
          <Nube x={200} y={330} t={t} />
          {[
            [0, 520, "#f2b880"],
            [200, 700, "#e67a6e"],
            [420, 600, "#8ecae6"],
            [620, 760, "#f6d365"],
            [840, 560, "#b5a1e6"],
          ].map(([x, h, c], i) => (
            <g key={i}>
              <rect x={x as number} y={1300 - (h as number)} width={220} height={h as number} fill={c as string} {...borde} />
              {Array.from({ length: Math.floor((h as number) / 130) }).map((_, j) => (
                <g key={j}>
                  <rect x={(x as number) + 35} y={1340 - (h as number) + j * 130} width={55} height={70} rx={8} fill="#cdeeff" stroke={LINEA} strokeWidth={6} />
                  <rect x={(x as number) + 130} y={1340 - (h as number) + j * 130} width={55} height={70} rx={8} fill={(i + j) % 3 ? "#cdeeff" : "#ffe9a6"} stroke={LINEA} strokeWidth={6} />
                </g>
              ))}
            </g>
          ))}
          <rect x={-20} y={1290} width={1120} height={110} fill="#d8cfc2" {...borde} />
          <rect x={-20} y={1400} width={1120} height={540} fill="#5b5f6b" {...borde} />
          {Array.from({ length: 6 }).map((_, i) => (
            <rect key={i} x={((i * 220 - t * 120) % 1320 + 1320) % 1320 - 200} y={1760} width={130} height={22} rx={11} fill="#fff" />
          ))}
        </>
      );
    case "casa":
      return (
        <>
          <rect x={0} y={0} width={1080} height={1300} fill="#ffe3bf" />
          {Array.from({ length: 9 }).map((_, i) => (
            <rect key={i} x={i * 130} y={0} width={60} height={1300} fill="#ffd7a8" opacity={0.5} />
          ))}
          <rect x={620} y={420} width={330} height={330} rx={16} fill="#9fd8ff" {...borde} />
          <Nube x={700} y={560} s={0.6} t={t} vel={6} />
          <line x1={785} y1={420} x2={785} y2={750} stroke={LINEA} strokeWidth={8} />
          <line x1={620} y1={585} x2={950} y2={585} stroke={LINEA} strokeWidth={8} />
          <rect x={120} y={480} width={220} height={170} rx={10} fill="#ffd23f" {...borde} />
          <path d="M 150 620 L 210 540 L 260 600 L 290 570 L 320 620 Z" fill="#4cbf6b" stroke={LINEA} strokeWidth={5} />
          <rect x={0} y={1290} width={1080} height={700} fill="#c98a5a" {...borde} />
          {Array.from({ length: 8 }).map((_, i) => (
            <line key={i} x1={i * 150} y1={1290} x2={i * 150 - 120} y2={1920} stroke="#b0764a" strokeWidth={6} />
          ))}
          {/* sofá */}
          <rect x={640} y={1050} width={400} height={200} rx={40} fill="#3fa7d6" {...borde} />
          <rect x={610} y={1160} width={460} height={150} rx={40} fill="#4fb8e6" {...borde} />
          {/* planta */}
          <path d="M 120 1290 L 150 1150 L 250 1150 L 280 1290 Z" fill="#e67a6e" {...borde} />
          {[-40, 0, 40].map((g) => (
            <ellipse key={g} cx={200} cy={1060} rx={30} ry={90} fill="#4cbf6b" {...borde} transform={`rotate(${g + Math.sin(t * 2) * 4} 200 1150)`} />
          ))}
          <ellipse cx={540} cy={1700} rx={380} ry={110} fill="#5fb88e" {...borde} />
        </>
      );
    case "cocina":
      return (
        <>
          {Array.from({ length: 9 }).map((_, i) =>
            Array.from({ length: 11 }).map((_, j) => (
              <rect key={`${i}-${j}`} x={i * 120} y={j * 120} width={120} height={120} fill={(i + j) % 2 ? "#ffffff" : "#bfe6f2"} stroke="#d6ecf3" strokeWidth={3} />
            )),
          )}
          <rect x={60} y={200} width={420} height={260} rx={14} fill="#f6c28b" {...borde} />
          <rect x={600} y={200} width={420} height={260} rx={14} fill="#f6c28b" {...borde} />
          <rect x={-20} y={1080} width={1120} height={60} rx={10} fill="#eae3d6" {...borde} />
          <rect x={-20} y={1140} width={1120} height={180} fill="#a0704f" {...borde} />
          {/* olla con vapor */}
          <rect x={640} y={940} width={240} height={140} rx={30} fill="#e5484d" {...borde} />
          <rect x={620} y={920} width={280} height={40} rx={18} fill="#c93a3f" {...borde} />
          {[0, 1, 2].map((i) => {
            const f = ((t * 0.6 + i / 3) % 1 + 1) % 1;
            return <path key={i} d={`M ${700 + i * 60} ${900 - f * 260} q 25 -30 0 -60 q -25 -30 0 -60`} fill="none" stroke="#fff" strokeWidth={14} strokeLinecap="round" opacity={Math.sin(f * Math.PI)} />;
          })}
          <rect x={0} y={1320} width={1080} height={700} fill="#d9b38c" {...borde} />
        </>
      );
    case "espacio":
      return (
        <>
          <Estrellas t={t} n={80} alto={1400} />
          <g transform={`translate(260 520) rotate(${-15 + Math.sin(t) * 3})`}>
            <circle r={170} fill="#ff9a5a" {...borde} />
            <path d="M -160 -40 Q 0 -10 160 -40" stroke="#e5703d" strokeWidth={22} fill="none" />
            <path d="M -150 50 Q 0 80 150 50" stroke="#e5703d" strokeWidth={18} fill="none" />
            <ellipse rx={290} ry={55} fill="none" stroke="#ffd98a" strokeWidth={22} />
          </g>
          <g transform="translate(860 300)">
            <circle r={70} fill="#4d9bff" {...borde} />
            <path d="M -40 -30 q 30 -20 40 10 q 20 30 -10 40 Z M 20 -50 q 30 10 30 40" fill="#4cbf6b" stroke={LINEA} strokeWidth={5} />
          </g>
          <path d="M -50 1350 Q 540 1220 1130 1350 L 1130 1960 L -50 1960 Z" fill="#b6b6c8" {...borde} />
          {[
            [180, 1480, 70],
            [820, 1420, 50],
            [560, 1800, 90],
            [950, 1700, 40],
          ].map(([x, y, r], i) => (
            <ellipse key={i} cx={x} cy={y} rx={r} ry={r * 0.4} fill="#8f8fa6" stroke={LINEA} strokeWidth={6} />
          ))}
        </>
      );
    case "cerebro":
      return (
        <>
          <Estrellas t={t} n={30} alto={1900} />
          <Cerebro t={t} />
        </>
      );
    case "cielo":
      return (
        <>
          <Sol x={820} y={420} t={t} r={100} />
          <Avion t={t} />
          {Array.from({ length: 5 }).map((_, i) => (
            <path key={i} d={`M ${((i * 230 + t * 60) % 1200) - 60} ${300 + i * 70} q 20 -20 40 0 q 20 -20 40 0`} fill="none" stroke={LINEA} strokeWidth={6} strokeLinecap="round" />
          ))}
          <Nube x={0} y={900} s={1.8} t={t} vel={20} />
          <Nube x={600} y={1050} s={2.2} t={t} vel={14} />
          {[1380, 1560, 1740, 1900].map((y, fila) =>
            Array.from({ length: 7 }).map((_, i) => (
              <Nube key={`${fila}-${i}`} x={i * 220 + fila * 90} y={y} s={2.3} t={t} vel={18 + fila * 6} />
            )),
          )}
        </>
      );
    case "oceano":
      return (
        <>
          {[0, 1, 2, 3].map((i) => (
            <path key={i} d={`M ${120 + i * 260} 0 L ${40 + i * 260 + Math.sin(t + i) * 30} 1300 L ${200 + i * 260 + Math.sin(t + i) * 30} 1300 L ${190 + i * 260} 0 Z`} fill="#ffffff" opacity={0.07} />
          ))}
          <Pez2D t={t} y={520} vel={0.18} fase={0} color="#ffb020" />
          <Pez2D t={t} y={780} vel={0.13} fase={0.7} color="#ff6f91" s={1.3} />
          <Pez2D t={t} y={1050} vel={0.22} fase={1.4} color="#7cf0d0" s={0.8} />
          {Array.from({ length: 16 }).map((_, i) => {
            const f = ((t * 0.22 + i / 16) % 1 + 1) % 1;
            return <circle key={i} cx={(i * 173) % 1080 + Math.sin(t * 2 + i) * 15} cy={1550 - f * 1400} r={8 + (i % 3) * 7} fill="none" stroke="#e8fbff" strokeWidth={5} opacity={0.8} />;
          })}
          <path d="M -50 1420 Q 300 1360 560 1430 Q 820 1490 1130 1410 L 1130 1960 L -50 1960 Z" fill="#f0d79a" {...borde} />
          {[80, 230, 880, 1000].map((x, i) => (
            <path key={x} d={`M ${x} 1450 Q ${x - 40 + Math.sin(t * 1.6 + i) * 30} 1300 ${x + Math.sin(t * 1.6 + i) * 40} 1150 Q ${x + 40 + Math.sin(t * 1.6 + i) * 30} 1050 ${x + Math.sin(t * 1.6 + i) * 50} ${960 + i * 30}`} fill="none" stroke={LINEA} strokeWidth={34} strokeLinecap="round" />
          ))}
          {[80, 230, 880, 1000].map((x, i) => (
            <path key={`v${x}`} d={`M ${x} 1450 Q ${x - 40 + Math.sin(t * 1.6 + i) * 30} 1300 ${x + Math.sin(t * 1.6 + i) * 40} 1150 Q ${x + 40 + Math.sin(t * 1.6 + i) * 30} 1050 ${x + Math.sin(t * 1.6 + i) * 50} ${960 + i * 30}`} fill="none" stroke="#3dbb6c" strokeWidth={20} strokeLinecap="round" />
          ))}
          <g transform="translate(720 1470)">
            <path d="M 0 0 L -40 -120 M 0 0 L 10 -150 M 0 0 L 55 -110 M 10 -90 L 40 -140" stroke={LINEA} strokeWidth={30} strokeLinecap="round" />
            <path d="M 0 0 L -40 -120 M 0 0 L 10 -150 M 0 0 L 55 -110 M 10 -90 L 40 -140" stroke="#ff7a8a" strokeWidth={16} strokeLinecap="round" />
          </g>
          <ellipse cx={400} cy={1600} rx={110} ry={60} fill="#9aa0ad" {...borde} />
          <path d="M 560 1700 l 20 -40 l 20 40 l 40 10 l -30 25 l 10 40 l -40 -20 l -40 20 l 10 -40 l -30 -25 Z" fill="#ffb347" {...borde} strokeWidth={6} />
        </>
      );
    case "navidad":
      return (
        <>
          <rect x={0} y={0} width={1080} height={1300} fill="#1f5b4a" />
          {Array.from({ length: 9 }).map((_, i) => (
            <rect key={i} x={i * 130} y={0} width={60} height={1300} fill="#1a5042" />
          ))}
          <Luces t={t} y={240} />
          {/* ventana con nieve */}
          <rect x={640} y={420} width={330} height={360} rx={16} fill="#1b2d5e" {...borde} />
          {Array.from({ length: 14 }).map((_, i) => (
            <circle key={i} cx={665 + ((i * 47) % 280)} cy={440 + (((t * 80 + i * 61) % 320))} r={8} fill="#fff" />
          ))}
          <line x1={805} y1={420} x2={805} y2={780} stroke={LINEA} strokeWidth={8} />
          {/* árbol */}
          <g transform="translate(260 1300)">
            <rect x={-30} y={-80} width={60} height={90} fill="#6b4226" {...borde} />
            <path d="M -230 -80 L 0 -380 L 230 -80 Z" fill="#249049" {...borde} />
            <path d="M -190 -300 L 0 -560 L 190 -300 Z" fill="#2ba554" {...borde} />
            <path d="M -140 -500 L 0 -720 L 140 -500 Z" fill="#33bb60" {...borde} />
            <path d={`M 0 -800 L 22 -752 L 74 -748 L 34 -714 L 46 -662 L 0 -690 L -46 -662 L -34 -714 L -74 -748 L -22 -752 Z`} fill="#ffd23f" {...borde} strokeWidth={6} transform={`rotate(${Math.sin(t * 2) * 8} 0 -730)`} />
            {[
              [-120, -130, "#ff4d4d"],
              [90, -170, "#4dc3ff"],
              [-40, -260, "#ffd23f"],
              [100, -350, "#ff7ad9"],
              [-90, -400, "#4dc3ff"],
              [30, -470, "#ff4d4d"],
              [-40, -600, "#ffd23f"],
              [50, -620, "#4dff88"],
            ].map(([x, y, c], i) => (
              <circle key={i} cx={x as number} cy={y as number} r={Math.sin(t * 4 + i) > 0 ? 24 : 20} fill={c as string} stroke={LINEA} strokeWidth={5} />
            ))}
          </g>
          <rect x={0} y={1290} width={1080} height={700} fill="#8a5236" {...borde} />
          <Regalo x={120} y={1420} c="#e5484d" cinta="#ffd23f" />
          <Regalo x={330} y={1400} c="#4dc3ff" cinta="#ffffff" s={0.8} />
          <Regalo x={960} y={1460} c="#ffd23f" cinta="#e5484d" s={1.1} />
        </>
      );
  }
};
