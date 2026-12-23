// asociaciones.js — fase 6c: observaciones para la vista de relaciones entre variables (lógica pura, sin IndexedDB).
// Selección explícita de dos variables (test + variable + lado), periodo y población. Transversal: UNA observación por jugador
// (su Personal Average en el periodo; las medidas repetidas no se tratan como independientes). Intra-jugador: pares del mismo jugador
// y el mismo día, con correlación de medidas repetidas. Solo sesiones válidas; las excluidas no cuentan. Nada se rellena ni se estima.
import { buildSeries, personalAverage, personalBest, personalBestFor, currentResult } from './evolucion.js';
import { isViewable, hasData } from './relativos.js';
import { positionOnDate } from './posiciones.js';
import { pearsonResult, spearmanResult, rmcorr } from './estadistica.js';
import { poblacion, etiquetador } from './poblacion.js';
import { dn } from './nombres.js';

export const SIDE_LABEL = { L: 'Izquierda', R: 'Derecha', M: 'Media de las dos piernas', S: '' };
// 5/12/2026 — UNA sola escritura de la etiqueta de los desplegables de variable. Había dos y no coincidían: la de la dispersión salía
// «CMJ · ECC DECEL RFD (N/s/kg) · Izquierda» y la del ranking «cmj · ecc decel rfd (N/s/kg) · L». Misma variable, dos nombres en la misma
// pantalla; lo vio el usuario. Se queda la forma en minúsculas (como el resto del dashboard) y el lado abreviado: «Izq.» se entiende sin
// color al lado, cosa que una «L» suelta en una lista de texto no.
export const SIDE_CORTO = { L: 'Izq.', R: 'Der.', M: 'Media', S: '' };
export const etiquetaVariable = ({ test = null, variable, side = 'S', unit = null }) => {
  const u = unit ?? variable?.unit ?? '';
  return `${test ? `${dn(test.name)} · ` : ''}${dn(variable?.name)}${u ? ` (${u})` : ''}${SIDE_CORTO[side] ? ` · ${SIDE_CORTO[side]}` : ''}`;
};
export const keyOf = (v, side) => `${v.testId}.${v.id}.${side}`;
export function parseKey(key) {
  const m = /^(\d+)\.(\d+)\.([LRMS])$/.exec(String(key ?? ''));
  return m ? { testId: Number(m[1]), variableId: Number(m[2]), side: m[3] } : null;
}

// Variables seleccionables: las que se pueden ver (origen o relativas) y tienen datos; una opción por lado en las variables por lado.
export function variableOptions(catalog, sessions) {
  const out = [];
  for (const t of catalog.tests.filter((x) => !x.archived)) {
    const ss = sessions.filter((s) => s.testId === t.id);
    for (const v of catalog.variables.filter((x) => x.testId === t.id && isViewable(x) && hasData(x, ss))) {
      const sides = v.sides === 'LR' ? ['L', 'R', 'M'] : ['S'];
      for (const side of sides) out.push({ key: keyOf(v, side), test: t, variable: v, side, unit: v.unit ?? '', label: etiquetaVariable({ test: t, variable: v, side }) });
    }
  }
  return out;
}

// 17/12/2026: era una copia literal de la de teamwide.js. Las dos viven ahora en poblacion.js.

// Lado «M» (media de las dos piernas, 12/11/2026): media de izquierda y derecha DE LA MISMA SESIÓN. Si una sesión solo tiene un lado, no se usa:
// la media de una sola pierna no es la media de las dos.
// 4/12/2026: se EXPORTA para que teamwide.js use esta misma función y no escriba una segunda definición de «media de las dos piernas». Dos
// definiciones del mismo concepto bajo dos nombres es el fallo que ya costó caro en Déficits y en la asimetría.
export const puntosDeJugador = (sessions, playerId, o, from, to) => pointsOf(sessions, playerId, o, from, to);
const pointsOf = (sessions, playerId, o, from, to) => {
  const ss = sessions.filter((s) => s.playerId === playerId && s.testId === o.test.id), f = { from: from || null, to: to || null };
  if (o.side !== 'M') return buildSeries(ss, o.variable.id, o.side, f).valid;
  const izq = buildSeries(ss, o.variable.id, 'L', f).valid, der = new Map(buildSeries(ss, o.variable.id, 'R', f).valid.map((p) => [p.sessionId, p]));
  return izq.map((p) => { const r = der.get(p.sessionId); return r ? { ...p, value: (p.value + r.value) / 2, reps: Math.min(p.reps ?? 1, r.reps ?? 1) } : null; }).filter(Boolean);
};

// Bases de la sección (26/11/2026, pedido del usuario): el valor de cada jugador puede ser su Personal Average, su Personal Best o el último.
export const BASES_TW = [['last', 'Latest'], ['pa', 'Personal Average'], ['pb', 'Personal Best']];
// Un valor por jugador y variable, con la misma definición que usa el resto del dashboard:
//   · Personal Average: media de sus sesiones válidas del periodo, ponderada por repeticiones.
//   · Personal Best: `personalBestFor`, que respeta el criterio «mejor sesión» de los tests que lo tienen (RSI en CMJ, Drop Jump…).
//     En el lado «media de las dos piernas» no existe esa función, así que ahí se usa el mejor valor según la dirección de la variable.
//   · Latest: el valor de su última sesión válida del periodo.
export function valorDeJugador(sessions, playerId, o, from, to, basis) {
  const pts = pointsOf(sessions, playerId, o, from, to);
  if (basis === 'last') { const c = currentResult(pts); return c ? { defined: true, value: c.value, from: c.date, to: c.date, date: c.date } : { defined: false, reason: 'Sin sesiones válidas en el periodo.' }; }
  if (basis === 'pb') {
    const b = o.side === 'M'
      ? personalBest(pts, o.variable.direction)
      : personalBestFor(sessions.filter((s) => s.playerId === playerId && s.testId === o.test.id), o.variable, o.side, { from: from || null, to: to || null });
    return b.defined ? { ...b, from: b.date, to: b.date } : b;
  }
  return personalAverage(pts);
}

