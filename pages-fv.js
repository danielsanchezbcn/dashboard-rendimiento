// pages-fv.js — G6 (D17): perfil carga-velocidad en la ficha del jugador, con el aspecto del gráfico aportado por el usuario
// (fondo negro; verde = jugador, con su recta de regresión y la ecuación; amarillo = perfil «Balanced» de referencia). Entrada manual o desde su Excel.
import './fuentes.js';
import { html, useState, useEffect, useRef, Chart } from './libs.js';
import { useApp } from './context.js';
import { Card, useLoad, useRunner, Msg } from './componentes.js';
import { fmtDay, todayIso } from './fechas.js';
import { getSetting, setSetting, clearSetting } from './db.js';
import { massNearest, withReferenceWeights } from './relaciones.js';
import { readFileGrid } from './excel.js';
import { downloadBlob } from './io.js';
import { BANDS } from './percentiles.js';
import { fitLoadVelocity, classText, compareWithSquad, parseFvGrid, referenceFrom, addFvProfile, updateFvProfile, deleteFvProfile, asignarFvProfile, avisosFv, rm1PorEcuacion, ejercicioRef, EJERCICIOS_REF, EJERCICIO_REF_DEFAULT, FV_REFERENCE_DEFAULT, FV_MAX_POINTS, FDM_VELOCITY_DEFAULT } from './fuerzavelocidad.js';
import { playerLabel } from './jugadores.js';
import { dn } from './nombres.js';
import { Copiable } from './copiar.js';
import { PAL } from './colores.js';

const nf = (n, d = 2) => (n === null || n === undefined || !Number.isFinite(n) ? '—' : Number(n).toLocaleString('es-ES', { maximumFractionDigits: d, minimumFractionDigits: d }));
const VERDE = '#7FBF98'; const AMARILLO = '#FFC000'; const BLANCO = '#FFFFFF';
const emptyRows = (n = 5) => Array.from({ length: n }, () => ({ load: '', velocity: '' }));
const rowsOf = (points) => points.map((p) => ({ load: String(p.load).replace('.', ','), velocity: String(p.velocity).replace('.', ',') }));

// Colores de las curvas superpuestas (30/11/2026, pedido del usuario: ver varias fechas del mismo jugador en el mismo gráfico). El perfil elegido va
// en blanco, como siempre; los anteriores, en estos tonos, que se distinguen del amarillo de la referencia y de los dos marcadores.
export const FV_SERIE_COLORES = ['#9ED0FF', '#C9A0FF', '#79D7B0', '#FF9FB0', '#FFD27F'];
const ROJO_1RM = '#E4572E', VERDE_PMAX = '#2E9E5B';

