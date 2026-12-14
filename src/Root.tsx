import { Composition } from "remotion";
import { OlfatoPerro } from "./Video";
import { FPS, TOTAL_FRAMES } from "./timeline";
import { FPS_AUTO, VideoAuto, calcularMetadatos } from "./auto/VideoAuto";
import { PROPS_EJEMPLO } from "./auto/ejemplo";
import { Diapositiva, DIAPOSITIVA_EJEMPLO } from "./fb/Diapositiva";
import { Still } from "remotion";
import { FPS_REEL, REEL_VIDEO_EJEMPLO, ReelVideo, metadatosReelVideo } from "./fb/ReelVideo";
import { FPS_ORACION, REEL_ORACION_EJEMPLO, ReelOracion, metadatosReelOracion } from "./fb/ReelOracion";
import { FPS_TUTORIAL, REEL_TUTORIAL_EJEMPLO, ReelTutorial, metadatosReelTutorial } from "./fb/ReelTutorial";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="OlfatoPerro"
        component={OlfatoPerro}
        durationInFrames={TOTAL_FRAMES}
        fps={FPS}
        width={1080}
        height={1920}
      />
      {/* Video automático: el guion, la voz y los tiempos llegan como props */}
      <Composition
        id="Auto"
        component={VideoAuto}
        durationInFrames={Math.round(PROPS_EJEMPLO.duracion * FPS_AUTO)}
        fps={FPS_AUTO}
        width={1080}
        height={1920}
        defaultProps={PROPS_EJEMPLO}
        calculateMetadata={calcularMetadatos}
      />
      {/* Reel con clips de video reales */}
      <Composition id="ReelVideo" component={ReelVideo} durationInFrames={90} fps={FPS_REEL} width={1080} height={1920} defaultProps={REEL_VIDEO_EJEMPLO} calculateMetadata={metadatosReelVideo} />
      {/* Tutorial paso a paso (Crea tus manualidades) */}
      <Composition id="ReelTutorial" component={ReelTutorial} durationInFrames={90} fps={FPS_TUTORIAL} width={1080} height={1920} defaultProps={REEL_TUTORIAL_EJEMPLO} calculateMetadata={metadatosReelTutorial} />
      {/* Oración de la mañana (Reflexiones) */}
      <Composition id="ReelOracion" component={ReelOracion} durationInFrames={90} fps={FPS_ORACION} width={1080} height={1920} defaultProps={REEL_ORACION_EJEMPLO} calculateMetadata={metadatosReelOracion} />
      {/* Imagen o diapositiva de carrusel para Facebook */}
      <Still id="Diapositiva" component={Diapositiva} width={1080} height={1350} defaultProps={DIAPOSITIVA_EJEMPLO} />
    </>
  );
};
