// convenio.js (23/12/2026) — EL CONVENIO DE LAS REFERENCIAS, EN UN SOLO SITIO.
//
// Por qué existe este archivo. El dashboard ya tenía un convenio —el color dice la FUENTE y el trazo dice QUÉ referencia es— pero estaba
// escrito CUATRO veces: `refStyle()` en pages-radar.js, `lineas()` en pages-composite.js, `REF_OPTS` en pages-evolucion.js y `REFS` en
// vista-percentiles.js. Y no coincidían:
//
//   · P75 La Liga iba con trazo «12 7» en el radar, «10 6» en el COMPOSITE y «2 3» en Evolución.
//   · P50 La Liga por posición: punteado en el radar, raya-punto en el COMPOSITE y «8 4» en Evolución.
//   · La mediana de la Premier salía PUNTEADA en el radar y CONTINUA en Evolución, donde se confundía con la de La Liga.
//
// El usuario lo pidió el 23/12/2026 al ver que el cuadro de asimetrías pintaba La Liga con el color del jugador y la Premier con el de La
// Liga: «unifica todo, y hagamos lo mismo siempre que encontremos discrepancias; es importante cuidar la estructura del Dashboard».
//
// CÓMO SE LEE EL CONVENIO
//   · EL COLOR DICE LA FUENTE. Blanco el jugador, amarillo La Liga, morado la Premier, gris una sesión suelta. Nunca al revés.
//   · EL TRAZO DICE QUÉ REFERENCIA ES. Continuo la mediana, rayado el P75, punteado lo posicional. Igual en todas las pantallas.
//   · EL TRAZO TAMBIÉN ES RELATIVO, por el mismo motivo que el grosor, y esto costó una entrega: el punteado se guardaba en píxeles fijos
//     («0.1 9»), medido en el radar, donde la línea es gruesa. Llevado al gráfico longitudinal, donde la línea es la mitad de gruesa, el
//     mismo hueco de 9 px dejaba unos puntos diminutos y separadísimos: el usuario dijo que el P50 de la Premier «apenas se ve», y tenía
//     razón. Ahora el trazo se guarda en MÚLTIPLOS DEL GROSOR, así que el dibujo es el mismo en un radar grande y en un lineal pequeño.
//   · EL GROSOR ES RELATIVO, no absoluto: aquí se guarda un PESO y cada gráfico lo multiplica por su propia escala. Un radar grande y un
//     gráfico de líneas pequeño no pueden llevar el mismo grosor en píxeles, pero sí la misma jerarquía: la mediana siempre más gruesa que
//     su P75. Igualar los píxeles habría sido unificar la letra y romper el dibujo.
//
// Azul y naranja NO están aquí: son los reservados de izquierda y derecha, y los sirve `colorLado` en colores.js. Una pierna no es una
// fuente de referencia.
import { PAL, BANDA_HEX } from './colores.js';
import { ICONO_LALIGA, ICONO_PREMIER, ICONO_NATERA } from './iconos.js';

// Los colores se leen al DIBUJAR y no al importar: la paleta tiene modo negro y modo blanco, y un objeto de nivel superior congelaría el
// modo que hubiera al cargar la página. Es el mismo motivo por el que `lineas()` en COMPOSITE pasó de constante a función el 22/12/2026.
export const FUENTES = {
  jugador: { color: () => PAL.jugador, icono: null, rotulo: 'Player' },
  laliga: { color: () => PAL.laLiga, icono: ICONO_LALIGA, rotulo: 'La Liga' },
  premier: { color: () => PAL.premier, icono: ICONO_PREMIER, rotulo: 'Premier League' },
  // 01/01/2027 — el jugador con el que se compara el radar del COMPOSITE. Familia de color propia, no un guion sobre el blanco del jugador:
  // los guiones ya distinguen Latest, Personal Average y Personal Best de UNA misma persona, así que un blanco discontinuo se leería como otra
  // base suya en vez de como otra persona.
  comparado: { color: () => PAL.comparado, icono: null, rotulo: 'Compared player' },
  // Natera es la única fuente cuyo color NO lo da la fuente sino el NIVEL: sus tres referencias son una escala de calidad (Normal → Good →
  // Excellent) y el usuario las quiso leer como tal. Lo que las identifica como suyas es el icono, no el color.
  natera: { color: (nivel) => BANDA_HEX[nivel], icono: ICONO_NATERA, rotulo: 'Natera' },
};

