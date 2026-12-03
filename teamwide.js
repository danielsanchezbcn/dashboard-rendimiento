// teamwide.js — cálculos de «Team-Wide Analysis» (26/11/2026, pedido del usuario): mapa de calor de percentiles, ranking de la plantilla en una
// variable y matriz de correlaciones. Lógica pura, sin IndexedDB y sin pintar nada.
//
// Reglas que comparte con el resto del dashboard, para que un mismo valor dé siempre el mismo percentil:
//   · El valor de cada jugador sale de `valorDeJugador` (Latest, Personal Average o Personal Best, con las funciones de evolucion.js).
//   · El percentil sale de `referenciaPlantilla` + `evaluate` (percentiles.js): los dos lados en la misma distribución, el jugador fuera de su
//     propia referencia y los jugadores sintéticos fuera salvo que se pidan.
//   · No se usa el lado «media de las dos piernas»: la referencia junta izquierda y derecha, así que el percentil de una media no sería comparable
//     con el que enseña el resto del dashboard. En las variables por lado hay una columna para cada pierna.
import { referenciaPlantilla, evaluate, MIN_N_DEFAULT } from './percentiles.js';
import { spearmanResult } from './estadistica.js';
import { isViewable, hasData, orderVars } from './relativos.js';
import { isAsymVariable, asymmetryPct, esDiferenciaAbsoluta, esGrados } from './catalogo.js';
import { positionOnDate } from './posiciones.js';
import { playerLabel, aliasOf } from './jugadores.js';
import { valorDeJugador, SIDE_LABEL } from './asociaciones.js';
import { valorBase, buildSeries } from './evolucion.js';
import { dn } from './nombres.js';
import { asimetriaCalculada } from './percentiles.js';
import { signoDominancia } from './dominancia.js';
import { bandasDe, bandaDe, quintilDe, discordanciaQuintiles } from './cohen.js';

export const colKey = (v, side) => `${v.testId}.${v.id}.${side}`;

// Columnas de un test: sus variables visibles y con datos, una por lado (sin «media de las dos piernas»).
export function columnasDeTest(catalog, sessions, testId) {
  const test = catalog.tests.find((t) => t.id === Number(testId));
  if (!test) return [];
  const ss = sessions.filter((s) => s.testId === test.id);
  const vars = orderVars(catalog.variables.filter((v) => v.testId === test.id && isViewable(v) && hasData(v, ss) && !isAsymVariable(v)));
  return vars.flatMap((v) => (v.sides === 'LR' ? ['L', 'R'] : ['S']).map((side) => ({
    key: colKey(v, side), test, variable: v, side, unit: v.unit ?? '',
    label: `${v.name}${SIDE_LABEL[side] ? ` · ${side}` : ''}`,
  })));
}

const poblacion = ({ players, histories, posQ, includeSynthetic }) => {
  const posOf = (id) => positionOnDate(histories[id] ?? []).principal?.positionId ?? null;
  return Object.values(players).filter((p) => (includeSynthetic || !p.synthetic) && (posQ === 'all' || (posQ === 'none' ? posOf(p.id) === null : posOf(p.id) === Number(posQ))));
};