// `series` = [{ fit, label, principal }]: la primera es la elegida. Los marcadores de 1RM estimado y potencia óptima se dibujan solo para esa, porque
// con varias fechas a la vez el gráfico se llenaría de puntos y dejaría de leerse.
export function fvChartConfig({ series, reference, name, marcadores = true }) {
  const principal = series[0];
  const fit = principal.fit;
  const pts = fit.points;
  const extra = marcadores && fit.ok ? [fit.rm1, fit.pmaxLoad].filter((x) => Number.isFinite(x) && x > 0) : [];
  const xs = series.flatMap((s) => s.fit.points.map((p) => p.load)).concat(reference.map((p) => p.load), extra);
  const x0 = Math.min(...xs); const x1 = Math.max(...xs);
  const recta = (f) => (Number.isFinite(f.a) ? [{ x: f.points[0].load, y: f.a * f.points[0].load + f.b }, { x: f.points[f.points.length - 1].load, y: f.a * f.points[f.points.length - 1].load + f.b }] : []);
  const ys = series.flatMap((s) => s.fit.points.map((p) => p.velocity)).concat(reference.map((p) => p.velocity), marcadores && fit.ok ? [fit.mvt] : []);
  const yMin = Math.min(...ys);
  const eq = Number.isFinite(fit.a) ? `y = ${nf(fit.a, 4)}x ${fit.b < 0 ? '−' : '+'} ${nf(Math.abs(fit.b), 4)}    R² = ${nf(fit.r2, 4)}` : '';
  const axis = (title, fmt, min) => ({ min, title: { display: true, text: title, color: BLANCO, font: { size: 14, weight: 'bold' } }, ticks: { color: BLANCO, font: { size: 13 }, callback: fmt }, grid: { color: '#D9D9D9' }, border: { color: '#B3B3B3' } });
  const curva = (s, i) => {
    const col = s.principal ? BLANCO : FV_SERIE_COLORES[(i - 1) % FV_SERIE_COLORES.length];
    return [
      { label: s.label, data: s.fit.points.map((p) => ({ x: p.load, y: p.velocity })), borderColor: col, backgroundColor: col, pointBackgroundColor: col, pointBorderColor: col, pointRadius: s.principal ? 5 : 4, borderWidth: s.principal ? 2.5 : 2, tension: 0.3 },
      { label: `${s.label} · regresión`, data: recta(s.fit), borderColor: col, borderWidth: s.principal ? 2 : 1.5, pointRadius: 0, tension: 0, borderDash: [3, 4] },
    ];
  };
  const marcas = !marcadores || !fit.ok ? [] : [
    // 1RM estimado: la carga que la recta predice a la velocidad mínima del 1RM. Se dibuja con una línea de puntos hasta ella para que se vea que es
    // una extrapolación y no una carga medida.
    { label: `1RM est. ${nf(fit.rm1, 1)} kg`, data: [{ x: fit.points[fit.points.length - 1].load, y: fit.a * fit.points[fit.points.length - 1].load + fit.b }, { x: fit.rm1, y: fit.mvt }], borderColor: ROJO_1RM, borderWidth: 2, borderDash: [6, 4], pointRadius: [0, 7], pointBackgroundColor: ROJO_1RM, pointBorderColor: ROJO_1RM, tension: 0 },
    { label: `Potencia óptima · ${nf(fit.pmaxLoad, 1)} kg`, data: [{ x: fit.pmaxLoad, y: fit.pmaxVel }], borderColor: VERDE_PMAX, backgroundColor: VERDE_PMAX, pointBackgroundColor: VERDE_PMAX, pointBorderColor: VERDE_PMAX, pointRadius: 8, pointStyle: 'rectRot', showLine: false },
  ];
  return {
    type: 'line',
    data: { datasets: [
      { label: 'Balanced (reference)', data: reference.map((p) => ({ x: p.load, y: p.velocity })), borderColor: PAL.laLiga, backgroundColor: PAL.laLiga, borderDash: [8, 5], borderWidth: 3, pointRadius: 0, tension: 0 },
      ...series.flatMap(curva), ...marcas,
    ] },
    options: {
      responsive: true, maintainAspectRatio: false, animation: false,
      plugins: { legend: { labels: { color: BLANCO, usePointStyle: true, filter: (it) => !/· regresión$/.test(it.text) } },
        tooltip: { callbacks: { label: (it) => `${it.dataset.label}: ${nf(it.parsed.x, 1)} kg · ${nf(it.parsed.y, 2)} m/s` } } },
      scales: { x: { type: 'linear', ...axis('Load (kg)', (v) => `${v}kg`, Math.floor(x0 / 10) * 10 - 10), max: Math.ceil(x1 / 10) * 10 + 10 }, y: { type: 'linear', ...axis('Mean Propulsive Velocity (m/s)', (v) => Number(v).toFixed(2), Math.floor(yMin * 20) / 20) } },
    },
    plugins: [{ id: 'fvfondo', beforeDraw(c) { const { ctx } = c; ctx.save(); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, c.width, c.height); ctx.restore(); },
      afterDraw(c) { if (!eq) return; const { ctx, chartArea } = c; ctx.save(); ctx.fillStyle = BLANCO; ctx.font = '12px sans-serif'; ctx.textAlign = 'right'; ctx.fillText(eq, chartArea.right - 12, chartArea.top + 18); ctx.restore(); } }],
  };
}

function FvChart({ config, label, canvasRef }) {
  useEffect(() => {
    if (!canvasRef.current || !Chart) return undefined;
    let chart; try { chart = new Chart(canvasRef.current, config); } catch (e) { /* sin gráfico: las tablas siguen */ }
    return () => chart?.destroy();
  }, [JSON.stringify(config.data), config.options.scales.y.min]);
  return html`<${Copiable} nombre="perfil-carga-velocidad"><div class="chart-box" style="background:#000;border-radius:.5rem;height:380px"><canvas ref=${canvasRef} role="img" aria-label=${label}></canvas></div><//>`;
}

