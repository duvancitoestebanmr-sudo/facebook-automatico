// Imagen 1080x1350 para publicaciones de imagen y carruseles de Facebook.
// El texto viene de la parrilla; "·" marca un salto de línea.
// Cada página tiene su diseño (campo "diseno"): scrapbook (Manualidades), revista (Moda) o simple.
import { AbsoluteFill, Img, staticFile } from "remotion";
import { loadFont as fuenteMano } from "@remotion/google-fonts/PatrickHand";
import { loadFont as fuenteTitulo } from "@remotion/google-fonts/AmaticSC";
import { loadFont as fuenteRevista } from "@remotion/google-fonts/PlayfairDisplay";
import { loadFont as fuenteSans } from "@remotion/google-fonts/Montserrat";
import { fontFamily } from "../font";

const mano = fuenteMano("normal", { weights: ["400"], subsets: ["latin", "latin-ext"] }).fontFamily;
const amatic = fuenteTitulo("normal", { weights: ["700"], subsets: ["latin", "latin-ext"] }).fontFamily;
const playfair = fuenteRevista("normal", { weights: ["700", "900"], subsets: ["latin", "latin-ext"] }).fontFamily;
const playfairItalica = fuenteRevista("italic", { weights: ["400", "700"], subsets: ["latin", "latin-ext"] }).fontFamily;
const montserrat = fuenteSans("normal", { weights: ["500", "700"], subsets: ["latin", "latin-ext"] }).fontFamily;

export type Tema = {
  fondo: [string, string];
  texto: string;
  acento: string;
  tarjeta: string;
};

export type PropsDiapositiva = {
  pagina: string;
  texto: string;
  emoji: string | null;
  numero: number;
  total: number;
  portada: boolean;
  tema: Tema;
  diseno?: "simple" | "scrapbook" | "revista" | "anime";
  foto?: string | null; // archivo dentro de public/ (ej. "fb/foto-1.jpg")
  iconos?: string[]; // 1 a 3 emojis del tema de esta diapositiva
  etiqueta?: string | null; // "IDEA 1", "PASO 2", "TIP 3"...
};

export const DIAPOSITIVA_EJEMPLO: PropsDiapositiva = {
  pagina: "Crea tus manualidades",
  texto: "5 IDEAS PARA DECORAR VELAS 🕯️ (NOCHE DE VELITAS)",
  emoji: null,
  numero: 1,
  total: 7,
  portada: true,
  tema: { fondo: ["#b33a3a", "#e0794d"], texto: "#fffaf0", acento: "#fff07a", tarjeta: "rgba(0,0,0,0.15)" },
  diseno: "scrapbook",
  foto: null,
  iconos: ["🕯️", "✂️", "🎀"],
  etiqueta: null,
};

// Quita números tipo "2️⃣" o "2." al inicio: el diseño ya muestra el número
const lineasDe = (t: string) => t.split("·").map((l) => l.trim().replace(/^(\d️?⃣|🔟|\d{1,2}[.)]\s)\s*/u, "")).filter(Boolean);
const tamano = (t: string, base: number) => (t.length < 40 ? base : t.length < 80 ? base * 0.82 : t.length < 140 ? base * 0.68 : base * 0.56);
const foto = (f?: string | null) => (f ? (f.startsWith("http") ? f : staticFile(f)) : null);

export const Diapositiva: React.FC<PropsDiapositiva> = (p) => {
  if (p.diseno === "scrapbook") return <Scrapbook {...p} />;
  if (p.diseno === "revista") return <Revista {...p} />;
  return <Simple {...p} />;
};

// ---------------------------------------------------------------- Manualidades
const KRAFT = "#e9d8bd";
const TINTA = "#3b2a20";
const ROJO = "#b8322a";
const VERDE = "#2e5e4e";
const DORADO = "#e0a526";

const Cinta: React.FC<{ color: string; style: React.CSSProperties }> = ({ color, style }) => (
  <div
    style={{
      position: "absolute",
      width: 230,
      height: 62,
      background: `repeating-linear-gradient(45deg, ${color} 0 18px, rgba(255,255,255,0.35) 18px 26px)`,
      opacity: 0.88,
      boxShadow: "0 4px 10px rgba(0,0,0,0.12)",
      ...style,
    }}
  />
);