export const REFERENCIAS = {
  // EL JUGADOR. Su color es SIEMPRE el blanco —regla suya del 9/11/2026: «valores del jugador siempre blancos, continua/discontinua para
  // diferenciar»—, así que aquí lo que distingue una medida de otra es el TRAZO, y el peso marca la jerarquía: lo más reciente, lo más grueso.
  // Hasta el 23/12/2026 el radar pintaba «primera» y «última medida» en GRIS, que en el dashboard es la escala de las series del jugador EN
  // BARRAS, no en líneas: la misma «última medida» salía gris en el radar y blanca en el COMPOSITE.
  last: { fuente: 'jugador', rotulo: 'Latest', peso: 1.25, dash: null },
  pa: { fuente: 'jugador', rotulo: 'Personal Average', peso: 1.0, dash: [4.25, 2.4] },
  pb: { fuente: 'jugador', rotulo: 'Personal Best', peso: 0.85, dash: [1.05, 2.5] },
  first: { fuente: 'jugador', rotulo: 'First measurement', peso: 0.8, dash: [2.25, 1.9] },
  // OTRO JUGADOR (01/01/2027). Continua y con peso propio: se compara contra la misma base que marque «Value», así que no necesita guion para
  // decir de qué base es. El rótulo lo pone quien dibuja, con el nombre de la persona elegida.
  otro: { fuente: 'comparado', rotulo: 'Compared player', peso: 1.15, dash: null },
  // LA LIGA, la referencia construida con todos los jugadores de la base
  p50: { fuente: 'laliga', rotulo: 'P50 La Liga', corto: 'P50', peso: 1.1, dash: null },
  p75: { fuente: 'laliga', rotulo: 'P75 La Liga', corto: 'P75', peso: 0.9, dash: [4, 2.35] },
  p50pos: { fuente: 'laliga', rotulo: 'P50 La Liga', corto: 'P50 pos.', posicional: true, peso: 1.0, dash: [0.03, 2.5], cap: 'round' },
  p75pos: { fuente: 'laliga', rotulo: 'P75 La Liga', corto: 'P75 pos.', posicional: true, peso: 0.85, dash: [5, 2.15, 0.7, 2.15] },
  // LA PREMIER, la única referencia que no depende de esta plantilla
  premier50: { fuente: 'premier', rotulo: 'P50 Premier League', corto: 'P50', peso: 1.1, dash: [0.03, 2.5], cap: 'round' },
  premier75: { fuente: 'premier', rotulo: 'P75 Premier League', corto: 'P75', peso: 0.9, dash: [4, 2.35] },
  // NATERA, referencias bibliográficas del Iso-Push
  natN: { fuente: 'natera', nivel: 'amarillo', rotulo: 'Natera · Normal', corto: 'Normal', peso: 0.9, dash: null },
  natG: { fuente: 'natera', nivel: 'verde-suave', rotulo: 'Natera · Good', corto: 'Good', peso: 0.9, dash: null },
  natE: { fuente: 'natera', nivel: 'verde', rotulo: 'Natera · Excellent', corto: 'Excellent', peso: 0.9, dash: null },
};

// LAS BASES: qué medida del jugador se está mirando en una pantalla. Los rótulos NO se escriben aquí: salen de REFERENCIAS, que ya decide
// cómo se llama cada una. 24/12/2026: esta tabla estaba copiada A MANO en ONCE ficheros, dos de ellos en ORDEN DISTINTO, así que los mismos
// botones salían en distinto orden según la pantalla. «Latest» va primero y es el valor por defecto en todas (decisión del 16/11/2026).
export const BASES = [['last', REFERENCIAS.last.rotulo], ['pa', REFERENCIAS.pa.rotulo], ['pb', REFERENCIAS.pb.rotulo]];
// El histórico completo no es una medida del jugador, sino TODAS sus sesiones sin resumir, así que no está en REFERENCIAS: no tiene color ni
// trazo porque nunca se dibuja como una línea de referencia. Solo lo ofrecen las pantallas que pueden enseñar la serie entera.
export const BASE_HISTORICO = ['hist', 'Full history'];
export const BASES_CON_HISTORICO = [...BASES, BASE_HISTORICO];

