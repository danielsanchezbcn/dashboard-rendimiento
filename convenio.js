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
//   · EL TRAZO DICE QUÉ REFERENCIA ES. Continuo la mediana, «12 7» el P75, punteado lo posicional. Igual en todas las pantallas.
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
  pa: { fuente: 'jugador', rotulo: 'Personal Average', peso: 1.0, dash: [14, 8] },
  pb: { fuente: 'jugador', rotulo: 'Personal Best', peso: 0.85, dash: [3, 7] },
  first: { fuente: 'jugador', rotulo: 'First measurement', peso: 0.8, dash: [6, 5] },
  // LA LIGA, la referencia construida con todos los jugadores de la base
  p50: { fuente: 'laliga', rotulo: 'P50 La Liga', corto: 'P50', peso: 1.1, dash: null },
  p75: { fuente: 'laliga', rotulo: 'P75 La Liga', corto: 'P75', peso: 0.9, dash: [12, 7] },
  p50pos: { fuente: 'laliga', rotulo: 'P50 La Liga', corto: 'P50 pos.', posicional: true, peso: 1.0, dash: [0.1, 9], cap: 'round' },
  p75pos: { fuente: 'laliga', rotulo: 'P75 La Liga', corto: 'P75 pos.', posicional: true, peso: 0.85, dash: [14, 6, 2, 6] },
  // LA PREMIER, la única referencia que no depende de esta plantilla
  premier50: { fuente: 'premier', rotulo: 'P50 Premier League', corto: 'P50', peso: 1.1, dash: [0.1, 9], cap: 'round' },
  premier75: { fuente: 'premier', rotulo: 'P75 Premier League', corto: 'P75', peso: 0.9, dash: [12, 7] },
  // NATERA, referencias bibliográficas del Iso-Push
  natN: { fuente: 'natera', nivel: 'amarillo', rotulo: 'Natera · Normal', corto: 'Normal', peso: 0.9, dash: null },
  natG: { fuente: 'natera', nivel: 'verde-suave', rotulo: 'Natera · Good', corto: 'Good', peso: 0.9, dash: null },
  natE: { fuente: 'natera', nivel: 'verde', rotulo: 'Natera · Excellent', corto: 'Excellent', peso: 0.9, dash: null },
};

export const esPremier = (k) => REFERENCIAS[k]?.fuente === 'premier';
export const esPosicional = (k) => REFERENCIAS[k]?.posicional === true;

// El estilo de una referencia, resuelto para un gráfico concreto. `escala` es el grosor base de ESE gráfico en píxeles.
export function estiloRef(k, escala = 3) {
  const r = REFERENCIAS[k];
  if (!r) return null;
  const f = FUENTES[r.fuente];
  return { clave: k, color: f.color(r.nivel), icono: f.icono, fuente: r.fuente, rotulo: r.rotulo, corto: r.corto ?? r.rotulo,
    w: Math.round(r.peso * escala * 100) / 100, dash: r.dash, cap: r.cap ?? 'butt' };
}

// El mismo trazo, escrito como lo quiere cada tecnología: SVG lo quiere como texto, Chart.js como lista.
export const dashSvg = (k) => (REFERENCIAS[k]?.dash ?? []).join(' ') || null;
export const dashCanvas = (k) => REFERENCIAS[k]?.dash ?? [];

// El rótulo que ve el usuario, con el nombre de la posición cuando la referencia es posicional. Un solo sitio donde se escribe, para que
// no vuelva a haber un «squad» suelto.
export function rotuloRef(k, nombrePos = null) {
  const r = REFERENCIAS[k];
  if (!r) return '';
  return r.posicional ? `${r.rotulo} (${nombrePos || 'by position'})` : r.rotulo;
}
