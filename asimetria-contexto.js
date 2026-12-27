// asimetria-contexto.js (23/12/2026) — EL CONTEXTO DE UNA ASIMETRÍA, EN UN SOLO SITIO.
//
// Una barra de asimetría sola no contesta las dos preguntas que de verdad importan, y las contesta cada una con un dato distinto:
//
//   1. «¿Esto es real?»  → el MARGEN DE LA MEDICIÓN de la propia asimetría. Si mides al mismo jugador el lunes y el jueves sin que pase
//      nada entre medias, la cifra no sale igual: la plataforma tiene su margen y el jugador también. Si la asimetría de hoy cabe dentro de
//      ese margen, no se distingue del error de medición. Se calcula SOBRE LA ASIMETRÍA (`ruidoDerivado`) y no sumando el error de cada
//      pierna, porque los errores de las dos piernas están correlacionados —un día malo lo es para las dos— y sumarlos mentiría.
//
//      23/12/2026 — CORRECCIÓN, a raíz de una pregunta del usuario («¿no es demasiado?, demasiadas asimetrías parecen irrelevantes»).
//      La franja se dibujaba con el MDC95 (`te · 1,96 · √2`) y eso era un error de concepto. El √2 está ahí porque una DIFERENCIA entre dos
//      mediciones arrastra DOS errores, uno por medición: el MDC95 es el umbral del «cambio real» entre dos fechas, y para eso se sigue
//      usando. Pero la pregunta de este gráfico es otra —«¿la asimetría de HOY se distingue de cero?»— y ahí solo hay UNA medición, así que
//      el margen correcto es `te · 1,96` (`margen` en ruido.js), un 29 % más estrecho. Medido en el CMJ del usuario: en ecc decel rfd asym
//      la franja pasa de ±26,0 a ±18,4, y de las catorce mediciones de un jugador dejan de ser indistinguibles cinco, pasan a serlo nueve.
//      Dicho de otro modo: el gráfico estaba descartando como ruido asimetrías que sí se distinguen. El usuario lo vio por la pinta antes
//      de que nadie revisara la fórmula.
//
//   2. «¿Es grande en esta plantilla?» → los percentiles de la asimetría CON SIGNO de todos los jugadores en esa variable, que es lo que
//      dibuja las bandas de fondo, y la BANDA DE COHEN, que es lo que decide el color.
//
// Decisión de diseño (23/12/2026). La intensidad del color NO se inventa aquí: sale de la banda de Cohen, que el dashboard ya calcula y
// que el usuario ya usa en las tablas. Si la intensidad tuviera un umbral propio, el gráfico podría pintar «fuerte» una asimetría que la
// tabla de al lado llama normal, y el usuario tendría dos veredictos del mismo número. El color es el lado (azul izquierda, naranja
// derecha, los reservados de siempre) y la intensidad es el grado que ya existe. Nada más.
import { asimetriaLR, isAsymVariable, esDiferenciaAbsoluta } from './catalogo.js';
import { valoresAsimetriaPlantilla } from './percentiles.js';
import { ruidoDerivado, MIN_PAREJAS, K_IC95, K_IC90, ROTULO_FIABILIDAD } from './ruido.js';
import { MIN_N_DEFAULT } from './percentiles.js';
import { defBanda, rotuloBanda } from './cohen.js';
// `nf` y no `toFixed`: la coma decimal de todo el texto visible sale de un solo sitio (regla del proyecto). Hasta el 26/12/2026 la razón del
// escalón de ruido escribía «±18.4» con punto, y era el único número con unidad del módulo que no seguía la regla.
import { nf } from './util.js';

// El mismo mínimo de jugadores que el usuario fijó para los percentiles (D52). Por debajo no se dibuja banda: una banda hecha con seis
// jugadores parece un dato y no lo es.
// 23/12/2026: el mínimo de jugadores NO se define aquí. Es el mismo que usan los percentiles y el usuario lo cambia en Ajustes
// (`percentileMinN`), así que un número propio en este archivo significaría que subir el mínimo en Ajustes afecta a los percentiles y no a
// las asimetrías. Se reexporta con el nombre viejo para no tocar a quien ya lo importaba.
export const MIN_JUGADORES = MIN_N_DEFAULT;

export const NIVELES = ['ruido', 'normal', 'mod-alta', 'alta'];

