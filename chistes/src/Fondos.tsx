import React from 'react';

const T = '#2a2222';

export const Oficina: React.FC = () => (
  <g>
    <rect x={-600} y={-400} width={2300} height={1760} fill="#f6dfb4" />
    {Array.from({length: 16}, (_, i) => <rect key={i} x={-600 + i * 150} y={-400} width={60} height={1760} fill="#f1d6a4" />)}
    {/* ventana con ciudad */}
    <rect x={70} y={430} width={420} height={380} rx={14} fill="#8fd3ff" stroke={T} strokeWidth={14} />
    <circle cx={400} cy={510} r={40} fill="#ffe25c" />
    {[[90, 640, 80], [175, 590, 70], [250, 680, 90], [345, 610, 65], [415, 700, 62]].map(([x, y, w]) => (
      <g key={x}>
        <rect x={x} y={y} width={w} height={803 - y} fill="#5f7fb8" />
        {[0, 1, 2].map((r) => <rect key={r} x={x + 14} y={y + 18 + r * 34} width={w - 28} height={12} fill="#fff3a8" />)}
      </g>
    ))}
    <path d="M 280 430 L 280 810 M 70 620 L 490 620" stroke={T} strokeWidth={10} />
    {/* reloj: las 11 */}
    <circle cx={690} cy={500} r={82} fill="#fff" stroke={T} strokeWidth={14} />
    <path d="M 690 500 L 690 436 M 690 500 L 662 453" stroke={T} strokeWidth={11} strokeLinecap="round" />
    {/* cuadro */}
    <rect x={850} y={440} width={240} height={190} fill="#fff" stroke="#8a5a32" strokeWidth={18} />
    <path d="M 870 600 L 920 550 L 960 572 L 1010 500 L 1070 480" stroke="#e11d2e" strokeWidth={12} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    {/* piso */}
    <rect x={-600} y={1360} width={2300} height={1000} fill="#b9793f" />
    {Array.from({length: 7}, (_, i) => <path key={i} d={`M -600 ${1420 + i * 80} L 1700 ${1420 + i * 80}`} stroke="#9c612e" strokeWidth={7} />)}
    <path d="M -600 1360 L 1700 1360" stroke={T} strokeWidth={12} />
    {/* archivador y planta */}
    <rect x={-70} y={1040} width={170} height={350} rx={10} fill="#8c9bab" stroke={T} strokeWidth={10} />
    {[1070, 1180, 1290].map((y) => <rect key={y} x={-30} y={y} width={90} height={20} rx={10} fill={T} />)}
    <path d="M 1035 1230 q -90 -60 -60 -160 q 70 40 60 160 q 0 -160 60 -210 q 40 90 -60 210 q 60 -90 130 -80 q -20 90 -130 80" fill="#35a853" stroke={T} strokeWidth={8} strokeLinejoin="round" />
    <path d="M 970 1230 L 1100 1230 L 1080 1390 L 990 1390 Z" fill="#d9663b" stroke={T} strokeWidth={10} strokeLinejoin="round" />
  </g>
);

export const Sueno: React.FC<{frame: number}> = ({frame}) => (
  <g>
    <rect x={-600} y={-400} width={2300} height={2800} fill="#3b2a82" />
    {Array.from({length: 46}, (_, i) => (
      <circle key={i} cx={(i * 263) % 1300 - 110} cy={(i * 397) % 1300 + 120} r={4 + (i % 3) * 3} fill="#fff" opacity={0.45 + 0.5 * Math.abs(Math.sin(frame / 14 + i))} />
    ))}
    <circle cx={850} cy={560} r={90} fill="#ffe9a3" />
    <circle cx={892} cy={532} r={80} fill="#3b2a82" />
    {[0, 1, 2, 3, 4, 5].map((i) => (
      <ellipse key={i} cx={i * 250 - 90 + Math.sin(frame / 30 + i) * 16} cy={1420 + (i % 2) * 40} rx={220} ry={110} fill="#c9bfff" />
    ))}
    <rect x={-600} y={1450} width={2300} height={900} fill="#c9bfff" />
  </g>
);

export const Billetes: React.FC<{frame: number}> = ({frame}) => (
  <g>
    {Array.from({length: 16}, (_, i) => {
      const y = ((i * 211 + frame * (14 + (i % 4) * 3)) % 2100) - 100;
      return (
        <g key={i} transform={`translate(${(i * 337) % 1020 + 30} ${y}) rotate(${Math.sin(frame / 9 + i) * 35})`}>
          <rect x={-55} y={-30} width={110} height={60} rx={8} fill="#6fdc7c" stroke="#14532d" strokeWidth={6} />
          <text textAnchor="middle" y={14} fontSize={40} fontWeight={900} fill="#14532d">$</text>
        </g>
      );
    })}
  </g>
);
