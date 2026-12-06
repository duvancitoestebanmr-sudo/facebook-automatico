export const FPS = 30;

// Audio: primero el gancho (public/gancho.mp3) y luego la voz principal
// (public/voz.mp3) recortada desde VOZ_TRIM, entrando en VOZ_START.
export const VOZ_TRIM = 3.6; // segundos que se saltan de voz.mp3 (la pregunta original)
export const VOZ_START = 4.7; // en qué segundo del video entra voz.mp3
const D = VOZ_START - VOZ_TRIM; // desplazamiento de los tiempos medidos en voz.mp3

type Seg = readonly [number, number, string];
const shift = (segs: Seg[]): Seg[] => segs.map(([a, b, t]) => [a + D, b + D, t] as const);

// Duración de cada escena (segundos) y frases de la voz con su inicio/fin real
// en el video (medido con detección de silencios).
export const SCENES: { id: string; seconds: number; voz: Seg[] }[] = [
  {
    id: "gancho",
    seconds: 2.4,
    voz: [[0.05, 1.96, "Tu perro sabe a qué hora vas a llegar..."]],
  },
  {
    id: "nariz",
    seconds: 2.35,
    voz: [
      [2.42, 3.3, "y no es magia:"],
      [3.72, 4.5, "es su nariz."],
    ],
  },
  {
    id: "receptores",
    seconds: 6.35,
    voz: shift([
      [3.78, 6.38, "Tu nariz tiene unos seis millones de receptores de olor."],
      [6.84, 9.87, "La de tu perro... ¡hasta trescientos millones!"],
    ]),
  },
  {
    id: "cocina",
    seconds: 6.35,
    voz: shift([
      [10.17, 11.3, "Ya no olerías sopa."],
      [11.61, 14.43, "Olerías la zanahoria, la cebolla, la sal..."],
      [14.71, 16.17, "cada ingrediente por separado."],
    ]),
  },
  {
    id: "calle",
    seconds: 5.3,
    voz: shift([
      [16.51, 21.51, "Sabrías quién pasó por la calle... y hace cuánto, porque los olores se van apagando con el tiempo."],
    ]),
  },
  {
    id: "puerta",
    seconds: 6.25,
    voz: shift([
      [21.82, 27.77, "Por eso tu perro sabe cuándo vas a llegar: tu olor en la casa se debilita, y él aprende a qué hora vuelves."],
    ]),
  },
  {
    id: "llegada",
    seconds: 7.6,
    voz: shift([
      [28.08, 33.7, "Así que cuando llegas y te huele entero... te está leyendo el día completo. ¿Tu perro hace esto?"],
    ]),
  },
];

export const sceneFrames = SCENES.map((s) => Math.round(s.seconds * FPS));

export const sceneStarts = sceneFrames.reduce<number[]>((acc, _d, i) => {
  acc.push(i === 0 ? 0 : acc[i - 1] + sceneFrames[i - 1]);
  return acc;
}, []);

export const TOTAL_FRAMES = sceneFrames.reduce((a, b) => a + b, 0);

// Palabras que se resaltan en amarillo en los subtítulos
export const EMPHASIS = new Set([
  "perro",
  "magia",
  "nariz",
  "olfato",
  "seis",
  "trescientos",
  "millones",
  "zanahoria",
  "cebolla",
  "sal",
  "separado",
  "cuánto",
  "apagando",
  "sabe",
  "vuelves",
  "entero",
  "completo",
]);
