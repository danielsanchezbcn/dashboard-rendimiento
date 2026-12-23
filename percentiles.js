// percentiles.js — fase 5c: referencia «La Liga» (base de datos propia) y percentiles. Lógica pura, sin interfaz.
// Reglas cerradas: D19 (solo datos propios; los sintéticos NO entran), D28 (un valor por jugador, siguiendo el Personal Average, sin sesiones excluidas;
// el jugador evaluado se excluye de su propia referencia, D28a), D21 (marcador = mediana P50; percentil exacto por rango medio), D14 (seis bandas de la guía),
// D52 (N mínimo configurable, 10 por defecto: con menos, «muestra insuficiente» sin color).
// Hay DOS percentiles (guía): sobre el Personal Average y sobre el Average de la última sesión válida de cada jugador.
// «Percentil estadístico» = posición en la distribución; «percentil orientado a rendimiento» = tiene en cuenta la dirección de la variable
// (más bajo es mejor → 100 − percentil estadístico). Con rango objetivo o sin dirección no hay percentil de rendimiento ni color.
// No se cubren variables derivadas (relativas): las sesiones solo guardan valores originales.

import { valorBase, buildSeries, asimetriaDeBases } from './evolucion.js';
import { asymmetryPct, isAsymVariable, asimetriaLR } from './catalogo.js';
import { positionOnDate } from './posiciones.js';
import { bandasDe, bandaDe } from './cohen.js';
import { sesionesFiltradas } from './excentrica.js';

export const MIN_N_DEFAULT = 10;

// Seis bandas de la guía (los límites no se solapan: P10 → naranja, P35 → amarillo suave, P50 → amarillo intenso, P65 → verde suave, P90 → verde intenso).
export const BANDS = [
  { key: 'rojo', name: 'Rojo intenso', range: '0–<10' },
  { key: 'naranja', name: 'Naranja', range: '10–<35' },
  { key: 'amarillo-suave', name: 'Amarillo suave', range: '35–<50' },
  { key: 'amarillo', name: 'Amarillo intenso', range: '50–<65' },
  { key: 'verde-suave', name: 'Verde suave', range: '65–<90' },
  { key: 'verde', name: 'Verde intenso', range: '90–100' },
];
export const bandFor = (p) => (p < 10 ? 0 : p < 35 ? 1 : p < 50 ? 2 : p < 65 ? 3 : p < 90 ? 4 : 5);

// Percentil exacto por rango medio: (nº de valores menores + la mitad de los iguales) ÷ N × 100.
export function midRankPercentile(values, x) {
  if (!values.length) return null;
  let lt = 0, eq = 0;
  for (const v of values) { if (v < x) lt++; else if (v === x) eq++; }
  return ((lt + eq / 2) / values.length) * 100;
}

export function median(values) {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

// Cuantil con interpolación lineal (q entre 0 y 1); con q = 0,5 coincide con la mediana.
export function quantile(values, q) {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b), h = (s.length - 1) * q, i = Math.floor(h);
  return i + 1 < s.length ? s[i] + (h - i) * (s[i + 1] - s[i]) : s[i];
}
// Valor de la referencia que deja al percentil de RENDIMIENTO p (0–1): con «más bajo es mejor» es el cuantil estadístico 1 − p.
export const perfQuantile = (values, p, direction) => quantile(values, direction === 'lower' ? 1 - p : p);

const posOf = (histories, playerId) => positionOnDate(histories[playerId] ?? []).principal?.positionId ?? null; // posición única, sin fechas

