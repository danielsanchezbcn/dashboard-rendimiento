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
import { poblacion, etiquetador } from './poblacion.js';
import { valorDeJugador, puntosDeJugador, SIDE_LABEL } from './asociaciones.js';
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
  // 4/12/2026 (pedido del usuario): las variables por lados ofrecen también «M», la MEDIA DE LAS DOS PIERNAS, que hasta hoy solo existía en el
  // gráfico de dispersión. Con esto el mapa de calor, el ranking, la matriz y las barras gemelas pueden trabajar con la media, que es lo que él
  // usa «para hacer aproximaciones». La media es la de las dos piernas DE LA MISMA SESIÓN: una sesión con un solo lado no cuenta.
  return vars.flatMap((v) => (v.sides === 'LR' ? ['L', 'R', 'M'] : ['S']).map((side) => ({
    key: colKey(v, side), test, variable: v, side, unit: v.unit ?? '',
    label: `${v.name}${SIDE_LABEL[side] ? ` · ${side}` : ''}`,
  })));
}

// Referencia de plantilla de UNA columna, con el lado que traiga. Para «M» no sirve `referenciaPlantilla`: esa junta los valores de las dos piernas
// de todos los jugadores en un solo saco, y la distribución de MEDIAS es más estrecha que la de piernas sueltas, así que el percentil saldría
// distorsionado. Aquí la referencia son las medias de cada jugador, una por jugador, que es con lo que de verdad se le compara.
export function referenciaColumna({ sessions, players, col, basis = 'pa', histories = {}, from = null, to = null, minN = MIN_N_DEFAULT }) {
  if (col.side !== 'M') {
    return referenciaPlantilla({ sessions, variable: col.variable, sides: col.variable.sides === 'LR' ? ['L', 'R'] : ['S'], players, histories, basis, from, to, minN });
  }
  const ref = [];
  for (const p of Object.values(players)) {
    if (!p || p.synthetic) continue; // mismo criterio que buildReference: los sintéticos no entran en ninguna referencia
    const v = valorDeJugador(sessions, p.id, col, from, to, basis === 'last' ? 'pa' : basis);
    if (v.defined && Number.isFinite(v.value)) ref.push({ playerId: p.id, value: v.value });
  }
  return { ref, evalDe: (playerId, value) => (Number.isFinite(value) ? evaluate(ref, { playerId, value, direction: col.variable.direction, minN }) : null) };
}

// 17/12/2026: el filtro de población y el nombre con el que sale cada jugador viven ahora en poblacion.js, compartidos con asociaciones.js.

// Una fila por jugador y una celda por columna, con el valor y su percentil de La Liga. La referencia se construye UNA vez por columna.
export function tablaPlantilla({ sessions, players, histories, cols, basis = 'pa', posQ = 'all', season = 'all', ids = null, anonimo = false, includeSynthetic = false, minN = MIN_N_DEFAULT, from = null, to = null }) {
  const gente = poblacion({ players, histories, posQ, season, ids, includeSynthetic });
  const etq = etiquetador(players, anonimo);
  const todos = Object.values(players);
  const refs = {};
  const porIdTodos = Object.fromEntries(todos.map((p) => [p.id, p]));
  for (const c of cols) refs[c.key] = referenciaColumna({ sessions, players: porIdTodos, col: c, basis, histories, from, to, minN });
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
    return { id: p.id, ...etq(p), synthetic: !!p.synthetic, celdas, quintiles, disc: discordanciaQuintiles(quintiles),
      medio: pcts.length ? pcts.reduce((a, b) => a + b, 0) / pcts.length : null, conDato: celdas.filter((x) => x.value !== null).length };
  }).filter((f) => f.conDato > 0);
  // Los peores arriba: es una pantalla de cribado. Los que no tienen ningún percentil calculable van al final.
  filas.sort((a, b) => (a.medio === null) - (b.medio === null) || (a.medio ?? 0) - (b.medio ?? 0) || a.alias.localeCompare(b.alias, 'es'));
  return { cols, filas, n: filas.length, discordantes: filas.filter((f) => f.disc.discordante).length };
}