function FvForm({ player, test, editing, initial, onDone, setInitial }) {
  const { db } = useApp();
  const { msg, setMsg, busy, run } = useRunner();
  const [f, setF] = useState({ date: initial?.date ?? todayIso(), exercise: initial?.exercise ?? '', fdm: String(initial?.fdmVelocity ?? FDM_VELOCITY_DEFAULT).replace('.', ',') });
  const [rows, setRows] = useState(initial ? rowsOf(initial.points) : emptyRows());
  const [blocks, setBlocks] = useState(null);
  const setRow = (i, k) => (e) => setRows(rows.map((r, j) => (j === i ? { ...r, [k]: e.target.value } : r)));
  const input = () => ({ playerId: player.id, testId: editing ? (initial?.testId ?? (test ? test.id : null)) : (test ? test.id : null), date: f.date, exercise: f.exercise, fdmVelocity: f.fdm, points: rows.map((r) => ({ load: r.load, velocity: r.velocity })), source: blocks ? 'Excel' : 'manual' });
  const save = run(async () => {
    if (editing) await updateFvProfile(db, editing, input()); else await addFvProfile(db, input());
    setRows(emptyRows()); setBlocks(null); onDone();
  }, editing ? 'Corrección guardada.' : 'Perfil guardado.');
  const fromFile = (e) => { const file = e.target.files?.[0]; return loadFile(file).finally(() => { e.target.value = ''; }); };
  const loadFile = (file) => run(async () => {
    const g = await readFileGrid(file);
    const found = g.sheets.flatMap((s) => parseFvGrid(s.rows).map((b) => ({ ...b, sheet: s.name })));
    if (!found.length) throw new Error('No he encontrado filas «CARGA» y «VMP» (una debajo de la otra) en el fichero.');
    setBlocks(found); setRows(rowsOf(found[0].points.slice(0, FV_MAX_POINTS)));
  })();
  return html`<form class="inline-form" onSubmit=${save} aria-label=${editing ? 'Corregir perfil carga-velocidad' : 'Nuevo perfil carga-velocidad'}>
    <h4>${editing ? 'Corregir este perfil' : 'Nuevo perfil (manual o desde tu Excel)'}</h4>
    <div class="filters">
      <label>Fecha <input type="date" value=${f.date} onInput=${(e) => setF({ ...f, date: e.target.value })} required /></label>
      <label>Ejercicio (opcional) <input value=${f.exercise} onInput=${(e) => setF({ ...f, exercise: e.target.value })} placeholder="p. ej. sentadilla" /></label>
      <label>Velocidad de la FDM (m/s) <input inputmode="decimal" value=${f.fdm} onInput=${(e) => setF({ ...f, fdm: e.target.value })} /></label>
      ${editing ? null : html`<label>Cargar desde Excel o CSV <input type="file" accept=".xlsx,.csv,.txt" onChange=${fromFile} /></label>`}
    </div>
    ${blocks && blocks.length > 1 ? html`<label>Bloque encontrado <select onChange=${(e) => setRows(rowsOf(blocks[Number(e.target.value)].points.slice(0, FV_MAX_POINTS)))}>${blocks.map((b, i) => html`<option key=${i} value=${i}>Hoja «${b.sheet}», fila ${b.row} (${b.points.length} cargas)</option>`)}</select></label>` : null}
    <div class="table-wrap"><table><caption>Cargas y velocidad media propulsiva (la carga en kg, la velocidad en m/s)</caption>
      <thead><tr><th>Carga</th><th>Carga (kg)</th><th>VMP (m/s)</th></tr></thead>
      <tbody>${rows.map((r, i) => html`<tr key=${i}><th scope="row">${i + 1}</th><td><input aria-label=${`Carga ${i + 1} (kg)`} inputmode="decimal" value=${r.load} onInput=${setRow(i, 'load')} /></td><td><input aria-label=${`Velocidad ${i + 1} (m/s)`} inputmode="decimal" value=${r.velocity} onInput=${setRow(i, 'velocity')} /></td></tr>`)}</tbody></table></div>
    <p class="muted">Se necesitan al menos 3 cargas distintas con su velocidad. Las filas vacías se ignoran.</p>
    <button type="button" class="secondary" disabled=${rows.length >= FV_MAX_POINTS} onClick=${() => setRows(rows.concat([{ load: '', velocity: '' }]))}>Añadir carga</button>
    <button type="submit" disabled=${busy}>${editing ? 'Guardar corrección' : 'Guardar perfil'}</button>
    ${editing ? html` <button type="button" class="secondary" onClick=${() => { setInitial(null); onDone(); }}>Cancelar</button>` : null}<${Msg} msg=${msg} /></form>`;
}

function ReferenceEditor({ reference, onDone }) {
  const { db } = useApp();
  const { msg, busy, run } = useRunner();
  const [rows, setRows] = useState(rowsOf(reference));
  const setRow = (i, k) => (e) => setRows(rows.map((r, j) => (j === i ? { ...r, [k]: e.target.value } : r)));
  const save = run(async () => {
    const pts = rows.map((r) => ({ load: r.load, velocity: r.velocity })).filter((r) => r.load !== '' || r.velocity !== '');
    const clean = referenceFrom(pts.map((r) => ({ load: Number(String(r.load).replace(',', '.')), velocity: Number(String(r.velocity).replace(',', '.')) })));
    if (clean === FV_REFERENCE_DEFAULT && pts.length) throw new Error('La referencia necesita al menos 2 puntos válidos (carga y velocidad > 0).');
    await setSetting(db, 'fvReference', clean); onDone();
  }, 'Referencia guardada.');
  return html`<details><summary>Línea de referencia «Balanced» (la de tu Excel por defecto)</summary>
    <div class="table-wrap"><table><caption>Puntos de la referencia</caption><thead><tr><th>Carga (kg)</th><th>VMP (m/s)</th></tr></thead>
      <tbody>${rows.map((r, i) => html`<tr key=${i}><td><input aria-label=${`Referencia carga ${i + 1}`} inputmode="decimal" value=${r.load} onInput=${setRow(i, 'load')} /></td><td><input aria-label=${`Referencia velocidad ${i + 1}`} inputmode="decimal" value=${r.velocity} onInput=${setRow(i, 'velocity')} /></td></tr>`)}</tbody></table></div>
    <p class="muted">Es una referencia fija, igual para todos los jugadores (como en tu Excel); no depende de la masa corporal.</p>
    <button type="button" class="secondary" disabled=${rows.length >= FV_MAX_POINTS} onClick=${() => setRows(rows.concat([{ load: '', velocity: '' }]))}>Añadir punto</button>
    <button type="button" disabled=${busy} onClick=${save}>Guardar referencia</button>
    <button type="button" class="secondary" onClick=${async () => { await clearSetting(db, 'fvReference'); onDone(); }}>Volver a la de tu Excel</button><${Msg} msg=${msg} /></details>`;
}

