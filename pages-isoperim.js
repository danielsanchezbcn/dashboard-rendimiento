// pages-isoperim.js — dos cuadros nuevos en las pantallas de Knee Iso-Push y Ankle Iso-Push (29/11/2026, pedido del usuario):
//   1) «Strength vs. Perimeters»: el percentil de cada pierna en la medida relativa del iso-push y, debajo, el de los perímetros del mismo segmento
//      (muslo en el knee, gemelo en el ankle), cada uno con el color de su banda. Va entre «Benchmark-Contextualized Positioning» y «Timeline».
//   2) «Knee : Ankle Iso-Push Ratio»: la medida relativa (BW) del knee dividida entre la del ankle, por pierna. Va justo antes de «Timeline».
// El cuadro 1 se lee como la tabla del Passive Ely's (imagen que dio el usuario): una fila por medida, la izquierda en su columna y la derecha en la
// suya, y el color de la celda es el percentil. Lo que decide qué perímetro va con qué iso-push vive en iso-perimetros.js, no aquí.
import { html } from './libs.js';
import { useApp } from './context.js';
import { Card, Desplegable, useLoad } from './componentes.js';
import { getSetting } from './db.js';
import { listCatalog } from './catalogo.js';
import { fmtDay } from './fechas.js';
import { dn } from './nombres.js';
import { expandRelative } from './relativos.js';
import { pairContext } from './isohold.js';
import { withReferenceWeights } from './relaciones.js';
import { valorBase } from './evolucion.js';
import { referenciaPlantilla, BANDS, MIN_N_DEFAULT } from './percentiles.js';
import { claveIso, variableRelativa, perimetrosDe, testPareja, ratioIso, entradasRatio, evaluaRatio, tramoDeRatio, textoTramosRatio, KNEE_ISO, ANKLE_ISO } from './iso-perimetros.js';

const nf = (n, d = 2) => (n === null || n === undefined || !Number.isFinite(n) ? '—' : Number(n).toLocaleString('es-ES', { maximumFractionDigits: d }));
const LADOS = ['L', 'R'];

// Carga de datos de los dos cuadros: las sesiones del propio test, las del otro iso-push y las de Perímetros, con las variables relativas ya
// calculadas (se calculan al vuelo, no están guardadas). Una sola consulta para los dos cuadros.
function useIso(test) {
  const { db, version } = useApp();
  const { data } = useLoad(async () => {
    const clave = claveIso(test);
    if (!clave) return null;
    const catalog = await listCatalog(db);
    const [players, records, anthropometry, mn] = await Promise.all([db.players.toArray(), db.playerPositions.toArray(), db.anthropometry.toArray(), getSetting(db, 'percentileMinN')]);
    const masas = withReferenceWeights(anthropometry, players);
    const expand = async (t) => {
      if (!t) return [];
      const raw = await db.sessions.where('testId').equals(t.id).toArray();
      return expandRelative(catalog.variables, t.id, raw, masas, await pairContext(db, catalog.tests, t)).sessions;
    };
    const pareja = testPareja(catalog, clave);
    const perim = perimetrosDe(catalog, clave);
    const [propias, delOtro, dePerim] = await Promise.all([
      expand(test), expand(pareja),
      perim.test ? db.sessions.where('testId').equals(perim.test.id).toArray() : Promise.resolve([]),
    ]);
    return { clave, catalog, players, records, pareja, perim, propias, delOtro, dePerim, minN: Number.isInteger(mn) && mn >= 1 ? mn : MIN_N_DEFAULT };
  }, [db, test.id, version]);
  return data;
}

// Una fila del cuadro: valor de cada pierna con la base elegida y su percentil frente a La Liga (la MISMA función que usa Normative Benchmarking,
// `referenciaPlantilla`, para que el mismo valor no pueda dar dos percentiles distintos según la pantalla).
function filaDe({ variable, sessions, playerId, players, base, minN, etiqueta }) {
  const porId = Object.fromEntries(players.map((p) => [p.id, p]));
  const ref = referenciaPlantilla({ sessions, variable, sides: LADOS, players: porId, basis: base, minN });
  const mias = sessions.filter((s) => s.playerId === playerId);
  const celdas = {};
  for (const sd of LADOS) {
    const x = valorBase(mias, variable, sd, base, {});
    celdas[sd] = { x, ev: x ? ref.evalDe(playerId, x.value) : null };
  }
  const fechas = LADOS.map((sd) => celdas[sd].x?.date).filter(Boolean).sort();
  return { variable, etiqueta: etiqueta ?? dn(variable.name), unidad: variable.unit ?? '', celdas, fecha: fechas.at(-1) ?? null, desde: celdas.L?.x?.from ?? celdas.R?.x?.from ?? null };
}

const bandaDe = (ev) => (ev && ev.sufficient && ev.band !== null ? BANDS[ev.band] : null);

