import React from 'react';

export type Animo = 'bravo' | 'cansado' | 'sorpresa' | 'serio' | 'pillo' | 'triste' | 'feliz';

const TINTA = '#141414';
export const linea = {stroke: TINTA, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none'};

// Cara dibujada con el centro de la cabeza en (0,0)
const Cara: React.FC<{animo: Animo; boca: number; frame: number}> = ({animo, boca, frame}) => {
  const parpadeo = frame % 75 < 4;
  const ry = parpadeo ? 4 : {sorpresa: 44, cansado: 26, pillo: 24, serio: 30, bravo: 30, triste: 34, feliz: 36}[animo];
  const pupila = animo === 'sorpresa' ? 9 : 14;
  const cejas: Record<Animo, [number, number, number, number]> = {
    // y exterior izq, y interior izq, y interior der, y exterior der
    bravo: [-86, -48, -48, -86], cansado: [-58, -70, -70, -58], sorpresa: [-92, -104, -104, -92],
    serio: [-62, -62, -62, -62], pillo: [-60, -52, -84, -76], triste: [-54, -86, -86, -54], feliz: [-70, -84, -84, -70],
  };
  const c = cejas[animo];
  const bocaCerrada: Record<Animo, string> = {
    bravo: 'M -48 74 Q 0 44 48 74', cansado: 'M -36 68 Q 0 60 36 70', sorpresa: '', serio: 'M -40 66 L 40 66',
    pillo: 'M -48 62 Q 6 86 52 48', triste: 'M -44 76 Q 0 44 44 76', feliz: 'M -55 52 Q 0 108 55 52',
  };
  return (
    <g>
      {[-46, 46].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy={-14} rx={34} ry={ry} fill="#fff" stroke={TINTA} strokeWidth={7} />
          {!parpadeo && <circle cx={x + (x < 0 ? 6 : -6)} cy={-10} r={pupila} fill={TINTA} />}
        </g>
      ))}
      <path d={`M -84 ${c[0]} L -18 ${c[1]} M 18 ${c[2]} L 84 ${c[3]}`} {...linea} strokeWidth={13} />
      {animo === 'cansado' && <path d="M -72 24 Q -46 34 -20 24 M 20 24 Q 46 34 72 24" {...linea} strokeWidth={5} opacity={0.6} />}
      {boca > 0 ? (
        <g>
          <ellipse cx={0} cy={68} rx={32 + boca * 14} ry={8 + boca * 34} fill="#6b1420" stroke={TINTA} strokeWidth={8} />
          {boca > 0.5 && <ellipse cx={0} cy={68 + boca * 22} rx={22} ry={10} fill="#ff6f7d" />}
        </g>
      ) : animo === 'sorpresa' ? (
        <ellipse cx={0} cy={72} rx={22} ry={30} fill="#6b1420" stroke={TINTA} strokeWidth={8} />
      ) : (
        <path d={bocaCerrada[animo]} {...linea} strokeWidth={10} />
      )}
    </g>
  );
};

export type P = {x: number; y: number; animo: Animo; boca: number; frame: number; habla: boolean};

