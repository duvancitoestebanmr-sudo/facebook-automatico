// Colores y letras de cada video, compartidos por contexto con todas las escenas.
import { createContext, useContext } from "react";
import { loadFont as fredoka } from "@remotion/google-fonts/Fredoka";
import { loadFont as lilita } from "@remotion/google-fonts/LilitaOne";
import { loadFont as luckiest } from "@remotion/google-fonts/LuckiestGuy";
import { loadFont as baloo } from "@remotion/google-fonts/Baloo2";
import { loadFont as bangers } from "@remotion/google-fonts/Bangers";
import type { Apariencia } from "./apariencia-dia";

export const FUENTES = [
  fredoka("normal", { weights: ["700"], subsets: ["latin"] }).fontFamily,
  lilita("normal", { weights: ["400"], subsets: ["latin"] }).fontFamily,
  luckiest("normal", { weights: ["400"], subsets: ["latin"] }).fontFamily,
  baloo("normal", { weights: ["800"], subsets: ["latin"] }).fontFamily,
  bangers("normal", { weights: ["400"], subsets: ["latin"] }).fontFamily,
];

export const PALETAS = [
  { acento: "#FFD23F", acento2: "#FF7A3D" }, // amarillo y naranja (la original)
  { acento: "#4DE3FF", acento2: "#7A5CFF" }, // celeste y violeta
  { acento: "#FF5FA2", acento2: "#FFC14D" }, // rosado y dorado
  { acento: "#7CFF6B", acento2: "#00C2A8" }, // verde lima y turquesa
  { acento: "#FF8A3D", acento2: "#FF3D6E" }, // naranja y rojo
  { acento: "#C9A0FF", acento2: "#4DE3FF" }, // lila y celeste
];

export const AparienciaCtx = createContext<Apariencia | null>(null);

export type AparienciaResuelta = {
  acento: string;
  acento2: string;
  fuente: string;
  subtitulos: number;
  transiciones: number;
  camara: number;
  rotulo: number;
};

// Sin apariencia (videos viejos o el video del perro original) se ve como siempre
export const useApariencia = (): AparienciaResuelta => {
  const a = useContext(AparienciaCtx);
  const p = PALETAS[(a?.paleta ?? 0) % PALETAS.length];
  return {
    acento: p.acento,
    acento2: p.acento2,
    fuente: FUENTES[(a?.fuente ?? 0) % FUENTES.length],
    subtitulos: a?.subtitulos ?? 0,
    transiciones: a?.transiciones ?? 0,
    camara: a?.camara ?? 0,
    rotulo: a?.rotulo ?? 0,
  };
};
