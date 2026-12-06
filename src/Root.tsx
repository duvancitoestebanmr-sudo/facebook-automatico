import { Composition } from "remotion";
import { OlfatoPerro } from "./Video";
import { FPS, TOTAL_FRAMES } from "./timeline";
import { FPS_AUTO, VideoAuto, calcularMetadatos } from "./auto/VideoAuto";
import { PROPS_EJEMPLO } from "./auto/ejemplo";
import { Diapositiva, DIAPOSITIVA_EJEMPLO } from "./fb/Diapositiva";
import { Still } from "remotion";
import { FPS_REEL, REEL_VIDEO_EJEMPLO, ReelVideo, metadatosReelVideo } from "./fb/ReelVideo";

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
      {/* Imagen o diapositiva de carrusel para Facebook */}
      <Still id="Diapositiva" component={Diapositiva} width={1080} height={1350} defaultProps={DIAPOSITIVA_EJEMPLO} />
    </>
  );
};