// Valor de un jugador para la base elegida: 'pa' = Personal Average; 'first' = Average de su primera sesión válida; 'last' = Average de su última sesión válida; 'pb' = Personal Best (solo con dirección más alto/más bajo).
export function playerValue(sessions, variable, side, { basis, positionId = null, histories = {}, playerId, from = null, to = null, protocolId } = {}) {
  if (positionId !== null && posOf(histories, playerId) !== positionId) return null;
  const v = valorBase(sessions, variable, side, basis, { from, to, protocolId });
  if (!v) return null;
  // `sessionId` viaja con el valor desde el 20/12/2026: la referencia de asimetría lo necesita para no emparejar la pierna izquierda de un día con
  // la derecha de otro. Es undefined en Personal Average y Personal Best, que no salen de una sola sesión.
  const out = { value: v.value, date: v.date, reps: v.reps, sessions: v.sessions, sessionId: v.sessionId ?? null };
  if (v.from !== undefined) out.from = v.from;
  return out;
}

// Referencia: una entrada por jugador { playerId, value }. Excluye jugadores sintéticos (salvo includeSynthetic, solo para pruebas internas) y sesiones excluidas.
export function buildReference({ sessions, variable, side, players, histories = {}, basis = 'pa', positionId = null, from = null, to = null, protocolId, includeSynthetic = false }) {
  const by = new Map();
  for (const s of sessions) { if (!by.has(s.playerId)) by.set(s.playerId, []); by.get(s.playerId).push(s); }
  const entries = [];
  for (const [playerId, list] of by) {
    const pl = players[playerId];
    if (!pl || (pl.synthetic && !includeSynthetic)) continue;
    const v = playerValue(list, variable, side, { basis, positionId, histories, playerId, from, to, protocolId });
    if (v) entries.push({ playerId, value: v.value, sessionId: v.sessionId ?? null, date: v.date ?? null });
  }
  return entries;
}

// Referencia de plantilla con los DOS lados juntos y la traducción de base en un solo sitio (25/11/2026). La usan `refContext` (perfil del jugador:
// Normative Benchmarking, escala y cursores) y la tabla de «ver todos los jugadores en este test». Antes cada pantalla repetía estas dos líneas, incluida
// la regla «Latest se compara con el Personal Average de los demás»: si una de las dos copias cambiaba, el mismo valor daba percentiles distintos según
// la pantalla, que es exactamente el tipo de fallo del bloque Déficits. `evalDe` evalúa por jugador (cada uno fuera de su propia referencia, D28a).
// Referencia de la ASIMETRÍA de una variable: un valor por jugador con las dos piernas medidas en la misma base, en valor absoluto. Se usa para el
// percentil de asimetría («menos asimetría es mejor», dirección 'lower'), que es lo que permite saber si un 2 % es mucho o poco en esta plantilla.
// 30/11/2026: vive aquí, en un solo sitio, porque ya la usan dos pantallas (Normative Benchmarking y «Strength vs. Perimeters») y dos copias de la
// misma cuenta acabarían dando dos percentiles distintos para la misma asimetría.
// Valor de una variable de asimetría YA CALCULADA (las cinco ASYM que trae el fichero de VALD: un solo valor con signo, donde el signo ES la pierna).
// 1/12/2026. Estas variables NO pueden pasar por `valorBase` con base Personal Average, y es un error fácil de cometer: promediar el valor CON SIGNO
// cancela los cambios de lado. Un jugador con un 10 % a la derecha en septiembre y un 10 % a la izquierda en octubre daría 0, y ese jugador no es
// simétrico: es inconsistente, que es otra cosa y probablemente peor. Así que:
//   · la MAGNITUD se promedia (Personal Average) o se coge la menor (Personal Best: en una asimetría, menos es mejor, que es la dirección 'lower'
//     con la que el dashboard ya trata los percentiles de asimetría);
//   · el SIGNO —la pierna— se toma siempre de la medición más reciente, que es el lado que el jugador tiene hoy.
// Para las variables medidas por lados no hace falta nada de esto: ahí se promedia cada pierna y la asimetría se calcula después (`entradasAsimetria`).
export function asimetriaCalculada(sessions, variable, basis = 'pa', filters = {}) {
  const { valid } = buildSeries(sessions, variable.id, 'S', filters);
  if (!valid.length) return null;
  const ult = valid[valid.length - 1];
  const mags = valid.map((p) => Math.abs(p.value));
  const magnitud = basis === 'last' ? Math.abs(ult.value)
    : basis === 'first' ? Math.abs(valid[0].value)
      : basis === 'pb' ? Math.min(...mags)
        : mags.reduce((a, b) => a + b, 0) / mags.length;
  return { value: magnitud * (ult.value < 0 ? -1 : 1), magnitud, date: ult.date, n: valid.length, sesiones: valid.length };
}

