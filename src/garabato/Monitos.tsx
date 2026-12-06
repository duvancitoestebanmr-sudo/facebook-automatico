// Monitos de palitos garabateados (SVG). Origen (0,0) en los pies.
import type { Accion, Entorno } from "../auto/tipos";

export const TINTA = "#1d1d1f";
export const linea = { stroke: TINTA, strokeWidth: 12, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" };
const rad = (g: number) => (g * Math.PI) / 180;
// punto final de un segmento que sale de (x,y) con ángulo g (0 = hacia abajo, positivo = hacia la derecha)
const punta = (x: number, y: number, g: number, l: number): [number, number] => [x + Math.sin(rad(g)) * l, y + Math.cos(rad(g)) * l];

const Extremidad: React.FC<{ x: number; y: number; a: number; b: number; l1: number; l2: number; final: "mano" | "pie" }> = ({ x, y, a, b, l1, l2, final }) => {
  const [cx, cy] = punta(x, y, a, l1);
  const [px, py] = punta(cx, cy, b, l2);
  return (
    <>
      <path d={`M ${x} ${y} L ${cx} ${cy} L ${px} ${py}`} {...linea} />
      {final === "mano" ? <circle cx={px} cy={py} r={13} fill={TINTA} /> : <ellipse cx={px + 14} cy={py + 2} rx={30} ry={13} fill={TINTA} />}
    </>
  );
};

export const Rayitas: React.FC<{ x: number; y: number; r: number; t: number; color?: string }> = ({ x, y, r, t, color = "#ffc61a" }) => (
  <g opacity={0.6 + 0.4 * Math.abs(Math.sin(t * 6))}>
    {[-60, -30, 0, 30, 60].map((g) => {
      const a = rad(g - 90);
      const r2 = r + 30 + 6 * Math.sin(t * 8 + g);
      return <line key={g} x1={x + Math.cos(a) * (r + 8)} y1={y + Math.sin(a) * (r + 8)} x2={x + Math.cos(a) * r2} y2={y + Math.sin(a) * r2} stroke={color} strokeWidth={12} strokeLinecap="round" />;
    })}
  </g>
);

type Cara = "feliz" | "alegre" | "sorpresa" | "pensando";

const Sombrero: React.FC<{ entorno: Entorno }> = ({ entorno }) => {
  if (entorno === "cocina")
    return (
      <g>
        <path d="M -55 -520 L -55 -560 Q -95 -580 -70 -620 Q -50 -660 -10 -640 Q 20 -680 55 -640 Q 100 -630 75 -575 L 60 -560 L 60 -520 Z" {...linea} fill="#fff" />
      </g>
    );
  if (entorno === "navidad")
    return (
      <g>
        <path d="M -70 -515 Q -40 -620 40 -640 Q 90 -600 110 -560" {...linea} fill="#e63946" />
        <path d="M -70 -515 Q 0 -540 70 -515" {...linea} fill="#e63946" />
        <rect x={-78} y={-530} width={156} height={34} rx={17} {...linea} fill="#fff" strokeWidth={10} />
        <circle cx={112} cy={-555} r={22} {...linea} fill="#fff" strokeWidth={10} />
      </g>
    );
  // gorra azul
  return (
    <g>
      <path d="M -70 -500 Q -72 -575 2 -575 Q 72 -572 70 -505 Z" {...linea} fill="#69b7f2" />
      <path d="M 40 -508 Q 95 -515 128 -500" {...linea} strokeWidth={14} />
    </g>
  );
};

/** Monito de palitos. */
export const Monito: React.FC<{ t: number; accion: Accion; entorno: Entorno; ola?: boolean; cara?: Cara }> = ({ t, accion, entorno, ola, cara }) => {
  const s = Math.sin(t * 9);
  let brazoI: [number, number] = [-28 + Math.sin(t * 2) * 4, -10];
  let brazoD: [number, number] = [28 - Math.sin(t * 2) * 4, 10];
  let piernaI: [number, number] = [-14, -6];
  let piernaD: [number, number] = [14, 6];
  let rebote = -Math.abs(Math.sin(t * 1.8)) * 4;
  let inclina = 0;
  let gesto: Cara = cara ?? "feliz";

  if (accion === "caminar") {
    piernaI = [26 * s, 26 * s - 18];
    piernaD = [-26 * s, -26 * s - 18];
    brazoI = [-24 * s - 8, -24 * s + 25];
    brazoD = [24 * s + 8, 24 * s + 25];
    rebote = -Math.abs(s) * 12;
  } else if (accion === "saltar" && !ola) {
    brazoI = [-125 - 8 * Math.sin(t * 10), -155];
    brazoD = [125 + 8 * Math.sin(t * 10), 155];
    piernaI = [-22, -12];
    piernaD = [22, 12];
    gesto = cara ?? "alegre";
  } else if (accion === "esperar") {
    brazoD = [35, -164]; // mano en la barbilla
    inclina = -5;
    gesto = cara ?? "pensando";
  } else if (accion === "olfatear") {
    inclina = 14;
    brazoI = [-50, -35];
    brazoD = [-30, -15];
  }
  if (ola) {
    brazoD = [120 + 10 * Math.sin(t * 9), 158 + 18 * Math.sin(t * 9)];
    gesto = cara ?? "alegre";
  }
  const ojo = (t % 3.1) > 2.95 ? 0.15 : 1;

  return (
    <g transform={`translate(0 ${rebote})`}>
      <ellipse cx={10} cy={4 - rebote} rx={120} ry={14} fill="#000" opacity={0.08} />
      <Extremidad x={0} y={-215} a={piernaI[0]} b={piernaI[1]} l1={110} l2={105} final="pie" />
      <Extremidad x={0} y={-215} a={piernaD[0]} b={piernaD[1]} l1={110} l2={105} final="pie" />
      <g transform={`rotate(${inclina} 0 -215)`}>
        <path d="M 0 -215 Q 4 -310 0 -398" {...linea} />
        <Extremidad x={0} y={-360} a={brazoI[0]} b={brazoI[1]} l1={100} l2={95} final="mano" />
        <Extremidad x={0} y={-360} a={brazoD[0]} b={brazoD[1]} l1={100} l2={95} final="mano" />
        {/* cabeza */}
        <g transform={`rotate(${Math.sin(t * 1.4) * 4} 0 -470)`}>
          <circle cx={0} cy={-470} r={74} {...linea} fill="#fff" />
          <g transform={`translate(0 -485) scale(1 ${ojo})`}>
            {gesto === "alegre" ? (
              <>
                <path d="M -36 6 Q -26 -12 -16 6" {...linea} strokeWidth={9} />
                <path d="M 16 6 Q 26 -12 36 6" {...linea} strokeWidth={9} />
              </>
            ) : (
              <>
                <circle cx={-24} cy={0} r={8} fill={TINTA} />
                <circle cx={24} cy={0} r={8} fill={TINTA} />
              </>
            )}
          </g>
          {gesto === "sorpresa" ? (
            <ellipse cx={0} cy={-437} rx={14} ry={18} {...linea} fill="#fff" strokeWidth={9} />
          ) : gesto === "alegre" ? (
            <path d="M -34 -452 Q 0 -400 34 -452 Z" {...linea} fill="#ff6b81" strokeWidth={9} />
          ) : gesto === "pensando" ? (
            <path d="M -14 -440 Q 8 -446 28 -436" {...linea} strokeWidth={9} />
          ) : (
            <path d="M -32 -450 Q 0 -418 32 -450" {...linea} strokeWidth={9} />
          )}
          <Sombrero entorno={entorno} />
        </g>
      </g>
      {gesto === "alegre" || gesto === "sorpresa" ? <Rayitas x={0} y={-480} r={95} t={t} /> : null}
      {gesto === "pensando" ? (
        <g transform={`translate(${-150 + Math.sin(t * 2) * 6} -650)`}>
          <circle cx={95} cy={95} r={10} {...linea} strokeWidth={8} fill="#fff" />
          <circle cx={70} cy={60} r={16} {...linea} strokeWidth={8} fill="#fff" />
          <path d="M -60 0 Q -90 -50 -40 -70 Q -20 -120 30 -100 Q 80 -120 95 -70 Q 140 -50 100 0 Q 60 30 0 15 Q -40 30 -60 0 Z" {...linea} fill="#fff" strokeWidth={10} />
          <path d="M 5 -55 Q 10 -80 30 -75 Q 50 -65 30 -45 Q 20 -38 20 -25" stroke="#ffb000" strokeWidth={12} fill="none" strokeLinecap="round" />
          <circle cx={20} cy={-8} r={7} fill="#ffb000" />
        </g>
      ) : null}
      {accion === "olfatear"
        ? [0, 1, 2].map((i) => {
            const f = ((t * 1.3 + i / 3) % 1 + 1) % 1;
            return <path key={i} d={`M ${110 + f * 90} ${-470 - f * 40} q 15 -15 0 -30 q -15 -15 0 -30`} stroke="#8a5cf6" strokeWidth={10} fill="none" strokeLinecap="round" opacity={Math.sin(f * Math.PI)} />;
          })
        : null}
    </g>
  );
};

/** Perro o gato garabateado, mirando a la derecha. */
export const Mascotita: React.FC<{ t: number; accion: Accion; gato?: boolean }> = ({ t, accion, gato }) => {
  const camina = accion === "caminar";
  const s = camina ? Math.sin(t * 11) : 0;
  const cola = Math.sin(t * (accion === "saltar" ? 20 : gato ? 3 : 10)) * (gato ? 10 : 25);
  const rebote = camina ? -Math.abs(s) * 8 : 0;
  const cabeza = accion === "olfatear" ? 16 + Math.sin(t * 14) * 3 : accion === "esperar" ? -10 + Math.sin(t * 1.2) * 6 : Math.sin(t * 1.6) * 4;
  const ojo = ((t + 1.1) % 3.1) > 2.95 ? 0.15 : 1;
  const pata = (x: number, g: number) => {
    const [px, py] = punta(x, -120, g, 120);
    return (
      <g key={x}>
        <path d={`M ${x} -120 L ${px} ${py}`} {...linea} />
        <ellipse cx={px + 8} cy={py} rx={18} ry={10} fill={TINTA} />
      </g>
    );
  };
  return (
    <g transform={`translate(0 ${rebote})`}>
      <ellipse cx={0} cy={4 - rebote} rx={150} ry={14} fill="#000" opacity={0.08} />
      <g transform={`translate(-118 -170) rotate(${cola - (gato ? 0 : 30)})`}>
        <path d={gato ? "M 0 0 Q -70 -10 -60 -110 Q -55 -150 -20 -150" : "M 0 0 Q -45 -30 -40 -95"} {...linea} />
      </g>
      {pata(-85, -22 * s)}
      {pata(-45, 22 * s)}
      {pata(55, 22 * s)}
      {pata(95, -22 * s)}
      <ellipse cx={0} cy={-165} rx={125} ry={58} {...linea} fill="#fff" />
      {!gato ? <ellipse cx={-30} cy={-180} rx={38} ry={22} fill="#f4c27a" /> : null}
      {!gato ? <path d="M 78 -205 Q 92 -170 82 -128" stroke="#e63946" strokeWidth={14} fill="none" strokeLinecap="round" /> : null}
      <g transform={`translate(130 -220) rotate(${cabeza})`}>
        {gato ? (
          <>
            <path d="M -48 -30 L -40 -95 L -5 -55" {...linea} fill="#fff" />
            <path d="M 10 -58 L 45 -98 L 52 -28" {...linea} fill="#fff" />
          </>
        ) : null}
        <circle cx={0} cy={0} r={64} {...linea} fill="#fff" />
        {!gato ? <path d="M -40 -40 Q -80 -10 -62 50 Q -40 40 -30 -10" {...linea} fill="#f4c27a" strokeWidth={10} /> : null}
        <g transform={`translate(18 -14) scale(1 ${ojo})`}>
          <circle cx={0} cy={0} r={8} fill={TINTA} />
        </g>
        <ellipse cx={gato ? 55 : 66} cy={8} rx={gato ? 9 : 13} ry={gato ? 7 : 10} fill={gato ? "#ff8fab" : TINTA} />
        <path d={`M ${gato ? 50 : 60} 24 Q 40 40 22 30`} {...linea} strokeWidth={8} />
        {!gato && (accion === "saltar" || accion === "esperar") ? <ellipse cx={42} cy={42} rx={10} ry={15} fill="#ff6b81" stroke={TINTA} strokeWidth={6} /> : null}
        {gato ? (
          <g stroke={TINTA} strokeWidth={5} strokeLinecap="round">
            <line x1={50} y1={20} x2={100} y2={12} />
            <line x1={50} y1={28} x2={98} y2={34} />
          </g>
        ) : null}
      </g>
      {accion === "olfatear"
        ? [0, 1, 2].map((i) => {
            const f = ((t * 1.3 + i / 3) % 1 + 1) % 1;
            return <path key={i} d={`M ${230 + f * 80} ${-230 - f * 40} q 15 -15 0 -30 q -15 -15 0 -30`} stroke="#8a5cf6" strokeWidth={10} fill="none" strokeLinecap="round" opacity={Math.sin(f * Math.PI)} />;
          })
        : null}
      {accion === "saltar" ? <Rayitas x={130} y={-230} r={80} t={t} /> : null}
    </g>
  );
};