// Una fila por jugador y una celda por columna, con el valor y su percentil de La Liga. La referencia se construye UNA vez por columna.
export function tablaPlantilla({ sessions, players, histories, cols, basis = 'pa', posQ = 'all', includeSynthetic = false, minN = MIN_N_DEFAULT, from = null, to = null }) {
  const gente = poblacion({ players, histories, posQ, includeSynthetic });
  const todos = Object.values(players);
  const refs = {};
  for (const c of cols) {
    refs[c.key] = referenciaPlantilla({
      sessions, variable: c.variable, sides: c.variable.sides === 'LR' ? ['L', 'R'] : ['S'],
      players: Object.fromEntries(todos.map((p) => [p.id, p])), basis, from, to, minN,
    });
  }
  const filas = gente.map((p) => {
    const celdas = cols.map((c) => {
      const v = valorDeJugador(sessions, p.id, c, from, to, basis);
      if (!v.defined) return { key: c.key, value: null, ev: null, razon: v.reason ?? null };
      return { key: c.key, value: v.value, ev: refs[c.key].evalDe(p.id, v.value), razon: null };
    });
    const pcts = celdas.map((x) => x.ev).filter((e) => e && e.sufficient && e.percentilePerf !== null).map((e) => e.percentilePerf);
    // 3/12/2026 (método de Cohen): el quintil de cada celda y si el jugador es DISCORDANTE —en el quinto más bajo de la plantilla en unas variables y
    // en el más alto en otras—. Es lo único del mapa de calor de Cohen que este cuadro no daba ya: su coloreado por quintiles sería repintar con cinco
    // bandas lo que aquí ya está con seis y con el número del percentil escrito. El percentil medio, en cambio, ESCONDE la discordancia: promedia los
    // dos extremos y devuelve una media del montón.
    const quintiles = celdas.map((x) => (x.ev && x.ev.sufficient && !x.ev.positional ? quintilDe(x.ev.percentilePerf) : null));
    return { id: p.id, name: playerLabel(p), alias: aliasOf(p) || playerLabel(p), synthetic: !!p.synthetic, celdas, quintiles, disc: discordanciaQuintiles(quintiles),
      medio: pcts.length ? pcts.reduce((a, b) => a + b, 0) / pcts.length : null, conDato: celdas.filter((x) => x.value !== null).length };
  }).filter((f) => f.conDato > 0);
  // Los peores arriba: es una pantalla de cribado. Los que no tienen ningún percentil calculable van al final.
  filas.sort((a, b) => (a.medio === null) - (b.medio === null) || (a.medio ?? 0) - (b.medio ?? 0) || a.alias.localeCompare(b.alias, 'es'));
  return { cols, filas, n: filas.length, discordantes: filas.filter((f) => f.disc.discordante).length };
}

// Ranking de la plantilla en UNA columna: mejor arriba según la dirección de la variable, con el P50 y el P75 de la referencia.
export function rankingVariable(args) {
  const { cols, filas } = tablaPlantilla({ ...args, cols: [args.col] });
  const dir = args.col.variable.direction;
  const datos = filas.map((f) => ({ ...f, value: f.celdas[0].value, ev: f.celdas[0].ev })).filter((f) => f.value !== null);
  datos.sort((a, b) => (dir === 'lower' ? a.value - b.value : b.value - a.value));
  // P50 y P75 de la referencia: los mismos valores con los que se calculan los percentiles de la columna.
  const ref = referenciaPlantilla({
    sessions: args.sessions, variable: args.col.variable, sides: args.col.variable.sides === 'LR' ? ['L', 'R'] : ['S'],
    players: args.players, basis: args.basis ?? 'pa', from: args.from ?? null, to: args.to ?? null, minN: args.minN ?? MIN_N_DEFAULT,
  }).ref.map((e) => e.value).sort((a, b) => a - b);
  const cuantil = (q) => (ref.length ? ref[Math.min(ref.length - 1, Math.floor(q * (ref.length - 1)))] : null);
  return { col: cols[0], filas: datos, n: datos.length, nRef: ref.length, p50: cuantil(0.5), p75: cuantil(0.75), direccion: dir ?? null };
}

// Matriz de correlaciones de Spearman entre las columnas de A (filas) y las de B (columnas), con una observación por jugador.
export function matrizCorrelaciones({ sessions, players, histories, filas: colsA, columnas: colsB, basis = 'pa', posQ = 'all', includeSynthetic = false, minN = MIN_N_DEFAULT, from = null, to = null }) {
  const gente = poblacion({ players, histories, posQ, includeSynthetic });
  const valor = {};
  for (const c of [...colsA, ...colsB]) {
    if (valor[c.key]) continue;
    valor[c.key] = new Map(gente.map((p) => { const v = valorDeJugador(sessions, p.id, c, from, to, basis); return [p.id, v.defined ? v.value : null]; }));
  }
  const celdas = colsA.map((a) => colsB.map((b) => {
    if (a.key === b.key) return { a: a.key, b: b.key, misma: true, n: 0, r: null, sufficient: false };
    const pares = gente.map((p) => [valor[a.key].get(p.id), valor[b.key].get(p.id)]).filter(([x, y]) => x !== null && y !== null);
    const n = pares.length;
    if (n < minN) return { a: a.key, b: b.key, misma: false, n, r: null, sufficient: false, minN };
    const r = spearmanResult(pares.map((x) => x[0]), pares.map((x) => x[1]));
    return { a: a.key, b: b.key, misma: false, n, r: r.defined ? r.r : null, ci: r.defined ? r.ci : null, sufficient: true, razon: r.defined ? null : r.reason };
  }));
  return { filas: colsA, columnas: colsB, celdas, n: gente.length, minN };
}