function Celda({ c, unidad }) {
  if (!c.x) return html`<td class="muted">sin dato</td>`;
  const b = bandaDe(c.ev);
  const tip = b
    ? `Percentil ${nf(c.ev.percentilePerf, 0)} de ${c.ev.n} jugadores de La Liga · ${b.name} (P${b.range})${c.ev.positional ? ' · el color dice la POSICIÓN en La Liga, no «mejor/peor»: esta variable no tiene dirección' : ''}`
    : (c.ev?.reason ?? 'Sin percentil');
  return html`<td class=${b ? `band-${b.key}` : ''} title=${tip}>
    ${b ? html`<strong>P${nf(c.ev.percentilePerf, 0)}</strong>` : html`<span class="muted">sin percentil</span>`}
    <small>${nf(c.x.value)}${unidad ? ` ${unidad}` : ''}</small></td>`;
}

function TablaIso({ filas }) {
  return html`<div class="table-wrap rejilla-cadera iso-perim"><table>
    <thead><tr><th scope="col">Medida</th><th scope="col" class="col-l">Left</th><th scope="col" class="col-r">Right</th></tr></thead>
    <tbody>${filas.map((f) => html`<tr key=${f.variable.id}>
      <th scope="row">${f.etiqueta}${f.unidad ? html` <span class="muted">· ${f.unidad}</span>` : null}${f.fecha ? html` <span class="muted">· ${f.desde && f.desde !== f.fecha ? `${fmtDay(f.desde)} – ${fmtDay(f.fecha)}` : fmtDay(f.fecha)}</span>` : null}</th>
      ${LADOS.map((sd) => html`<${Celda} key=${sd} c=${f.celdas[sd]} unidad=${f.unidad} />`)}
    </tr>`)}</tbody></table></div>`;
}

const ROTULO_BASE = { last: 'última sesión de cada test', pa: 'Personal Average', pb: 'Personal Best' };

// --- Cuadro 1: iso-push frente a los perímetros de su segmento -----------------------------------------------------------------------------------
export function PanelPerimetros({ player, test, q = {} }) {
  const d = useIso(test);
  if (!d) return null;
  const rel = variableRelativa(d.catalog.variables, test.id);
  if (!rel) return null;
  const base = ['last', 'pa', 'pb'].includes(q.pn) ? q.pn : 'last';
  const comun = { playerId: player.id, players: d.players, base, minN: d.minN };
  const filaIso = filaDe({ ...comun, variable: rel, sessions: d.propias });
  const filasPerim = d.perim.variables.map((v) => filaDe({ ...comun, variable: v, sessions: d.dePerim }));
  const filas = [filaIso, ...filasPerim];
  const hayPerim = filasPerim.some((f) => LADOS.some((sd) => f.celdas[sd].x));
  const segmento = d.clave === 'knee' ? 'del muslo' : 'del gemelo';
  return html`<${Card} titulo="Strength vs. Perimeters">
    <${TablaIso} filas=${filas} />
    ${!hayPerim ? html`<p class="status warn" role="status">Este jugador todavía no tiene mediciones de los perímetros ${segmento}: la fila del iso-push sí sale, pero no hay nada con qué compararla. Se importan en «Importar → Antropometrías (Excel)».</p>` : null}
    ${d.perim.faltan.length ? html`<p class="status warn" role="status">No están en el catálogo estos perímetros: ${d.perim.faltan.map((x) => dn(x)).join(', ')}. Abre «Catálogo de tests» una vez para que se creen.</p>` : null}
    <${Desplegable} titulo="Qué se compara aquí y qué significa el color">
      <p class="muted">Arriba, la <strong>medida relativa al peso</strong> del iso-push (${dn(rel.name)}); debajo, los perímetros ${segmento} del mismo jugador. Cada celda enseña el <strong>percentil de esa pierna frente a La Liga</strong> y, en pequeño, el valor con el que se ha calculado. El percentil sale de la misma función que «Normative Benchmarking» (las dos piernas de todos los jugadores en una sola distribución, sin el propio jugador y sin datos sintéticos, mínimo ${d.minN} jugadores), así que no puede salir aquí distinto que allí.</p>
      <p class="muted">Se usa el valor de la base que elijas arriba, en «Normative Benchmarking» (ahora: <strong>${ROTULO_BASE[base]}</strong>), y cada fila lleva su propia fecha: el iso-push y los perímetros casi nunca se miden el mismo día. Los perímetros no tienen Personal Best (no hay un perímetro «mejor»), así que con esa base sus celdas salen vacías.</p>
      <p class="muted"><strong>Cuidado con el color de los perímetros.</strong> En el iso-push el verde es mejor: la variable tiene dirección «más alto es mejor». En un perímetro <strong>no hay mejor ni peor</strong> —un muslo más grueso no es un muslo mejor—, así que su color indica solo <strong>dónde cae en la plantilla</strong>. La lectura útil es la comparación entre filas y entre piernas: un percentil de fuerza bajo con un perímetro alto, o al revés, en una sola pierna, es lo que merece una mirada. Esto es descriptivo; no es una medida de calidad muscular ni sustituye a una ecografía o una DEXA.</p>
    <//>
  <//>`;
}