const Scrapbook: React.FC<PropsDiapositiva> = ({ pagina, texto, numero, total, portada, foto: f, iconos = [], etiqueta }) => {
  const url = foto(f);
  const lineas = lineasDe(texto);
  const rot = numero % 2 ? -2.5 : 2;
  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(circle at 20% 15%, #f3e6cf 0%, ${KRAFT} 55%, #d9c3a0 100%)`,
        fontFamily: mano,
        color: TINTA,
      }}
    >
      {/* textura de papel: puntitos */}
      <AbsoluteFill style={{ backgroundImage: "radial-gradient(rgba(90,60,30,0.10) 1.5px, transparent 1.6px)", backgroundSize: "22px 22px" }} />
      {/* costura punteada */}
      <div style={{ position: "absolute", inset: 34, border: `4px dashed ${ROJO}`, borderRadius: 30, opacity: 0.55 }} />

      {/* Foto tipo polaroid */}
      <div
        style={{
          position: "absolute",
          left: 120,
          right: 120,
          top: portada ? 120 : 110,
          height: portada ? 700 : 640,
          background: "#fffdf8",
          padding: "26px 26px 90px",
          transform: `rotate(${rot}deg)`,
          boxShadow: "0 18px 40px rgba(60,40,20,0.35)",
        }}
      >
        {url ? (
          <Img src={url} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        ) : (
          <div style={{ width: "100%", height: "100%", background: `linear-gradient(135deg, ${VERDE}, #4f8a73)`, display: "flex", alignItems: "center", justifyContent: "center", gap: 30, fontSize: 170 }}>
            {(iconos.length ? iconos : ["✂️"]).slice(0, 3).map((e, i) => (
              <span key={i}>{e}</span>
            ))}
          </div>
        )}
        <div style={{ position: "absolute", bottom: 18, left: 0, right: 0, textAlign: "center", fontSize: 46, color: TINTA }}>
          {portada ? "¡hazlo tú misma! ✂️" : numero === total ? "hecho a mano ♥" : `${numero} de ${total}`}
        </div>
        <Cinta color={ROJO} style={{ top: -28, left: -60, transform: "rotate(-28deg)" }} />
        <Cinta color={DORADO} style={{ top: -28, right: -60, transform: "rotate(26deg)" }} />
      </div>

      {/* Texto */}
      <div style={{ position: "absolute", left: 90, right: 90, top: portada ? 870 : 800, bottom: 120, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", gap: 10 }}>
        {!portada && etiqueta ? (
          <div style={{ background: ROJO, color: "#fff", fontFamily: amatic, fontSize: 60, padding: "0 34px", borderRadius: 40, transform: "rotate(-2deg)", marginBottom: 8 }}>{etiqueta}</div>
        ) : null}
        {lineas.map((l, i) => (
          <div
            key={i}
            style={{
              fontFamily: portada ? amatic : mano,
              fontSize: portada ? tamano(l, 120) : tamano(l, 76),
              fontWeight: portada ? 700 : 400,
              lineHeight: 1.08,
              color: portada || i === 0 ? (portada ? ROJO : TINTA) : VERDE,
            }}
          >
            {l}
          </div>
        ))}
      </div>

      {/* Pie */}
      <div style={{ position: "absolute", bottom: 58, left: 80, right: 80, display: "flex", justifyContent: "space-between", fontSize: 38, color: TINTA }}>
        <span>✂︎ {pagina}</span>
        {total > 1 ? <span style={{ color: ROJO }}>{numero < total ? "desliza →" : "♥"}</span> : null}
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- Moda
const CREMA = "#f8f1ea";
const NEGRO = "#1d1416";
const ROSA = "#b0306a";
const ORO = "#c39a5b";

const Revista: React.FC<PropsDiapositiva> = ({ pagina, texto, numero, total, portada, foto: f, iconos = [], etiqueta }) => {
  const url = foto(f);
  const lineas = lineasDe(texto);
  const fondoFoto = url ? (
    <Img src={url} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
  ) : (
    <div style={{ width: "100%", height: "100%", background: "linear-gradient(160deg, #f2c6d4, #e8a3b9)", display: "flex", alignItems: "center", justifyContent: "center", gap: 24, fontSize: 180 }}>
      {(iconos.length ? iconos : ["👗"]).slice(0, 3).map((e, i) => (
        <span key={i}>{e}</span>
      ))}
    </div>
  );

  if (portada) {
    // Portada de revista: foto a sangre, cabecera y titular elegante
    return (
      <AbsoluteFill style={{ background: NEGRO }}>
        <AbsoluteFill>{fondoFoto}</AbsoluteFill>
        <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(20,10,14,0.55) 0%, rgba(20,10,14,0) 28%, rgba(20,10,14,0) 45%, rgba(20,10,14,0.88) 100%)" }} />
        <div style={{ position: "absolute", top: 60, left: 0, right: 0, textAlign: "center", color: "#fff", fontFamily: playfair, fontWeight: 900, fontSize: 92, letterSpacing: 10 }}>
          TIPS & MODA
        </div>
        <div style={{ position: "absolute", top: 172, left: 0, right: 0, textAlign: "center", color: "#fff", fontFamily: montserrat, fontWeight: 500, fontSize: 26, letterSpacing: 12, opacity: 0.9 }}>
          PARA TI · ESTILO · TENDENCIAS
        </div>
        <div style={{ position: "absolute", left: 80, right: 80, bottom: 120, color: "#fff" }}>
          <div style={{ width: 120, height: 6, background: ORO, marginBottom: 30 }} />
          {lineas.map((l, i) => (
            <div key={i} style={{ fontFamily: i === 0 ? playfair : playfairItalica, fontWeight: i === 0 ? 900 : 400, fontSize: i === 0 ? tamano(l, 104) : tamano(l, 60), lineHeight: 1.05, marginBottom: 14 }}>
              {l}
            </div>
          ))}
        </div>
        <div style={{ position: "absolute", bottom: 50, left: 80, right: 80, display: "flex", justifyContent: "space-between", color: "#fff", fontFamily: montserrat, fontSize: 26, letterSpacing: 4 }}>
          <span>{pagina.toUpperCase()}</span>
          {total > 1 ? <span style={{ color: ORO }}>DESLIZA →</span> : null}
        </div>
      </AbsoluteFill>
    );
  }

  // Páginas interiores: foto arriba, texto editorial abajo
  return (
    <AbsoluteFill style={{ background: CREMA, color: NEGRO }}>
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 700, overflow: "hidden" }}>{fondoFoto}</div>
      <div style={{ position: "absolute", top: 640, left: 80, background: ROSA, color: "#fff", fontFamily: playfair, fontWeight: 900, fontSize: 64, width: 120, height: 120, borderRadius: 60, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 10px 24px rgba(0,0,0,0.25)" }}>
        {numero - 1 > 0 && numero < total ? numero - 1 : "♥"}
      </div>
      <div style={{ position: "absolute", top: 800, left: 80, right: 80, bottom: 130, display: "flex", flexDirection: "column", justifyContent: "center" }}>
        {etiqueta && !/\d/.test(etiqueta) ? <div style={{ fontFamily: montserrat, fontWeight: 700, fontSize: 28, letterSpacing: 8, color: ROSA, marginBottom: 18 }}>{etiqueta.toUpperCase()}</div> : null}
        {lineas.map((l, i) => (
          <div key={i} style={{ fontFamily: i === 0 ? playfair : montserrat, fontWeight: i === 0 ? 700 : 500, fontSize: i === 0 ? tamano(l, 76) : tamano(l, 44), lineHeight: 1.18, marginBottom: 16 }}>
            {l}
          </div>
        ))}
      </div>
      <div style={{ position: "absolute", bottom: 54, left: 80, right: 80, borderTop: `2px solid ${NEGRO}`, paddingTop: 18, display: "flex", justifyContent: "space-between", fontFamily: montserrat, fontSize: 24, letterSpacing: 4 }}>
        <span>{pagina.toUpperCase()}</span>
        <span style={{ color: ROSA }}>{total > 1 ? `${numero} / ${total}` : ""}</span>
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- Simple (Reflexiones, Mundo Increíble)
const Simple: React.FC<PropsDiapositiva> = ({ pagina, texto, emoji, numero, total, portada, tema, foto: f }) => {
  const url = foto(f);
  const lineas = lineasDe(texto);
  const tam = portada ? tamano(texto, 104) : tamano(texto, 80);
  return (
    <AbsoluteFill style={{ background: `linear-gradient(160deg, ${tema.fondo[0]} 0%, ${tema.fondo[1]} 100%)`, fontFamily, color: tema.texto, padding: 80, justifyContent: "center", alignItems: "center" }}>
      {url ? (
        <>
          <AbsoluteFill>
            <Img src={url} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          </AbsoluteFill>
          <AbsoluteFill style={{ background: `linear-gradient(180deg, ${tema.fondo[0]}55 0%, ${tema.fondo[0]}cc 60%, ${tema.fondo[0]}f0 100%)` }} />
        </>
      ) : (
        <>
          <div style={{ position: "absolute", width: 700, height: 700, borderRadius: "50%", background: tema.acento, opacity: 0.12, top: -260, right: -260 }} />
          <div style={{ position: "absolute", width: 500, height: 500, borderRadius: "50%", background: tema.acento, opacity: 0.08, bottom: -200, left: -200 }} />
        </>
      )}
      <div style={{ background: tema.tarjeta, borderRadius: 48, padding: "70px 64px", width: "100%", display: "flex", flexDirection: "column", alignItems: "center", gap: 36, textAlign: "center", boxShadow: "0 30px 80px rgba(0,0,0,0.25)", marginTop: url ? 380 : 0 }}>
        {emoji && !url ? <div style={{ fontSize: portada ? 170 : 120, lineHeight: 1 }}>{emoji}</div> : null}
        {lineas.map((l, i) => (
          <div key={i} style={{ fontSize: i === 0 ? tam : tam * 0.82, fontWeight: i === 0 ? 700 : 600, lineHeight: 1.18, color: i === 0 && lineas.length > 1 ? tema.acento : tema.texto, textTransform: portada ? "uppercase" : "none" }}>
            {l}
          </div>
        ))}
      </div>
      <div style={{ position: "absolute", bottom: 56, left: 80, right: 80, display: "flex", justifyContent: "space-between", fontSize: 34, fontWeight: 600, opacity: 0.9 }}>
        <span>{pagina}</span>
        {total > 1 ? <span style={{ color: tema.acento }}>{numero < total ? `${numero}/${total}  desliza 👉` : `${numero}/${total}`}</span> : null}
      </div>
    </AbsoluteFill>
  );
};