// Ejercicio de referencia. De él salen DOS cosas que van juntas: la velocidad mínima del 1RM (MVT) y la ecuación de grupo %1RM ← velocidad. Es una
// propiedad del EJERCICIO, no de cada sesión, así que se guarda una sola para todo el dashboard y se aplica igual a todos los jugadores (30/11/2026).
function EjercicioRefEditor({ ejer, onDone }) {
  const { db } = useApp();
  const { msg, busy, run } = useRunner();
  const elegir = run(async (clave) => { await setSetting(db, 'fvEjercicioRef', clave); onDone(); }, 'Ejercicio de referencia guardado.');
  return html`<details class="notas"><summary>Ejercicio de referencia · ahora <strong>${ejer.label}</strong> (MVT ${nf(ejer.mvt, 2)} m/s)</summary>
    <p class="muted">La <strong>MVT</strong> es la velocidad a la que se mueve el 1RM de un ejercicio: la carga que la recta del jugador predice a esa velocidad es su <strong>1RM estimado</strong>. La <strong>ecuación</strong> hace lo contrario: dice a qué %1RM corresponde cada velocidad según una muestra publicada. Las dos son específicas del ejercicio y de su profundidad, y <strong>elegir mal aquí es el error más caro de esta pantalla</strong>: comparar una media sentadilla con la referencia de una sentadilla profunda inventa un «déficit con cargas ligeras» que no existe.</p>
    <div class="table-wrap"><table><caption>Referencias publicadas, con velocidad media propulsiva (VMP), que es la que guarda este dashboard</caption>
      <thead><tr><th>Ejercicio</th><th class="num">MVT (m/s)</th><th>Ecuación %1RM ← VMP</th><th>Protocolo del estudio</th><th></th></tr></thead>
      <tbody>${EJERCICIOS_REF.map((r) => html`<tr key=${r.clave} class=${r.clave === ejer.clave ? 'grupo-ini' : ''}>
        <th scope="row">${r.label}</th>
        <td class="num">${nf(r.mvt, 2)} <span class="muted">± ${nf(r.sd, 2)}</span></td>
        <td class="muted">${r.cuad ? `${nf(r.cuad[0], 3)}·v² ${r.cuad[1] < 0 ? '−' : '+'} ${nf(Math.abs(r.cuad[1]), 2)}·v + ${nf(r.cuad[2], 1)}` : `${nf(r.lin[0], 3)}·v + ${nf(r.lin[1], 2)}`} <small class="cell-date">R² ${nf(r.r2, 3)} · válida hasta ${nf(r.vmax, 2)} m/s</small></td>
        <td class="muted">${r.protocolo}<br /><a href=${`https://doi.org/${r.doi}`} target="_blank" rel="noopener">${r.fuente}</a></td>
        <td>${r.clave === ejer.clave ? html`<span class="muted">en uso</span>` : html`<button type="button" class="secondary" disabled=${busy} onClick=${() => elegir(r.clave)}>Usar</button>`}</td></tr>`)}</tbody></table></div>
    <p class="muted">Localizadas a través de PubMed. Los dos estudios de Conceição usan <strong>pausa de 3–4 s</strong> entre bajada y subida para eliminar el rebote: si en tu test se baja y se sube seguido, tus velocidades serán algo más altas y la ecuación tenderá a <strong>subestimar</strong> el %1RM. Son muestras pequeñas (n = 15) o de otra población (n = 80 varones entrenados): tómalas como orientación, no como una constante universal.</p>
    <button type="button" class="secondary" disabled=${busy} onClick=${async () => { await clearSetting(db, 'fvEjercicioRef'); onDone(); }}>Volver a «${EJERCICIOS_REF.find((e) => e.clave === EJERCICIO_REF_DEFAULT).label}»</button><${Msg} msg=${msg} /></details>`;
}

