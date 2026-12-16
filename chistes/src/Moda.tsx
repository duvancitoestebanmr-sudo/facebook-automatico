import React from 'react';
import {Cuerpo, P, linea} from './Personajes';

const T = '#2a2222';
const PELO = '#3b2314';

// Vale: muchacha de pelo largo, moño rosado y blusa turquesa
export const Vale: React.FC<P> = (p) => (
  <Cuerpo
    {...p} lado={1} piel="#f0bd92" camisa="#12b3a6"
    detalle={<path d="M -30 -168 Q 0 -138 30 -168 M -48 -46 L 48 -46" {...linea} strokeWidth={7} />}
    atras={<path d="M -140 -60 Q -205 80 -150 190 Q -96 214 -78 150 L -60 40 L 60 40 L 78 150 Q 96 214 150 190 Q 205 80 140 -60 Q 110 -185 0 -182 Q -110 -185 -140 -60 Z" fill={PELO} stroke={T} strokeWidth={10} strokeLinejoin="round" />}
    adelante={
      <g>
        <path d="M -142 -30 Q -150 -172 0 -168 Q 150 -172 142 -30 Q 120 -92 46 -112 Q 20 -76 -56 -88 Q -110 -92 -142 -30 Z" fill={PELO} stroke={T} strokeWidth={9} strokeLinejoin="round" />
        <path d="M 62 -156 L 26 -188 L 30 -130 Z M 62 -156 L 108 -178 L 100 -122 Z" fill="#ff4f8b" stroke={T} strokeWidth={8} strokeLinejoin="round" />
        <circle cx={63} cy={-155} r={14} fill="#ff4f8b" stroke={T} strokeWidth={7} />
      </g>
    }
  />
);

export const Closet: React.FC = () => (
  <g>
    <rect x={-600} y={-400} width={2300} height={1760} fill="#f7d6e0" />
    {Array.from({length: 18}, (_, i) => <path key={i} d={`M ${-600 + i * 130} -400 L ${-600 + i * 130} 1360`} stroke="#f2b5c8" strokeWidth={34} />)}
    {/* perchero con ropa */}
    <path d="M 60 520 L 520 520 M 80 520 L 80 940 M 500 520 L 500 940" stroke={T} strokeWidth={14} fill="none" strokeLinecap="round" />
    {[['#ffffff', 130], ['#2f4b7c', 220], ['#e8b04b', 310], ['#d63d5e', 400]].map(([color, x]) => (
      <g key={x} transform={`translate(${x} 520)`}>
        <path d="M 0 0 L 0 26 L -44 56 L 44 56 L 0 26" fill="none" stroke={T} strokeWidth={6} />
        <path d="M -40 58 L -66 110 L -40 122 L -40 260 L 40 260 L 40 122 L 66 110 L 40 58 Q 0 80 -40 58 Z" fill={color as string} stroke={T} strokeWidth={8} strokeLinejoin="round" />
      </g>
    ))}
    {/* espejo */}
    <ellipse cx={830} cy={680} rx={150} ry={250} fill="#cfeeff" stroke="#b0306a" strokeWidth={22} />
    <path d="M 760 560 L 860 470 M 770 640 L 900 520" stroke="#fff" strokeWidth={18} strokeLinecap="round" />
    {/* piso de madera */}
    <rect x={-600} y={1360} width={2300} height={1000} fill="#c98a4b" />
    {[1440, 1540, 1650, 1770].map((y) => <path key={y} d={`M -600 ${y} L 1700 ${y}`} stroke="#a96d35" strokeWidth={7} />)}
    <path d="M -600 1360 L 1700 1360" stroke={T} strokeWidth={12} />
  </g>
);