// ---- Asimetrías de toda la plantilla (1/12/2026, método de Cohen; lo eligió el usuario como primera vista grupal) ----
// Una fila por jugador en UNA asimetría, con las bandas de Cohen (media + 0,5 SD y media + 1 SD) calculadas sobre la MISMA población que se dibuja.
// Con la plantilla entera y el Personal Average —que es lo que sale por defecto— las bandas coinciden exactamente con las del bloque del CMJ de cada
// jugador. Si se filtra por posición o se cambia la base, las bandas se recalculan sobre eso, y la pantalla lo dice: una línea que significara una
// cosa aquí y otra en la ficha sería peor que no tenerla.

// Columnas de asimetría disponibles: las que VALD ya trae calculadas (un valor con signo) y las variables por lado cuya asimetría calcula el
// dashboard en PORCENTAJE. Quedan fuera las asimetrías en diferencia absoluta (grados del Jurdan, centímetros de Ely's y del tobillo, puntos de la
// escala de cadera): ahí un porcentaje no significa nada —lo dice nme-asimetrias.js— y tienen su propio bloque.
export function columnasAsimetria(catalog, sessions) {
  const out = [];
  for (const t of catalog.tests) {
    if (t.archived) continue;
    const ss = sessions.filter((s) => s.testId === t.id);
    if (!ss.length) continue;
    const vars = orderVars(catalog.variables.filter((v) => v.testId === t.id && isViewable(v) && hasData(v, ss)
      && (isAsymVariable(v) || v.sides === 'LR') && !esDiferenciaAbsoluta(v) && !esGrados(v)));
    for (const v of vars) out.push({ key: `${t.id}.${v.id}.A`, test: t, variable: v, calculada: !isAsymVariable(v), unit: '%' });
  }
  return out;
}

export function asimetriasPlantilla({ sessions, players, histories, col, basis = 'pa', posQ = 'all', includeSynthetic = false, minN = MIN_N_DEFAULT, from = null, to = null }) {
  const gente = poblacion({ players, histories, posQ, includeSynthetic });
  const v = col.variable;
  const f = { from, to };
  // Hacia qué lado se dibuja la barra. En las asimetrías ya calculadas por VALD el signo ES la pierna y no se toca; en las variables por lado manda la
  // dominancia, igual que en el resto del dashboard desde el 30/11/2026 («quiero todos alineados»).
  const sg = isAsymVariable(v) ? 1 : signoDominancia(v);
  const filas = [];
  for (const p of gente) {
    const mias = sessions.filter((s) => s.playerId === p.id && s.testId === col.test.id);
    let pct = null, fecha = null;
    if (isAsymVariable(v)) {
      // Asimetría ya calculada: la magnitud según la base y el lado del último dato. NO se promedia el valor con signo (percentiles.js lo explica).
      const x = asimetriaCalculada(mias, v, basis, f);
      if (x) { pct = x.value; fecha = x.date; }
    } else {
      const l = valorBase(mias, v, 'L', basis, f), r = valorBase(mias, v, 'R', basis, f);
      if (l && r) { pct = asymmetryPct(l.value, r.value); fecha = r.date ?? l.date; }
    }
    if (!Number.isFinite(pct)) continue;
    filas.push({ id: p.id, name: playerLabel(p), alias: aliasOf(p) || playerLabel(p), synthetic: !!p.synthetic, pct, magnitud: Math.abs(pct), fecha,
      pintar: pct * sg, lado: Math.abs(pct) < 0.05 ? '' : pct * sg > 0 ? 'R' : 'L' });
  }
  const bandas = bandasDe({ valores: filas.map((x) => x.magnitud), minN });
  for (const x of filas) x.banda = bandaDe(x.magnitud, bandas);
  // Los más asimétricos arriba: es una pantalla de cribado, como el mapa de calor.
  filas.sort((a, b) => b.magnitud - a.magnitud || a.alias.localeCompare(b.alias, 'es'));
  return { col, filas, bandas, n: filas.length, invertida: sg === -1, calculada: !!col.calculada, basis,
    altas: filas.filter((x) => x.banda === 'alta').length, modAltas: filas.filter((x) => x.banda === 'mod-alta').length };
}

