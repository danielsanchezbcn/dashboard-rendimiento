// colores.js — paleta de los informes del usuario (Physical Profile en PDF, fondo oscuro). Medida sobre las páginas del PDF
// (modo de los píxeles planos; el PDF está en JPEG, así que puede haber ±1-2 unidades por canal).
//
// 22/12/2026 — DOS MODOS, UN SOLO SIGNIFICADO (pedido del usuario: «fondo negro y la letra, y opción a blanco por si deseo imprimirlos»).
// Cada concepto tiene UNA entrada, con su color para fondo negro y su equivalente legible sobre blanco. Lo segundo no es invertir lo
// primero: un #FEC900 sobre blanco no se lee, así que cada color claro está elegido para pasar de 4,5:1 sobre papel, con el mismo criterio
// que ya usaba el bloque `@media print` de style.css. Si un día cambia un color, cambia en los dos modos a la vez o no cambia.
export const PALETAS = {
  negro: {
    fondo: '#000000',      // fondo de los gráficos: negro puro, para que al pegarlos en una diapositiva negra no se vea el recuadro (12/11/2026; antes #040612, medido del PDF)
    texto: '#FFFFFF',
    izq: '#31B3FE',        // lado izquierdo (azul VALD)
    der: '#FC912F',        // lado derecho (naranja VALD)
    laLiga: '#FEC900',     // referencia «La Liga» (amarillo)
    premier: '#B8A2C9',    // referencia «Premier League» (morado/lila del radar de los documentos)
    jugador: '#FFFFFF',    // valores del jugador: siempre blanco (9/11/2026); se distinguen con línea continua/discontinua o con la escala de grises
    comparado: '#B3B3B3',  // OTRO jugador con el que se compara el radar del COMPOSITE (01/01/2027). Familia de color propia y no un guion:
                           // el guion ya significa «otra base del mismo jugador», así que en blanco discontinuo se leería como una base más.
    gris1: '#FFFFFF', gris2: '#B3B3B3', gris3: '#7A7A7A', // escala de grises sin connotación para series del jugador en barras (última sesión, Personal Best, Personal Average)
    rejilla: 'rgba(255,255,255,0.22)',
    ruido: 'rgba(255,255,255,0.13)',
    cuadrante: 'rgba(255,255,255,0.07)', // esquinas discordantes de la dispersión (17/12/2026): gris, porque azul, naranja, amarillo y morado ya significan otras cosas   // banda del suelo de ruido (16/12/2026): más tenue que la rejilla, para que no compita con las series
    muted: 'rgba(255,255,255,0.62)',   // rótulos secundarios dentro del lienzo
    sobreBanda: '#1a202c',  // texto que se escribe ENCIMA de un relleno de banda. Sobre negro las bandas son rellenos claros, así que va oscuro
  },
  blanco: {
    fondo: '#FFFFFF',
    texto: '#111111',
    izq: '#0A6FB0',        // el mismo azul, oscurecido hasta leerse sobre papel (5,3:1)
    der: '#A85500',        // el mismo naranja, oscurecido (5,3:1). Sigue siendo «derecha» y nada más
    laLiga: '#9A7500',
    premier: '#63457F',
    jugador: '#111111',    // sobre blanco, el jugador es el color del texto, igual que sobre negro
    comparado: '#6B6B6B',  // el mismo papel sobre papel blanco: gris medio que se lee sin competir con el negro del jugador
    gris1: '#111111', gris2: '#555555', gris3: '#7D7D7D', // misma escala, del más marcado al más apagado
    rejilla: 'rgba(0,0,0,0.20)',
    ruido: 'rgba(0,0,0,0.09)',
    cuadrante: 'rgba(0,0,0,0.06)',
    muted: 'rgba(0,0,0,0.55)',
    sobreBanda: '#FFFFFF',  // sobre blanco las bandas son rellenos oscuros, así que el texto de encima se da la vuelta
  },
};

// Modo activo. Vive aquí y no en cada pantalla: un gráfico dibujado en un lienzo (Chart.js) NO puede leer una variable CSS, así que el
// color tiene que llegarle como texto desde JavaScript. `app.js` lo fija al arrancar y cada vez que se pulsa el conmutador.
let MODO = 'negro';
export const modoGraficos = () => MODO;
export function setModoGraficos(m) { MODO = m === 'blanco' ? 'blanco' : 'negro'; return MODO; }

