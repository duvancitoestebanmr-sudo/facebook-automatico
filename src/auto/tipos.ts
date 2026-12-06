// Formato compartido entre el generador de guiones (scripts/) y el video automático.

export const ENTORNOS = ["parque", "calle", "casa", "cocina", "espacio", "noche", "cerebro", "cielo", "navidad", "oceano"] as const;
export const PERSONAJES = ["perro", "gato", "persona", "emoji", "ninguno"] as const;
export const ACCIONES = ["quieto", "caminar", "olfatear", "saltar", "esperar"] as const;
export const TIPOS = ["gancho", "escena", "dato", "comparacion", "lista", "cierre"] as const;

export type Entorno = (typeof ENTORNOS)[number];
export type Personaje = (typeof PERSONAJES)[number];
export type Accion = (typeof ACCIONES)[number];
export type TipoEscena = (typeof TIPOS)[number];

export type EscenaGuion = {
  tipo: TipoEscena;
  voz: string; // lo que dice el narrador en esta escena (puede llevar etiquetas como [curious])
  rotulo: string; // texto grande en pantalla (corto, MAYÚSCULAS)
  entorno: Entorno;
  personaje: Personaje;
  accion: Accion;
  items: string[]; // para "lista": 2-4 elementos con emoji, ej. "🥕 Zanahoria"
  comparacion: { etiquetaA: string; valorA: number; etiquetaB: string; valorB: number; unidad: string } | null;
  // para "dato": una cifra grande que cuenta hacia arriba, ej. { valor: 500, unidad: "toneladas" }
  cifra?: { valor: number; unidad: string } | null;
  // con personaje "emoji": el protagonista es este emoji (animales salvajes 🐙🦈🐧 u objetos 🍯🛰️)
  emoji?: string | null;
};

export type Guion = {
  tema: string;
  titulo: string;
  descripcion: string;
  hashtags: string[];
  escenas: EscenaGuion[];
};

export type Palabra = { texto: string; inicio: number; fin: number }; // segundos

export type PropsVideo = {
  guion: Guion;
  audio: string | null; // archivo dentro de public/ (ej. "auto/voz-123.mp3")
  palabras: Palabra[];
  cortes: number[]; // segundo en que empieza cada escena (misma longitud que escenas)
  duracion: number; // segundos totales
  estilo?: "2d" | "3d" | "garabato";
  apariencia?: import("./apariencia-dia").Apariencia; // colores, letra, subtítulos... de este video // dibujo de las escenas (sin indicar = 3d, el original)
};
