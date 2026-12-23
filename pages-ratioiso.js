// pages-ratioiso.js — «Ratio knee ÷ ankle iso-push · todos los jugadores» (29/11/2026, pedido del usuario): un jugador por fila, con el ratio de cada
// pierna y el color de su criterio. Mismos números que en la ficha de cada jugador —Personal Average de cada término, pierna contra la misma pierna—,
// porque salen de las mismas funciones de `iso-perimetros.js`. Está hecha a imagen de «DSI y EUR · todos los jugadores», que es su hermana.
import { html } from './libs.js';
import { useApp } from './context.js';
import { Card, Desplegable, useLoad } from './componentes.js';
import { listCatalog } from './catalogo.js';
import { getSetting } from './db.js';
import { MIN_N_DEFAULT } from './percentiles.js';
import { withReferenceWeights } from './relaciones.js';
import { expandRelative } from './relativos.js';
import { pairContext } from './isohold.js';
import { buildHash, replaceQuery } from './rutas.js';
import { playerLabel } from './jugadores.js';
import { Migas } from './navegacion.js';
import { buildCsv } from './exportar.js';
import { downloadBlob } from './io.js';
import { dn } from './nombres.js';
import { mismoTest } from './nombres.js';
import { KNEE_ISO, ANKLE_ISO, variableRelativa, ratioIsoTodos, tramoDeRatio, textoTramosRatio, TRAMOS_RATIO, ORDENES_RATIO, ordenarRatio } from './iso-perimetros.js';
import { nf as nfBase } from './util.js';

// 23/12/2026: copia local de `nf` sustituida por la compartida de util.js. Había DIECISIETE, con tres decimales por defecto distintos
// (0, 1 y 2) y tres comprobaciones distintas de «esto no es un número»: unas escribían «NaN» en pantalla y otras «—». El nombre y los
// decimales de esta pantalla se conservan; la implementación es una sola.
const nf = (n, d = 2) => nfBase(n, d);

const Celda = ({ d }) => {
  if (!d.defined) return html`<td class="muted" title=${d.reason ?? ''}>—</td>`;
  const t = tramoDeRatio(d.value);
  return html`<td class=${t ? `band-${t.banda}` : ''} title=${`Criterio: ${t ? t.texto : '—'} · knee ${nf(d.knee)} BW ÷ ankle ${nf(d.ankle)} BW`}>
    <strong>${nf(d.value)}</strong><small>knee ${nf(d.knee)} ÷ ankle ${nf(d.ankle)}</small></td>`;
};