// Segundo método del 1RM: la ecuación de grupo, carga a carga (30/11/2026, pedido del usuario: «los dos, y que se vea la discrepancia»).
// Los dos miden cosas distintas: la recta propia solo usa los datos de este jugador; la ecuación lo compara con una muestra publicada. Cuando se
// separan mucho, esa distancia ES el hallazgo: quiere decir que la forma de su curva no se parece a la de la muestra.
function SegundoMetodo({ fit, ejer }) {
  const r = rm1PorEcuacion(fit.points, ejer);
  if (!r.n) return null;
  const dif = fit.rm1 - r.media;
  const difPct = (dif / r.media) * 100;
  const grande = Math.abs(difPct) > 10;
  return html`<div class="table-wrap"><table><caption>1RM estimado por la ecuación de grupo de «${ejer.label}» (${ejer.fuente}), carga a carga</caption>
    <thead><tr><th>Carga (kg)</th><th class="num">VMP (m/s)</th><th class="num">%1RM según la ecuación</th><th class="num">1RM que implica</th></tr></thead>
    <tbody>${r.filas.map((f) => html`<tr key=${f.load} class=${f.fuera ? 'excluded' : ''}>
      <th scope="row">${nf(f.load, 1)}</th><td class="num">${nf(f.velocity, 3)}</td>
      <td class="num">${f.pct === null ? '—' : `${nf(f.pct, 1)} %`}${f.fuera ? html` <span class="muted">fuera del rango de la ecuación</span>` : null}</td>
      <td class="num">${f.rm1 === null || f.fuera ? '—' : `${nf(f.rm1, 1)} kg`}</td></tr>`)}</tbody></table></div>
    <dl class="stats">
      <div><dt>1RM por la recta del jugador</dt><dd>${nf(fit.rm1, 1)} kg <span class="muted">a ${nf(fit.mvt, 2)} m/s, solo con sus datos</span></dd></div>
      <div><dt>1RM por la ecuación de grupo</dt><dd>${nf(r.media, 1)} kg <span class="muted">media de ${r.n} carga(s) · mediana ${nf(r.mediana, 1)} · entre ${nf(r.min, 1)} y ${nf(r.max, 1)}</span></dd></div>
      <div><dt>Diferencia entre los dos</dt><dd>${dif >= 0 ? '+' : '−'}${nf(Math.abs(dif), 1)} kg <span class="muted">${nf(Math.abs(difPct), 1)} %</span></dd></div>
      <div><dt>Acuerdo entre cargas</dt><dd>${nf(r.dispersion, 1)} kg <span class="muted">entre la carga que más y la que menos 1RM implica</span></dd></div>
    </dl>
    <p class=${grande ? 'status warn' : 'muted'} role=${grande ? 'status' : undefined}>${grande
      ? `Los dos métodos se separan un ${nf(Math.abs(difPct), 0)} %. Eso no es un fallo de cálculo: significa que la forma de la curva de este jugador no se parece a la de la muestra de referencia. Antes de interpretarlo como un déficit, comprueba que el ejercicio de referencia elegido es de verdad el que hacéis (profundidad y pausa incluidas).`
      : `Los dos métodos concuerdan dentro de un ${nf(Math.abs(difPct), 0)} %, y las ${r.n} cargas se ponen de acuerdo en un margen de ${nf(r.dispersion, 1)} kg. Es lo que se espera cuando el ejercicio de referencia es el correcto.`}</p>`;
}

function Comparacion({ data, cur, player }) {
  const rows = compareWithSquad({ profiles: data.allProfiles, players: data.players, anthropometry: data.allAnthro, playerId: player.id, current: cur, minN: data.minN, mvt: data.ejer.mvt });
  const d = (v, dec) => nf(v, Number.isFinite(dec) ? dec : Math.abs(v) >= 100 ? 0 : Math.abs(v) >= 10 ? 1 : 2);
  return html`<div class="table-wrap"><table><caption>Frente a La Liga (tu base): un valor por jugador, su perfil válido más reciente del mismo ejercicio${cur.exercise ? ` («${cur.exercise}»)` : ' (sin ejercicio indicado)'}</caption>
    <thead><tr><th>Métrica</th><th class="num">Jugador</th><th class="num">P50 La Liga (N)</th><th>Percentil</th></tr></thead>
    <tbody>${rows.map((r) => html`<tr key=${r.key}><th scope="row">${r.label}${r.unit ? html` <small class="cell-date">${r.unit}</small>` : null}</th>
      <td class="num">${r.value === null ? '—' : d(r.value, r.dec)}</td><td class="num">${r.ev && r.ev.p50 !== null ? `${d(r.ev.p50, r.dec)} (${r.ev.n})` : r.ev ? `— (${r.ev.n})` : '—'}</td>
      <td>${!r.ev ? html`<span class="muted">Sin dato</span>` : r.ev.band !== null ? html`<span class=${'band band-' + BANDS[r.ev.band].key} title=${`${BANDS[r.ev.band].name} (P${BANDS[r.ev.band].range})${r.ev.positional ? ' · color según la posición en La Liga (sin dirección «mejor/peor»)' : ''}`}>${nf(r.ev.percentilePerf, 0)}</span>` : r.ev.percentileStat !== null ? html`<span title=${r.direction === null ? 'La pendiente no tiene «mejor» o «peor»: solo percentil estadístico, sin color' : ''}>P${nf(r.ev.percentileStat, 0)} estadístico (sin color)</span>` : html`<span class="muted">${r.ev.reason}</span>`}</td></tr>`)}</tbody></table></div>
    <details class="notas"><summary>Cómo se calcula el percentil</summary><p class="muted">Percentil por rango medio, sin el propio jugador, mínimo de muestra el de tus ajustes de percentiles. Las cuatro métricas llevan color, con «más alto es mejor». El <strong>1RM estimado</strong> se calcula para todos los jugadores con la <strong>misma velocidad mínima (MVT)</strong>: si cada perfil usara la suya, el percentil compararía peras con manzanas. La pendiente ya no entra aquí (30/11/2026): no tiene «mejor» ni «peor» y, al ser Vo ÷ Fo, un jugador más fuerte la tiene menor sin ser «más de fuerza».</p></details>`;
}