// El rótulo escrito de cada nivel. 23/12/2026, observación del usuario: «para que no aparezca la misma información de diferentes formas y
// parezca información diferente». La intensidad del color YA era la banda de Cohen, pero la leyenda se había inventado sus propias palabras
// («moderately high», «high»), de modo que el mismo grado se llamaba de dos maneras según dónde lo miraras. Ahora el texto sale de
// `BANDAS_COHEN`, que es donde vive el de las tablas: un solo sitio, una sola palabra.
export const rotuloNivel = (nivel) => (nivel === 'ruido' ? ROTULO_FIABILIDAD.dentro : defBanda(nivel)?.titulo ?? '');

// ---------- Los dos ejes, cada uno con sus palabras (26/12/2026) ----------
//
// EL FALLO QUE SE ARREGLA AQUÍ. Hasta hoy los dos ejes estaban aplastados en una sola escalera: si la asimetría cabía dentro del margen,
// `nivelDe` devolvía «ruido» y SALÍA, de modo que la banda de Cohen no llegaba a contarse. Una asimetría HIGH que no se distingue del ruido
// se presentaba solo como «ruido», y el lector no podía saber que además era grande. Son dos preguntas con dos datos distintos:
//   · la banda de Cohen responde «¿es rara EN ESTE GRUPO?» y se calcula comparando jugadores entre sí;
//   · la fiabilidad responde «¿es real EN ESTE JUGADOR?» y se calcula repitiendo el test al mismo jugador.
// Un jugador puede ser raro y no fiable, o fiable y nada raro. Ahora `nivelDe` devuelve los dos, y el color sigue saliendo de donde salía.
//
// EL RÓTULO DE LA BANDA NOMBRA SU GRUPO. Decisión del usuario (26/12/2026): «debe ser Normal, Mod High y High in La Liga». Antes la insignia
// decía «HIGH» a secas y el grupo que la gradúa solo estaba en el pie de la leyenda, así que había que saberse de memoria contra quién se
// compara. El término de Cohen se conserva entero —es el de sus informes, y es con lo que el usuario contrasta la pantalla— y el grupo va
// detrás. Lo que NO dice nunca: «in the Premier League». El Premier no gradúa: `asimetriaCohen` se calcula siempre sobre las sesiones de la
// base de datos, y el Premier solo aporta las ZONAS DE FONDO donde La Liga no llega al mínimo de jugadores. Atribuirle un grado que sale de
// la plantilla sería exactamente la clase de frase falsa que este proyecto lleva semanas quitando.

// Las palabras del eje de fiabilidad viven en `ruido.js`, con el concepto que nombran, y el rótulo de la banda en `cohen.js`, con la banda. Aquí
// solo se reexportan con el nombre por el que ya los pedían las pantallas: tenerlos definidos aquí cerraba un ciclo de importación con
// `intervencion.js` (que llega por `jugadores.js`) y dejaba el texto de tres pantallas viviendo en la casa de una sola.
export { ROTULO_FIABILIDAD, ROTULO_FIABILIDAD_CORTO } from './ruido.js';
export { rotuloBanda } from './cohen.js';

// ---------- Nivel de confianza del margen (elegible en Ajustes, 23/12/2026) ----------
//
// Exell et al. (2012, J Sports Sci) contrastan cada asimetría contra la variabilidad intra-pierna del propio atleta a P < 0,05, y su
// resultado es el que contesta la pregunta «¿no parecen irrelevantes demasiadas?»: en ocho atletas entrenados solo el 39 % de las
// variables cinemáticas y el 23 % de las cinéticas mostraron asimetría significativa, y hubo asimetrías de más del 90 % que NO lo eran
// porque la variabilidad del propio atleta era enorme. Que la mayoría no pase el corte es el hallazgo publicado, no un fallo del gráfico.
export const AJUSTE_CONFIANZA = 'confianzaMargenAsimetria';
// Solo los números: el rótulo que ve el usuario vive en `pages-ajustes.js`, que es la pantalla en español. Un módulo de lógica con texto
// de interfaz dentro acaba teniendo dos idiomas y ningún sitio donde arreglarlo (23/12/2026, lo cazó `prueba-idioma`).
export const CONFIANZAS = [{ pct: 95, k: K_IC95 }, { pct: 90, k: K_IC90 }];
export const CONFIANZA_DEFECTO = 95;
export const kDe = (pct) => (CONFIANZAS.find((c) => c.pct === Number(pct)) ?? CONFIANZAS[0]).k;

