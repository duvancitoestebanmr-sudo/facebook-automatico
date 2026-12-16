import React from 'react';
import {AbsoluteFill, Audio, Composition, Sequence, registerRoot, staticFile, useCurrentFrame, useVideoConfig, interpolate, spring} from 'remotion';
import {loadFont} from '@remotion/google-fonts/Montserrat';
import {Jefe, Pipe, Animo} from './Personajes';
import {Nico, Abuela, Cocina} from './Casa';
import {Oficina, Sueno, Billetes} from './Fondos';
import {Vale, Closet} from './Moda';

const {fontFamily} = loadFont('normal', {weights: ['800', '900'], subsets: ['latin', 'latin-ext']});

type Palabra = {t: string; ini: number; fin: number};
type Linea = {
  quien: 'jefe' | 'pipe'; texto: string; plano: 'general' | 'jefe' | 'pipe';
  jefe: Animo; pipe: Animo; fondo?: 'sueno'; billetes?: boolean; sale?: boolean; tiembla?: boolean; golpe?: boolean;
  pausa?: number; dur: number; palabras: Palabra[]; audio: string;
};
type Serie = 'abuela' | 'moda';
type Props = {titulo: string; serie?: Serie; lineas: Linea[]};

const FPS = 30;
const frames = (l: Linea) => Math.round((l.dur + (l.pausa ?? 0.25)) * FPS);

// Cámara: x,y del punto del escenario que queda en (540, 960) y el zoom
const PLANOS = {
  general: {x: 540, y: 1080, z: 1},
  jefe: {x: 780, y: 930, z: 1.75},
  pipe: {x: 300, y: 1020, z: 1.75},
};

// Devuelve el texto con sus signos para cada palabra hablada
const conSignos = (l: Linea) => {
  const trozos = l.texto.split(/\s+/);
  return trozos.length === l.palabras.length ? trozos : l.palabras.map((p) => p.t);
};