// Un valor por jugador para una variable de asimetría ya calculada, con la regla de arriba. Equivalente a `buildReference` pero sin el promedio con signo.
export function entradasAsimetriaCalculada({ sessions, variable, players, basis = 'pa', from = null, to = null, protocolId, includeSynthetic = false }) {
  const by = new Map();
  for (const s of sessions) { if (!by.has(s.playerId)) by.set(s.playerId, []); by.get(s.playerId).push(s); }
  const entries = [];
  for (const [playerId, list] of by) {
    const pl = players[playerId];
    if (!pl || (pl.synthetic && !includeSynthetic)) continue;
    const v = asimetriaCalculada(list, variable, basis, { from, to, protocolId });
    if (v) entries.push({ playerId, value: v.value, magnitud: v.magnitud, date: v.date });
  }
  return entries;
}

export function entradasAsimetria({ sessions, variable, players, histories = {}, basis = 'pa', positionId = null, from = null, to = null, protocolId }) {
  const lado = (sd) => new Map(buildReference({ sessions, variable, side: sd, players, histories, basis: basis === 'last' ? 'pa' : basis, positionId, from, to, protocolId }).map((e) => [e.playerId, e.value]));
  const L = lado('L'), R = lado('R');
  return [...L].filter(([id]) => R.has(id)).map(([playerId, l]) => ({ playerId, value: Math.abs(asymmetryPct(l, R.get(playerId))) })).filter((e) => Number.isFinite(e.value));
}

// Grado de una asimetría por el método de Daniel Cohen, para CUALQUIER variable: las cinco que VALD ya trae calculadas y las que salen de comparar
// las dos piernas. Decisión del usuario (3/12/2026): este grado SUSTITUYE al percentil de asimetría en todas las pantallas. El percentil de cada
// variable (el de rendimiento) no se toca: lo que desaparece es solo el percentil DE LA ASIMETRÍA.
//
// Por qué se sustituye y no se suman los dos: medido sobre plantillas simuladas, las dos reglas dan el mismo veredicto en el 96 % de los jugadores
// —la banda de media + 1 SD marca al 13-16 % de la plantilla sea cual sea la forma de la distribución, o sea, viene a ser el percentil 85—. Tener
// dos números que dicen casi lo mismo solo añade ruido. Lo que sí cambia es DÓNDE está el corte: el percentil ≤ 35 marcaba al 36 % de la plantilla
// en cada variable y la banda de Cohen marca al 17 % (HIGH) o al 28 % (MOD HIGH o más).
//
// Devuelve, además de la banda, la DISTANCIA EN SD a la media de la plantilla, que es lo que un percentil no puede dar: dice cuánto se sale, no solo
// en qué puesto va.
// ---------- Asimetrías de la plantilla, CON SIGNO (23/12/2026) ----------
//
// Un valor por jugador, con el signo puesto: negativo = dominancia izquierda, positivo = derecha (regla D25, la misma convención que declara
// el informe de la Premier en el pie de su figura de asimetrías). Vive aquí y en un solo sitio porque la usan tres cosas que TIENEN que decir
// lo mismo: las bandas de Cohen (que trabajan con la magnitud, o sea con el valor absoluto de esto), las bandas de fondo del gráfico de
// asimetría por fechas y el cuadro de asimetría métrica a métrica. Tres copias de este cálculo serían tres referencias distintas para el
// mismo jugador, que es exactamente el fallo del bloque Déficits.
export function valoresAsimetriaPlantilla({ sessions, variable, players, histories = {}, basis = 'pa', positionId = null, from = null, to = null, protocolId, puerta = null }) {
  if (puerta) sessions = sesionesFiltradas(sessions, puerta);
  const base = basis === 'last' ? 'pa' : basis;
  if (isAsymVariable(variable)) {
    // Las cinco ASYM que VALD trae ya calculadas: el signo ES la pierna y no se puede promediar con signo (ver `asimetriaCalculada`).
    return entradasAsimetriaCalculada({ sessions, variable, players, basis: base, from, to, protocolId }).map((e) => e.value).filter((x) => Number.isFinite(x));
  }
  const lado = (sd) => new Map(buildReference({ sessions, variable, side: sd, players, histories, basis: base, positionId, from, to, protocolId }).map((e) => [e.playerId, e]));
  const L = lado('L'), R = lado('R');
  // Solo los jugadores con las dos piernas en la misma base: una asimetría hecha con dos días distintos no es una asimetría (regla del 20/12).
  return [...L].filter(([id]) => R.has(id)).map(([id, l]) => asimetriaDeBases(variable, l, R.get(id), base).pct).filter((x) => Number.isFinite(x));
}