// El N mínimo de una CORRELACIÓN, que no es el de un percentil: lo fijó el usuario el 7/11/2026 junto con el criterio estadístico de la vista de
// relaciones («Spearman principal + Pearson, N mínimo 10»). Coincide en número con la muestra mínima de los percentiles y NO es lo mismo: aquella
// se cambia en Ajustes y esta es una regla del método. Estaba escrita como un 10 suelto en dos firmas; ahora se llama por su nombre.
export const MIN_N_CORRELACION = 10;

export function crossSectional({ sessions, players, histories, x, y, from, to, posQ = 'all', season = 'all', ids = null, anonimo = false, includeSynthetic = false, minN = MIN_N_CORRELACION, basis = 'pa' }) {
  const obs = [];
  const etq = etiquetador(players, anonimo);
  for (const p of poblacion({ players, histories, posQ, season, ids, includeSynthetic })) {
    const a = valorDeJugador(sessions, p.id, x, from, to, basis), b = valorDeJugador(sessions, p.id, y, from, to, basis);
    if (a.defined && b.defined) obs.push({ id: p.id, ...etq(p), x: a.value, y: b.value, from: a.from < b.from ? a.from : b.from, to: a.to > b.to ? a.to : b.to, synthetic: !!p.synthetic });
  }
  const xs = obs.map((o) => o.x), ys = obs.map((o) => o.y);
  const sufficient = obs.length >= minN;
  // 21/12/2026, a petición del usuario: el MISMO criterio de dirección que la matriz de correlaciones. El coeficiente se calcula sobre los valores
  // —no sobre percentiles— y después se le aplica el signo del rendimiento: en una variable donde menos es mejor, el valor bruto va al revés que el
  // rendimiento. Para que el número no contradiga a lo que se ve, la pantalla dibuja esos ejes invertidos, así que «mejor» queda siempre arriba y a
  // la derecha. `signo` viaja con el resultado para que el dibujo y el número salgan de la misma decisión y no puedan separarse.
  const sgx = x?.variable?.direction === 'lower' ? -1 : 1, sgy = y?.variable?.direction === 'lower' ? -1 : 1;
  const girar = (r) => (!r || !r.defined || sgx * sgy > 0 ? r : { ...r, r: -r.r, ci: Array.isArray(r.ci) ? [-r.ci[1], -r.ci[0]] : r.ci });
  return { mode: 'cross', basis, obs, n: obs.length, minN, sufficient, spearman: sufficient ? girar(spearmanResult(xs, ys)) : null, pearson: sufficient ? girar(pearsonResult(xs, ys)) : null, invX: sgx < 0, invY: sgy < 0, hasSynthetic: obs.some((o) => o.synthetic) };
}

export function withinPlayer({ sessions, players, histories, x, y, from, to, posQ = 'all', season = 'all', ids = null, anonimo = false, includeSynthetic = false, minN = MIN_N_CORRELACION }) {
  const obs = [];
  const etq = etiquetador(players, anonimo);
  for (const p of poblacion({ players, histories, posQ, season, ids, includeSynthetic })) {
    const byDate = (o) => { const m = new Map(); for (const pt of pointsOf(sessions, p.id, o, from, to)) (m.get(pt.date) ?? m.set(pt.date, []).get(pt.date)).push(pt); return new Map([...m].map(([d, g]) => [d, personalAverage(g).value])); };
    const bx = byDate(x), by = byDate(y);
    const pairs = [...bx.keys()].filter((d) => by.has(d)).sort().map((d) => ({ id: p.id, ...etq(p), date: d, x: bx.get(d), y: by.get(d), synthetic: !!p.synthetic }));
    if (pairs.length >= 2) obs.push(...pairs); // un único par no aporta nada al análisis intra-jugador
  }
  const sufficient = obs.length >= minN;
  // El mismo criterio dentro del jugador: la correlación de medidas repetidas también se lee en términos de rendimiento.
  const sgx2 = x?.variable?.direction === 'lower' ? -1 : 1, sgy2 = y?.variable?.direction === 'lower' ? -1 : 1;
  const girar2 = (r) => (!r || !r.defined || sgx2 * sgy2 > 0 ? r : { ...r, r: -r.r, ci: Array.isArray(r.ci) ? [-r.ci[1], -r.ci[0]] : r.ci });
  return { mode: 'within', obs, n: obs.length, players: new Set(obs.map((o) => o.id)).size, minN, sufficient, rm: sufficient ? girar2(rmcorr(obs)) : null, invX: sgx2 < 0, invY: sgy2 < 0, hasSynthetic: obs.some((o) => o.synthetic) };
}