// Ranking de la plantilla en UNA columna: mejor arriba según la dirección de la variable, con el P50 y el P75 de la referencia.
export function rankingVariable(args) {
  // 21/12/2026, decisión del usuario: en una variable con lado se dibujan SIEMPRE las dos piernas, elijas Left, Right o Media, y el puesto de cada
  // jugador lo decide la MEDIA de las dos. Antes el ranking enseñaba un solo lado, que es el nivel de media plantilla: con las dos y la línea que
  // las une se leen a la vez las dos cosas que importan, quién rinde más y quién está descompensado.
  const v = args.col.variable;
  const dosLados = v.sides === 'LR';
  const hermana = (side) => ({ ...args.col, side, key: colKey(v, side), label: `${v.name} · ${side}` });
  const colsPedidas = dosLados ? [hermana('L'), hermana('R'), hermana('M')] : [args.col];
  const { cols, filas } = tablaPlantilla({ ...args, cols: colsPedidas });
  const dir = v.direction;
  const iOrden = dosLados ? 2 : 0;   // con lados, el puesto sale de la media
  const datos = filas.map((f) => ({ ...f,
    value: f.celdas[iOrden].value, ev: f.celdas[iOrden].ev,
    lados: dosLados ? { L: f.celdas[0], R: f.celdas[1], M: f.celdas[2] } : null,
  })).filter((f) => f.value !== null);
  datos.sort((a, b) => (dir === 'lower' ? a.value - b.value : b.value - a.value));
  // P50 y P75 de la referencia: los mismos valores con los que se calculan los percentiles de la columna.
  const ref = referenciaColumna({
    sessions: args.sessions, players: args.players, col: colsPedidas[iOrden], basis: args.basis ?? 'pa', histories: args.histories ?? {},
    from: args.from ?? null, to: args.to ?? null, minN: args.minN ?? MIN_N_DEFAULT,
  }).ref.map((e) => e.value).sort((a, b) => a - b);
  const cuantil = (q) => (ref.length ? ref[Math.min(ref.length - 1, Math.floor(q * (ref.length - 1)))] : null);
  return { col: cols[iOrden], filas: datos, n: datos.length, nRef: ref.length, p50: cuantil(0.5), p75: cuantil(0.75), direccion: dir ?? null, dosLados };
}

// El signo de una correlación, en términos de rendimiento: en una variable donde «menos es mejor» el valor bruto va al revés que el rendimiento.
export const tieneDireccion = (c) => c?.variable?.direction === 'higher' || c?.variable?.direction === 'lower';
export const signoRendimiento = (c) => (c?.variable?.direction === 'lower' ? -1 : 1);

