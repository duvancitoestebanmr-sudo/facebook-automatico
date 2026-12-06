// Personajes 2D estilo caricatura (SVG). El origen (0,0) está en los pies del personaje.
import type { Accion } from "../auto/tipos";

export const LINEA = "#2b2235";
const contorno = { stroke: LINEA, strokeWidth: 8, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

// Parpadeo cada ~3 s (dura unas décimas)
const parpadeo = (t: number, fase = 0) => (((t + fase) % 3.1) > 2.95 ? 0.12 : 1);

// Línea gruesa con borde: se dibuja dos veces (borde oscuro y color encima)
const Trazo: React.FC<{ d: string; color: string; ancho: number }> = ({ d, color, ancho }) => (
  <>
    <path d={d} fill="none" stroke={LINEA} strokeWidth={ancho + 16} strokeLinecap="round" />
    <path d={d} fill="none" stroke={color} strokeWidth={ancho} strokeLinecap="round" />
  </>
);

const Pata: React.FC<{ x: number; giro: number; color: string; claro: string }> = ({ x, giro, color, claro }) => (
  <g transform={`rotate(${giro} ${x + 21} -125)`}>
    <rect x={x} y={-130} width={42} height={118} rx={20} fill={color} {...contorno} />
    <ellipse cx={x + 26} cy={-12} rx={30} ry={16} fill={claro} {...contorno} />
  </g>
);

/** Perro o gato mirando a la derecha. */
export const Mascota: React.FC<{ t: number; accion: Accion; gato?: boolean }> = ({ t, accion, gato }) => {
  const camina = accion === "caminar";
  const olfatea = accion === "olfatear";
  const salta = accion === "saltar";
  const paso = camina ? Math.sin(t * 11) * 22 : 0;
  const rebote = camina ? -Math.abs(Math.sin(t * 11)) * 10 : -Math.abs(Math.sin(t * 2.2)) * 5;
  const velCola = salta ? 20 : accion === "esperar" ? 4 : gato ? 3 : 11;
  const cola = Math.sin(t * velCola) * (gato ? 12 : 28);
  const cabeza = olfatea ? 14 + Math.sin(t * 14) * 3 : accion === "esperar" ? Math.sin(t * 1.2) * 10 - 6 : Math.sin(t * 1.6) * 4;
  const ojo = parpadeo(t, gato ? 1.3 : 0);

  const c = gato
    ? { cuerpo: "#a4adc2", oscuro: "#6f7890", claro: "#e9ecf3", nariz: "#ff8fab" }
    : { cuerpo: "#e0a55e", oscuro: "#9c5f2e", claro: "#fbe3c2", nariz: LINEA };

  return (
    <g transform={`translate(0 ${rebote})`}>
      {/* sombra */}
      <ellipse cx={0} cy={4 - rebote} rx={170} ry={18} fill="#000" opacity={0.15} />
      {/* cola */}
      <g transform={`translate(-135 -200) rotate(${cola - (gato ? 10 : 35)})`}>
        <Trazo d={gato ? "M 0 0 Q -80 -10 -78 -130 Q -76 -175 -40 -180" : "M 0 0 Q -55 -35 -45 -105"} color={c.cuerpo} ancho={gato ? 24 : 30} />
      </g>
      {/* patas de atrás */}
      <Pata x={-120} giro={-paso} color={c.oscuro} claro={c.claro} />
      <Pata x={50} giro={paso} color={c.oscuro} claro={c.claro} />
      {/* cuerpo */}
      <ellipse cx={0} cy={-170} rx={gato ? 140 : 150} ry={gato ? 72 : 84} fill={c.cuerpo} {...contorno} />
      <ellipse cx={20} cy={-138} rx={90} ry={34} fill={c.claro} opacity={0.9} />
      {gato
        ? [-60, -20, 20].map((x) => <path key={x} d={`M ${x} -238 q 10 30 0 52`} fill="none" stroke={c.oscuro} strokeWidth={10} strokeLinecap="round" />)
        : null}
      {/* patas de adelante */}
      <Pata x={-80} giro={paso} color={c.cuerpo} claro={c.claro} />
      <Pata x={90} giro={-paso} color={c.cuerpo} claro={c.claro} />
      {/* collar */}
      {!gato ? <rect x={78} y={-232} width={36} height={86} rx={14} fill="#e5484d" {...contorno} transform="rotate(-18 96 -190)" /> : null}
      {/* cabeza */}
      <g transform={`translate(140 -265) rotate(${cabeza})`}>
        {gato ? (
          <>
            <path d="M -70 -40 L -55 -135 L -5 -78 Z" fill={c.cuerpo} {...contorno} />
            <path d="M 10 -80 L 55 -138 L 70 -40 Z" fill={c.cuerpo} {...contorno} />
            <path d="M -52 -55 L -48 -105 L -20 -75 Z" fill={c.nariz} />
            <path d="M 22 -78 L 50 -112 L 55 -58 Z" fill={c.nariz} />
          </>
        ) : null}
        <circle cx={0} cy={0} r={gato ? 82 : 88} fill={c.cuerpo} {...contorno} />
        {/* hocico */}
        <ellipse cx={gato ? 38 : 62} cy={30} rx={gato ? 48 : 60} ry={gato ? 34 : 42} fill={c.claro} {...contorno} />
        {/* oreja de perro (caída) */}
        {!gato ? (
          <ellipse cx={-48} cy={-30} rx={34} ry={72} fill={c.oscuro} {...contorno} transform={`rotate(${22 + Math.sin(t * 6) * (salta ? 10 : 3)} -48 -60)`} />
        ) : null}
        {/* ojo */}
        <g transform={`translate(${gato ? 18 : 22} -22) scale(1 ${ojo})`}>
          <ellipse cx={0} cy={0} rx={gato ? 22 : 20} ry={gato ? 26 : 24} fill="#fff" {...contorno} strokeWidth={6} />
          <ellipse cx={6} cy={2} rx={gato ? 8 : 11} ry={gato ? 18 : 13} fill={LINEA} />
          <circle cx={10} cy={-6} r={5} fill="#fff" />
        </g>
        {gato ? (
          <g transform="translate(-34 -18)">
            <g transform={`scale(1 ${ojo})`}>
              <ellipse cx={0} cy={0} rx={18} ry={22} fill="#fff" {...contorno} strokeWidth={6} />
              <ellipse cx={5} cy={2} rx={7} ry={15} fill={LINEA} />
            </g>
          </g>
        ) : null}
        {/* nariz */}
        <ellipse cx={gato ? 70 : 112} cy={gato ? 18 : 12} rx={gato ? 12 : 20} ry={gato ? 9 : 15} fill={c.nariz} {...contorno} strokeWidth={5} />
        {/* boca */}
        <path d={gato ? "M 70 28 q -8 16 -22 8 M 70 28 q 6 16 20 8" : "M 112 30 q -10 26 -40 18"} fill="none" stroke={LINEA} strokeWidth={6} strokeLinecap="round" />
        {!gato && (salta || accion === "esperar") ? <ellipse cx={86} cy={62} rx={16} ry={22} fill="#ff7a9a" {...contorno} strokeWidth={5} /> : null}
        {gato ? (
          <g stroke={LINEA} strokeWidth={4} strokeLinecap="round">
            <line x1={60} y1={34} x2={120} y2={26} />
            <line x1={60} y1={42} x2={118} y2={48} />
          </g>
        ) : null}
        {/* cachete */}
        <circle cx={gato ? -6 : 0} cy={30} r={13} fill="#ff8fab" opacity={0.55} />
        {/* olfateo: ondas de olor */}
        {olfatea
          ? [0, 1, 2].map((i) => {
              const f = ((t * 1.4 + i / 3) % 1 + 1) % 1;
              return (
                <path
                  key={i}
                  d={`M ${140 + f * 90} ${10 - f * 40} q 15 -15 0 -30 q -15 -15 0 -30`}
                  fill="none"
                  stroke="#7a4dff"
                  strokeWidth={8}
                  strokeLinecap="round"
                  opacity={Math.sin(f * Math.PI)}
                />
              );
            })
          : null}
      </g>
    </g>
  );
};

/** Persona de frente. ola: brazo derecho saludando. */
export const Persona: React.FC<{ t: number; accion: Accion; ola?: boolean }> = ({ t, accion, ola }) => {
  const camina = accion === "caminar";
  const paso = camina ? Math.sin(t * 9) * 18 : 0;
  const rebote = camina ? -Math.abs(Math.sin(t * 9)) * 10 : -Math.abs(Math.sin(t * 1.8)) * 4;
  const saluda = ola || accion === "saltar";
  const brazoDer = saluda ? -150 + Math.sin(t * 10) * 18 : 10 + Math.sin(t * 2) * 4 - paso;
  const brazoIzq = -10 - Math.sin(t * 2) * 4 + paso;
  const ojo = parpadeo(t, 0.7);
  const cabeza = Math.sin(t * 1.3) * 4;
  const piel = "#f2c29b";
  return (
    <g transform={`translate(0 ${rebote})`}>
      <ellipse cx={0} cy={4 - rebote} rx={130} ry={18} fill="#000" opacity={0.15} />
      {/* piernas */}
      <g transform={`rotate(${paso} -30 -180)`}>
        <rect x={-58} y={-185} width={50} height={175} rx={22} fill="#3d4a7a" {...contorno} />
        <ellipse cx={-38} cy={-12} rx={40} ry={20} fill="#2f2f3a" {...contorno} />
      </g>
      <g transform={`rotate(${-paso} 30 -180)`}>
        <rect x={8} y={-185} width={50} height={175} rx={22} fill="#3d4a7a" {...contorno} />
        <ellipse cx={38} cy={-12} rx={40} ry={20} fill="#2f2f3a" {...contorno} />
      </g>
      {/* brazos */}
      <g transform={`rotate(${brazoIzq} -88 -375)`}>
        <rect x={-112} y={-385} width={46} height={190} rx={22} fill="#ff7a59" {...contorno} />
        <circle cx={-89} cy={-190} r={28} fill={piel} {...contorno} />
      </g>
      <g transform={`rotate(${brazoDer} 88 -375)`}>
        <rect x={66} y={-385} width={46} height={190} rx={22} fill="#ff7a59" {...contorno} />
        <circle cx={89} cy={-190} r={28} fill={piel} {...contorno} />
      </g>
      {/* torso */}
      <rect x={-95} y={-400} width={190} height={235} rx={60} fill="#ff7a59" {...contorno} />
      <path d="M -40 -395 Q 0 -350 40 -395" fill="#fff" {...contorno} strokeWidth={6} />
      {/* cabeza */}
      <g transform={`rotate(${cabeza} 0 -420)`}>
        <circle cx={0} cy={-490} r={100} fill={piel} {...contorno} />
        <path d="M -102 -495 Q -112 -610 0 -605 Q 112 -610 102 -495 Q 70 -555 0 -548 Q -60 -560 -102 -495 Z" fill="#3b2416" {...contorno} />
        <g transform={`translate(-36 -485) scale(1 ${ojo})`}>
          <ellipse cx={0} cy={0} rx={13} ry={18} fill={LINEA} />
          <circle cx={4} cy={-6} r={5} fill="#fff" />
        </g>
        <g transform={`translate(36 -485) scale(1 ${ojo})`}>
          <ellipse cx={0} cy={0} rx={13} ry={18} fill={LINEA} />
          <circle cx={4} cy={-6} r={5} fill="#fff" />
        </g>
        <circle cx={-62} cy={-445} r={16} fill="#ff8fab" opacity={0.6} />
        <circle cx={62} cy={-445} r={16} fill="#ff8fab" opacity={0.6} />
        <path d={saluda ? "M -38 -440 Q 0 -395 38 -440 Z" : "M -34 -440 Q 0 -410 34 -440"} fill={saluda ? "#b8324a" : "none"} stroke={LINEA} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </g>
  );
};