// El margen con el nivel elegido. `ruidoDerivado` guarda el error típico, así que no hace falta recalcular nada: solo cambia el multiplicador.
export function margenDe(ruido, confianza = CONFIANZA_DEFECTO) {
  if (!ruido || !Number.isFinite(ruido.te)) return null;
  return ruido.te * kDe(confianza);
}

// ---------- La asimetría de UNA sesión, con signo ----------
//
// `ruidoDerivado` necesita saber calcular la asimetría de una sesión suelta, y este módulo no puede tener su propia definición de
// «asimetría»: la coge del catálogo, que es donde vive. Para las variables que VALD ya trae calculadas, el valor está en el lado 'S'.
export function asimetriaDeSesion(variable, s) {
  if (!s || !variable) return null;
  if (s.status && s.status !== 'valid') return null;
  const v = s.values?.[variable.id];
  if (!v) return null;
  if (isAsymVariable(variable)) return Number.isFinite(v.S) ? v.S : null;
  const x = asimetriaLR(variable, v.L, v.R);
  return Number.isFinite(x) ? x : null;
}

// ---------- Percentiles de la plantilla, con signo ----------
export function cortesPlantilla(valores, minN = MIN_JUGADORES) {
  const xs = (valores ?? []).filter((x) => Number.isFinite(x)).sort((a, b) => a - b);
  const n = xs.length;
  if (n < minN) return { n, cortes: null, suficiente: false, razon: `it needs ${minN} players with both legs measured and there ${n === 1 ? 'is' : 'are'} ${n}.` };
  // Percentil por interpolación lineal, el mismo criterio que el resto del dashboard.
  const q = (p) => { const i = (n - 1) * p; const lo = Math.floor(i), hi = Math.ceil(i); return lo === hi ? xs[lo] : xs[lo] + (xs[hi] - xs[lo]) * (i - lo); };
  return { n, cortes: [q(0.05), q(0.25), q(0.5), q(0.75), q(0.95)], suficiente: true, razon: null };
}

// ---------- Todo el contexto de una variable ----------
//
// `cohen` entra desde fuera (ya calculado por `asimetriaCohen`) en lugar de calcularse aquí: así el grado del gráfico y el de la tabla son
// literalmente el mismo objeto y no pueden divergir.
export function contextoAsimetria({ sessions, variable, players, histories = {}, basis = 'pa', from = null, to = null, protocolId, puerta = null, minN = MIN_JUGADORES, ruido: ruidoDado = undefined, confianza = CONFIANZA_DEFECTO }) {
  const valores = valoresAsimetriaPlantilla({ sessions, variable, players, histories, basis, from, to, protocolId, puerta });
  const plantilla = cortesPlantilla(valores, minN);
  // El suelo de ruido de las asimetrías ya se calcula una sola vez por test en `useRefData` (recorrerlo por variable costaría N veces lo mismo).
  // Si quien llama lo trae, se usa; si no, se calcula aquí.
  const ruido = ruidoDado !== undefined ? ruidoDado : ruidoDerivado(sessions, { valorDe: (s) => asimetriaDeSesion(variable, s), testId: variable?.testId ?? null });
  return {
    variable,
    plantilla,
    ruido,
    confianza,
    margen: margenDe(ruido, confianza),
    // Por qué no hay suelo de ruido, cuando no lo hay. Un hueco sin explicación se lee como «no hay ruido», que es lo contrario de lo que pasa.
    razonRuido: ruido ? null : `it needs ${MIN_PAREJAS} pairs of sessions from the same player a few days apart and this test does not have them.`,
    unidad: esDiferenciaAbsoluta(variable) ? (variable?.unit ?? '') : '%',
  };
}