export function asimetriaCohen({ sessions, variable, players, histories = {}, basis = 'pa', positionId = null, from = null, to = null, protocolId, minN = MIN_N_DEFAULT, magnitud = null, puerta = null }) {
  const base = basis === 'last' ? 'pa' : basis;                       // la referencia de plantilla siempre va por Personal Average (regla D28)
  // 23/12/2026 — LA PUERTA DE LA FASE EXCÉNTRICA, y este es EL sitio donde se aplica. La banda de Cohen dice cuánto se sale la asimetría
  // de un jugador respecto a la dispersión de la asimetría en su plantilla, así que una plantilla con la dispersión inflada ensancha la
  // banda y vuelve «normal» una asimetría que no lo es. Medido sobre los datos del usuario, unas pocas repeticiones en las que el jugador
  // apenas frenó inflan esa dispersión entre un 12 y un 22 %. Se filtran aquí, antes de construir la referencia, y no en cada pantalla:
  // si se hiciera en las pantallas, una se olvidaría y dos jugadores se graduarían contra plantillas distintas.
  // Si `puerta` es null —que es lo normal mientras el usuario no encienda un umbral— esto no hace absolutamente nada.
  // 23/12/2026: el cálculo ya no vive aquí. `valoresAsimetriaPlantilla` da los valores CON SIGNO y esto se queda con la magnitud, que es lo
  // que gradúa Cohen. Así el gráfico de fondo y este número no pueden separarse nunca.
  const valores = valoresAsimetriaPlantilla({ sessions, variable, players, histories, basis: base, positionId, from, to, protocolId, puerta }).map((x) => Math.abs(x));
  const bandas = bandasDe({ valores, minN });
  const m = Number.isFinite(magnitud) ? Math.abs(magnitud) : null;
  return { bandas, banda: bandaDe(m, bandas), magnitud: m, n: bandas.n, suficiente: bandas.suficiente, razon: bandas.razon,
    sd: bandas.suficiente && m !== null ? (m - bandas.media) / bandas.sd : null };
}

export function referenciaPlantilla({ sessions, variable, sides, players, histories = {}, basis = 'pa', positionId = null, from = null, to = null, protocolId, minN = MIN_N_DEFAULT }) {
  const ref = sides.flatMap((sd) => buildReference({ sessions, variable, side: sd, players, histories, basis: basis === 'last' ? 'pa' : basis, positionId, from, to, protocolId }));
  return { ref, evalDe: (playerId, value) => (Number.isFinite(value) ? evaluate(ref, { playerId, value, direction: variable.direction, minN }) : null) };
}

