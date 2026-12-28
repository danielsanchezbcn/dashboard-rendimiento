// hallazgos.js — TODOS los hallazgos de un jugador, en un solo formato y por una sola puerta (27/12/2026).
//
// Por qué existe este módulo, escrito para quien lo lea dentro de un año:
//
// Los hallazgos de un jugador llegaban por dos caminos distintos. Las filas graduadas con la banda de La Liga salían de `calcularDeficits().filas`.
// Los tests de criterio propio —Ely's, Jurdan, dorsiflexión de tobillo, cadera— no pasan por esa banda: entran por su umbral absoluto en
// centímetros o en grados, y viajaban aparte, en `asimNme`. Cada pantalla que quería leerlos TODOS tenía que conectarse a los dos caminos a mano.
//
// El 27/12/2026 eso produjo exactamente el fallo que se veía venir: la pestaña Déficits se conectó a las fuentes nuevas y la propuesta de
// intervención no, así que las dos pantallas calculaban patrones DISTINTOS para el mismo jugador. Y el comentario que había encima de esa llamada
// decía, sin que ya fuera verdad, que las dos leían lo mismo. Un comentario no sujeta nada; una función compartida sí.
//
// Así que a partir de aquí hay UNA lista de hallazgos y UNA puerta para pedir los patrones. Si mañana aparece un tercer camino de datos, se añade
// aquí dentro y las dos pantallas —y las que vengan— lo reciben sin tocarlas.
import { patronesDe, resolutoresDe, ladoPorZona } from './patrones.js';
import {
  concordanciaSegmento, textoConcordancia, variableRelativa, perimetrosDe, KNEE_ISO, ANKLE_ISO,
} from './iso-perimetros.js';
import { valorBase } from './evolucion.js';
import { dn, mismoTest } from './nombres.js';

/**
 * La lista única. Un hallazgo es `{ tipo, test, variable, … , origen }`:
 *
 * - `tipo: 'valor'` lleva `side`: esa pierna tiene el percentil bajo.
 * - `tipo: 'asimetria'` lleva `asimSigno`, el signo de R − L. NO es el lado débil: para saber cuál es la pierna floja hay que pasar por
 *   `ladoDebil`, que aplica la corrección de las variables con dominancia invertida (en el Ely's menos grados es MEJOR movilidad).
 * - `origen` dice por qué camino entró: `'banda'` si lo graduó la banda de La Liga, `'nme'` si lo marcó su propio umbral absoluto. Nadie lo usa
 *   todavía para decidir nada; está para que el día que haga falta distinguirlos no haya que reconstruir de dónde venía cada uno.
 *
 * Los hallazgos NME se traducen con `asimSigno = R − L`, el mismo signo con el que su propia tabla los pinta. Así la corrección de dominancia
 * se aplica sola y no hay un segundo criterio de lado conviviendo con el primero.
 */
export function hallazgosDe({ filas = [], asimNme = [] } = {}) {
  const deNme = (asimNme ?? []).flatMap((b) => (b.filas ?? [])
    .filter((f) => Number.isFinite(f.L) && Number.isFinite(f.R))
    .map((f) => ({ tipo: 'asimetria', test: b.test, variable: f.variable, asimSigno: f.R - f.L, origen: 'nme' })));
  return [...(filas ?? []).map((f) => ({ ...f, origen: 'banda' })), ...deNme];
}

/**
 * La coincidencia de lado entre fuerza y perímetro de cada segmento: gemelo con el ankle iso-push, muslo (5 cm, 10 cm y medio) con el knee.
 *
 * Vivía dentro de la pantalla de Déficits, que era el único sitio que la pintaba. Está aquí porque los patrones la necesitan y la propuesta de
 * intervención también: calcularla en cada sitio sería tener dos respuestas posibles a la misma pregunta.
 *
 * Devuelve, por segmento, el objeto de `concordanciaSegmento` y el texto ya escrito para la tabla, o nada cuando no hay mayoría. La regla de
 * mayoría estricta es del usuario: «si cuadra que en tríceps la pierna con menor perímetro es la que tiene menos fuerza, o que en cuádriceps en
 * 2 de los 3 perímetros pasa».
 */
export function concordanciasDe({ catalog, refs = [], playerId, base = 'last' } = {}) {
  if (!catalog) return [];
  const sesionesDe = (t) => (t ? refs.find(([x]) => x.id === t.id)?.[1]?.sessions ?? [] : []);
  const testPorNombre = (nombre) => catalog.tests.find((t) => mismoTest(t.name, nombre) && !t.archived) ?? null;
  const porLado = (t, v, b) => (!t || !v ? null
    : Object.fromEntries(['L', 'R'].map((sd) => [sd, valorBase(sesionesDe(t).filter((x) => x.playerId === playerId), v, sd, b, {})])));
  const kneeTest = testPorNombre(KNEE_ISO), ankleTest = testPorNombre(ANKLE_ISO);
  const kneeVar = kneeTest ? variableRelativa(catalog.variables, kneeTest.id) : null;
  const ankleVar = ankleTest ? variableRelativa(catalog.variables, ankleTest.id) : null;
  return ['knee', 'ankle'].map((clave) => {
    const isoTest = clave === 'knee' ? kneeTest : ankleTest, isoVar = clave === 'knee' ? kneeVar : ankleVar;
    const perim = perimetrosDe(catalog, clave);
    if (!isoTest || !isoVar || !perim?.test || !perim.variables?.length) return null;
    const fza = porLado(isoTest, isoVar, base);
    const perimetros = perim.variables.map((v) => {
      const m = porLado(perim.test, v, base);
      return { etiqueta: dn(v.name), L: { valor: m?.L?.value ?? null }, R: { valor: m?.R?.value ?? null } };
    });
    const c = concordanciaSegmento({ fuerza: { L: { valor: fza?.L?.value ?? null }, R: { valor: fza?.R?.value ?? null } }, perimetros });
    const texto = textoConcordancia(c, clave === 'knee' ? 'thigh' : 'calf');
    return texto ? { clave, testId: perim.test.id, texto, c } : null;
  }).filter(Boolean);
}

/**
 * LA PUERTA ÚNICA. Lo que debe llamar cualquier pantalla que quiera los patrones de un jugador.
 *
 * `data` es lo que devuelve `cargarDatosDeficits`; `deficits`, lo que devuelve `calcularDeficits`. Las dos pantallas que hoy los piden ya tienen
 * las dos cosas a mano, así que nadie tiene que cargar nada de más para usar esto.
 *
 * Devuelve también las concordancias, porque Déficits las pinta debajo de su tabla: así se calculan una sola vez y lo que avisa arriba y lo que
 * se lee abajo no pueden discrepar nunca. Y `lados`, la orientación de por qué lado cargar en cada zona, que sale de los MISMOS hallazgos: si
 * alguna vez el panel de arriba y esa lectura dijeran piernas distintas, sería un fallo.
 */
export function patronesDeJugador({ data, deficits, playerId, base = 'last' } = {}) {
  const catalog = data?.catalog ?? null;
  const concordancias = concordanciasDe({ catalog, refs: data?.refs ?? [], playerId, base });
  const hallazgos = hallazgosDe({ filas: deficits?.filas ?? [], asimNme: deficits?.asimNme ?? [] });
  const res = catalog ? resolutoresDe(catalog) : null;
  const patrones = res ? patronesDe({ hallazgos, concordancias, ...res }) : [];
  const lados = res ? ladoPorZona({ hallazgos, zonaDeTest: res.zonaDeTest }) : [];
  return { patrones, concordancias, hallazgos, lados };
}
