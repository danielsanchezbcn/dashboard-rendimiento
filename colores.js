// colores.js — paleta de los informes del usuario (Physical Profile en PDF, fondo oscuro). Medida sobre las páginas del PDF
// (modo de los píxeles planos; el PDF está en JPEG, así que puede haber ±1-2 unidades por canal).
export const PAL = {
  fondo: '#000000',      // fondo de los gráficos: negro puro, para que al pegarlos en una diapositiva negra no se vea el recuadro (12/11/2026; antes #040612, medido del PDF)
  texto: '#FFFFFF',
  izq: '#31B3FE',        // lado izquierdo (azul VALD)
  der: '#FC912F',        // lado derecho (naranja VALD)
  laLiga: '#FEC900',     // referencia «La Liga» (amarillo)
  premier: '#B8A2C9',    // referencia «Premier League» (morado/lila del radar de los documentos)
  jugador: '#FFFFFF',    // valores del jugador: siempre blanco (9/11/2026); se distinguen con línea continua/discontinua o con la escala de grises
  lila: '#B8A2C9',
  gris1: '#FFFFFF', gris2: '#B3B3B3', gris3: '#7A7A7A', // escala de grises sin connotación para series del jugador en barras (última sesión, Personal Best, Personal Average)
  rejilla: 'rgba(255,255,255,0.22)',
  ruido: 'rgba(255,255,255,0.13)',
  cuadrante: 'rgba(255,255,255,0.07)', // esquinas discordantes de la dispersión (17/12/2026): gris, porque azul, naranja, amarillo y morado ya significan otras cosas   // banda del suelo de ruido (16/12/2026): más tenue que la rejilla, para que no compita con las series
  muted: 'rgba(255,255,255,0.62)',   // rótulos secundarios dentro del lienzo
};
export const colorLado = (side) => (side === 'L' ? PAL.izq : side === 'R' ? PAL.der : PAL.jugador);

// Hex de las seis bandas de color, los MISMOS que las variables --b1 … --b6 de style.css (1/12/2026). Hacen falta aquí porque los gráficos SVG que se
// pueden copiar al portapapeles se rasterizan fuera del documento: un `var(--b1)` escrito dentro del SVG puede llegar sin resolver al PNG. Las claves
// son las de `BANDS` (percentiles.js) y las de las bandas clínicas, para que un mismo nombre de banda dé el mismo color en la tabla y en el dibujo.
// `prueba-cohen.test.mjs` lee style.css y comprueba que los dos sitios no se separen.
export const BANDA_HEX = { rojo: '#c53030', naranja: '#ed8936', 'amarillo-suave': '#faf089', amarillo: '#ecc94b', 'verde-suave': '#9ae6b4', verde: '#2f855a' };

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
