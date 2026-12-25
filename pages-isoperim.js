// pages-isoperim.js — dos cuadros nuevos en las pantallas de Knee Iso-Push y Ankle Iso-Push (29/11/2026, pedido del usuario):
//   1) «Strength vs. Perimeters»: el percentil de cada pierna en la medida relativa del iso-push y, debajo, el de los perímetros del mismo segmento
//      (muslo en el knee, gemelo en el ankle), cada uno con el color de su banda. Va entre «Benchmark-Contextualized Positioning» y «Timeline».
//   2) «Knee : Ankle Iso-Push Ratio»: la medida relativa (BW) del knee dividida entre la del ankle, por pierna. Va justo antes de «Timeline».
// El cuadro 1 se lee como la tabla del Passive Ely's (imagen que dio el usuario): una fila por medida, la izquierda en su columna y la derecha en la
// suya, y el color de la celda es el percentil. Lo que decide qué perímetro va con qué iso-push vive en iso-perimetros.js, no aquí.
import { html } from './libs.js';
import { rotuloBase } from './convenio.js';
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
import { referenciaPlantilla, asimetriaCohen, BANDS, MIN_N_DEFAULT } from './percentiles.js';
import { defBanda } from './cohen.js';
import { asymmetryPct } from './catalogo.js';
import { claveIso, variableRelativa, perimetrosDe, testPareja, ratioIso, entradasRatio, evaluaRatio, tramoDeRatio, textoTramosRatio, orientacionRatio, conclusionPerimetro, PCT_NIVEL_MIN, PCT_NIVEL_ALTO, RATIO_OBJETIVO, KNEE_ISO, ANKLE_ISO } from './iso-perimetros.js';

// 23/12/2026: copia local de `nf` sustituida por la compartida de util.js. Había DIECISIETE, con tres decimales por defecto distintos
// (0, 1 y 2) y tres comprobaciones distintas de «esto no es un número»: unas escribían «NaN» en pantalla y otras «—». El nombre y los
// decimales de esta pantalla se conservan; la implementación es una sola.
import { nf2 as nf } from './util.js';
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
  // 30/11/2026, pedido del usuario: saber si un 2 % de asimetría es mucho o poco en esta plantilla. 3/12/2026: eso lo dice ahora el GRADO DE COHEN
  // (NORMAL / MOD HIGH / HIGH) en lugar del percentil de asimetría, que desaparece de todas las pantallas. La cuenta vive en percentiles.js
  // (`asimetriaCohen`), no es una copia: el mismo jugador no puede recibir dos grados distintos según la pantalla.
  const asim = celdas.L.x && celdas.R.x ? asymmetryPct(celdas.L.x.value, celdas.R.x.value) : null;
  const evAsim = Number.isFinite(asim) ? asimetriaCohen({ sessions, variable, players: porId, basis: base, minN, magnitud: asim }) : null;
  return { variable, etiqueta: etiqueta ?? dn(variable.name), unidad: variable.unit ?? '', celdas, asim, evAsim, fecha: fechas.at(-1) ?? null, desde: celdas.L?.x?.from ?? celdas.R?.x?.from ?? null };
}

const bandaDe = (ev) => (ev && ev.sufficient && ev.band !== null ? BANDS[ev.band] : null);

function Celda({ c, unidad, lado }) {
  if (!c.x) return html`<td class="muted">no data</td>`;
  const b = bandaDe(c.ev);
  const tip = b
    ? `Percentile ${nf(c.ev.percentilePerf, 0)} of ${c.ev.n} La Liga players · ${b.name} (P${b.range})${c.ev.positional ? ' · the colour shows the POSITION in La Liga, not better/worse: this variable has no direction' : ''}`
    : (c.ev?.reason ?? 'No percentile');
  return html`<td class=${b ? `band-${b.key}` : ''} title=${tip}>
    ${b ? html`<strong>P${nf(c.ev.percentilePerf, 0)}</strong>` : html`<span class="muted">no percentile</span>`}
    <small class=${'lado-' + (lado ?? '').toLowerCase()}>${nf(c.x.value)}${unidad ? ` ${unidad}` : ''}</small></td>`;
}

