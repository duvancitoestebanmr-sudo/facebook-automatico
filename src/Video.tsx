import { AbsoluteFill, Html5Audio, Sequence, getStaticFiles, staticFile } from "remotion";
import { Captions } from "./Captions";
import { FPS, SCENES, VOZ_START, VOZ_TRIM, sceneFrames, sceneStarts } from "./timeline";
import { S0Gancho } from "./scenes/S0Gancho";
import { S1Hook } from "./scenes/S1Hook";
import { S2Receptores } from "./scenes/S2Receptores";
import { S3Cocina } from "./scenes/S3Cocina";
import { S4Calle } from "./scenes/S4Calle";
import { S5Puerta } from "./scenes/S5Puerta";
import { S6Llegada } from "./scenes/S6Llegada";

const COMPONENTS: Record<string, React.FC> = {
  gancho: S0Gancho,
  nariz: S1Hook,
  receptores: S2Receptores,
  cocina: S3Cocina,
  calle: S4Calle,
  puerta: S5Puerta,
  llegada: S6Llegada,
};

// Guarda la voz de ElevenLabs como public/voz.mp3 y se incluye sola.
const hasFile = (name: string) => getStaticFiles().some((f) => f.name === name);

export const OlfatoPerro: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {SCENES.map((scene, i) => {
        const Comp = COMPONENTS[scene.id];
        return (
          <Sequence key={scene.id} from={sceneStarts[i]} durationInFrames={sceneFrames[i]} name={scene.id}>
            <Comp />
          </Sequence>
        );
      })}
      <Captions />
      {hasFile("gancho.mp3") ? <Html5Audio src={staticFile("gancho.mp3")} /> : null}
      {hasFile("voz.mp3") ? (
        <Sequence from={Math.round(VOZ_START * FPS)} name="voz">
          <Html5Audio src={staticFile("voz.mp3")} trimBefore={Math.round(VOZ_TRIM * FPS)} />
        </Sequence>
      ) : null}
      {hasFile("musica.mp3") ? <Html5Audio src={staticFile("musica.mp3")} volume={0.12} loop /> : null}
    </AbsoluteFill>
  );
};
