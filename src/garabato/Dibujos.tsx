// Escenarios garabateados: fondo de papel blanco, pocos trazos y toques de color.
import type { Entorno } from "../auto/tipos";
import { Rayitas, TINTA, linea } from "./Monitos";

export const PISO_G = 1660;
const fino = { ...linea, strokeWidth: 9 };

const Suelo: React.FC = () => <path d={`M 40 ${PISO_G + 8} Q 300 ${PISO_G - 4} 540 ${PISO_G + 6} Q 800 ${PISO_G + 14} 1040 ${PISO_G + 2}`} {...linea} strokeWidth={10} />;

const SolG: React.FC<{ x: number; y: number; t: number }> = ({ x, y, t }) => (
  <g>
    <circle cx={x} cy={y} r={62} {...fino} fill="#ffd23f" />
    <g transform={`rotate(${t * 15} ${x} ${y})`}>
      {Array.from({ length: 8 }).map((_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return <line key={i} x1={x + Math.cos(a) * 85} y1={y + Math.sin(a) * 85} x2={x + Math.cos(a) * 120} y2={y + Math.sin(a) * 120} stroke="#ffc61a" strokeWidth={12} strokeLinecap="round" />;
      })}
    </g>
  </g>
);

const NubeG: React.FC<{ x: number; y: number; s?: number; t: number; color?: string; lluvia?: boolean }> = ({ x, y, s = 1, t, color = "#fff", lluvia }) => {
  const dx = Math.sin(t * 0.5 + x) * 25;
  return (
    <g transform={`translate(${x + dx} ${y}) scale(${s})`}>
      <path d="M -110 20 Q -140 -30 -80 -40 Q -70 -100 -5 -85 Q 40 -125 85 -65 Q 140 -60 120 10 Q 100 40 0 30 Q -80 45 -110 20 Z" {...fino} fill={color} />
      {lluvia
        ? [-60, -10, 40, 85].map((d, i) => {
            const f = ((t * 1.5 + i * 0.27) % 1 + 1) % 1;
            return <path key={d} d={`M ${d} ${60 + f * 80} q -8 18 0 24 q 8 -6 0 -24`} fill="#5aa9f0" opacity={1 - f} />;
          })
        : null}
    </g>
  );
};

const Arbolito: React.FC<{ x: number; t: number; s?: number }> = ({ x, t, s = 1 }) => (
  <g transform={`translate(${x} ${PISO_G}) scale(${s}) rotate(${Math.sin(t * 1.5 + x) * 2})`}>
    <path d="M 0 0 L 0 -200" {...linea} strokeWidth={16} />
    <path d="M -100 -230 Q -130 -320 -50 -340 Q -20 -420 60 -380 Q 140 -370 120 -280 Q 140 -200 50 -200 Q 0 -170 -50 -200 Q -110 -190 -100 -230 Z" {...fino} fill="#8fd47a" />
  </g>
);

const Estrellita: React.FC<{ x: number; y: number; r: number; t: number; i: number }> = ({ x, y, r, t, i }) => {
  const s = 0.75 + 0.25 * Math.sin(t * 3 + i);
  return (
    <path
      transform={`translate(${x} ${y}) scale(${s})`}
      d={`M 0 ${-r} L ${r * 0.3} ${-r * 0.3} L ${r} 0 L ${r * 0.3} ${r * 0.3} L 0 ${r} L ${-r * 0.3} ${r * 0.3} L ${-r} 0 L ${-r * 0.3} ${-r * 0.3} Z`}
      fill="#ffd23f"
      stroke={TINTA}
      strokeWidth={6}
      strokeLinejoin="round"
    />
  );
};

/** Color del papel según el lugar (todos claros, como una hoja) */
export const PAPEL: Record<Entorno, string> = {
  parque: "#fbfaf4",
  calle: "#fbfaf4",
  casa: "#fff8ef",
  cocina: "#fff8ef",
  espacio: "#eef0ff",
  noche: "#eef0ff",
  cerebro: "#fbf3ff",
  cielo: "#f1f8ff",
  navidad: "#fbfaf4",
  oceano: "#eaf6ff",
};

