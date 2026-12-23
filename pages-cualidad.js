// pages-cualidad.js — «Una cualidad del Composite en todos los jugadores» (30/11/2026, pedido del usuario: «en composite me gustaría en las
// diferentes cualidades poder ir a ver todos los jugadores en esta cualidad para poder hacer comparativas»).
//
// Un jugador por fila con su puntuación en ESA cualidad, el percentil de esa puntuación dentro de la plantilla y su orden. Está hecha a imagen de
// «Ratio knee ÷ ankle · todos los jugadores» y de «DSI y EUR · todos los jugadores», sus hermanas.
//
// Lo importante: la puntuación de cada jugador se calcula con las MISMAS funciones que su ficha (`testsDelComposite` + `medidasNormales` +
// `calcular`), no con una copia simplificada. Por eso un jugador no puede tener aquí un 62 y en su ficha un 58.
//
// Dos cosas que conviene no confundir, y que la pantalla dice:
//  · La PUNTUACIÓN ya es una media ponderada de percentiles de La Liga: es la posición del jugador frente a la base.
//  · El PERCENTIL de esta tabla dice dónde cae esa puntuación entre sus compañeros. Son dos preguntas distintas, y por eso están las dos columnas.
import { html } from './libs.js';
import { useApp } from './context.js';
import { Card, Desplegable, useLoad } from './componentes.js';
import { listCatalog } from './catalogo.js';
import { listPositions, positionOnDate } from './posiciones.js';
import { getSetting } from './db.js';
import { withReferenceWeights, relationsFor, locate } from './relaciones.js';
import { MIN_N_DEFAULT, BANDS, bandFor, evaluate } from './percentiles.js';
import { CUALIDADES, UMBRALES_DEFAULT, T, calcular, alturaDropJump } from './composite.js';
import { testsDelComposite, medidasNormales } from './pages-composite.js';
import { buildHash, replaceQuery } from './rutas.js';
import { playerLabel, temporadaDe } from './jugadores.js';
import { Migas } from './navegacion.js';
import { buildCsv } from './exportar.js';
import { downloadBlob } from './io.js';
import { dn } from './nombres.js';
import { nf as nfBase } from './util.js';

const BASES = [['last', 'Latest'], ['pa', 'Personal Average'], ['pb', 'Personal Best']];
const ORDENES = [['alta', 'Score (highest first)'], ['baja', 'Score (lowest first)'], ['jugador', 'Player (A–Z)']];
const RUTA = 'composite-cualidad';
// 23/12/2026: este archivo tenía su propia copia de `nf`. Había SEIS, con tres decimales por defecto distintos (0, 1 y 2), así que leer
// `nf(x)` no decía cuántos decimales salían. El nombre y los decimales de esta pantalla se conservan; la implementación es la compartida.
const nf = (n, d = 0) => nfBase(n, d);

export const cualidadDe = (id) => CUALIDADES.find((c) => c.id === id) ?? CUALIDADES[0];

// Puntuación de UNA cualidad para cada jugador de la plantilla, con la base elegida. El trabajo pesado (las columnas normativas de cada test) se
// hace una vez por jugador, igual que en su ficha.
// La parte CARA y la parte delicada de lo anterior, en un solo sitio (17/12/2026): resolver qué altura de Drop Jump le toca a este jugador y
// construir sus columnas normativas. Lo usan esta pantalla y el «Perfil por posición»; antes de extraerlo, la segunda habría tenido que copiar la
// resolución de la ORZ, que es justo el tipo de detalle que acaba divergiendo.
export function medidaDeJugador({ player, catalog, tests, allSessions, anth, loc, base }) {
  const mias = relationsFor({ loc, sessions: allSessions, anthropometry: anth, playerId: player.id });
  const hayDj = (n) => !!tests[n] && tests[n].refData.sessions.some((s) => s.playerId === player.id);
  const dj = alturaDropJump({ orz: mias.orz, hay30: hayDj(T.dj30), hay45: hayDj(T.dj45) });
  const djTests = dj.alturas.map((h) => (h === 30 ? T.dj30 : T.dj45));
  return { ...medidasNormales({ player, catalog, tests, djTests, base }), dj, djTests };
}