// Celda de la asimetría: el grado de Cohen manda el color y el nombre, y debajo va el % con su pierna. La distancia en SD a la media de la plantilla
// va en el título emergente: la columna es estrecha y tres líneas no caben.
function CeldaAsim({ f }) {
  if (!Number.isFinite(f.asim)) return html`<td class="muted">—</td>`;
  const d = defBanda(f.evAsim?.banda);
  const tip = d
    ? `${d.titulo}: ${d.rango}. In La Liga (N = ${f.evAsim.n}) the mean of this asymmetry is ${nf(f.evAsim.bandas.media, 1)} % and the thresholds are ${nf(f.evAsim.bandas.limite05, 1)} % and ${nf(f.evAsim.bandas.limite1, 1)} %. This asymmetry is ${nf(f.evAsim.sd, 1)} SD from the mean.`
    : (f.evAsim?.razon ?? 'No asymmetry grade');
  return html`<td class=${d ? `band-${d.banda}` : ''} title=${tip}>
    ${d ? html`<strong>${d.titulo}</strong>` : html`<span class="muted">no grade</span>`}
    <small class=${'lado-' + (f.asim > 0 ? 'r' : f.asim < 0 ? 'l' : '')}>${nf(Math.abs(f.asim), 1)} % ${f.asim > 0 ? 'R' : f.asim < 0 ? 'L' : ''}</small></td>`;
}

// Celda de conclusión: una línea de un vistazo y, debajo, el aviso de nivel si lo hay. Todo el detalle queda en el título emergente (30/11/2026,
// pedido del usuario: «la conclusión corta en una columna» y el resto del texto minimizado).
function CeldaConclusion({ c }) {
  if (!c) return html`<td class="muted conclusion-celda">—</td>`;
  return html`<td class="conclusion-celda" title=${c.detalle}>
    <span class=${'conclusion-txt conclusion-' + c.clave}>${c.resumen}</span>
    ${c.avisos.map((a, i) => html`<small key=${i} class=${'conclusion-aviso ' + (a.lado === 'L' ? 'asim-l' : 'asim-r')}>${a.texto}</small>`)}</td>`;
}

function TablaIso({ filas, conclusiones = {} }) {
  return html`<div class="table-wrap rejilla-cadera iso-perim"><table>
    <thead><tr><th scope="col">Measure</th><th scope="col" class="col-l">Left</th><th scope="col" class="col-r">Right</th><th scope="col">Asymmetry</th><th scope="col">Conclusion</th></tr></thead>
    <tbody>${filas.map((f) => html`<tr key=${f.variable.id}>
      <th scope="row">${f.etiqueta}${f.unidad ? html` <span class="muted">· ${f.unidad}</span>` : null}${f.fecha ? html` <span class="muted">· ${f.desde && f.desde !== f.fecha ? `${fmtDay(f.desde)} – ${fmtDay(f.fecha)}` : fmtDay(f.fecha)}</span>` : null}</th>
      ${LADOS.map((sd) => html`<${Celda} key=${sd} c=${f.celdas[sd]} unidad=${f.unidad} lado=${sd} />`)}
      <${CeldaAsim} f=${f} />
      <${CeldaConclusion} c=${conclusiones[f.variable.id] ?? null} />
    </tr>`)}</tbody></table></div>`;
}

// 24/12/2026: la palabra base la pone el convenio; aquí solo el matiz, porque este cuadro mezcla varios tests y «Latest» a secas no diría
// de cuál habla.
const ROTULO_BASE = { last: rotuloBase('last', 'each test'), pa: rotuloBase('pa'), pb: rotuloBase('pb') };

