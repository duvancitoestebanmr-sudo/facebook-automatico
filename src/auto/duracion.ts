import { createContext, useContext } from "react";
import { useVideoConfig } from "remotion";

// Duración (en fotogramas) de la escena actual. useVideoConfig() dentro de una <Sequence>
// devuelve la duración del video completo, no la de la escena, así que se pasa por contexto.
export const DuracionEscena = createContext<number | null>(null);

export const useDuracionEscena = () => {
  const propia = useContext(DuracionEscena);
  const { durationInFrames } = useVideoConfig();
  return propia ?? durationInFrames;
};