export function puntuacionesPlantilla({ cualidad, catalog, tests, players, allSessions, anth, loc, base, umbrales, pesos }) {
  const out = [];
  for (const player of players) {
    const { medida } = medidaDeJugador({ player, catalog, tests, allSessions, anth, loc, base });
    // Se puntúa SOLO esta cualidad, igual que antes de la extracción: pasarle las seis cambiaría los textos interpretativos que apuntan a otra
    // cualidad («Energy Storage lee Propulsive»), y esta pantalla no los enseña pero sí los lleva en `detalle`.
    const q = calcular({ cualidades: [cualidad], medida, umbrales, pesos })[0];
    out.push({ player, playerId: player.id, score: q && q.estado === 'ok' ? q.score : null, estado: q?.estado ?? 'sin-datos', detalle: q ?? null });
  }
  return out;
}

// Las SEIS cualidades de cada jugador en una sola pasada, con la posición ya resuelta. Es lo que come `perfilPorPosicion`.
// Aquí sí se pasan las seis a `calcular`: es su uso normal, el mismo de la ficha del jugador.
export function cualidadesPlantilla({ catalog, tests, players, allSessions, anth, loc, base, umbrales, pesos, posDe, etq = null }) {
  return players.map((player) => {
    const { medida } = medidaDeJugador({ player, catalog, tests, allSessions, anth, loc, base });
    // `etq` decide con qué nombre sale el jugador (17/12/2026): el alias de siempre, o J1, J2… si se están ocultando. Se sustituyen los DOS
    // campos, alias y nombre, porque el nombre completo viaja en el texto emergente de cada punto y saldría con el gráfico al exportarlo.
    const nombres = etq ? etq(player) : { alias: playerLabel(player), name: playerLabel(player) };
    return {
      playerId: player.id, player,
      alias: nombres.alias,
      name: nombres.name,
      positionId: posDe ? posDe(player.id) : null,
      cualidades: calcular({ cualidades: CUALIDADES, medida, umbrales, pesos }),
    };
  });
}

// Orden de la tabla. Un jugador sin puntuación siempre va al final, ordene como ordene: no tiene sitio en una comparación de puntuaciones.
export function ordenarCualidad(filas, orden, nombreDe) {
  const porNombre = (a, b) => String(nombreDe(a)).localeCompare(String(nombreDe(b)), 'es', { sensitivity: 'base', numeric: true });
  if (orden === 'jugador') return [...filas].sort(porNombre);
  return [...filas].sort((a, b) => {
    if (a.score === null && b.score === null) return porNombre(a, b);
    if (a.score === null) return 1;
    if (b.score === null) return -1;
    return (orden === 'baja' ? a.score - b.score : b.score - a.score) || porNombre(a, b);
  });
}

// Orden de clasificación (1 = la puntuación más alta). Los empates comparten número, como en cualquier clasificación.
export function puestos(filas) {
  const con = filas.filter((f) => f.score !== null).sort((a, b) => b.score - a.score);
  const m = new Map();
  let puesto = 0, previo = null;
  con.forEach((f, i) => { if (f.score !== previo) { puesto = i + 1; previo = f.score; } m.set(f.playerId, puesto); });
  return { puestoDe: (id) => m.get(id) ?? null, total: con.length };
}