export function FvPanel({ player, test = null }) {
  const { db, version, bump } = useApp();
  const [tick, setTick] = useState(0);
  const [sel, setSel] = useState(null);
  const [editId, setEditId] = useState(null);
  const [confirmDel, setConfirmDel] = useState(null);
  const [sobre, setSobre] = useState([]); // ids de los perfiles superpuestos en el gráfico
  const [msg, setMsg] = useState(null);
  const canvasRef = useRef(null);
  // Un perfil guardado, corregido, borrado o asignado también cambia la lista de tests del jugador (deja de estar «sin datos aún»): se refresca toda la ficha, no solo este panel.
  const reload = () => { setTick((t) => t + 1); bump(); };
  const { data } = useLoad(async () => {
    const [profiles, anthro, ref, allProfiles, allPlayers, allAnthro, minN, claveRef] = await Promise.all([db.fvProfiles.where('playerId').equals(player.id).toArray(), db.anthropometry.where('playerId').equals(player.id).toArray(), getSetting(db, 'fvReference'), db.fvProfiles.toArray(), db.players.toArray(), db.anthropometry.toArray(), getSetting(db, 'percentileMinN'), getSetting(db, 'fvEjercicioRef')]);
    return { profiles: profiles.sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id), anthro: withReferenceWeights(anthro, [await db.players.get(player.id)]), reference: referenceFrom(ref),
      allProfiles, players: Object.fromEntries(allPlayers.map((p) => [p.id, p])), allAnthro: withReferenceWeights(allAnthro, allPlayers), minN: Number.isInteger(minN) && minN >= 1 ? minN : undefined,
      ejer: ejercicioRef(claveRef) };
  }, [db, version, player.id, tick]);
  if (!data) return null;
  const { anthro, reference } = data;
  // Solo los perfiles de ESTE test de perfil F–V. Los guardados sin test asignado (antes de 9n) NO se muestran como si fueran suyos —antes aparecían en
  // todos los tests de perfil carga-velocidad y parecía que los datos se habían copiado (aviso del 11/11/2026)—: se ofrecen aparte para asignarlos.
  const profiles = test ? data.profiles.filter((p) => (p.testId ?? null) === test.id) : data.profiles;
  const sinTest = test ? data.profiles.filter((p) => (p.testId ?? null) === null) : [];
  const cur = profiles.find((p) => p.id === sel) ?? profiles[0] ?? null;
  const editing = editId === null ? null : profiles.find((p) => p.id === editId) ?? null;
  const mass = cur ? massNearest(anthro, cur.date) : null;
  const fit = cur ? fitLoadVelocity(cur.points, { fdmVelocity: cur.fdmVelocity, mvt: data.ejer.mvt, mass: mass?.kg ?? null }) : null;
  const fitDe = (p) => fitLoadVelocity(p.points, { fdmVelocity: p.fdmVelocity, mvt: data.ejer.mvt, mass: massNearest(anthro, p.date)?.kg ?? null });
  const series = cur ? [{ fit, label: `${playerLabel(player)} · ${fmtDay(cur.date)}`, principal: true }]
    .concat(profiles.filter((p) => p.id !== cur.id && sobre.includes(p.id)).map((p) => ({ fit: fitDe(p), label: fmtDay(p.date), principal: false })).filter((x) => x.fit.points?.length)) : [];
  const avisos = fit ? avisosFv(fit) : [];
  const done = () => { setEditId(null); reload(); };
  return html`<${Card} titulo="Perfil carga-velocidad (VBT)" id="fv">
    ${sinTest.length ? html`<p class="status warn" role="status">${sinTest.length === 1 ? 'Hay un perfil guardado sin test asignado' : `Hay ${sinTest.length} perfiles guardados sin test asignado`} (se guardaron antes de poder elegir test). No se muestra en ningún test hasta que digas a cuál pertenece.${sinTest.map((p) => html` <button type="button" class="secondary" key=${p.id} onClick=${async () => { try { await asignarFvProfile(db, p.id, test.id); setSel(p.id); reload(); } catch (e) { setMsg({ level: 'fail', text: e.message }); } }}>Asignar el del ${fmtDay(p.date)}${p.exercise ? ` (${p.exercise})` : ''} a «${dn(test.name)}»</button>`)}</p>` : null}
    ${cur ? html`
      ${profiles.length > 1 ? html`<label>Perfil <select value=${cur.id} onChange=${(e) => { setSel(Number(e.target.value)); setConfirmDel(null); }}>${profiles.map((p) => html`<option key=${p.id} value=${p.id}>${fmtDay(p.date)}${p.exercise ? ` · ${p.exercise}` : ''}</option>`)}</select></label>` : null}
      ${/* 30/11/2026, pedido del usuario: superponer en el mismo gráfico las curvas de varias fechas del mismo jugador, cada una con su fecha. El
           perfil elegido va siempre el primero y en blanco; los marcadores de 1RM y potencia óptima solo se dibujan para ese, porque con varias
           fechas a la vez el gráfico se llena de puntos y deja de leerse. */ ''}
      ${profiles.length > 1 ? html`<fieldset class="modes"><legend>Superponer otras fechas</legend>
        ${profiles.filter((p) => p.id !== cur.id).map((p) => html`<label class="check" key=${p.id}><input type="checkbox" checked=${sobre.includes(p.id)}
          onChange=${(e) => setSobre(e.target.checked ? sobre.concat([p.id]) : sobre.filter((x) => x !== p.id))} /> ${fmtDay(p.date)}${p.exercise ? ` · ${p.exercise}` : ''}</label>`)}
        ${sobre.length ? html`<button type="button" class="secondary" onClick=${() => setSobre([])}>Quitar todas</button>` : null}
      </fieldset>` : null}
      ${fit.points?.length ? html`<${FvChart} canvasRef=${canvasRef} config=${fvChartConfig({ series, reference, name: `${playerLabel(player)}${cur.exercise ? ' · ' + cur.exercise : ''}` })} label=${`Relación carga-velocidad de ${playerLabel(player)} el ${fmtDay(cur.date)}: ${fit.points.map((p) => `${p.load} kg ${nf(p.velocity)} m/s`).join(', ')}`} />
        <div class="actions"><button type="button" class="secondary" onClick=${() => canvasRef.current?.toBlob((b) => (b ? downloadBlob(b, `perfil-carga-velocidad-${playerLabel(player)}-${cur.date}.png`.replace(/[^\w.-]+/g, '_')) : setMsg({ level: 'fail', text: 'No se pudo crear la imagen.' })))}>Descargar imagen (PNG)</button></div>` : null}
      <p class=${'fv-conclusion' + (fit.ok ? '' : ' sint')} role="status" title="Umbrales de tu Excel; la pendiente depende también del nivel de fuerza, así que no es una clasificación validada"><span class="fv-conclusion-rot">Conclusión del perfil</span><strong>${classText(fit.class)}</strong> <span class="muted">(clasificación de tu Excel, no validada)</span></p>
      ${fit.ok ? null : html`<p class="status fail" role="status">${fit.reason}</p>`}
      ${avisos.map((a, i) => html`<p class="status warn" role="status" key=${i}>${a}</p>`)}
      ${Number.isFinite(fit.fo) ? html`<dl class="stats">
        ${/* 30/11/2026, pedido del usuario: el 1RM estimado al frente, y Fo y Vo con la glosa que le gustaba del otro dashboard (L0 y V0). */ ''}
        <div><dt>1RM estimado (kg)</dt><dd>${nf(fit.rm1, 1)} <span class="muted">a ${nf(fit.mvt, 2)} m/s (MVT)${fit.rm1EsFdm ? ' · es el mismo número que la FDM, porque usan la misma velocidad' : ''}</span></dd></div>
        <div><dt>Fo (kg)</dt><dd>${nf(fit.fo, 1)} <span class="muted">carga teórica a 0 m/s</span></dd></div>
        <div><dt>Vo (m/s)</dt><dd>${nf(fit.vo, 3)} <span class="muted">velocidad teórica sin carga</span></dd></div>
        <div><dt>Pendiente (−a × 1000)</dt><dd>${nf(fit.slope, 2)}</dd></div>
        <div><dt>FDM (${nf(fit.fdmVelocity, 2)} m/s) (kg)</dt><dd>${nf(fit.fdm, 1)}</dd></div>
        <div><dt>Fuerza relativa (Fo ÷ masa)</dt><dd>${fit.relativeForce === null ? '—' : nf(fit.relativeForce, 2)} <span class="muted">${mass ? (mass.reference ? `(peso de referencia ${nf(mass.kg, 1)} kg)` : `(${nf(mass.kg, 1)} kg medidos el ${fmtDay(mass.date)}${mass.daysAway ? `, a ${mass.daysAway} días` : ''})`) : '(sin masa del jugador: añade una medición o su peso de referencia)'}</span></dd></div>
        ${/* La unidad faltaba y se leía como kilos: 80,9 NO es una carga, es una potencia (kg·m/s). La carga a la que ocurre es Fo ÷ 2. */ ''}
        <div><dt>Potencia óptima (Fo × Vo ÷ 4)</dt><dd>${nf(fit.pmax, 1)} <span class="muted">kg·m/s = ${nf(fit.pmaxW, 0)} W · con ${nf(fit.pmaxLoad, 1)} kg a ${nf(fit.pmaxVel, 2)} m/s</span></dd></div>
        <div><dt>Carga más pesada probada</dt><dd>${nf(fit.cargaPesada, 1)} kg <span class="muted">${nf(fit.velPesada, 2)} m/s · ${nf(fit.pctPesada, 0)} % del 1RM estimado</span></dd></div>
        <div><dt>Extrapolación de Fo</dt><dd>${nf(fit.extrapolacionFo, 0)} % <span class="muted">sobre la mayor carga probada (${nf(fit.cargaPesada, 0)} kg)</span></dd></div>
        <div><dt>R² · cargas</dt><dd>${nf(fit.r2, 3)} · ${fit.n}</dd></div></dl>` : null}
      ${fit.ok ? html`<${SegundoMetodo} fit=${fit} ejer=${data.ejer} />` : null}
      ${fit.ok ? html`<${Comparacion} data=${data} cur=${cur} player=${player} />` : null}
      <div class="table-wrap"><table><caption>Cargas del perfil del ${fmtDay(cur.date)}${cur.exercise ? ` (${cur.exercise})` : ''}</caption><thead><tr><th>Carga (kg)</th><th class="num">VMP (m/s)</th><th class="num">Potencia externa (W)</th></tr></thead>
        <tbody>${fit.points.map((p) => html`<tr key=${p.load}><th scope="row">${nf(p.load, 1)}</th><td class="num">${nf(p.velocity, 3)}</td><td class="num">${nf(p.load * 9.81 * p.velocity, 1)}</td></tr>`)}</tbody></table></div>
      <p class="actions"><button type="button" class="secondary" onClick=${() => { setEditId(cur.id); setConfirmDel(null); }}>Corregir este perfil…</button>
        ${confirmDel === cur.id ? html` <button type="button" class="danger" onClick=${async () => { try { await deleteFvProfile(db, cur.id); setSel(null); setConfirmDel(null); reload(); } catch (e) { setMsg({ level: 'fail', text: e.message }); } }}>Confirmar: eliminar este perfil</button> <button type="button" class="secondary" onClick=${() => setConfirmDel(null)}>Cancelar</button>` : html` <button type="button" class="secondary" onClick=${() => setConfirmDel(cur.id)}>Eliminar…</button>`}</p><${Msg} msg=${msg} />
      ${profiles.length > 1 ? html`<div class="table-wrap"><table><caption>Historial de perfiles</caption><thead><tr><th>Fecha</th><th>Ejercicio</th><th class="num">Fo (kg)</th><th class="num">Pendiente</th><th>Perfil</th></tr></thead>
        <tbody>${profiles.map((p) => { const x = fitLoadVelocity(p.points, { fdmVelocity: p.fdmVelocity }); return html`<tr key=${p.id}><th scope="row">${fmtDay(p.date)}</th><td>${p.exercise || '—'}</td><td class="num">${nf(x.fo, 1)}</td><td class="num">${nf(x.slope, 2)}</td><td>${classText(x.class)}</td></tr>`; })}</tbody></table></div>` : null}`
      : html`<p class="muted">Este jugador aún no tiene perfiles carga-velocidad en este test. Introduce uno a mano o cárgalo desde tu Excel (filas «CARGA» y «VMP»).</p>`}
    ${editId !== null && editing ? html`<${FvForm} key=${'e' + editId} player=${player} test=${test} editing=${editId} initial=${editing} setInitial=${() => {}} onDone=${done} />` : html`<${FvForm} key=${'n' + profiles.length} player=${player} test=${test} editing=${null} initial=${null} setInitial=${() => {}} onDone=${() => { setSel(null); reload(); }} />`}
    <${ReferenceEditor} key=${'r' + tick} reference=${reference} onDone=${reload} />
    <${EjercicioRefEditor} key=${'m' + tick} ejer=${data.ejer} onDone=${reload} />
    <details class="notas"><summary>Método</summary><p class="muted"><strong>Método:</strong> recta de mínimos cuadrados velocidad = a × carga + b con ≥ 3 cargas distintas; Fo = −b/a (kg), Vo = b (m/s), pendiente = −a × 1000, FDM = carga con la que la velocidad llega a la velocidad de la FDM, potencia óptima = Fo × Vo ÷ 4. Los umbrales del perfil (pendiente ≥ 13,1 Moderate VELOCITY; ≥ 11,1 Slight VELOCITY; ≥ 9 BALANCED; ≥ 7 Slight FORCE; ≥ 1 Moderate FORCE) y la línea Balanced son los de tu Excel; no están contrastados con una fuente publicada. La pendiente es V0 ÷ L0, así que depende del nivel de fuerza además de la orientación: un jugador más fuerte tiene una pendiente menor sin ser «más de fuerza». Fo y Vo son extrapolaciones; cuanto más lejos de las cargas probadas, menos fiables. Tu Excel calcula «Vo» como a + b (velocidad con 1 kg); aquí es el intercepto, y la diferencia con Ansu es de un 0,7 %.</p><p class="muted"><strong>1RM estimado (30/11/2026):</strong> es la carga que esta misma recta predice a la <strong>velocidad mínima del 1RM (MVT)</strong>, la velocidad a la que se mueve un 1RM en ese ejercicio. Con la MVT por defecto (0,33 m/s, media sentadilla) coincide con la FDM, porque es la misma cuenta con la misma velocidad. No usa ninguna ecuación de grupo: sale solo de las cargas de este jugador, así que no depende de que se parezca a ninguna muestra. A cambio, es una <strong>extrapolación</strong>: cuanto más lejos quede la carga más pesada probada de la MVT, menos fiable. Por eso se enseña a qué %1RM llegó el test y se avisa si no pasa del 85 %.</p><p class="muted"><strong>Potencia óptima:</strong> Fo × Vo ÷ 4 está en <strong>kg·m/s</strong>, no en kilos; en vatios son esos kg·m/s × 9,81. La <strong>carga</strong> a la que se alcanza es Fo ÷ 2, y la velocidad Vo ÷ 2. Son tres números distintos y antes solo se enseñaba el primero, sin unidad.</p></details>
  <//>`;
}