// Rango de TODA la base de datos para una variable: el valor más bajo y el más alto que ha registrado cualquier jugador en ella (sesiones válidas,
// sin jugadores sintéticos, sin filtros de fecha ni de protocolo). Fija la escala de los gráficos de evolución: con el eje ajustado solo a los datos
// de un jugador, una diferencia de un 2 % llenaba la pantalla y parecía un cambio enorme (26/11/2026, pedido del usuario).
export function rangoGlobal(sessions, variable, players = {}) {
  const sides = variable.sides === 'LR' ? ['L', 'R'] : ['S'];
  let min = null, max = null;
  for (const s of sessions) {
    if (s.testId !== variable.testId || s.status !== 'valid') continue;
    if (players[s.playerId]?.synthetic) continue;
    const v = s.values?.[variable.id];
    if (!v) continue;
    for (const sd of sides) {
      const x = v[sd];
      if (!Number.isFinite(x)) continue;
      if (min === null || x < min) min = x;
      if (max === null || x > max) max = x;
    }
  }
  return { min, max, defined: min !== null && max !== null && max > min };
}

// Eje vertical del gráfico longitudinal («Longitudinal Performance Relative to Benchmarks»). Hasta el 29/11/2026 esta cuenta vivía suelta dentro de la
// pantalla del jugador; se saca aquí, junto a `rangoGlobal`, porque el usuario quiere que la regla sea la MISMA en todos los tests y una regla que no
// se puede probar no se puede garantizar. La regla, literal: el tope superior es el mejor resultado registrado en toda la base para esa variable y el
// tope inferior el más bajo registrado, no los de este jugador (26/11/2026: con el eje ajustado a un solo jugador, una subida del 2 % llenaba la
// pantalla y parecía un cambio enorme). Dos matices que ya estaban y se conservan:
//   · si se dibuja una línea de referencia (P50 de La Liga, Premier, Natera, Personal Average) que cae fuera de ese rango, el eje se amplía hasta ella:
//     una referencia que no cabe en el gráfico no sirve de nada;
//   · se deja un margen del 6 % arriba y abajo para que el mejor y el peor punto no queden pegados al borde, donde no se ven.
// Si la variable no tiene rango global (un solo valor en toda la base) se usan los valores que haya, que es lo que se hacía antes.
export function ejeLongitudinal({ global, valores = [], margen = 0.06 }) {
  const base = (global?.defined ? [global.min, global.max] : []).concat(valores.filter((x) => Number.isFinite(x)));
  if (!base.length) return { min: undefined, max: undefined, defined: false, pad: 0 };
  const lo = Math.min(...base), hi = Math.max(...base);
  const pad = (hi - lo) * margen || Math.abs(hi) * 0.1 || 1;
  return { min: lo - pad, max: hi + pad, defined: true, pad, lo, hi };
}

// Evalúa un valor frente a la referencia SIN el jugador evaluado (D28a).
export function evaluate(entries, { playerId, value, direction, minN = MIN_N_DEFAULT }) {
  const ref = entries.filter((e) => e.playerId !== playerId).map((e) => e.value);
  const n = ref.length;
  const out = { n, minN, sufficient: n >= minN, value, min: n ? Math.min(...ref) : null, max: n ? Math.max(...ref) : null, p50: median(ref), percentileStat: null, percentilePerf: null, band: null, reason: null };
  if (!n) { out.reason = 'There are no other players with comparable data.'; return out; }
  if (!out.sufficient) { out.reason = `Insufficient sample (N = ${n}, minimum ${minN}).`; return out; }
  out.percentileStat = midRankPercentile(ref, value);
  if (direction === 'higher') out.percentilePerf = out.percentileStat;
  else if (direction === 'lower') out.percentilePerf = 100 - out.percentileStat;
  else { out.percentilePerf = out.percentileStat; out.positional = true; } // sin dirección (o con rango objetivo): el color indica la POSICIÓN en La Liga, no «mejor/peor» (9/11/2026: todo percentil lleva color)
  out.band = bandFor(out.percentilePerf);
  return out;
}
