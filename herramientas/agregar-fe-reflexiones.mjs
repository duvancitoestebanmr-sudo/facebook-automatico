// Agrega a la parrilla de Reflexiones un Reel de fe todos los días a las 07:30 (12 al 31 de diciembre de 2026).
// Textos propios; las citas bíblicas son cortas y de la Reina-Valera 1909 (dominio público).
import fs from 'node:fs';

const ruta = new URL('../contenido/reflexiones.json', import.meta.url);
const parrilla = JSON.parse(fs.readFileSync(ruta, 'utf8'));
fs.writeFileSync(new URL('../contenido/reflexiones.antes-de-fe.json', import.meta.url), JSON.stringify(parrilla, null, 2));

const SERIE = '🙏 Dios y la fe';
const HASH = '#dios #fe #oracion #esperanza #reflexiones';

// [día, tema, idea, escenas[[visual, narración, pantalla]x4], descripción, créditos?]
const dias = [
  [12, 'Dios no llega tarde', 'Lo que parece retraso muchas veces es preparación.', [
    ['Reloj de pared en una habitación cálida', 'Sientes que Dios se está demorando.', '¿Dios se está demorando?'],
    ['Camino de tierra con el amanecer al fondo', 'Pero lo que para ti es un retraso, muchas veces es preparación. Lo bueno necesita su tiempo.', 'Retraso no es abandono'],
    ['Semilla que germina en la tierra', 'Nadie le exige a una semilla que florezca en un día. Confía en el proceso.', 'Confía en el proceso 🌱'],
    ['Manos abiertas hacia el cielo', 'Respira. Tu momento va a llegar.', 'Tu momento va a llegar 🙏'],
  ], 'Dios no llega tarde 🙏 Si hoy necesitabas leerlo, compártelo con alguien que también espera.'],

  [13, 'Hoy no tienes que poder con todo', 'Descansar en Dios también es fe.', [
    ['Persona cansada cargando una mochila pesada', 'Llevas tanto encima que ya ni sabes por dónde empezar.', '¿Vienes cargando mucho?'],
    ['Biblia abierta con luz suave', 'Hay una promesa antigua que dice: "Venid a mí todos los que estáis trabajados y cargados, y yo os haré descansar".', '"Yo os haré descansar"'],
    ['Mochila apoyada en el suelo junto a un árbol', 'Hoy no tienes que poder con todo. Puedes dejar la carga un momento y descansar.', 'Hoy puedes descansar'],
    ['Persona respirando en paz frente al sol', 'Respira hondo. No estás obligado a cargarlo solo.', 'No lo cargas solo 🕊️'],
  ], 'Hoy no tienes que poder con todo 🕊️ Deja la carga un momento. Mateo 11:28 (Reina-Valera 1909).', 'Mateo 11:28 · Reina-Valera 1909'],

  [14, 'Tú no estás solo en esto', 'La fe es saber que alguien camina contigo.', [
    ['Silla vacía junto a una ventana de noche', 'Hay noches en que sientes que nadie entiende lo que estás pasando.', 'Te sientes solo'],
    ['Dos pares de huellas en la arena', 'Pero la fe nos recuerda algo: "No temas, porque yo estoy contigo".', '"No temas, yo estoy contigo"'],
    ['Luz entrando por la ventana', 'No promete que no habrá dificultades. Promete compañía en medio de ellas.', 'Compañía en medio de todo'],
    ['Mano tomando otra mano', 'Hoy no estás solo. Cuéntale a Dios cómo te sientes.', 'Cuéntaselo hoy 🤍'],
  ], 'Tú no estás solo en esto 🤍 Isaías 41:10 (Reina-Valera 1909). Etiqueta a quien necesite recordarlo.', 'Isaías 41:10 · Reina-Valera 1909'],

  [15, 'Gracias, Dios, también por lo que no pedí', 'La gratitud abre los ojos a lo que ya tienes.', [
    ['Mesa de desayuno al amanecer', 'Antes de pedir algo más, mira a tu alrededor.', 'Antes de pedir, agradece'],
    ['Ventana abierta con sol de la mañana', 'Despertaste hoy. Tienes un techo, una mañana nueva y otra oportunidad.', 'Hoy ya recibiste mucho'],
    ['Personas queridas abrazándose', 'Y hay personas que Dios puso en tu camino sin que lo pidieras.', 'Personas que llegaron sin pedirlas'],
    ['Manos juntas en oración', 'Gracias, Dios, por lo que pedí y por lo que ni sabía que necesitaba.', 'Gracias, Dios 🙏'],
  ], 'Gracias, Dios, por todo lo que hoy ya tengo 🙏 ¿Qué agradeces tú hoy? Cuéntalo en los comentarios.'],

  [16, 'Cuando no entiendas, confía', 'Hay cosas que solo se entienden mirando hacia atrás.', [
    ['Camino con niebla en la montaña', 'No todo se entiende en el momento.', 'No todo se entiende hoy'],
    ['Camino neblinoso que se va despejando', 'Hay cosas que solo se comprenden mirando hacia atrás, cuando la niebla se aparta.', 'La niebla también se aparta'],
    ['Persona caminando con una linterna', 'Cuando no veas todo el camino, da el paso que sí puedes ver.', 'Da el paso que sí ves'],
    ['Amanecer sobre las montañas', 'Confía. Dios sabe lo que tú todavía no ves.', 'Confía 🌅'],
  ], 'Cuando no entiendas, confía 🌅 Da el paso que sí puedes ver.'],

  [17, 'La fe no quita la tormenta, te da paz en ella', 'La paz no depende de que todo esté tranquilo.', [
    ['Barco pequeño en medio de una tormenta', 'La fe no siempre quita la tormenta.', 'La fe no quita la tormenta'],
    ['Olas fuertes y cielo oscuro', 'Pero te sostiene mientras pasa. Te da paz en medio del ruido.', 'Paz en medio del ruido'],
    ['Rayo de sol entre las nubes', 'Las tormentas pasan. Y tú sigues en pie, más fuerte que antes.', 'Las tormentas pasan'],
    ['Barco llegando a la orilla con sol', 'Si hoy estás en una, no la enfrentes solo. Ora, respira y sigue.', 'Ora, respira y sigue ⛵'],
  ], 'La fe no quita la tormenta, te da paz en ella ⛵ Compártelo con quien esté en una.'],

  [18, 'Jehová es mi pastor', 'Una de las promesas más queridas de la Biblia.', [
    ['Pastor con ovejas en un valle verde al amanecer', 'Una de las frases más queridas de toda la Biblia dice: "Jehová es mi pastor; nada me faltará".', '"Jehová es mi pastor"'],
    ['Ovejas descansando junto a un río', 'Un pastor guía, cuida y no abandona a sus ovejas.', 'Un pastor cuida y guía'],
    ['Persona mirando un campo verde', 'Hoy puedes recordar que alguien cuida de ti, aunque no lo veas.', 'Alguien cuida de ti'],
    ['Cielo abierto con luz dorada', 'Descansa en esa promesa. Salmo veintitrés.', 'Salmo 23 🌿'],
  ], 'Jehová es mi pastor; nada me faltará 🌿 Salmo 23:1 (Reina-Valera 1909).', 'Salmo 23:1 · Reina-Valera 1909'],

  [19, 'Dios cuida lo que a ti te preocupa', 'Echar tus preocupaciones en Dios es un acto de confianza.', [
    ['Persona de noche mirando el techo', 'Son las tres de la mañana y la preocupación no te deja dormir.', '¿No puedes dormir?'],
    ['Biblia abierta junto a una vela', 'La Biblia lo dice así: "Echando toda vuestra solicitud sobre él, porque él tiene cuidado de vosotros".', '"Él tiene cuidado de vosotros"'],
    ['Manos entregando una carta al cielo', 'Entregar tus preocupaciones no es rendirte. Es confiar en que no te toca resolverlo todo.', 'Entregar no es rendirse'],
    ['Luz de amanecer entrando al cuarto', 'Hoy entrégale lo que te pesa y descansa.', 'Entrégalo y descansa 🕯️'],
  ], 'Dios cuida lo que a ti te preocupa 🕯️ 1 Pedro 5:7 (Reina-Valera 1909).', '1 Pedro 5:7 · Reina-Valera 1909'],

  [20, 'Una oración corta para hoy', 'No hacen falta palabras largas para hablar con Dios.', [
    ['Persona sentada tranquila junto a una ventana', 'No necesitas palabras perfectas para hablar con Dios.', 'No necesitas palabras perfectas'],
    ['Manos juntas con luz suave', 'Puedes decir simplemente: "Dios, gracias por este día".', '"Gracias por este día"'],
    ['Persona con los ojos cerrados y una sonrisa', '"Cuídame a mí y a los que quiero. Dame paz y dame fuerzas."', '"Dame paz y fuerzas"'],
    ['Amanecer con pájaros', 'Dilo con tus palabras. Dios escucha el corazón.', 'Dios escucha tu corazón 🙏'],
  ], 'Una oración corta para hoy 🙏 Compártela con quien la necesite.'],

  [21, 'Lo que es para ti no pasa de largo', 'Lo que Dios tiene para ti llega en su tiempo.', [
    ['Río que corre hacia el mar', 'Lo que es para ti no pasa de largo.', 'Lo tuyo no pasa de largo'],
    ['Río y piedras con luz de la tarde', 'No tienes que forzar puertas ni compararte con nadie. Lo tuyo tiene su camino.', 'No fuerces puertas'],
    ['Puerta abriéndose con luz detrás', 'Cuando una puerta se cierra, Dios no se ha quedado sin opciones.', 'Dios no se queda sin opciones'],
    ['Persona caminando hacia la luz', 'Sigue haciendo el bien y espera con fe.', 'Espera con fe ✨'],
  ], 'Lo que es para ti no pasa de largo ✨ Guárdalo para los días en que dudes.'],

  [22, 'Dios te ve, aunque nadie más lo haga', 'Tu esfuerzo silencioso no pasa desapercibido.', [
    ['Persona trabajando sola de madrugada', 'Hay esfuerzos que nadie aplaude.', 'Nadie aplaude tu esfuerzo'],
    ['Madre preparando comida en silencio', 'Los sacrificios en silencio, las noches sin dormir, el bien que haces sin que lo sepan.', 'Lo haces en silencio'],
    ['Luz del cielo sobre una casa humilde', 'Dios los ve. Nada de lo que haces con amor se pierde.', 'Dios lo ve'],
    ['Manos descansando en paz', 'Sigue. Lo que haces con el corazón tiene valor.', 'Sigue, tiene valor 🤍'],
  ], 'Dios te ve, aunque nadie más lo haga 🤍 Etiqueta a quien trabaja en silencio.'],

  [23, 'Respira: no todo depende de ti', 'Hay cosas que se sueltan poniéndolas en manos de Dios.', [
    ['Persona con las manos en la cabeza', 'Quieres controlar todo y eso te agota.', '¿Quieres controlarlo todo?'],
    ['Globo que se eleva al cielo', 'Hay cosas que no puedes cambiar. Y está bien no poder.', 'No todo depende de ti'],
    ['Manos entregando un corazón', 'Haz tu parte lo mejor que puedas. Y lo demás, ponlo en manos de Dios.', 'Haz tu parte, confía el resto'],
    ['Cielo azul abierto', 'Respira. Hoy no tienes que resolverlo todo.', 'Respira 🕊️'],
  ], 'Respira: no todo depende de ti 🕊️ Haz tu parte y confía lo demás.'],

  [24, 'Nochebuena: la luz llegó en lo más sencillo', 'La Navidad nos recuerda que lo importante cabe en lo simple.', [
    ['Pesebre iluminado por una vela', 'En esta noche, la historia cuenta que la luz llegó en lo más sencillo.', 'La luz llegó en lo sencillo'],
    ['Familia reunida a la mesa', 'No hizo falta un gran lugar, solo amor y una familia.', 'Bastó el amor'],
    ['Velitas encendidas junto a una ventana', 'Esta noche no tiene que ser perfecta para ser especial.', 'No tiene que ser perfecta'],
    ['Estrella brillante en el cielo nocturno', 'Que Dios llene tu hogar de paz. Feliz Nochebuena.', 'Feliz Nochebuena ⭐'],
  ], 'Que Dios llene tu hogar de paz esta Nochebuena ⭐ Comparte este mensaje con tu familia.'],

  [25, 'Navidad: el mejor regalo no se envuelve', 'El amor y la fe son lo que de verdad se regala.', [
    ['Regalos bajo un árbol de Navidad', 'Hoy hay regalos de todos los tamaños.', 'Hoy hay muchos regalos'],
    ['Familia abrazándose frente al árbol', 'Pero los mejores no se compran: el amor, el perdón y una mesa compartida.', 'Los mejores no se compran'],
    ['Persona dando un abrazo', 'Si hay alguien con quien quedaste mal, hoy es buen día para dar el primer paso.', 'Da el primer paso'],
    ['Estrella sobre un pesebre', 'Feliz Navidad. Que Dios te bendiga a ti y a los tuyos.', 'Feliz Navidad 🎄'],
  ], 'Feliz Navidad 🎄 Que Dios te bendiga a ti y a los tuyos.'],

  [26, 'Pasó la Navidad, pero la fe sigue', 'Lo que celebramos en diciembre se vive todo el año.', [
    ['Árbol de Navidad al amanecer del día siguiente', 'La Navidad ya pasó, pero lo que significa no tiene que acabar.', 'La Navidad pasó, la fe sigue'],
    ['Persona ayudando a otra', 'La bondad, la paz y la gratitud no son solo de diciembre.', 'No es solo de diciembre'],
    ['Velita encendida en una mesa', 'Puedes seguir siendo luz para alguien cualquier día del año.', 'Sé luz cualquier día'],
    ['Amanecer tranquilo', 'Que esa luz te acompañe también en enero.', 'Que dure todo el año ✨'],
  ], 'Pasó la Navidad, pero la fe sigue ✨ ¿Qué vas a llevar contigo al nuevo año?'],

  [27, 'Cierra el año dando gracias', 'Agradecer cierra ciclos con el corazón en paz.', [
    ['Cuaderno abierto con una taza de café', 'Antes de que termine el año, haz una lista.', 'Haz una lista'],
    ['Persona escribiendo en un cuaderno', 'Escribe lo que Dios te permitió vivir: lo bueno, y también lo que te enseñó.', 'Lo bueno y lo que enseñó'],
    ['Amigos y familia riendo juntos', 'Seguro hay personas, momentos y fuerzas por las que dar gracias.', 'Hay mucho por agradecer'],
    ['Manos juntas con luz cálida', 'Cierra el año con gratitud. Es la mejor manera de empezar otro.', 'Gracias, Dios 🙏'],
  ], 'Cierra el año dando gracias 🙏 Cuéntanos una cosa por la que agradeces este año.'],

  [28, 'Entrégale a Dios lo que no puedes cambiar', 'Soltar lo que no controlas trae paz.', [
    ['Persona frente a una pared', 'Hay cosas que ya intentaste cambiar y no pudiste.', 'Ya lo intentaste todo'],
    ['Manos soltando un hilo', 'Eso no te hace débil. Hay cosas que no están en tus manos.', 'No está en tus manos'],
    ['Manos entregando una luz', 'Entrégaselas a Dios, y dedícate a lo que sí puedes hacer hoy.', 'Entrega lo que no puedes cambiar'],
    ['Cielo despejado', 'La paz llega cuando dejas de cargar lo que no te corresponde.', 'Suelta y respira 🕊️'],
  ], 'Entrégale a Dios lo que no puedes cambiar 🕊️ Y ocúpate de lo que sí.'],

  [29, 'Dios hace nuevas todas las cosas', 'Siempre es posible empezar de nuevo.', [
    ['Hoja nueva brotando en una rama seca', 'Quizá este año no salió como esperabas.', '¿Este año no salió como querías?'],
    ['Biblia abierta con luz de mañana', 'Pero hay una promesa que dice: "He aquí, yo hago nuevas todas las cosas".', '"Yo hago nuevas todas las cosas"'],
    ['Amanecer sobre un campo', 'No importa cómo empezó el año. Siempre se puede comenzar de nuevo.', 'Siempre se puede empezar de nuevo'],
    ['Persona abriendo una puerta a la luz', 'Y tú, ¿qué quieres renovar?', '¿Qué quieres renovar? 🌅'],
  ], 'Dios hace nuevas todas las cosas 🌅 Apocalipsis 21:5 (Reina-Valera 1909). ¿Qué quieres renovar en 2027?', 'Apocalipsis 21:5 · Reina-Valera 1909'],

  [30, 'Esfuérzate y sé valiente', 'El valor no es no tener miedo, es avanzar con él.', [
    ['Montaña con un camino que sube', 'Ser valiente no es no tener miedo.', 'Valiente no es no tener miedo'],
    ['Persona dando un paso en la montaña', 'Es dar el paso aunque te tiemblen las piernas.', 'Es dar el paso con miedo'],
    ['Biblia abierta con luz', 'Una promesa antigua dice: "Esfuérzate y sé valiente; no temas ni desmayes".', '"Esfuérzate y sé valiente"'],
    ['Cima de la montaña al amanecer', 'Mañana empieza algo nuevo. Ve con fe.', 'Ve con fe 🏔️'],
  ], 'Esfuérzate y sé valiente 🏔️ Josué 1:9 (Reina-Valera 1909).', 'Josué 1:9 · Reina-Valera 1909'],

  [31, 'Entra al 2027 de la mano de Dios', 'Empezar el año con fe y gratitud.', [
    ['Fuegos artificiales suaves sobre una ciudad', 'Esta noche termina un año y empieza otro.', 'Termina un año'],
    ['Familia reunida a la mesa de fin de año', 'Agradece lo vivido. Lo bueno, y también lo que te hizo crecer.', 'Agradece lo vivido'],
    ['Persona escribiendo propósitos en un cuaderno', 'Y pon el año que viene en manos de Dios, con esperanza y los pies en la tierra.', 'Ponlo en manos de Dios'],
    ['Amanecer del primer día del año', 'Que 2027 te encuentre con paz, salud y fe. Feliz año.', 'Feliz 2027 🎆'],
  ], 'Entra al 2027 de la mano de Dios 🎆 Que sea un año lleno de paz y esperanza.'],
];

for (const [d, tema, idea, esc, desc, creditos] of dias) {
  const clave = `2026-12-${String(d).padStart(2, '0')} 07:30`;
  parrilla[clave] = {
    formato: 'reel',
    serie: SERIE,
    tema,
    idea,
    hashtags: HASH,
    reel: {
      titulo: `🙏 ${tema}`,
      duracion: '30 s',
      escenas: esc.map(([visual, narracion, pantalla], i) => ({
        tiempo: ['0–5 s', '5–15 s', '15–25 s', '25–30 s'][i],
        visual,
        narracion,
        pantalla,
      })),
    },
    descripcion: `${desc} ${HASH}`,
    ...(creditos ? { creditos } : {}),
  };
}

// ordenar las claves por fecha y hora
const ordenado = Object.fromEntries(Object.keys(parrilla).sort().map((k) => [k, parrilla[k]]));
fs.writeFileSync(ruta, JSON.stringify(ordenado, null, 2));
console.log('Reels de fe agregados:', dias.length, '· total en la parrilla:', Object.keys(ordenado).length);