export function RatioIsoTodos({ query = {} }) {
  const { db, version } = useApp();
  const { data, error } = useLoad(async () => {
    const catalog = await listCatalog(db);
    const [players, anthropometry, mn] = await Promise.all([db.players.toArray(), db.anthropometry.toArray(), getSetting(db, 'percentileMinN')]);
    const knee = catalog.tests.find((t) => !t.archived && mismoTest(t.name, KNEE_ISO)) ?? null;
    const ankle = catalog.tests.find((t) => !t.archived && mismoTest(t.name, ANKLE_ISO)) ?? null;
    const masas = withReferenceWeights(anthropometry, players);
    const expand = async (t) => {
      if (!t) return [];
      const raw = await db.sessions.where('testId').equals(t.id).toArray();
      return expandRelative(catalog.variables, t.id, raw.filter((s) => s.status !== 'excluded'), masas, await pairContext(db, catalog.tests, t)).sessions;
    };
    const [kneeSessions, ankleSessions] = await Promise.all([expand(knee), expand(ankle)]);
    const porId = Object.fromEntries(players.map((p) => [p.id, p]));
    const kneeVar = knee ? variableRelativa(catalog.variables, knee.id) : null;
    const ankleVar = ankle ? variableRelativa(catalog.variables, ankle.id) : null;
    const filas = ratioIsoTodos({ kneeSessions, kneeVar, ankleSessions, ankleVar, players: porId });
    return { filas, porId, knee, ankle, kneeVar, ankleVar, minN: Number.isInteger(mn) && mn >= 1 ? mn : MIN_N_DEFAULT };
  }, [db, version]);
  if (error) return html`<p class="status fail">${error}</p>`;
  if (!data) return html`<p>Calculando el ratio de todos los jugadores…</p>`;
  const orden = ORDENES_RATIO.some(([k]) => k === query.o) ? query.o : 'jugador';
  const origen = query.j ? Number(query.j) : null;
  const nombre = (f) => playerLabel(f.player);
  const filas = ordenarRatio(data.filas, orden, nombre);
  const crumbs = [{ label: 'Players', href: '#jugadores' },
    ...(origen && data.porId[origen] ? [{ label: playerLabel(data.porId[origen]), href: buildHash(`jugador-${origen}`, { b: 'fuerza' }) }] : []),
    { label: 'Ratio knee ÷ ankle · todos los jugadores' }];
  const exportCsv = () => {
    const header = ['Jugador', 'Ratio izquierda', 'Zona izquierda', 'Knee izquierda (BW)', 'Ankle izquierda (BW)', 'Ratio derecha', 'Zona derecha', 'Knee derecha (BW)', 'Ankle derecha (BW)'];
    const zona = (d) => (d.defined ? tramoDeRatio(d.value)?.banda ?? '' : '');
    const rows = filas.map((f) => [nombre(f),
      f.L.defined ? f.L.value : '', zona(f.L), f.L.knee ?? '', f.L.ankle ?? '',
      f.R.defined ? f.R.value : '', zona(f.R), f.R.knee ?? '', f.R.ankle ?? '']);
    downloadBlob(new Blob([buildCsv(header, rows)], { type: 'text/csv;charset=utf-8' }), `ratio_knee_ankle_${orden}.csv`);
  };
  const falta = !data.knee || !data.ankle || !data.kneeVar || !data.ankleVar;
  const cuenta = (banda) => filas.reduce((n, f) => n + ['L', 'R'].filter((k) => f[k].defined && tramoDeRatio(f[k].value)?.banda === banda).length, 0);
  return html`<${Card} titulo="Ratio knee ÷ ankle iso-push · todos los jugadores">
    <${Migas} items=${crumbs} />
    <p class="muted">La medida relativa al peso del <strong>${dn(KNEE_ISO)}</strong> dividida entre la del <strong>${dn(ANKLE_ISO)}</strong>, pierna contra la misma pierna, en toda la plantilla. Son los mismos números que aparecen en la ficha de cada jugador: usan toda la historia (Personal Average de cada término) y no dependen de ninguna base elegida.</p>
    ${falta ? html`<p class="status warn" role="status">Faltan en el catálogo el ${dn(KNEE_ISO)}, el ${dn(ANKLE_ISO)} o su medida relativa al peso, así que no se puede calcular el ratio.</p>` : null}
    <div class="filters">
      <label>Ordenar por <select value=${orden} onChange=${(e) => replaceQuery('ratio-knee-ankle', { ...query, o: e.target.value })}>${ORDENES_RATIO.map(([k, n]) => html`<option key=${k} value=${k}>${n}</option>`)}</select></label>
    </div>
    <p>${filas.length} jugador(es) con ratio. Piernas por zona: ${TRAMOS_RATIO.map((t) => `${cuenta(t.banda)} en ${t.banda}`).join(' · ')}. <button type="button" class="secondary" disabled=${!filas.length} onClick=${exportCsv}>Exportar CSV</button></p>
    ${!filas.length ? html`<p class="muted">Ningún jugador tiene las dos medidas (knee y ankle iso-push) en la misma pierna.</p>` : html`<div class="table-wrap"><table class="dsieur iso-perim">
      <thead><tr><th scope="col">Jugador</th><th scope="col" class="col-l">Left</th><th scope="col" class="col-r">Right</th></tr></thead>
      <tbody>${filas.map((f) => html`<tr key=${f.playerId}>
        <th scope="row"><a href=${buildHash(`jugador-${f.playerId}`, { b: 'fuerza' })}>${nombre(f)}</a></th>
        <${Celda} d=${f.L} /><${Celda} d=${f.R} /></tr>`)}</tbody>
    </table></div>`}
    <${Desplegable} titulo="Cómo se calcula y qué significa el color">
      <p class="muted">Las dos medidas están en múltiplos del peso corporal (BW), así que el cociente <strong>no tiene unidad</strong>: por encima de 1 el knee da más fuerza relativa que el ankle, por debajo de 1 al revés. De cada test se usa el <strong>Personal Average</strong> de esa pierna, igual que en el DSI: los dos iso-push casi nunca se miden el mismo día y emparejar dos «últimas sesiones» separadas por meses daría un cociente que no describe a nadie. Un jugador al que le falte una de las dos medidas en una pierna sale con esa celda vacía.</p>
      <p class="muted">El color sale del <strong>criterio del usuario</strong>: ${textoTramosRatio()}. No es un estándar publicado ni una referencia de La Liga: son <strong>cortes de trabajo</strong> suyos, iguales para todos los jugadores y para las dos piernas. Por eso esta tabla no lleva percentil: aquí manda el criterio, no la posición en la plantilla.</p>
      <p class="muted">A diferencia de los percentiles del dashboard, en esta lista <strong>sí aparecen los jugadores sintéticos</strong>, si los hay: es la lista de la plantilla, no una referencia estadística.</p>
    <//>
  <//>`;
}