// ---- Barras gemelas: altura frente a eficiencia (3/12/2026, método de Cohen) ----
// Cohen enfrenta la altura de salto con el FT:CT —aquí, por decisión del usuario, el RSI— porque en élite esas dos variables apenas correlacionan
// (r = 0,3): un jugador puede saltar alto y ser lento en hacerlo, o al revés. Lo que busca son los DISCORDANTES: por encima de la mediana de la
// plantilla en una de las dos y por debajo en la otra. Ese cruce es el que no se ve mirando cada ranking por separado.
export function barrasGemelas({ sessions, players, histories, colA, colB, basis = 'pa', posQ = 'all', includeSynthetic = false, minN = MIN_N_DEFAULT, from = null, to = null }) {
  const gente = poblacion({ players, histories, posQ, includeSynthetic });
  const porId = Object.fromEntries(Object.values(players).map((p) => [p.id, p]));
  const refDe = (c) => referenciaPlantilla({ sessions, variable: c.variable, sides: c.variable.sides === 'LR' ? ['L', 'R'] : ['S'], players: porId, histories, basis, from, to, minN });
  const rA = refDe(colA), rB = refDe(colB);
  const filas = [];
  for (const p of gente) {
    const a = valorDeJugador(sessions, p.id, colA, from, to, basis), b = valorDeJugador(sessions, p.id, colB, from, to, basis);
    if (!a.defined || !b.defined) continue;
    const evA = rA.evalDe(p.id, a.value), evB = rB.evalDe(p.id, b.value);
    // Solo cuenta como «por encima de la mediana» el percentil ORIENTADO A RENDIMIENTO. Sin dirección en el catálogo, el percentil dice dónde cae el
    // jugador pero no si eso es bueno, así que ese jugador se dibuja y no se juzga.
    const pA = evA?.sufficient && !evA.positional ? evA.percentilePerf : null;
    const pB = evB?.sufficient && !evB.positional ? evB.percentilePerf : null;
    const altoA = pA === null ? null : pA >= 50, altoB = pB === null ? null : pB >= 50;
    filas.push({ id: p.id, name: playerLabel(p), alias: aliasOf(p) || playerLabel(p), synthetic: !!p.synthetic,
      a: a.value, b: b.value, evA, evB, pA, pB, altoA, altoB,
      discordante: altoA !== null && altoB !== null && altoA !== altoB });
  }
  const mediana = (xs) => { const o = [...xs].sort((x, y) => x - y); return o.length ? (o.length % 2 ? o[(o.length - 1) / 2] : (o[o.length / 2 - 1] + o[o.length / 2]) / 2) : null; };
  // Orden: el mejor en la SEGUNDA métrica arriba, que es la que Cohen usa para ordenar (su FT:CT). Con dirección «más bajo es mejor» se invierte.
  const mejorArriba = (x, y) => (colB.variable.direction === 'lower' ? x.b - y.b : y.b - x.b) || x.alias.localeCompare(y.alias, 'es');
  filas.sort(mejorArriba);
  const sinDireccion = [colA, colB].filter((c) => c.variable.direction !== 'higher' && c.variable.direction !== 'lower').map((c) => c.variable);
  return { colA, colB, filas, n: filas.length, medianaA: mediana(filas.map((f) => f.a)), medianaB: mediana(filas.map((f) => f.b)),
    discordantes: filas.filter((f) => f.discordante).length, sinDireccion };
}

// ---------- Series completas por jugador, para «Evolución del grupo» (3/12/2026) ----------

// Devuelve, por cada columna del test, la serie temporal de cada jugador de la población. No resume nada: el resumen lo hace grupo.js. La base
// (Latest / Personal Average / Personal Best) NO se aplica aquí a propósito: este cuadro mira cómo cambia un jugador con el tiempo, así que
// necesita todas sus fechas, no un valor por jugador. Es la misma excepción que ya hace «dentro del jugador» en la dispersión.
export function seriesPorColumna({ sessions, players, histories, cols, posQ = 'all', includeSynthetic = false, from = null, to = null }) {
  const gente = poblacion({ players, histories, posQ, includeSynthetic });
  return (cols ?? []).map((c) => ({
    clave: c.key,
    etiqueta: `${dn(c.variable.name)}${c.side !== 'S' ? ` · ${c.side === 'L' ? 'izq.' : 'der.'}` : ''}`,
    unidad: c.unit ?? c.variable.unit ?? '',
    direccion: c.variable.direction ?? null,
    variable: c.variable,
    side: c.side,
    jugadores: gente.map((p) => ({
      playerId: p.id,
      alias: p.jerseyName ?? p.fullName ?? String(p.id),
      puntos: buildSeries(sessions.filter((s) => s.playerId === p.id), c.variable.id, c.side, { from, to }).valid.map((x) => ({ fecha: x.date, valor: x.value })),
    })),
  }));
}
