// Cambio respecto a la sesión anterior (20/12/2026, pedido del usuario a partir de un gráfico de dumbbell).
//
// La pregunta que contesta este módulo NO es «¿ha cambiado el número?», sino «¿ha cambiado lo suficiente como para creérselo?».
// La diferencia importa: repitiendo el mismo test con el mismo jugador sin que nada haya cambiado, el valor se mueve igual (en los datos de este
// proyecto, entre un 5 % en el impulso a 100 ms y un 16 % en el RFD de frenado). Pintar de verde una subida más pequeña que eso es dar por buena
// una adaptación que no ha pasado.
//
// Por eso el umbral es el MDC95 (mínimo cambio detectable entre DOS mediciones) y no el margen de un valor suelto: aquí se comparan dos sesiones,
// y el error de medición entra dos veces. `ruido.js` ya calcula los dos a partir de las parejas de sesiones próximas de toda la plantilla.
//
// Tres estados, cada uno con su lectura:
//   mejora / empeora  → el cambio supera el MDC95 y la variable tiene dirección: es un cambio que el test detecta.
//   ruido             → el cambio NO supera el MDC95: se enseña el movimiento, pero sin afirmar nada.
//   sin-direccion     → la variable no dice si más es mejor o peor (p. ej. la profundidad del CMJ): solo se puede decir que sube o baja.
// Y una marca aparte, `verificado`: falsa cuando esa variable no tiene estimación de ruido (hacen falta al menos 10 parejas de sesiones próximas,
// y tests como el Iso-Push o el SL CMJ todavía no llegan). Entonces el cambio se enseña, pero no se ha podido comprobar contra nada.

import { cambioReal, mdc95 } from './ruido.js';
import { nf } from './util.js';

export const CLAVE_RUIDO = (testId, variableId, lado) => `${testId}.${variableId}.${lado}`;

// El error típico de una variable y un lado, del mapa que devuelve `ruidoPorColumna`. Null si esa columna no tiene suficientes parejas.
export function teDe(ruido, testId, variableId, lado) {
  const e = ruido?.get?.(CLAVE_RUIDO(testId, variableId, lado));
  return Number.isFinite(e?.te) ? e.te : null;
}

export function clasificarCambio({ previo, actual, direction = null, te = null }) {
  if (!Number.isFinite(previo) || !Number.isFinite(actual)) return null;
  const delta = actual - previo;
  const pct = previo !== 0 ? (delta / Math.abs(previo)) * 100 : null;
  // La pregunta «¿supera esto al error de medición?» la contesta `cambioReal`, en ruido.js, y SOLO ella: es la misma que usan Asimetrías, el cuadro
  // unificado, Normative y el COMPOSITE. Aquí solo se le añade la dirección de la variable para poder decir «mejora» o «empeora» en vez de «cambia».
  const real = cambioReal(previo, actual, te);
  const base = { delta, pct, mdc: mdc95(te), verificado: real !== null };
  if (real === false || delta === 0) return { ...base, estado: 'ruido' };
  if (direction !== 'higher' && direction !== 'lower') return { ...base, estado: 'sin-direccion' };
  return { ...base, estado: (direction === 'higher') === (delta > 0) ? 'mejora' : 'empeora' };
}

// Cuenta para el pie del gráfico: cuántos jugadores mejoran, empeoran, se quedan dentro del margen y cuántos no tienen sesión anterior.
export function resumenCambios(clasificaciones, sinAnterior = 0) {
  const r = { mejora: 0, empeora: 0, ruido: 0, 'sin-direccion': 0, sinAnterior, sinMargen: 0 };
  for (const c of clasificaciones) { if (!c) continue; r[c.estado] += 1; if (!c.verificado) r.sinMargen += 1; }
  return r;
}