// --- Cuadro 2: ratio knee ÷ ankle ------------------------------------------------------------------------------------------------------------------
export function PanelRatioIso({ player, test }) {
  const d = useIso(test);
  if (!d || !d.pareja) return null;
  const propia = variableRelativa(d.catalog.variables, test.id);
  const otra = variableRelativa(d.catalog.variables, d.pareja.id);
  if (!propia || !otra) return null;
  const esKnee = d.clave === 'knee';
  const kneeVar = esKnee ? propia : otra, ankleVar = esKnee ? otra : propia;
  const kneeSes = esKnee ? d.propias : d.delOtro, ankleSes = esKnee ? d.delOtro : d.propias;
  const porId = Object.fromEntries(d.players.map((p) => [p.id, p]));
  // Personal Average de cada término, como en el DSI: el ratio cruza dos tests que casi nunca se miden el mismo día, y una media por test es más
  // estable que emparejar dos «últimas sesiones» que pueden estar a meses de distancia.
  const paDe = (sessions, variable) => Object.fromEntries(LADOS.map((sd) => [sd, valorBase(sessions.filter((s) => s.playerId === player.id), variable, sd, 'pa', {})?.value ?? null]));
  const knee = paDe(kneeSes, kneeVar), ankle = paDe(ankleSes, ankleVar);
  const r = ratioIso(knee, ankle);
  if (!LADOS.some((sd) => r[sd].defined)) return null;
  const entries = entradasRatio({ kneeSessions: kneeSes, kneeVar, ankleSessions: ankleSes, ankleVar, players: porId, basis: 'pa' });
  const ev = (sd) => (r[sd].defined ? evaluaRatio(entries, { playerId: player.id, value: r[sd].value, minN: d.minN }) : null);
  // 29/11/2026, pedido del usuario: el color sale de SUS cortes, no del percentil. El percentil de la plantilla se conserva en el título emergente,
  // porque sigue siendo información, pero no manda: el criterio es lo que él quiere leer.
  const celda = (sd) => {
    const x = r[sd];
    if (!x.defined) return html`<td key=${sd} class="muted" title=${x.reason}>—</td>`;
    const t = tramoDeRatio(x.value), e = ev(sd), b = bandaDe(e);
    const tip = `Criterio: ${t ? t.texto : '—'}.${b ? ` Percentil ${nf(e.percentilePerf, 0)} de ${e.n} jugadores de la plantilla (posición, no «mejor/peor»).` : ''}`;
    return html`<td key=${sd} class=${t ? `band-${t.banda}` : ''} title=${tip}>
      <strong>${nf(x.value)}</strong><small>knee ${nf(x.knee)} BW ÷ ankle ${nf(x.ankle)} BW</small></td>`;
  };
  return html`<${Card} titulo="Knee : Ankle Iso-Push Ratio">
    <div class="table-wrap rejilla-cadera iso-perim"><table>
      <thead><tr><th scope="col">Ratio</th><th scope="col" class="col-l">Left</th><th scope="col" class="col-r">Right</th></tr></thead>
      <tbody><tr><th scope="row">knee ÷ ankle <span class="muted">· medida relativa (BW)</span></th>${LADOS.map(celda)}</tr></tbody></table></div>
    <p><a class="button" href=${`#ratio-knee-ankle?j=${player.id}`}>Ver todos los jugadores</a></p>
    <${Desplegable} titulo="Cómo se calcula y cómo se lee">
      <p class="muted">Medida relativa al peso del <strong>${dn(KNEE_ISO)}</strong> dividida entre la del <strong>${dn(ANKLE_ISO)}</strong>, pierna por pierna. Las dos están en múltiplos del peso corporal (BW), así que el cociente <strong>no tiene unidad</strong>: por encima de 1 el knee da más fuerza relativa que el ankle, por debajo de 1 al revés.</p>
      <p class="muted">De cada test se usa el <strong>Personal Average</strong> de esa pierna, con toda la historia del jugador, igual que en el DSI: los dos iso-push casi nunca se miden el mismo día y emparejar dos «últimas sesiones» separadas por meses daría un cociente que no describe a nadie. Si falta una de las dos medidas, la celda se queda vacía y dice cuál falta.</p>
      <p class="muted">El <strong>color sale del criterio del usuario</strong>: ${textoTramosRatio()}. No es un estándar publicado ni una referencia de La Liga: son <strong>cortes de trabajo</strong> fijados por él, iguales para todos los jugadores y para las dos piernas, y se pueden cambiar. El percentil del ratio dentro de la plantilla sigue calculándose y aparece al pasar el ratón por la celda, pero ya no decide el color.</p>
    <//>
  <//>`;
}