export function CualidadTodos({ query = {} }) {
  const { db, version } = useApp();
  const cualidad = cualidadDe(query.c);
  const base = BASES.some(([k]) => k === query.b) ? query.b : 'last';
  const { data, error } = useLoad(async () => {
    const catalog = await listCatalog(db);
    const [allSessions, players, records, positions, mn, anthropometry, cfg] = await Promise.all([
      db.sessions.toArray(), db.players.toArray(), db.playerPositions.toArray(), listPositions(db), getSetting(db, 'percentileMinN'), db.anthropometry.toArray(), getSetting(db, 'compositeConfig'),
    ]);
    const minN = Number.isInteger(mn) && mn >= 1 ? mn : MIN_N_DEFAULT;
    const anth = withReferenceWeights(anthropometry, players);
    const { tests } = testsDelComposite({ catalog, allSessions, players, records, positions, anth, minN });
    const loc = locate(catalog.tests, catalog.variables);
    const conDatos = players.filter((p) => Object.values(tests).some((t) => t.refData.sessions.some((s) => s.playerId === p.id)));
    const filas = puntuacionesPlantilla({ cualidad, catalog, tests, players: conDatos, allSessions, anth, loc, base, umbrales: { ...UMBRALES_DEFAULT, ...((cfg ?? {}).umbrales ?? {}) }, pesos: (cfg ?? {}).pesos ?? {} });
    const porId = Object.fromEntries(players.map((p) => [p.id, p]));
    const posDe = (id) => positionOnDate(records.filter((r) => r.playerId === id)).principal?.positionId ?? null;
    const nombrePos = (id) => positions.find((x) => x.id === id)?.name ?? null;
    return { filas, porId, minN, tests, posDe, nombrePos, nTests: Object.keys(tests).length };
  }, [db, version, cualidad.id, base]);
  if (error) return html`<p class="status fail">${error}</p>`;
  if (!data) return html`<p>Computing the quality across La Liga…</p>`;
  const orden = ORDENES.some(([k]) => k === query.o) ? query.o : 'alta';
  const origen = query.j ? Number(query.j) : null;
  const nombre = (f) => playerLabel(f.player);
  // 15/12/2026, pedido del usuario: el filtro de temporada se aplica aquí, sobre el resultado ya calculado, no en la carga: cambiarlo no
  // rehace la cuenta de toda la plantilla. Y no toca la REFERENCIA: los percentiles de cada jugador se siguen midiendo contra todos.
  const temp = query.temp ?? 'all';
  const visibles = temp === 'all' ? data.filas : data.filas.filter((f) => temporadaDe(f.player) === temp);
  const filas = ordenarCualidad(visibles, orden, nombre);
  const { puestoDe, total } = puestos(data.filas);
  // El percentil de la PUNTUACIÓN dentro de la plantilla, con las reglas de siempre: sin datos sintéticos en la referencia y sin el propio jugador.
  const entradas = data.filas.filter((f) => f.score !== null && !f.player.synthetic).map((f) => ({ playerId: f.playerId, value: f.score }));
  const evDe = (f) => (f.score === null ? null : evaluate(entradas, { playerId: f.playerId, value: f.score, direction: 'higher', minN: data.minN }));
  const crumbs = [{ label: 'Players', href: '#jugadores' },
    ...(origen && data.porId[origen] ? [{ label: playerLabel(data.porId[origen]), href: buildHash(`jugador-${origen}`, { b: 'composite' }) }] : []),
    { label: `${cualidad.nombre} · all players` }];
  const exportCsv = () => {
    const header = ['Player', 'Position', 'Score', 'La Liga percentile', 'Rank', 'Status'];
    const rows = filas.map((f) => [nombre(f), data.nombrePos(data.posDe(f.playerId)) ?? '', f.score ?? '', evDe(f)?.sufficient ? Math.round(evDe(f).percentilePerf) : '', puestoDe(f.playerId) ?? '', f.estado]);
    downloadBlob(new Blob([buildCsv(header, rows)], { type: 'text/csv;charset=utf-8' }), `composite_${cualidad.id}_${base}_${orden}.csv`);
  };
  const celdaScore = (f) => {
    if (f.score === null) return html`<td class="muted" title=${f.estado === 'sin-datos' ? 'Este jugador no tiene datos de las variables que puntúan esta cualidad.' : f.estado}>—</td>`;
    const b = BANDS[bandFor(f.score)];
    return html`<td class=${'band-' + b.key} title=${`${b.name} (P${b.range})`}><strong>${nf(f.score)}</strong></td>`;
  };
  const celdaPct = (f) => {
    const ev = evDe(f);
    if (!ev) return html`<td class="muted">—</td>`;
    if (!ev.sufficient) return html`<td class="muted" title=${ev.reason ?? ''}>insufficient sample</td>`;
    const b = ev.band === null ? null : BANDS[ev.band];
    return html`<td title=${`Percentile ${nf(ev.percentilePerf)} of ${ev.n} players in La Liga`}>${b ? html`<span class=${'band band-' + b.key + ' nu-ref-liga'}>${nf(ev.percentilePerf)}</span>` : html`<span class="muted">—</span>`}</td>`;
  };
  return html`<${Card} titulo=${`${cualidad.nombre} · all players`}>
    <${Migas} items=${crumbs} />
    <p class="muted">Score for <strong>${cualidad.nombre}</strong> across La Liga, computed with the same functions as each player's profile: ${cualidad.scores.map((sc) => `${dn(sc.variable)}${sc.rel ? ' (relative to mass)' : ''} (weight ${nf(sc.peso, 2)})`).join(' · ')}.</p>
    <div class="filters">
      <label>Season <select value=${temp} onChange=${(e) => replaceQuery(RUTA, { ...query, temp: e.target.value })}><option value="all">Todas</option><option value="actual">Actual</option><option value="previous">Previous</option></select></label>
      <label>Quality <select value=${cualidad.id} onChange=${(e) => replaceQuery(RUTA, { ...query, c: e.target.value })}>${CUALIDADES.map((c) => html`<option key=${c.id} value=${c.id}>${c.nombre}</option>`)}</select></label>
      <label>Value <select value=${base} onChange=${(e) => replaceQuery(RUTA, { ...query, b: e.target.value })}>${BASES.map(([k, n]) => html`<option key=${k} value=${k}>${n}</option>`)}</select></label>
      <label>Sort by <select value=${orden} onChange=${(e) => replaceQuery(RUTA, { ...query, o: e.target.value })}>${ORDENES.map(([k, n]) => html`<option key=${k} value=${k}>${n}</option>`)}</select></label>
    </div>
    <p>${total} player(s) with a score, ${filas.length} with data. <button type="button" class="secondary" disabled=${!total} onClick=${exportCsv}>Export CSV</button></p>
    ${!filas.length ? html`<p class="muted">No player has data from the tests that score this quality.</p>` : html`<div class="table-wrap"><table class="dsieur">
      <thead><tr><th scope="col">Player</th><th scope="col">Position</th><th scope="col">Score</th><th scope="col">La Liga percentile</th><th scope="col">Rank</th></tr></thead>
      <tbody>${filas.map((f) => html`<tr key=${f.playerId}>
        <th scope="row"><a href=${buildHash(`jugador-${f.playerId}`, { b: 'composite' })}>${nombre(f)}</a>${f.player.synthetic ? html` <span class="muted">(synthetic)</span>` : null}</th>
        <td class="muted">${data.nombrePos(data.posDe(f.playerId)) ?? '—'}</td>
        ${celdaScore(f)}
        ${celdaPct(f)}
        <td class="num muted">${puestoDe(f.playerId) ? `${puestoDe(f.playerId)} of ${total}` : '—'}</td></tr>`)}</tbody>
    </table></div>`}
    <${Desplegable} titulo="How it is computed and what each column means">
      <p class="muted">La <strong>puntuación</strong> es la media ponderada de los percentiles de La Liga de las variables que puntúan la cualidad, con los pesos del Composite y la base que elijas arriba. Es exactamente el número que enseña el cuadro «COMPOSITE PROFILE SCORE» de ese jugador con esa misma base: sale de las mismas funciones, no de una copia. Si una variable <strong>crítica</strong> no tiene dato, la cualidad no puntúa y la fila sale con una raya.</p>
      <p class="muted">El <strong>percentil en la plantilla</strong> no es lo mismo que la puntuación. La puntuación ya dice dónde cae el jugador frente a la base en cada variable; esta columna dice dónde cae <strong>esa puntuación</strong> entre sus compañeros, con las reglas de siempre: sin datos sintéticos en la referencia, sin el propio jugador y con un mínimo de ${data.minN} jugadores. Por eso un jugador puede tener 55 de puntuación y estar en el percentil 80 de la plantilla: 55 es su posición frente a La Liga, 80 es su posición frente a los suyos.</p>
      <p class="muted">El <strong>puesto</strong> ordena por puntuación de mayor a menor; los empates comparten número. En esta lista <strong>sí aparecen los jugadores sintéticos</strong>, marcados como tales: es la lista de la plantilla, no una referencia estadística (de la referencia sí quedan fuera, como en todo el dashboard).</p>
    <//>
  <//>`;
}