const Subtitulo: React.FC<{linea: Linea; t: number}> = ({linea, t}) => {
  const textos = conSignos(linea);
  let actual = 0;
  linea.palabras.forEach((p, i) => { if (t >= p.ini) actual = i; });
  const grupos: number[][] = [];
  let g: number[] = [];
  textos.forEach((w, i) => {
    g.push(i);
    if (g.length === 3 || /[.?!]$/.test(w)) { grupos.push(g); g = []; }
  });
  if (g.length) grupos.push(g);
  const grupo = grupos.find((x) => x.includes(actual)) ?? grupos[0];
  const color = linea.quien === 'jefe' ? '#ffd21f' : '#38e1ff';
  return (
    <div style={{position: 'absolute', left: 50, right: 50, top: 1540, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0 22px', fontFamily, fontWeight: 900, fontSize: 78, lineHeight: 1.15, textTransform: 'uppercase'}}>
      {grupo.map((i) => (
        <span key={i} style={{color: i === actual ? color : '#fff', WebkitTextStroke: '14px #111', paintOrder: 'stroke fill', transform: i === actual ? 'scale(1.08)' : undefined}}>{textos[i]}</span>
      ))}
    </div>
  );
};

const Escena: React.FC<{linea: Linea; serie?: Serie}> = ({linea, serie}) => {
  const [Izq, Der, Fondo] = serie === 'moda' ? [Vale, Abuela, Closet] : serie === 'abuela' ? [Nico, Abuela, Cocina] : [Pipe, Jefe, Oficina];
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const t = frame / fps;
  const hablando = linea.palabras.some((p) => t >= p.ini && t <= p.fin);
  // boca: abre y cierra mientras dice una palabra
  const boca = hablando ? [0.35, 1, 0.6, 0.85][Math.floor(frame / 3) % 4] : 0;
  const cam = PLANOS[linea.plano];
  const entrada = spring({frame, fps, config: {damping: 14, stiffness: 160}, durationInFrames: 10});
  const golpe = linea.golpe ? interpolate(frame, [0, 8], [1.35, 1], {extrapolateRight: "clamp"}) : 1;
  const zoom = cam.z * interpolate(entrada, [0, 1], [0.96, 1]) * (1 + frame * 0.0004) * golpe;
  const temblor = linea.tiembla || (linea.golpe && frame < 14) ? Math.sin(frame * 2.4) * 18 : 0;
  const salida = linea.sale ? interpolate(t, [linea.dur - 1.3, linea.dur + 0.2], [0, -620], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) : 0;
  const sueno = linea.fondo === 'sueno';
  return (
    <AbsoluteFill style={{overflow: 'hidden', background: '#000'}}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <g transform={`translate(${540 + temblor} 960) scale(${zoom}) translate(${-cam.x} ${-cam.y})`}>
          {sueno ? <Sueno frame={frame} /> : <Fondo />}
          {linea.tiembla ? null : <Izq x={300 + salida} y={1330} animo={linea.pipe} boca={linea.quien === 'pipe' ? boca : 0} frame={frame} habla={linea.quien === 'pipe'} />}
          <Der x={780} y={1330} animo={linea.jefe} boca={linea.quien === 'jefe' ? boca : 0} frame={frame} habla={linea.quien === 'jefe'} />
        </g>
        {linea.billetes ? <Billetes frame={frame} /> : null}
      </svg>
      {sueno ? <div style={{position: 'absolute', top: 290, width: '100%', textAlign: 'center', fontFamily, fontWeight: 900, fontSize: 56, color: '#fff', WebkitTextStroke: '10px #2b1b66', paintOrder: 'stroke fill'}}>💭 EL SUEÑO</div> : null}
      <Subtitulo linea={linea} t={Math.min(t, durationInFrames / fps)} />
    </AbsoluteFill>
  );
};

const Chiste: React.FC<Props> = ({titulo, serie, lineas}) => {
  let desde = 0;
  return (
    <AbsoluteFill>
      {lineas.map((l, i) => {
        const d = frames(l);
        const s = (
          <Sequence key={i} from={desde} durationInFrames={d}>
            <Escena linea={l} serie={serie} />
            <Audio src={staticFile(l.audio)} />
          </Sequence>
        );
        desde += d;
        return s;
      })}
      <div style={{position: 'absolute', top: 110, left: 60, right: 60, background: '#fff', border: '7px solid #111', borderRadius: 30, padding: '18px 26px', textAlign: 'center', fontFamily, fontWeight: 900, fontSize: 41, color: '#111', lineHeight: 1.2}}>{titulo}</div>
    </AbsoluteFill>
  );
};

const Foto: React.FC<{serie?: 'abuela'}> = ({serie}) => {
  const abuela = serie === 'abuela';
  const [Izq, Der] = abuela ? [Nico, Abuela] : [Pipe, Jefe];
  return (
    <AbsoluteFill style={{background: abuela ? '#e0457b' : '#14b8a6'}}>
      <svg width={1080} height={1080}>
        <circle cx={540} cy={540} r={480} fill={abuela ? '#ffe3ec' : '#fff1c9'} />
        <g transform="translate(540 570) scale(1.55) translate(-540 -1030)">
          <Izq x={392} y={1330} animo="feliz" boca={0} frame={10} habla={false} />
          <Der x={690} y={1350} animo={abuela ? 'pillo' : 'bravo'} boca={0} frame={10} habla={false} />
        </g>
      </svg>
      <div style={{position: 'absolute', bottom: 150, left: 205, right: 205, background: '#111', color: '#fff', borderRadius: 60, padding: '22px 0', textAlign: 'center', fontFamily, fontWeight: 900, fontSize: 52}}>{abuela ? 'NICO Y LA ABUELA' : 'PIPE Y EL JEFE'}</div>
    </AbsoluteFill>
  );
};

const Root: React.FC = () => (
  <>
  <Composition id="Foto" component={Foto} width={1080} height={1080} fps={FPS} durationInFrames={1} defaultProps={{serie: undefined as 'abuela' | undefined}} />
  <Composition
    id="Chiste" component={Chiste} width={1080} height={1920} fps={FPS} durationInFrames={300}
    defaultProps={{titulo: '', lineas: []} as Props}
    calculateMetadata={({props}) => ({durationInFrames: Math.max(30, props.lineas.reduce((a, l) => a + frames(l), 0))})}
  />
  </>
);

registerRoot(Root);