// PAL sigue escribiéndose igual en las siete pantallas que ya lo usaban (`PAL.texto`, `PAL.laLiga`…), pero ahora LEE el modo activo en
// el momento de dibujar. Es un Proxy y no un objeto copiado a propósito: una copia tomada al importar el módulo se quedaría con los
// colores del modo que hubiera entonces y no se enteraría del cambio, que es exactamente el fallo que este dashboard ya ha tenido dos
// veces con otros conceptos. OJO al escribir código nuevo: `const c = PAL.texto` fuera de una función captura el valor y lo congela;
// dentro de la función que dibuja, no.
export const PAL = new Proxy({}, {
  get: (_, k) => PALETAS[MODO][k],
  has: (_, k) => k in PALETAS[MODO],
  ownKeys: () => Reflect.ownKeys(PALETAS.negro),
  getOwnPropertyDescriptor: (_, k) => ({ value: PALETAS[MODO][k], enumerable: true, configurable: true }),
});
export const colorLado = (side) => (side === 'L' ? PAL.izq : side === 'R' ? PAL.der : PAL.jugador);

// Hex de las seis bandas de color, los MISMOS que las variables --b1 … --b6 de style.css (1/12/2026). Hacen falta aquí porque los gráficos SVG que se
// pueden copiar al portapapeles se rasterizan fuera del documento: un `var(--b1)` escrito dentro del SVG puede llegar sin resolver al PNG. Las claves
// son las de `BANDS` (percentiles.js) y las de las bandas clínicas, para que un mismo nombre de banda dé el mismo color en la tabla y en el dibujo.
// `prueba-cohen.test.mjs` lee style.css y comprueba que los dos sitios no se separen.
//
// 22/12/2026: sobre blanco las bandas NO valen tal cual. Están pensadas como relleno con texto oscuro encima, así que el amarillo suave
// (#faf089) relleno de una barra sobre papel blanco es invisible. La versión clara es la misma rampa —rojo, naranja, dos amarillos, dos
// verdes— oscurecida hasta que las seis se distinguen entre sí y del papel. Siguen siendo seis pasos, no cinco: por eso los dos amarillos
// no se juntan en el mismo tono, aunque al imprimir TEXTO (bloque `@media print`) sí comparten color, que es otro problema distinto.
export const BANDAS_HEX = {
  negro:  { rojo: '#c53030', naranja: '#ed8936', 'amarillo-suave': '#faf089', amarillo: '#ecc94b', 'verde-suave': '#9ae6b4', verde: '#2f855a' },
  blanco: { rojo: '#a01c1c', naranja: '#c2650a', 'amarillo-suave': '#a8841f', amarillo: '#7d6000', 'verde-suave': '#3f9169', verde: '#14532d' },
};
export const BANDA_HEX = new Proxy({}, {
  get: (_, k) => BANDAS_HEX[MODO][k],
  has: (_, k) => k in BANDAS_HEX[MODO],
  ownKeys: () => Reflect.ownKeys(BANDAS_HEX.negro),
  getOwnPropertyDescriptor: (_, k) => ({ value: BANDAS_HEX[MODO][k], enumerable: true, configurable: true }),
});

// Versión «tono suave» de un color de la paleta: el mismo color, translúcido. 29/11/2026, pedido del usuario: en el gráfico longitudinal se rellena
// el hueco entre las dos piernas con el color de la que va por encima, en suave. Tiene que ser translúcido y no un color sólido más claro, porque la
// rejilla y la línea de la otra pierna se ven a través: con un relleno opaco el gráfico se convierte en un mosaico y las líneas dejan de leerse.
export function conAlfa(hex, alfa) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex ?? '').trim());
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alfa})`;
}
export const ALFA_RELLENO = 0.18; // medido sobre el fondo negro del dashboard: se ve la zona sin tapar la rejilla ni la línea de debajo
export const colorLadoSuave = (side, alfa = ALFA_RELLENO) => conAlfa(colorLado(side), alfa);

// ---- Perfil carga-velocidad (22/12/2026). Este cuadro tiene colores propios —cinco pasteles para las sesiones, un rojo para el 1RM
// estimado y un verde para la potencia óptima— que no significan lo mismo que el resto del dashboard: aquí cada pastel es UNA SESIÓN,
// no una pierna ni una referencia. Viven en este fichero y no dentro de la pantalla para que tengan su versión clara y para que la
// prueba de paleta los vigile como a los demás. Sobre papel los pasteles no se leen, así que la versión clara es la misma rampa
// oscurecida, manteniendo el tono de cada una para que una sesión no cambie de color al cambiar de modo.
export const FV = {
  negro: {
    serie: ['#9ED0FF', '#C9A0FF', '#79D7B0', '#FF9FB0', '#FFD27F'],
    rm1: '#E4572E', pmax: '#2E9E5B', verde: '#7FBF98', amarillo: '#FFC000', rejilla: '#D9D9D9', eje: '#B3B3B3',
  },
  blanco: {
    serie: ['#1F6FB2', '#6B3FA0', '#1C7A55', '#B23A58', '#9A6400'],
    rm1: '#B33612', pmax: '#1C6B3E', verde: '#2F7A56', amarillo: '#8A6A00', rejilla: '#C9C9C9', eje: '#8A8A8A',
  },
};
export const fv = () => FV[MODO];