// ---------- Nivel de una asimetría concreta ----------
//
// Devuelve el lado y la intensidad. La intensidad es la banda de Cohen, con un escalón más por debajo: «no se distingue del ruido», que
// Cohen no puede ver porque Cohen compara jugadores entre sí y el ruido compara al jugador consigo mismo.
export function nivelDe(pct, { ruido = null, cohen = null, confianza = CONFIANZA_DEFECTO } = {}) {
  if (!Number.isFinite(pct)) return null;
  const lado = pct < 0 ? 'L' : 'R';
  const mag = Math.abs(pct);
  const margen = margenDe(ruido, confianza);
  // `margen` (te · 1,96) y NO `mdc95`: ver la corrección del 23/12/2026 en la cabecera. El MDC95 sigue siendo el umbral del cambio entre
  // dos fechas, y se expone aparte para quien quiera leer la evolución, pero no es el que decide si la cifra de hoy se distingue de cero.
  // EJE 2 — FIABILIDAD. Tres estados, no dos: fuera de la franja, dentro, y «no se sabe» porque este test no tiene parejas de sesiones
  // suficientes. El tercero existía y solo se contaba en el pie de la leyenda, de modo que la insignia afirmaba con el mismo aplomo tanto si
  // había franja como si no. No saber si una asimetría es real no es lo mismo que saber que no lo es.
  const fiabilidad = !Number.isFinite(margen) ? 'sin-datos' : mag <= margen ? 'dentro' : 'fuera';
  const rotuloFiab = ROTULO_FIABILIDAD[fiabilidad];
  // La explicación termina con el MISMO veredicto que lleva la etiqueta, para que el usuario que abre el `title` reconozca las palabras que ya veía.
  const razonFiab = fiabilidad === 'dentro' ? `Within ±${nf(margen, 1)}, what a repeat of this test could change on its own: no reliable asymmetry.`
    : fiabilidad === 'fuera' ? `Bigger than ±${nf(margen, 1)}, what a repeat of this test could change on its own: a reliable asymmetry.`
      : 'This test has no reliability data: too few pairs of sessions from the same player a few days apart.';

  // EJE 1 — BANDA DE COHEN. Se calcula aunque la asimetría caiga dentro de la franja: es lo que antes se perdía.
  const banda = cohen?.banda ?? null;
  const razonBanda = banda === 'alta' ? 'Above the La Liga mean plus one standard deviation.'
    : banda === 'mod-alta' ? 'Between half and one standard deviation above the La Liga mean.'
      : banda === 'normal' ? 'Within what is normal in La Liga.'
        : cohen?.razon ?? 'No La Liga grade: not enough players.';

  // EL COLOR, igual que hasta hoy. La intensidad baja a 0 cuando el valor cae dentro de la franja, que es como se ha venido dibujando desde
  // el 23/12: la barra apagada ya dice «no te fíes de esta cifra». Lo que cambia no es el color, es que ahora la banda viaja al lado.
  const nivel = fiabilidad === 'dentro' ? 'ruido' : (banda ?? 'normal');
  const i = fiabilidad === 'dentro' ? 0 : banda === 'alta' ? 3 : banda === 'mod-alta' ? 2 : 1;
  return {
    lado, nivel, i, margen,
    banda, rotuloBanda: rotuloBanda(banda), razonBanda,
    fiabilidad, rotuloFiab, razonFiab,
    // `rotulo` y `razon` se conservan con el nombre de siempre para quien ya los leía, y ahora llevan los dos ejes juntos.
    rotulo: rotuloBanda(banda) || rotuloFiab,
    razon: `${razonBanda} ${razonFiab}`,
  };
}

// Clase CSS del color, que es la MISMA en los dos gráficos y en las insignias. El lado da el color y el nivel la intensidad.
export const claseNivel = (n) => (n ? `asim-${n.lado === 'L' ? 'izq' : 'der'}-${n.i}` : 'asim-sin');

// ---------- Qué referencia se dibuja (23/12/2026, decisión del usuario) ----------
//
// «Mis propias referencias cuando sea posible, y las de la Premier cuando no sea posible hacerlo con las mías.» Las propias van primero
// porque se recalculan solas y cubren todos los tests; la Premier entra donde la plantilla no llega al mínimo de jugadores, que hoy es el
// caso del Hop Test (6 jugadores) y del Drop Jump (8). Nunca se mezclan en la misma fila: o una o la otra, y el cuadro dice cuál.
export function referenciaDe(plantilla, premier) {
  if (plantilla?.suficiente && plantilla.cortes) return { cortes: plantilla.cortes, fuente: 'plantilla', n: plantilla.n };
  if (premier && premier.length === 5) return { cortes: premier, fuente: 'premier', n: null };
  return { cortes: null, fuente: null, n: plantilla?.n ?? 0, razon: plantilla?.razon ?? null };
}