// Matriz de correlaciones de Spearman entre las columnas de A (filas) y las de B (columnas), con una observación por jugador.
export function matrizCorrelaciones({ sessions, players, histories, filas: colsA, columnas: colsB, basis = 'pa', posQ = 'all', season = 'all', ids = null, anonimo = false, includeSynthetic = false, minN = MIN_N_DEFAULT, from = null, to = null }) {
  const gente = poblacion({ players, histories, posQ, season, ids, includeSynthetic });
  const etq = etiquetador(players, anonimo);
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
    // 21/12/2026, a petición del usuario: el signo va en términos de RENDIMIENTO, no de número bruto. Correlacionando los valores tal cual, el RSI
    // y el tiempo de contracción salían con signo negativo —más tiempo, menos RSI—, y la lectura que hace falta aquí es la contraria: quien es bueno
    // en uno, ¿lo es en el otro? En una variable donde MENOS es mejor se invierte el signo, que es exactamente lo mismo que correlacionar los
    // percentiles de rendimiento: Spearman trabaja con rangos, así que pasar del valor al percentil no cambia la magnitud, solo el signo. Las
    // variables sin dirección definida (ni «más es mejor» ni «menos es mejor») no se pueden girar: se marcan y se leen como valores.
    const sg = signoRendimiento(a) * signoRendimiento(b);
    const sinDir = !tieneDireccion(a) || !tieneDireccion(b);
    return { a: a.key, b: b.key, misma: false, n, r: r.defined ? r.r * sg : null,
      ci: r.defined && Array.isArray(r.ci) ? (sg < 0 ? [-r.ci[1], -r.ci[0]] : r.ci) : null, sinDireccion: sinDir, sufficient: true, razon: r.defined ? null : r.reason };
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

export function asimetriasPlantilla({ sessions, players, histories, col, basis = 'pa', posQ = 'all', season = 'all', ids = null, anonimo = false, includeSynthetic = false, minN = MIN_N_DEFAULT, from = null, to = null }) {
  const gente = poblacion({ players, histories, posQ, season, ids, includeSynthetic });
  const etq = etiquetador(players, anonimo);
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
    filas.push({ id: p.id, ...etq(p), synthetic: !!p.synthetic, pct, magnitud: Math.abs(pct), fecha,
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
export function barrasGemelas({ sessions, players, histories, colA, colB, basis = 'pa', posQ = 'all', season = 'all', ids = null, anonimo = false, includeSynthetic = false, minN = MIN_N_DEFAULT, from = null, to = null }) {
  const gente = poblacion({ players, histories, posQ, season, ids, includeSynthetic });
  const etq = etiquetador(players, anonimo);
  const porId = Object.fromEntries(Object.values(players).map((p) => [p.id, p]));
  const refDe = (c) => referenciaColumna({ sessions, players: porId, col: c, basis, histories, from, to, minN });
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
    filas.push({ id: p.id, ...etq(p), synthetic: !!p.synthetic,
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

// ---------- Matriz de correlaciones: escala de color y orden por similitud (4/12/2026) ----------

// POR QUÉ LA ESCALA VA EN ESCALONES Y NO EN COLOR CONTINUO. La matriz se copia como imagen con `domToBlob`, que redibuja la tabla a mano sobre un
// lienzo leyendo los colores YA CALCULADOS de cada celda; y la política de seguridad del dashboard prohíbe estilos en línea, así que no se puede
// dar a cada celda un color propio calculado en JavaScript. La salida es una escala de CLASES CSS: cada escalón trae su fondo y, con él, el color de
// texto que se lee encima. Con 13 escalones la vista no distingue los saltos y el número sigue siendo legible sobre los dos extremos, en pantalla y
// en la imagen copiada. Es el mismo problema que dejó los alias en negro al copiar los gráficos de dispersión (3/12/2026).
export const ESCALONES_CORR = 6; // a cada lado del cero: 6 + 0 + 6 = 13 escalones
// Devuelve un entero de −6 a +6. El signo manda: rojo para las positivas, azul para las negativas, que es el convenio universal.
export function escalonCorrelacion(r, pasos = ESCALONES_CORR) {
  if (!Number.isFinite(r)) return null;
  const k = Math.min(pasos, Math.round(Math.abs(r) * pasos));
  return r < 0 ? -k : k;
}

// ---- Orden por similitud (lo que hace legible el mapa de calor de la referencia que trajo el usuario).
// Agrupamiento jerárquico con enlace PROMEDIO sobre la distancia euclídea entre perfiles de correlación. Filas y columnas se ordenan por separado,
// así que funciona igual con una matriz rectangular (test A contra test B), que es el caso normal aquí.
// Las celdas sin valor cuentan como 0 —ni a favor ni en contra—: descartar la fila entera por un hueco perdería más información de la que aporta.
export function ordenSimilitud(vectores) {
  const n = (vectores ?? []).length;
  if (n <= 2) return vectores.map((_, i) => i);
  const v = vectores.map((f) => f.map((x) => (Number.isFinite(x) ? x : 0)));
  const dist = (a, b) => Math.sqrt(v[a].reduce((acc, x, k) => acc + (x - v[b][k]) ** 2, 0));
  // Cada grupo arranca con un elemento; se van fundiendo los dos más próximos hasta que queda uno.
  let grupos = v.map((_, i) => [i]);
  const media = (A, B) => { let t = 0; for (const a of A) for (const b of B) t += dist(a, b); return t / (A.length * B.length); };
  while (grupos.length > 1) {
    let mejor = null;
    for (let i = 0; i < grupos.length; i++) {
      for (let j = i + 1; j < grupos.length; j++) {
        const d = media(grupos[i], grupos[j]);
        if (!mejor || d < mejor.d) mejor = { i, j, d };
      }
    }
    // Al fundir, el grupo más pequeño se pega al más grande: evita que un elemento suelto parta un bloque ya formado.
    const [A, B] = [grupos[mejor.i], grupos[mejor.j]];
    const fundido = A.length >= B.length ? [...A, ...B] : [...B, ...A];
    grupos = grupos.filter((_, k) => k !== mejor.i && k !== mejor.j);
    grupos.push(fundido);
  }
  return grupos[0];
}

// El orden de filas y de columnas de una matriz ya calculada. Devuelve índices; quien pinta decide si los usa.
export function ordenarMatriz(res) {
  if (!res?.celdas?.length) return { filas: [], columnas: [] };
  const rs = res.celdas.map((fila) => fila.map((x) => (x.misma ? 1 : x.r)));
  const cols = (res.columnas ?? []).map((_, j) => rs.map((fila) => fila[j]));
  return { filas: ordenSimilitud(rs), columnas: ordenSimilitud(cols) };
}

// ---------- Series completas por jugador, para «Evolución del grupo» (3/12/2026) ----------

// Devuelve, por cada columna del test, la serie temporal de cada jugador de la población. No resume nada: el resumen lo hace grupo.js. La base
// (Latest / Personal Average / Personal Best) NO se aplica aquí a propósito: este cuadro mira cómo cambia un jugador con el tiempo, así que
// necesita todas sus fechas, no un valor por jugador. Es la misma excepción que ya hace «dentro del jugador» en la dispersión.
export function seriesPorColumna({ sessions, players, histories, cols, posQ = 'all', season = 'all', ids = null, anonimo = false, includeSynthetic = false, from = null, to = null }) {
  const gente = poblacion({ players, histories, posQ, season, ids, includeSynthetic });
  const etq = etiquetador(players, anonimo);
  return (cols ?? []).map((c) => ({
    clave: c.key,
    etiqueta: `${dn(c.variable.name)}${c.side !== 'S' ? ` · ${c.side === 'L' ? 'izq.' : c.side === 'R' ? 'der.' : 'media'}` : ''}`,
    unidad: c.unit ?? c.variable.unit ?? '',
    direccion: c.variable.direction ?? null,
    variable: c.variable,
    side: c.side,
    jugadores: gente.map((p) => ({
      playerId: p.id,
      alias: etq(p).alias,
      // Con lado «M» los puntos son la media de las dos piernas de cada sesión, con la MISMA función que usa el resto del dashboard.
      puntos: puntosDeJugador(sessions, p.id, c, from, to).map((x) => ({ fecha: x.date, valor: x.value })),
    })),
  }));
}
