import React from 'react';
import {Cuerpo, P, linea} from './Personajes';

const T = '#2a2222';

export const Nico: React.FC<P> = (p) => (
  <Cuerpo
    {...p} lado={1} piel="#e8b088" camisa="#7c3aed"
    detalle={<path d="M -46 -110 L 46 -110 M -48 -70 L 48 -70" stroke="#ffd21f" strokeWidth={16} />}
    adelante={
      <path d="M -138 -52 L -160 -118 L -108 -112 L -116 -188 L -52 -142 L -20 -214 L 20 -150 L 78 -196 L 82 -132 L 156 -138 L 138 -56 Q 70 -108 0 -96 Q -76 -108 -138 -52 Z" fill="#e8591c" stroke="#141414" strokeWidth={10} strokeLinejoin="round" />
    }
  />
);

export const Abuela: React.FC<P> = (p) => (
  <Cuerpo
    {...p} lado={-1} piel="#f0c29e" camisa="#e0457b"
    detalle={<path d="M -34 -108 L 34 -108 L 46 8 Q 0 22 -46 8 Z M -34 -108 L -46 -162 M 34 -108 L 46 -162" fill="#fff4d6" stroke="#141414" strokeWidth={7} strokeLinejoin="round" />}
    atras={<g fill="#d9dbe3" stroke="#141414" strokeWidth={9}><circle cx={0} cy={-168} r={58} /><circle cx={-122} cy={-20} r={52} /><circle cx={122} cy={-20} r={52} /></g>}
    adelante={
      <g>
        <path d="M -136 -44 Q -130 -168 0 -150 Q 130 -168 136 -44 Q 90 -112 6 -100 Q -80 -112 -136 -44 Z" fill="#d9dbe3" stroke="#141414" strokeWidth={9} strokeLinejoin="round" />
        <g {...linea} stroke="#7a1f3d" strokeWidth={8}>
          <circle cx={-46} cy={-12} r={48} /><circle cx={46} cy={-12} r={48} /><path d="M -2 -16 Q 0 -24 2 -16 M -94 -18 L -136 -34 M 94 -18 L 136 -34" />
        </g>
      </g>
    }
  />
);

export const Cocina: React.FC = () => (
  <g>
    <rect x={-600} y={-400} width={2300} height={1760} fill="#bfe8dc" />
    {Array.from({length: 24}, (_, i) => <path key={i} d={`M ${-600 + i * 100} 860 L ${-600 + i * 100} 1360`} stroke="#9fd4c5" strokeWidth={6} />)}
    {[860, 960, 1060, 1160, 1260].map((y) => <path key={y} d={`M -600 ${y} L 1700 ${y}`} stroke="#9fd4c5" strokeWidth={6} />)}
    {/* alacenas */}
    {[40, 260].map((x) => (
      <g key={x}>
        <rect x={x} y={430} width={210} height={300} rx={14} fill="#c98a4b" stroke={T} strokeWidth={11} />
        <circle cx={x + 170} cy={590} r={14} fill={T} />
      </g>
    ))}
    {/* ventana con cortinas */}
    <rect x={620} y={440} width={400} height={340} rx={14} fill="#8fd3ff" stroke={T} strokeWidth={14} />
    <circle cx={900} cy={530} r={46} fill="#ffe25c" />
    <path d="M 620 440 Q 740 560 640 780 L 620 780 Z M 1020 440 Q 900 560 1000 780 L 1020 780 Z" fill="#ff7a6b" stroke={T} strokeWidth={9} strokeLinejoin="round" />
    {/* piso de baldosa */}
    <rect x={-600} y={1360} width={2300} height={1000} fill="#e9c9a0" />
    {Array.from({length: 40}, (_, i) => <rect key={i} x={-600 + (i % 10) * 230 + (Math.floor(i / 10) % 2) * 115} y={1360 + Math.floor(i / 10) * 115} width={115} height={115} fill="#d9a873" />)}
    <path d="M -600 1360 L 1700 1360" stroke={T} strokeWidth={12} />
    {/* estufa y olla */}
    <rect x={450} y={1060} width={200} height={310} rx={12} fill="#e8edf2" stroke={T} strokeWidth={10} />
    <rect x={475} y={1150} width={150} height={150} rx={10} fill="#4b5563" stroke={T} strokeWidth={8} />
    <path d="M 480 960 L 620 960 L 610 1060 L 490 1060 Z M 466 960 L 634 960" fill="#ef4444" stroke={T} strokeWidth={10} strokeLinejoin="round" />
    <path d="M 520 925 q -22 -30 0 -60 q 22 -30 0 -60 M 580 925 q -22 -30 0 -60 q 22 -30 0 -60" stroke="#fff" strokeWidth={14} fill="none" strokeLinecap="round" />
  </g>
);