// El rótulo de una base CON MATIZ. 24/12/2026: varias pantallas necesitan precisar de qué medida hablan —«Personal Best (best RSI session)»,
// «Latest (12/04/2026)», «Latest (each test)»— y cada una lo resolvía reescribiendo la palabra base a mano, con lo que «Latest» llegó a tener
// cinco redacciones distintas en el dashboard. La palabra base la pone el convenio; el matiz lo pone la pantalla, que es la que sabe cuál es.
export function rotuloBase(k, matiz = null) {
  const r = REFERENCIAS[k];
  if (!r) return '';
  return matiz ? `${r.rotulo} (${matiz})` : r.rotulo;
}

export const esPremier = (k) => REFERENCIAS[k]?.fuente === 'premier';
export const esPosicional = (k) => REFERENCIAS[k]?.posicional === true;

// El estilo de una referencia, resuelto para un gráfico concreto. `escala` es el grosor base de ESE gráfico en píxeles.
export function estiloRef(k, escala = 3) {
  const r = REFERENCIAS[k];
  if (!r) return null;
  const f = FUENTES[r.fuente];
  const w = Math.round(r.peso * escala * 100) / 100;
  const dash = r.dash ? r.dash.map((x) => Math.round(x * w * 100) / 100) : null;
  return { clave: k, color: f.color(r.nivel), icono: f.icono, fuente: r.fuente, rotulo: r.rotulo, corto: r.corto ?? r.rotulo,
    w, dash, dashSvg: dash ? dash.join(' ') : null, cap: r.cap ?? 'butt' };
}

/**
 * EL TRAZO DE UNA REFERENCIA, YA MONTADO COMO ATRIBUTOS DE SVG. Este es el ÚNICO sitio desde el que se dibuja una referencia.
 *
 * Por qué existe (29/12/2026). Hasta hoy cada pantalla cogía el estilo de `estiloRef` y volvía a escribir a mano los cuatro atributos. La que se
 * dejaba uno, lo rompía. Y el que se dejaban era siempre el mismo, `stroke-linecap`, porque es el único que no se nota hasta que la línea
 * desaparece: un trazo de puntos tiene la marca más corta que el grosor y es el remate redondo lo que la convierte en un punto visible; con el
 * remate plano por defecto, SVG dibuja 0,11 px y no queda nada en pantalla. Pasó dos veces:
 *   · 23/12/2026 en Evolución — se apagaron el P50 de la Premier y el P50 por posición.
 *   · 29/12/2026 en el radar del COMPOSITE — se apagó el P50 La Liga por posición.
 * Las dos veces lo vio Dani, no las pruebas, y las dos veces se arregló la copia que fallaba en vez del copia-y-pega. Esto quita el copia-y-pega:
 * el que dibuja ya no tiene campos que listar, así que no tiene campos que olvidar.
 *
 *   html`<polyline points=${pts} fill="none" ...${trazoRef('p50pos', 3.3)} />`
 *
 * Lo que necesite las piezas sueltas —un gráfico de canvas, el color para un texto— sigue usando `estiloRef`. Lo que dibuje en SVG, esto.
 */
export function trazoRef(k, escala = 3) {
  const e = estiloRef(k, escala);
  if (!e) return null;
  return { stroke: e.color, 'stroke-width': e.w, 'stroke-dasharray': e.dashSvg, 'stroke-linecap': e.cap };
}

// El mismo trazo, escrito como lo quiere cada tecnología: SVG lo quiere como texto, Chart.js como lista. Las dos piden la escala del gráfico,
// porque el trazo depende del grosor (arriba).
export const dashSvg = (k, escala = 3) => (estiloRef(k, escala)?.dash ?? []).join(' ') || null;
export const dashCanvas = (k, escala = 3) => estiloRef(k, escala)?.dash ?? [];

// El rótulo que ve el usuario, con el nombre de la posición cuando la referencia es posicional. Un solo sitio donde se escribe, para que
// no vuelva a haber un «squad» suelto.
export function rotuloRef(k, nombrePos = null) {
  const r = REFERENCIAS[k];
  if (!r) return '';
  return r.posicional ? `${r.rotulo} (${nombrePos || 'by position'})` : r.rotulo;
}
