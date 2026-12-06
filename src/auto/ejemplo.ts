import type { PropsVideo } from "./tipos";

// Guion de ejemplo con tiempos aproximados, para previsualizar el kit sin llamar a las APIs.
const escenas: PropsVideo["guion"]["escenas"] = [
  { tipo: "gancho", voz: "Tu gato te ignora a propósito... y la ciencia lo comprobó.", rotulo: "TU GATO TE IGNORA A PROPÓSITO", entorno: "casa", personaje: "gato", accion: "esperar", items: [], comparacion: null },
  { tipo: "comparacion", voz: "Un perro reconoce unas 165 palabras. Un gato, su nombre... y unas pocas más.", rotulo: "", entorno: "casa", personaje: "ninguno", accion: "quieto", items: [], comparacion: { etiquetaA: "🐱 Gato", valorA: 25, etiquetaB: "🐶 Perro", valorB: 165, unidad: "palabras" } },
  { tipo: "lista", voz: "Cuando lo llamas, mueve las orejas, gira la cola y sigue durmiendo.", rotulo: "TE ESCUCHA, PERO…", entorno: "casa", personaje: "gato", accion: "quieto", items: ["👂 Mueve las orejas", "🐾 Gira la cola", "😴 Sigue durmiendo"], comparacion: null },
  { tipo: "escena", voz: "No es que no te quiera: es que decide cuándo responder.", rotulo: "ÉL DECIDE CUÁNDO", entorno: "parque", personaje: "gato", accion: "caminar", items: [], comparacion: null },
  { tipo: "escena", voz: "Su cerebro reconoce tu voz entre muchas otras.", rotulo: "RECONOCE TU VOZ 🧠", entorno: "cerebro", personaje: "ninguno", accion: "quieto", items: [], comparacion: null },
  { tipo: "dato", voz: "Y lo hace desde unos 2.500 años de convivir con nosotros.", rotulo: "AÑOS A NUESTRO LADO", entorno: "cielo", personaje: "ninguno", accion: "quieto", items: [], comparacion: null, cifra: { valor: 2500, unidad: "años" } },
  { tipo: "cierre", voz: "¿Tu gato también te ignora? Cuéntamelo.", rotulo: "¿TU GATO TAMBIÉN? 🐱", entorno: "navidad", personaje: "gato", accion: "saltar", items: [], comparacion: null },
];

const cortes = [0, 3.5, 8.5, 13.5, 17.5, 21, 25];
const duracion = 29;

// reparte palabras de forma pareja dentro de cada escena
const palabras = escenas.flatMap((e, i) => {
  const ini = cortes[i] + 0.1;
  const fin = (cortes[i + 1] ?? duracion - 1) - 0.3;
  const ws = e.voz.split(/\s+/);
  return ws.map((w, j) => ({
    texto: w,
    inicio: ini + ((fin - ini) * j) / ws.length,
    fin: ini + ((fin - ini) * (j + 1)) / ws.length,
  }));
});

export const PROPS_EJEMPLO: PropsVideo = {
  guion: {
    tema: "gatos que ignoran",
    titulo: "Tu gato te ignora a propósito 🐱",
    descripcion: "",
    hashtags: ["#curiosidades", "#gatos"],
    escenas,
  },
  audio: null,
  palabras,
  cortes,
  duracion,
  estilo: "2d",
};