// Cuerpo de palito. (x, y) = cadera
export const Cuerpo: React.FC<P & {camisa: string; lado: 1 | -1; detalle: React.ReactNode; atras?: React.ReactNode; adelante: React.ReactNode; piel: string}> = ({x, y, animo, boca, frame, habla, camisa, lado, detalle, atras, adelante, piel}) => {
  const resp = Math.sin(frame / 12) * 4;
  const gesto = habla ? Math.sin(frame / 5) * 34 : 0;
  // brazo que gesticula apunta hacia el otro personaje
  const mano = animo === 'feliz' ? {x: 165 * lado, y: -270 + gesto}
    : animo === 'bravo' ? {x: 185 * lado, y: -175 + gesto}
    : animo === 'sorpresa' ? {x: 140 * lado, y: -240}
    : {x: 130 * lado, y: -60 + (habla ? gesto - 70 : 0)};
  const otra = animo === 'feliz' ? {x: -165 * lado, y: -270 - gesto}
    : animo === 'sorpresa' ? {x: -140 * lado, y: -240}
    : {x: -120 * lado, y: -40};
  const salto = habla ? Math.abs(Math.sin(frame / 6)) * -8 : 0;
  const cabeza = animo === 'cansado' || animo === 'triste' ? 8 * lado : habla ? Math.sin(frame / 9) * 3 : 0;
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx={0} cy={222} rx={140} ry={22} fill="#000" opacity={0.22} />
      <path d="M -26 0 L -58 210 L -100 214 M 26 0 L 58 210 L 100 214" {...linea} strokeWidth={24} />
      <g transform={`translate(0 ${resp + salto})`}>
        <path d={`M ${-42 * lado} -130 Q ${-100 * lado} -100 ${otra.x} ${otra.y}`} {...linea} strokeWidth={22} />
        <path d="M -58 -160 Q 0 -185 58 -160 L 50 14 Q 0 30 -50 14 Z" fill={camisa} stroke={TINTA} strokeWidth={9} strokeLinejoin="round" />
        {detalle}
        <path d={`M ${42 * lado} -130 Q ${110 * lado} -90 ${mano.x} ${mano.y}`} {...linea} strokeWidth={22} />
        <circle cx={mano.x} cy={mano.y} r={24} fill={piel} stroke={TINTA} strokeWidth={8} />
        <circle cx={otra.x} cy={otra.y} r={24} fill={piel} stroke={TINTA} strokeWidth={8} />
        <g transform={`translate(0 -300) rotate(${cabeza})`}>
          {atras}
          <circle r={142} fill={piel} stroke={TINTA} strokeWidth={11} />
          <Cara animo={animo} boca={boca} frame={frame} />
          {adelante}
        </g>
      </g>
    </g>
  );
};

export const Pipe: React.FC<P> = (p) => (
  <Cuerpo
    {...p} lado={1} piel="#ffd9a8" camisa="#ff5a4e"
    detalle={<path d="M -34 -60 Q 0 -36 34 -60 M -16 -160 L -20 -108 M 16 -160 L 20 -108" {...linea} strokeWidth={6} />}
    adelante={
      <g>
        <path d="M -136 -62 Q -120 -186 8 -176 Q 122 -170 136 -74 Q 0 -122 -136 -62 Z" fill="#14b8a6" stroke={TINTA} strokeWidth={10} strokeLinejoin="round" />
        <path d="M -120 -82 Q -205 -86 -210 -46 Q -160 -30 -104 -64 Z" fill="#0f8f82" stroke={TINTA} strokeWidth={9} strokeLinejoin="round" />
        <circle cx={4} cy={-176} r={15} fill="#0f8f82" stroke={TINTA} strokeWidth={7} />
      </g>
    }
  />
);

export const Jefe: React.FC<P> = (p) => (
  <Cuerpo
    {...p} lado={-1} piel="#f3b98b" camisa="#3f5bd9"
    detalle={<path d="M 0 -168 L -18 -138 L -6 -126 L -22 -40 L 0 -12 L 22 -40 L 6 -126 L 18 -138 Z" fill="#ffcc1f" stroke={TINTA} strokeWidth={6} strokeLinejoin="round" />}
    atras={<path d="M -128 -70 Q -190 -40 -150 10 Q -178 40 -134 62 Z M 128 -70 Q 190 -40 150 10 Q 178 40 134 62 Z" fill="#7a7f8a" stroke={TINTA} strokeWidth={9} strokeLinejoin="round" />}
    adelante={
      <g>
        <path d="M -20 -140 Q -6 -192 30 -184 M 6 -142 Q 28 -176 58 -164" {...linea} strokeWidth={8} />
        <path d="M 0 34 Q -34 14 -92 52 Q -50 66 0 46 Q 50 66 92 52 Q 34 14 0 34 Z" fill="#6b4a32" stroke={TINTA} strokeWidth={7} strokeLinejoin="round" />
        {p.animo === 'bravo' && <path d="M 92 -112 q 14 14 0 28 M 126 -112 q -14 14 0 28 M 95 -115 q 14 14 28 0 M 95 -81 q 14 -14 28 0" stroke="#e11d2e" strokeWidth={9} fill="none" strokeLinecap="round" />}
      </g>
    }
  />
);