export const Dibujo: React.FC<{ entorno: Entorno; t: number }> = ({ entorno, t }) => {
  switch (entorno) {
    case "parque":
      return (
        <>
          <SolG x={860} y={560} t={t} />
          <NubeG x={220} y={520} t={t} />
          <Arbolito x={140} t={t} />
          <Arbolito x={960} t={t} s={0.8} />
          {[260, 420, 700, 860].map((x, i) => (
            <g key={x}>
              <path d={`M ${x} ${PISO_G + 4} l 0 -40`} {...fino} strokeWidth={7} />
              <circle cx={x} cy={PISO_G - 48} r={12} fill={["#ff8fab", "#ffd23f", "#b388ff", "#ff8fab"][i]} stroke={TINTA} strokeWidth={5} />
            </g>
          ))}
          <Suelo />
        </>
      );
    case "calle":
      return (
        <>
          <NubeG x={820} y={480} t={t} s={0.8} />
          {[
            [60, 520, "#ffe2b3"],
            [300, 700, "#ffd0cc"],
            [560, 600, "#d4ecfb"],
            [800, 760, "#fff0a8"],
          ].map(([x, h, c]) => (
            <g key={x as number}>
              <rect x={x as number} y={PISO_G - (h as number)} width={210} height={h as number} {...fino} fill={c as string} />
              {Array.from({ length: Math.floor((h as number) / 140) }).map((_, j) => (
                <g key={j}>
                  <rect x={(x as number) + 35} y={PISO_G - (h as number) + 40 + j * 140} width={50} height={60} {...fino} fill="#fff" strokeWidth={7} />
                  <rect x={(x as number) + 125} y={PISO_G - (h as number) + 40 + j * 140} width={50} height={60} {...fino} fill="#fff" strokeWidth={7} />
                </g>
              ))}
            </g>
          ))}
          <Suelo />
        </>
      );
    case "casa":
      return (
        <>
          <rect x={640} y={520} width={300} height={300} {...fino} fill="#d7eeff" />
          <path d="M 790 520 L 790 820 M 640 670 L 940 670" {...fino} />
          <rect x={130} y={560} width={220} height={160} {...fino} fill="#fff3b0" />
          <path d="M 155 700 L 210 620 L 260 680 L 290 650 L 325 700" {...fino} stroke="#3aa35b" />
          <path d={`M 620 ${PISO_G} L 620 ${PISO_G - 170} Q 620 ${PISO_G - 230} 680 ${PISO_G - 230} L 980 ${PISO_G - 230} Q 1040 ${PISO_G - 230} 1040 ${PISO_G - 170} L 1040 ${PISO_G}`} {...fino} fill="#9ad0f5" />
          <path d={`M 600 ${PISO_G - 110} L 1060 ${PISO_G - 110}`} {...fino} />
          <Suelo />
        </>
      );
    case "cocina":
      return (
        <>
          <rect x={40} y={1300} width={1000} height={70} {...fino} fill="#ffe2b3" />
          <path d="M 70 1370 L 70 1640 M 1010 1370 L 1010 1640" {...fino} />
          <g transform="translate(760 1300)">
            <path d="M -110 0 L -100 -130 L 100 -130 L 110 0 Z" {...fino} fill="#ff8a80" />
            <path d="M -130 -130 L 130 -130" {...linea} />
            {[0, 1, 2].map((i) => {
              const f = ((t * 0.7 + i / 3) % 1 + 1) % 1;
              return <path key={i} d={`M ${-50 + i * 50} ${-160 - f * 160} q 20 -25 0 -50 q -20 -25 0 -50`} stroke="#9aa0a6" strokeWidth={10} fill="none" strokeLinecap="round" opacity={Math.sin(f * Math.PI)} />;
            })}
          </g>
          <rect x={120} y={560} width={260} height={200} {...fino} fill="#fff8ef" />
          <path d="M 250 560 L 250 760" {...fino} />
          <Suelo />
        </>
      );
    case "espacio":
      return (
        <>
          {Array.from({ length: 14 }).map((_, i) => (
            <Estrellita key={i} x={(i * 227) % 1000 + 40} y={420 + ((i * 149) % 700)} r={14 + (i % 3) * 6} t={t} i={i} />
          ))}
          <g transform={`translate(780 660) rotate(${-18 + Math.sin(t) * 3})`}>
            <circle r={120} {...fino} fill="#ffb37a" />
            <ellipse rx={210} ry={40} fill="none" stroke={TINTA} strokeWidth={10} />
            <path d="M -110 -20 Q 0 0 110 -20" stroke="#e8834d" strokeWidth={10} fill="none" />
          </g>
          <path d={`M 0 ${PISO_G} Q 540 ${PISO_G - 70} 1080 ${PISO_G}`} {...linea} />
          {[200, 520, 860].map((x, i) => (
            <ellipse key={x} cx={x} cy={PISO_G + 60 + i * 20} rx={60} ry={18} {...fino} strokeWidth={7} />
          ))}
        </>
      );
    case "noche":
      return (
        <>
          <path d="M 860 440 A 90 90 0 1 0 900 600 A 72 72 0 1 1 860 440 Z" {...fino} fill="#ffe680" />
          {Array.from({ length: 10 }).map((_, i) => (
            <Estrellita key={i} x={(i * 197) % 960 + 60} y={420 + ((i * 113) % 600)} r={12 + (i % 3) * 5} t={t} i={i} />
          ))}
          <Arbolito x={150} t={t} />
          <Suelo />
        </>
      );
    case "cerebro":
      return (
        <g transform={`translate(540 1050) scale(${1 + 0.03 * Math.sin(t * 3)})`}>
          <path
            d="M -300 30 Q -330 -160 -170 -230 Q -60 -300 30 -250 Q 190 -295 280 -180 Q 350 -80 300 40 Q 310 170 180 200 Q 70 245 -40 210 Q -190 250 -275 155 Q -320 100 -300 30 Z"
            {...linea}
            fill="#ffd1dc"
          />
          <path d="M 0 -250 Q -25 -50 0 200" {...fino} />
          {["M -230 -110 q 55 -40 95 15 q 35 55 90 0", "M -255 40 q 45 -45 100 0 q 45 35 85 -10", "M 55 -165 q 55 -30 95 20 q 30 35 85 5", "M 65 0 q 45 -45 100 0 q 35 35 95 -20"].map((d) => (
            <path key={d} d={d} {...fino} />
          ))}
          {/* bombillo de idea */}
          <g transform={`translate(260 -330) rotate(${Math.sin(t * 3) * 8})`}>
            <path d="M -45 0 Q -70 -60 -30 -95 Q 0 -115 30 -95 Q 70 -60 45 0 Z" {...fino} fill="#ffe14d" />
            <rect x={-28} y={0} width={56} height={30} {...fino} fill="#d9d9d9" strokeWidth={7} />
            <Rayitas x={0} y={-60} r={70} t={t} />
          </g>
        </g>
      );
    case "cielo":
      return (
        <>
          <SolG x={850} y={520} t={t} />
          <NubeG x={200} y={640} t={t} s={1.2} />
          <NubeG x={760} y={1000} t={t} s={1.1} color="#e3e7f5" lluvia />
          <NubeG x={260} y={1280} t={t} s={1.3} />
          {(() => {
            const x = ((t * 160) % 1500) - 250;
            return (
              <g transform={`translate(${x} 820)`}>
                <path d="M -600 0 L -110 0" stroke="#cfd8e6" strokeWidth={10} strokeDasharray="30 22" strokeLinecap="round" />
                <path d="M -100 -10 Q -100 -35 -70 -35 L 90 -35 Q 140 -30 145 0 Q 130 25 90 25 L -70 25 Q -100 25 -100 10 Z" {...fino} fill="#fff" />
                <path d="M -20 -5 L -60 -90 L -25 -90 L 40 -5 Z" {...fino} fill="#ff8a80" />
                {[0, 45, 90].map((d) => (
                  <circle key={d} cx={-20 + d} cy={-6} r={8} fill="#8fd3ff" stroke={TINTA} strokeWidth={4} />
                ))}
              </g>
            );
          })()}
        </>
      );
    case "oceano":
      return (
        <>
          {[460, 560].map((y, i) => (
            <path key={y} d={`M 0 ${y} q 67 ${-30 + i * 10} 135 0 t 135 0 t 135 0 t 135 0 t 135 0 t 135 0 t 135 0 t 135 0`} {...fino} stroke="#4aa8e8" transform={`translate(${Math.sin(t * 1.5 + i) * 25} 0)`} />
          ))}
          {[
            [0.16, 760, "#ffb020", 0],
            [0.12, 1000, "#ff8fab", 0.8],
            [0.2, 1220, "#7cd9c9", 1.5],
          ].map(([vel, y, c, fase], i) => {
            const ciclo = (t * (vel as number) + (fase as number)) % 2;
            const ida = ciclo < 1;
            const x = ida ? -120 + 1320 * ciclo : 1200 - 1320 * (ciclo - 1);
            return (
              <g key={i} transform={`translate(${x} ${(y as number) + Math.sin(t * 2 + i) * 15}) scale(${ida ? 1 : -1} 1)`}>
                <path d="M -50 0 L -95 -35 L -95 35 Z" {...fino} fill={c as string} />
                <ellipse cx={0} cy={0} rx={62} ry={38} {...fino} fill={c as string} />
                <circle cx={30} cy={-8} r={7} fill={TINTA} />
              </g>
            );
          })}
          {Array.from({ length: 10 }).map((_, i) => {
            const f = ((t * 0.25 + i / 10) % 1 + 1) % 1;
            return <circle key={i} cx={(i * 211) % 1000 + 40} cy={PISO_G - 60 - f * 1000} r={10 + (i % 3) * 6} {...fino} strokeWidth={6} stroke="#4aa8e8" opacity={0.9} />;
          })}
          {[120, 260, 860, 980].map((x, i) => (
            <path key={x} d={`M ${x} ${PISO_G} q ${-30 + Math.sin(t * 1.6 + i) * 20} -120 ${Math.sin(t * 1.6 + i) * 30} -240 q ${30 + Math.sin(t * 1.6 + i) * 20} -100 ${Math.sin(t * 1.6 + i) * 40} -200`} {...linea} stroke="#3aa35b" strokeWidth={16} />
          ))}
          <path d={`M 600 ${PISO_G - 20} l 16 -32 l 16 32 l 34 8 l -26 22 l 8 34 l -32 -18 l -32 18 l 8 -34 l -26 -22 Z`} {...fino} fill="#ffb347" strokeWidth={7} />
          <Suelo />
        </>
      );
    case "navidad":
      return (
        <>
          <path d="M 40 470 Q 290 560 540 470 Q 790 560 1040 470" {...fino} />
          {Array.from({ length: 11 }).map((_, i) => {
            const x = 40 + i * 100;
            const y = 470 + 45 * Math.sin(((x - 40) % 500 / 500) * Math.PI) + 20;
            const on = Math.sin(t * 5 + i * 1.7) > -0.2;
            const c = ["#ff5a5f", "#ffd23f", "#4cd47a", "#4db8ff"][i % 4];
            return <ellipse key={i} cx={x} cy={y + 10} rx={12} ry={17} fill={on ? c : "#e5e5e5"} stroke={TINTA} strokeWidth={6} />;
          })}
          <g transform={`translate(220 ${PISO_G})`}>
            <path d="M 0 0 L 0 -40" {...linea} strokeWidth={18} />
            <path d="M -170 -40 L 0 -560 L 170 -40 Z" {...fino} fill="#8fd47a" />
            <path d="M -110 -220 L 110 -260 M -70 -380 L 75 -410" {...fino} stroke="#e63946" />
            {[[-80, -110], [60, -150], [-20, -300], [40, -440]].map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r={16} fill={["#ff5a5f", "#4db8ff", "#ffd23f", "#ff5a5f"][i]} stroke={TINTA} strokeWidth={6} />
            ))}
            <Estrellita x={0} y={-580} r={40} t={t} i={0} />
          </g>
          <g transform={`translate(900 ${PISO_G})`}>
            <rect x={-80} y={-130} width={160} height={130} {...fino} fill="#ff8a80" />
            <path d="M 0 -130 L 0 0 M -80 -65 L 80 -65" stroke="#ffd23f" strokeWidth={14} />
            <path d="M 0 -130 q -45 -50 -55 -10 q 20 20 55 10 q 45 -50 55 -10 q -20 20 -55 10" {...fino} fill="#ffd23f" strokeWidth={7} />
          </g>
          <Suelo />
        </>
      );
  }
};