// ---------- La asimetría sola es un instrumento romo (24/12/2026) ----------
//
// Fuente: Cohen y cols., «Single vs double leg countermovement jump tests: not half an apple!» (Aspetar), que lo escribe así:
// «Monitoring trends in asymmetry percentage only is a blunt instrument when interpreting progress. Equal or greater consideration should be given
// to the magnitude of change in the left and right limbs».
//
// El caso que destapa, con su propia analogía del neumático de repuesto: un jugador cuya asimetría SUBE mientras las DOS piernas mejoran. Leído
// solo por el porcentaje parece un retroceso, y es lo contrario: la brecha se abre porque una pierna ha ganado más, no porque la otra haya perdido.
// En el SL CMJ del usuario eso pasa en 14 de 74 comparaciones consecutivas (19 %), y otras 13 son el progreso ideal que describe el artículo
// —asimetría a la baja con las dos piernas subiendo—. Una de cada cinco se leería al revés mirando solo la asimetría.
//
// EL RUIDO SE DICE SIEMPRE. En el SL CMJ hay 3 parejas de sesiones separadas menos de una semana en toda la base, muy por debajo de las 10 que
// necesita un suelo de ruido, así que no hay margen con el que decidir si estos movimientos se distinguen del error de medición. La frase lo dice
// en vez de callarlo (decisión del usuario, 24/12/2026): se arregla repitiendo el test a unos diez jugadores sanos con tres o cuatro días de
// separación, una sola vez por test.
const MEJOR = (direction, delta) => (direction === 'higher' ? delta > 0 : direction === 'lower' ? delta < 0 : null);

export function lecturaPiernas({ antes, despues, direction = null, unidad = '', mdc = null, nombreTest = 'This test' }) {
  if (!antes || !despues) return null;
  const [aL, aR, bL, bR] = [antes.left, antes.right, despues.left, despues.right];
  if (![aL, aR, bL, bR].every(Number.isFinite)) return null;
  const dL = bL - aL, dR = bR - aR;
  if (dL === 0 || dR === 0) return null;
  // Las dos piernas tienen que ir en el MISMO sentido: si van en sentidos distintos, la asimetría ya cuenta bien lo que pasa y no hay nada que añadir.
  const mL = MEJOR(direction, dL), mR = MEJOR(direction, dR);
  if (mL === null || mR === null || mL !== mR) return null;
  const dAsim = Math.abs(despues.pct) - Math.abs(antes.pct);
  if (Math.abs(dAsim) < 1) return null; // la asimetría apenas se movió: no hay lectura que corregir
  const u = unidad ? ` ${unidad}` : '';
  const fmt = (x) => `${x > 0 ? '+' : '\u2212'}${nf(Math.abs(x), 1)}${u}`;
  const piernas = `left ${fmt(dL)}, right ${fmt(dR)}`;
  const de = nf(Math.abs(antes.pct), 1), a = nf(Math.abs(despues.pct), 1);
  const masGanadora = Math.abs(dL) > Math.abs(dR) ? 'left' : 'right';
  let frase;
  if (dAsim > 0 && mL) {
    frase = `The asymmetry widened from ${de} % to ${a} %, but both legs improved (${piernas}). The gap grew because the ${masGanadora} leg gained more, not because the other lost ground.`;
  } else if (dAsim < 0 && mL) {
    frase = `The asymmetry narrowed from ${de} % to ${a} % and both legs improved (${piernas}): the pattern Cohen and colleagues describe as progress, rather than a gap closed by one leg falling back.`;
  } else if (dAsim > 0) {
    frase = `The asymmetry widened from ${de} % to ${a} % and both legs fell (${piernas}), the ${masGanadora} one more.`;
  } else {
    frase = `The asymmetry narrowed from ${de} % to ${a} %, but both legs fell (${piernas}): the gap closed from below, which is not progress.`;
  }
  const ruido = Number.isFinite(mdc)
    ? `A change of ${nf(mdc, 1)}${u} is what this measure needs to stand out from what a repeat could change.`
    : `${nombreTest} has no reliability data yet (too few repeat sessions close together in time), so none of these movements can be told apart from what a repeat could change.`;
  return `${frase} ${ruido}`;
}