// --- Cuadro 1: iso-push frente a los perímetros de su segmento -----------------------------------------------------------------------------------
// 10/12/2026 (pedido del usuario): este cuadro sale también en «Asimetrías», debajo del Knee Iso-Push y del Ankle Iso-Push, dentro de su propio
// grupo. Allí va como SECCIÓN con un h4 y no como tarjeta con h2 (`comoSeccion`): en «Asimetrías» está dentro de un árbol de apartados plegables y
// una tarjeta con su propio h2 rompería el orden de los encabezados y cantaría como un injerto. El contenido y las cuentas son los MISMOS: el
// componente se reutiliza entero, no se copia.
export function PanelPerimetros({ player, test, q = {}, comoSeccion = false }) {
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
  const segmento = d.clave === 'knee' ? 'thigh' : 'calf';
  // 30/11/2026, pedido del usuario: la conclusión va CORTA y dentro de la tabla, en su propia columna; el detalle, en el título emergente.
  const datos = (f) => ({ L: { valor: f.celdas.L.x?.value ?? null, pct: f.celdas.L.ev?.sufficient ? f.celdas.L.ev.percentilePerf : null }, R: { valor: f.celdas.R.x?.value ?? null, pct: f.celdas.R.ev?.sufficient ? f.celdas.R.ev.percentilePerf : null }, asim: f.asim, asimBanda: f.evAsim?.banda ?? null });
  const conclusiones = Object.fromEntries(filasPerim.map((fp) => [fp.variable.id, conclusionPerimetro({ fuerza: datos(filaIso), perimetro: datos(fp) })]));
  const cuerpo = html`
    <${TablaIso} filas=${filas} conclusiones=${conclusiones} />
    ${!hayPerim ? html`<p class="status warn" role="status">This player has no ${segmento} perimeter measurements yet: the iso-push row is shown, but there is nothing to compare it with. They are imported from “Import → Anthropometrics (Excel)”.</p>` : null}
    ${d.perim.faltan.length ? html`<p class="status warn" role="status">These perimeters are not in the catalogue: ${d.perim.faltan.map((x) => dn(x)).join(', ')}. Open “Test catalogue” once so they are created.</p>` : null}
    <${Desplegable} titulo="What is compared here and what the colour means">
      <p class="muted">At the top, the iso-push <strong>measure relative to body weight</strong> (${dn(rel.name)}); below it, the same player’s ${segmento} girths. Each cell shows <strong>that leg’s percentile against La Liga</strong> and, in small print, the value it was computed from. The percentile comes out of the same function as «Normative Benchmarking» (both legs of every player in a single distribution, without the player themselves and without synthetic data, minimum ${d.minN} players), so it cannot come out different here than there.</p>
      <p class="muted">The value of the basis you choose above, in «Normative Benchmarking» (currently: <strong>${ROTULO_BASE[base]}</strong>), is used, and each row carries its own date: the iso-push and the girths are almost never measured on the same day. Girths have no Personal Best (there is no «better» girth), so on that basis their cells come out empty.</p>
      <p class="muted"><strong>The conclusion is not a correlation</strong>, and the difference matters: a correlation needs a sample, and here there are two numbers per leg. What is said is checkable: whether the leg with less force is also the one with the smaller girth (<strong>side agreement</strong>), how big each asymmetry is <strong>compared with the team</strong> (its Cohen grade: 2 % of force and 2 % of girth can come out NORMAL for one and HIGH for the other, the same figure and a very different importance) and whether, on one and the same leg, <strong>a low force percentile and a low girth percentile coincide</strong> (or low force with a high girth). ${PCT_NIVEL_MIN} and ${PCT_NIVEL_ALTO} are used as the «low» and «high» cut-offs, the same as everywhere else in the dashboard.</p>
      <p class="muted"><strong>Careful with the colour of the girths.</strong> In the iso-push green is better: the variable has the direction «higher is better». In a girth <strong>there is no better or worse</strong> —a thicker thigh is not a better thigh—, so its colour only shows <strong>where it falls within the team</strong>. The useful reading is the comparison between rows and between legs: a low force percentile with a high girth, or the other way round, on a single leg, is what deserves a look. This is descriptive; it is not a measure of muscle quality and it does not replace an ultrasound or a DEXA.</p>
    <//>`;
  return comoSeccion
    ? html`<section class="asim-perim"><h4 class="sec-titulo">Strength vs. Perimeters</h4>${cuerpo}</section>`
    : html`<${Card} titulo="Strength vs. Perimeters">${cuerpo}<//>`;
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
  // 30/11/2026, pedido del usuario: orientación automática del entrenamiento según el ratio Y el percentil de los dos iso-push. Los percentiles se
  // calculan con la MISMA base que el ratio (Personal Average) y con `referenciaPlantilla`, la función de siempre: así el número que manda en el
  // texto es exactamente el que se ve en «Normative Benchmarking» con esa base, no una variante calculada aquí.
  const refPct = (sessions, variable) => referenciaPlantilla({ sessions, variable, sides: LADOS, players: porId, basis: 'pa', minN: d.minN });
  const refKnee = refPct(kneeSes, kneeVar), refAnkle = refPct(ankleSes, ankleVar);
  const pctDe = (ref, valor) => { const e = Number.isFinite(valor) ? ref.evalDe(player.id, valor) : null; return e && e.sufficient && e.percentilePerf !== null ? e.percentilePerf : null; };
  const orientacion = Object.fromEntries(LADOS.map((sd) => [sd, orientacionRatio({ ratio: r[sd].defined ? r[sd].value : null, pctKnee: pctDe(refKnee, knee[sd]), pctAnkle: pctDe(refAnkle, ankle[sd]) })]));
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
    ${/* 30/11/2026, pedido del usuario: la orientación va en una SEGUNDA FILA, justo debajo del resultado de su propia pierna, en vez de en bloques
         sueltos debajo de la tabla. Así se lee el ratio y lo que hay que hacer con él en la misma columna. */ ''}
    <div class="table-wrap rejilla-cadera iso-perim iso-ratio"><table>
      <thead><tr><th scope="col">Ratio</th><th scope="col" class="col-l">Left</th><th scope="col" class="col-r">Right</th></tr></thead>
      <tbody>
        <tr><th scope="row">knee ÷ ankle <span class="muted">· relative measure (BW)</span></th>${LADOS.map(celda)}</tr>
        <tr class="fila-orientacion"><th scope="row">Orientation</th>${LADOS.map((sd) => { const o = orientacion[sd]; return html`<td key=${sd} class=${'conclusion-celda' + (o.titulo ? '' : ' sin-orientacion')} title=${o.texto}>
          <span class=${'conclusion-txt ' + (sd === 'L' ? 'asim-l' : 'asim-r')}>${o.titulo ?? 'No orientation'}</span>
          <small class="conclusion-aviso">${o.resumen ?? o.texto}</small></td>`; })}</tr>
      </tbody></table></div>
    <p><a class="button" href=${`#ratio-knee-ankle?j=${player.id}`}>View all players</a></p>
    <${Desplegable} titulo="How it is computed and how to read it">
      <p class="muted">The <strong>${dn(KNEE_ISO)}</strong> measure relative to body weight divided by that of the <strong>${dn(ANKLE_ISO)}</strong>, leg by leg. Both are in multiples of body weight (BW), so the ratio <strong>has no unit</strong>: above 1 the knee gives more relative force than the ankle, below 1 the other way round.</p>
      <p class="muted">That leg’s <strong>Personal Average</strong> is used from each test, over the player’s whole history, as in the DSI: the two iso-push tests are almost never measured on the same day, and pairing two «latest sessions» months apart would give a ratio that describes nobody. If one of the two measurements is missing, the cell is left empty and says which one.</p>
      <p class="muted">Each leg’s <strong>orientation</strong> follows your rule: if <strong>both percentiles are below ${PCT_NIVEL_MIN}</strong>, the first thing is to raise the maximum isometric strength of both, because a good ratio between two low values does not describe a good profile; with <strong>both above ${PCT_NIVEL_MIN}</strong>, the aim is to raise the deficient term until the ratio reaches 1,50 or more, and that term is the <strong>knee</strong>, which is the numerator (never «lower the ankle»: that is not a training goal). In the <strong>mixed</strong> case —one below ${PCT_NIVEL_MIN} and the other above— the one below is in charge, because it is an absolute deficit against La Liga (the criterion you settled on 30/11/2026). The percentiles it uses are those of each iso-push’s <strong>Personal Average</strong>, the same basis the ratio is computed on.</p>
      <p class="muted">The <strong>colour comes from your own criterion</strong>: ${textoTramosRatio()}. It is not a published standard and not a La Liga reference: they are <strong>working cut-offs</strong> you set yourself, the same for every player and for both legs, and they can be changed. The ratio’s percentile within the team is still computed and appears when you hover over the cell, but it no longer decides the colour.</p>
    <//>
  <//>`;
}
