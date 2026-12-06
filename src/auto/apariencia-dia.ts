// Elige la "apariencia" de cada video para que no se vean todos iguales.
// Sin dependencias de navegador: lo usa scripts/producir.ts al armar los props.
// Cada opción gira con un ciclo de largo distinto, así las combinaciones casi no se repiten
// y dos videos seguidos nunca comparten colores ni forma de subtítulos.

export type Apariencia = {
  paleta: number; // 0-5: colores de títulos, palabras clave, números y barra
  fuente: number; // 0-4: tipo de letra
  subtitulos: number; // 0-2: palabra gigante, palabra en caja, frase corta
  transiciones: number; // 0-3: con qué transición arranca la rotación
  camara: number; // 0-3: con qué movimiento de cámara arranca la rotación
  rotulo: number; // 0-2: inclinado a la izquierda, a la derecha o en franja
};

export const aparienciaDelVideo = (n: number): Apariencia => ({
  paleta: n % 6,
  fuente: (n * 2 + 1) % 5,
  subtitulos: n % 3,
  transiciones: (n + 1) % 4,
  camara: (n * 3) % 4,
  rotulo: (n + 2) % 3,
});
