// pages-fv.js — G6 (D17): perfil carga-velocidad en la ficha del jugador, con el aspecto del gráfico aportado por el usuario
// (fondo negro; verde = jugador, con su recta de regresión y la ecuación; amarillo = perfil «Balanced» de referencia). Entrada manual o desde su Excel.
import { FUENTE_GRAFICOS } from './fuentes.js';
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
import { fitLoadVelocity, classText, compareWithLaLiga, parseFvGrid, referenceFrom, addFvProfile, updateFvProfile, deleteFvProfile, asignarFvProfile, avisosFv, rm1PorEcuacion, ejercicioRef, EJERCICIOS_REF, EJERCICIO_REF_DEFAULT, FV_REFERENCE_DEFAULT, FV_MAX_POINTS, FDM_VELOCITY_DEFAULT } from './fuerzavelocidad.js';
import { playerLabel } from './jugadores.js';
import { dn } from './nombres.js';
import { Copiable } from './copiar.js';
import { PAL, fv, modoGraficos } from './colores.js';

// 23/12/2026: este archivo tenía su propia copia de `nf`. Había SEIS, con tres decimales por defecto distintos (0, 1 y 2), así que leer
// `nf(x)` no decía cuántos decimales salían. El nombre y los decimales de esta pantalla se conservan; la implementación es la compartida.
import { nfFijo2 as nf } from './util.js';
// 22/12/2026: los colores de este cuadro viven en colores.js (bloque `FV`), con su versión para fondo negro y para fondo blanco.
// Aquí quedan solo los nombres, que se leen AL DIBUJAR: escritos como constantes se quedarían congelados en el modo de arranque.
const emptyRows = (n = 5) => Array.from({ length: n }, () => ({ load: '', velocity: '' }));
const rowsOf = (points) => points.map((p) => ({ load: String(p.load).replace('.', ','), velocity: String(p.velocity).replace('.', ',') }));

// Colores de las curvas superpuestas (30/11/2026, pedido del usuario: ver varias fechas del mismo jugador en el mismo gráfico). El perfil elegido va
// en el color del texto, como siempre; los anteriores, en estos tonos, que se distinguen del amarillo de la referencia y de los dos marcadores.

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
  const axis = (title, fmt, min) => ({ min, title: { display: true, text: title, color: PAL.texto, font: { size: 14, weight: 'bold' } }, ticks: { color: PAL.texto, font: { size: 13 }, callback: fmt }, grid: { color: fv().rejilla }, border: { color: fv().eje } });
  const curva = (s, i) => {
    const col = s.principal ? PAL.texto : fv().serie[(i - 1) % fv().serie.length];
    return [
      { label: s.label, data: s.fit.points.map((p) => ({ x: p.load, y: p.velocity })), borderColor: col, backgroundColor: col, pointBackgroundColor: col, pointBorderColor: col, pointRadius: s.principal ? 5 : 4, borderWidth: s.principal ? 2.5 : 2, tension: 0.3 },
      { label: `${s.label} · regression`, data: recta(s.fit), borderColor: col, borderWidth: s.principal ? 2 : 1.5, pointRadius: 0, tension: 0, borderDash: [3, 4] },
    ];
  };
  const marcas = !marcadores || !fit.ok ? [] : [
    // 1RM estimado: la carga que la recta predice a la velocidad mínima del 1RM. Se dibuja con una línea de puntos hasta ella para que se vea que es
    // una extrapolación y no una carga medida.
    { label: `1RM est. ${nf(fit.rm1, 1)} kg`, data: [{ x: fit.points[fit.points.length - 1].load, y: fit.a * fit.points[fit.points.length - 1].load + fit.b }, { x: fit.rm1, y: fit.mvt }], borderColor: fv().rm1, borderWidth: 2, borderDash: [6, 4], pointRadius: [0, 7], pointBackgroundColor: fv().rm1, pointBorderColor: fv().rm1, tension: 0 },
    { label: `Optimal power · ${nf(fit.pmaxLoad, 1)} kg`, data: [{ x: fit.pmaxLoad, y: fit.pmaxVel }], borderColor: fv().pmax, backgroundColor: fv().pmax, pointBackgroundColor: fv().pmax, pointBorderColor: fv().pmax, pointRadius: 8, pointStyle: 'rectRot', showLine: false },
  ];
  return {
    type: 'line',
    data: { datasets: [
{ label: 'Balanced (reference)', data: reference.map((p) => ({ x: p.load, y: p.velocity })), borderColor: PAL.laLiga, backgroundColor: PAL.laLiga, borderDash: [8, 5], borderWidth: 3, pointRadius: 0, tension: 0 },
      ...series.flatMap(curva), ...marcas,
    ] },
    options: {
      responsive: true, maintainAspectRatio: false, animation: false,
      plugins: { legend: { labels: { color: PAL.texto, usePointStyle: true, filter: (it) => !/· regression$/.test(it.text) } },
        tooltip: { callbacks: { label: (it) => `${it.dataset.label}: ${nf(it.parsed.x, 1)} kg · ${nf(it.parsed.y, 2)} m/s` } } },
      scales: { x: { type: 'linear', ...axis('Load (kg)', (v) => `${v}kg`, Math.floor(x0 / 10) * 10 - 10), max: Math.ceil(x1 / 10) * 10 + 10 }, y: { type: 'linear', ...axis('Mean Propulsive Velocity (m/s)', (v) => Number(v).toFixed(2), Math.floor(yMin * 20) / 20) } },
    },
    plugins: [{ id: 'fvfondo', beforeDraw(c) { const { ctx } = c; ctx.save(); ctx.fillStyle = PAL.fondo; ctx.fillRect(0, 0, c.width, c.height); ctx.restore(); },
      afterDraw(c) { if (!eq) return; const { ctx, chartArea } = c; ctx.save(); ctx.fillStyle = PAL.texto; ctx.font = `12px ${FUENTE_GRAFICOS}`; ctx.textAlign = 'right'; ctx.fillText(eq, chartArea.right - 12, chartArea.top + 18); ctx.restore(); } }],
  };
}

function FvChart({ config, label, canvasRef }) {
  useEffect(() => {
    if (!canvasRef.current || !Chart) return undefined;
    let chart; try { chart = new Chart(canvasRef.current, config); } catch (e) { /* sin gráfico: las tablas siguen */ }
    return () => chart?.destroy();
  }, [JSON.stringify(config.data), config.options.scales.y.min, modoGraficos()]);
  return html`<${Copiable} nombre="perfil-carga-velocidad"><div class="chart-box fv-lienzo"><canvas ref=${canvasRef} role="img" aria-label=${label}></canvas></div><//>`;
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
  }, editing ? 'Correction saved.' : 'Profile saved.');
  const fromFile = (e) => { const file = e.target.files?.[0]; return loadFile(file).finally(() => { e.target.value = ''; }); };
  const loadFile = (file) => run(async () => {
    const g = await readFileGrid(file);
    const found = g.sheets.flatMap((s) => parseFvGrid(s.rows).map((b) => ({ ...b, sheet: s.name })));
    if (!found.length) throw new Error('I could not find «CARGA» and «VMP» rows (one under the other) in the file.');
    setBlocks(found); setRows(rowsOf(found[0].points.slice(0, FV_MAX_POINTS)));
  })();
  return html`<form class="inline-form" onSubmit=${save} aria-label=${editing ? 'Correct load-velocity profile' : 'New load-velocity profile'}>
    <h4>${editing ? 'Correct this profile' : 'New profile (manual or from your Excel)'}</h4>
    <div class="filters">
      <label>Date <input type="date" value=${f.date} onInput=${(e) => setF({ ...f, date: e.target.value })} required /></label>
      <label>Exercise (optional) <input value=${f.exercise} onInput=${(e) => setF({ ...f, exercise: e.target.value })} placeholder="e.g. squat" /></label>
      <label>MVT velocity (m/s) <input inputmode="decimal" value=${f.fdm} onInput=${(e) => setF({ ...f, fdm: e.target.value })} /></label>
      ${editing ? null : html`<label>Load from Excel or CSV <input type="file" accept=".xlsx,.csv,.txt" onChange=${fromFile} /></label>`}
    </div>
    ${blocks && blocks.length > 1 ? html`<label>Block found <select onChange=${(e) => setRows(rowsOf(blocks[Number(e.target.value)].points.slice(0, FV_MAX_POINTS)))}>${blocks.map((b, i) => html`<option key=${i} value=${i}>Sheet «${b.sheet}», row ${b.row} (${b.points.length} loads)</option>`)}</select></label>` : null}
    <div class="table-wrap"><table><caption>Loads and mean propulsive velocity (load in kg, velocity in m/s)</caption>
      <thead><tr><th>Load</th><th>Load (kg)</th><th>MPV (m/s)</th></tr></thead>
      <tbody>${rows.map((r, i) => html`<tr key=${i}><th scope="row">${i + 1}</th><td><input aria-label=${`Load ${i + 1} (kg)`} inputmode="decimal" value=${r.load} onInput=${setRow(i, 'load')} /></td><td><input aria-label=${`Velocity ${i + 1} (m/s)`} inputmode="decimal" value=${r.velocity} onInput=${setRow(i, 'velocity')} /></td></tr>`)}</tbody></table></div>
    <p class="muted">At least 3 different loads with their velocity are needed. Empty rows are ignored.</p>
    <button type="button" class="secondary" disabled=${rows.length >= FV_MAX_POINTS} onClick=${() => setRows(rows.concat([{ load: '', velocity: '' }]))}>Add load</button>
    <button type="submit" disabled=${busy}>${editing ? 'Save correction' : 'Save profile'}</button>
    ${editing ? html` <button type="button" class="secondary" onClick=${() => { setInitial(null); onDone(); }}>Cancel</button>` : null}<${Msg} msg=${msg} /></form>`;
}

function ReferenceEditor({ reference, onDone }) {
  const { db } = useApp();
  const { msg, busy, run } = useRunner();
  const [rows, setRows] = useState(rowsOf(reference));
  const setRow = (i, k) => (e) => setRows(rows.map((r, j) => (j === i ? { ...r, [k]: e.target.value } : r)));
  const save = run(async () => {
    const pts = rows.map((r) => ({ load: r.load, velocity: r.velocity })).filter((r) => r.load !== '' || r.velocity !== '');
    const clean = referenceFrom(pts.map((r) => ({ load: Number(String(r.load).replace(',', '.')), velocity: Number(String(r.velocity).replace(',', '.')) })));
    if (clean === FV_REFERENCE_DEFAULT && pts.length) throw new Error('The reference needs at least 2 valid points (load and velocity > 0).');
    await setSetting(db, 'fvReference', clean); onDone();
  }, 'Reference saved.');
  return html`<details><summary>«Balanced» reference line (the one from your Excel by default)</summary>
    <div class="table-wrap"><table><caption>Reference points</caption><thead><tr><th>Load (kg)</th><th>MPV (m/s)</th></tr></thead>
      <tbody>${rows.map((r, i) => html`<tr key=${i}><td><input aria-label=${`Reference load ${i + 1}`} inputmode="decimal" value=${r.load} onInput=${setRow(i, 'load')} /></td><td><input aria-label=${`Reference velocity ${i + 1}`} inputmode="decimal" value=${r.velocity} onInput=${setRow(i, 'velocity')} /></td></tr>`)}</tbody></table></div>
    <p class="muted">Es una referencia fija, igual para todos los jugadores (como en tu Excel); no depende de la masa corporal.</p>
    <button type="button" class="secondary" disabled=${rows.length >= FV_MAX_POINTS} onClick=${() => setRows(rows.concat([{ load: '', velocity: '' }]))}>Add point</button>
    <button type="button" disabled=${busy} onClick=${save}>Save reference</button>
    <button type="button" class="secondary" onClick=${async () => { await clearSetting(db, 'fvReference'); onDone(); }}>Back to the one from your Excel</button><${Msg} msg=${msg} /></details>`;
}

// Ejercicio de referencia. De él salen DOS cosas que van juntas: la velocidad mínima del 1RM (MVT) y la ecuación de grupo %1RM ← velocidad. Es una
// propiedad del EJERCICIO, no de cada sesión, así que se guarda una sola para todo el dashboard y se aplica igual a todos los jugadores (30/11/2026).
function EjercicioRefEditor({ ejer, onDone }) {
  const { db } = useApp();
  const { msg, busy, run } = useRunner();
  const elegir = run(async (clave) => { await setSetting(db, 'fvEjercicioRef', clave); onDone(); }, 'Reference exercise saved.');
  return html`<details class="notas"><summary>Reference exercise · now <strong>${ejer.label}</strong> (MVT ${nf(ejer.mvt, 2)} m/s)</summary>
    <p class="muted">The <strong>MVT</strong> is the velocity at which an exercise’s 1RM moves: the load the player’s line predicts at that velocity is their <strong>estimated 1RM</strong>. The <strong>equation</strong> does the opposite: it says which %1RM each velocity corresponds to, according to a published sample. Both are specific to the exercise and to its depth, and <strong>choosing wrong here is the most expensive mistake on this screen</strong>: comparing a half squat against the reference of a deep squat invents a «deficit with light loads» that does not exist.</p>
    <div class="table-wrap"><table><caption>Published references, with mean propulsive velocity (MPV), which is the one this dashboard stores</caption>
      <thead><tr><th>Exercise</th><th class="num">MVT (m/s)</th><th>%1RM ← MPV equation</th><th>Study protocol</th><th></th></tr></thead>
      <tbody>${EJERCICIOS_REF.map((r) => html`<tr key=${r.clave} class=${r.clave === ejer.clave ? 'grupo-ini' : ''}>
        <th scope="row">${r.label}</th>
        <td class="num">${nf(r.mvt, 2)} <span class="muted">± ${nf(r.sd, 2)}</span></td>
        <td class="muted">${r.cuad ? `${nf(r.cuad[0], 3)}·v² ${r.cuad[1] < 0 ? '−' : '+'} ${nf(Math.abs(r.cuad[1]), 2)}·v + ${nf(r.cuad[2], 1)}` : `${nf(r.lin[0], 3)}·v + ${nf(r.lin[1], 2)}`} <small class="cell-date">R² ${nf(r.r2, 3)} · valid up to ${nf(r.vmax, 2)} m/s</small></td>
        <td class="muted">${r.protocolo}<br /><a href=${`https://doi.org/${r.doi}`} target="_blank" rel="noopener">${r.fuente}</a></td>
        <td>${r.clave === ejer.clave ? html`<span class="muted">en uso</span>` : html`<button type="button" class="secondary" disabled=${busy} onClick=${() => elegir(r.clave)}>Usar</button>`}</td></tr>`)}</tbody></table></div>
    <p class="muted">Located through PubMed. Both Conceição studies use a <strong>3–4 s pause</strong> between the descent and the ascent to remove the rebound: if your test goes down and straight back up, your velocities will be somewhat higher and the equation will tend to <strong>underestimate</strong> the %1RM. They are small samples (n = 15) or from another population (n = 80 trained men): take them as guidance, not as a universal constant.</p>
    <button type="button" class="secondary" disabled=${busy} onClick=${async () => { await clearSetting(db, 'fvEjercicioRef'); onDone(); }}>Back to «${EJERCICIOS_REF.find((e) => e.clave === EJERCICIO_REF_DEFAULT).label}»</button><${Msg} msg=${msg} /></details>`;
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
  return html`<div class="table-wrap"><table><caption>1RM estimated by the group equation for «${ejer.label}» (${ejer.fuente}), load by load</caption>
    <thead><tr><th>Load (kg)</th><th class="num">MPV (m/s)</th><th class="num">%1RM per the equation</th><th class="num">1RM it implies</th></tr></thead>
    <tbody>${r.filas.map((f) => html`<tr key=${f.load} class=${f.fuera ? 'excluded' : ''}>
      <th scope="row">${nf(f.load, 1)}</th><td class="num">${nf(f.velocity, 3)}</td>
      <td class="num">${f.pct === null ? '—' : `${nf(f.pct, 1)} %`}${f.fuera ? html` <span class="muted">outside the range of the equation</span>` : null}</td>
      <td class="num">${f.rm1 === null || f.fuera ? '—' : `${nf(f.rm1, 1)} kg`}</td></tr>`)}</tbody></table></div>
    <dl class="stats">
      <div><dt>1RM from the player's own line</dt><dd>${nf(fit.rm1, 1)} kg <span class="muted">at ${nf(fit.mvt, 2)} m/s, from their data alone</span></dd></div>
      <div><dt>1RM from the group equation</dt><dd>${nf(r.media, 1)} kg <span class="muted">mean of ${r.n} load(s) · median ${nf(r.mediana, 1)} · entre ${nf(r.min, 1)} y ${nf(r.max, 1)}</span></dd></div>
      <div><dt>Difference between the two</dt><dd>${dif >= 0 ? '+' : '−'}${nf(Math.abs(dif), 1)} kg <span class="muted">${nf(Math.abs(difPct), 1)} %</span></dd></div>
      <div><dt>Agreement across loads</dt><dd>${nf(r.dispersion, 1)} kg <span class="muted">between the load implying the highest and the lowest 1RM</span></dd></div>
    </dl>
    <p class=${grande ? 'status warn' : 'muted'} role=${grande ? 'status' : undefined}>${grande
      ? `The two methods differ by ${nf(Math.abs(difPct), 0)} %. That is not a computation error: it means the shape of this player's curve does not resemble that of the reference sample. Before reading it as a deficit, check that the reference exercise chosen really is the one you do (depth and pause included).`
      : `The two methods agree within ${nf(Math.abs(difPct), 0)} %, and the ${r.n} loads agree within a margin of ${nf(r.dispersion, 1)} kg. That is what to expect when the reference exercise is the right one.`}</p>`;
}

function Comparacion({ data, cur, player }) {
  const rows = compareWithLaLiga({ profiles: data.allProfiles, players: data.players, anthropometry: data.allAnthro, playerId: player.id, current: cur, minN: data.minN, mvt: data.ejer.mvt });
  const d = (v, dec) => nf(v, Number.isFinite(dec) ? dec : Math.abs(v) >= 100 ? 0 : Math.abs(v) >= 10 ? 1 : 2);
  return html`<div class="table-wrap"><table><caption>Against La Liga (your database): one value per player, their most recent valid profile of the same exercise${cur.exercise ? ` («${cur.exercise}»)` : ' (no exercise stated)'}</caption>
    <thead><tr><th>Metric</th><th class="num">Player</th><th class="num">La Liga P50 (N)</th><th>Percentile</th></tr></thead>
    <tbody>${rows.map((r) => html`<tr key=${r.key}><th scope="row">${r.label}${r.unit ? html` <small class="cell-date">${r.unit}</small>` : null}</th>
      <td class="num">${r.value === null ? '—' : d(r.value, r.dec)}</td><td class="num">${r.ev && r.ev.p50 !== null ? `${d(r.ev.p50, r.dec)} (${r.ev.n})` : r.ev ? `— (${r.ev.n})` : '—'}</td>
      <td>${!r.ev ? html`<span class="muted">No data</span>` : r.ev.band !== null ? html`<span class=${'band band-' + BANDS[r.ev.band].key + ' nu-ref-liga'} title=${`${BANDS[r.ev.band].name} (P${BANDS[r.ev.band].range})${r.ev.positional ? ' · colour from the position in La Liga (no better/worse direction)' : ''}`}>${nf(r.ev.percentilePerf, 0)}</span>` : r.ev.percentileStat !== null ? html`<span title=${r.direction === null ? 'The slope has no «better» or «worse»: statistical percentile only, no colour' : ''}>P${nf(r.ev.percentileStat, 0)} statistical (no colour)</span>` : html`<span class="muted">${r.ev.reason}</span>`}</td></tr>`)}</tbody></table></div>
    <details class="notas"><summary>How the percentile is computed</summary><p class="muted">Percentile by mid-rank, without the player themselves, with the minimum sample from your percentile settings. The four metrics carry colour, with «higher is better». The <strong>estimated 1RM</strong> is computed for every player with the <strong>same minimum velocity (MVT)</strong>: if each profile used its own, the percentile would compare apples with oranges. The slope no longer enters here (30/11/2026): it has no «better» or «worse» and, being Vo ÷ Fo, a stronger player has a lower one without being «more of a strength athlete».</p></details>`;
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
  return html`<${Card} titulo="Load-velocity profile (VBT)" id="fv">
    ${sinTest.length ? html`<p class="status warn" role="status">${sinTest.length === 1 ? 'There is one saved profile with no test assigned' : `There are ${sinTest.length} saved profiles with no test assigned`} (they were saved before a test could be chosen). It is not shown in any test until you say which one it belongs to.${sinTest.map((p) => html` <button type="button" class="secondary" key=${p.id} onClick=${async () => { try { await asignarFvProfile(db, p.id, test.id); setSel(p.id); reload(); } catch (e) { setMsg({ level: 'fail', text: e.message }); } }}>Assign the one from ${fmtDay(p.date)}${p.exercise ? ` (${p.exercise})` : ''} to «${dn(test.name)}»</button>`)}</p>` : null}
    ${cur ? html`
      ${profiles.length > 1 ? html`<label>Perfil <select value=${cur.id} onChange=${(e) => { setSel(Number(e.target.value)); setConfirmDel(null); }}>${profiles.map((p) => html`<option key=${p.id} value=${p.id}>${fmtDay(p.date)}${p.exercise ? ` · ${p.exercise}` : ''}</option>`)}</select></label>` : null}
      ${/* 30/11/2026, pedido del usuario: superponer en el mismo gráfico las curvas de varias fechas del mismo jugador, cada una con su fecha. El
           perfil elegido va siempre el primero y en blanco; los marcadores de 1RM y potencia óptima solo se dibujan para ese, porque con varias
           fechas a la vez el gráfico se llena de puntos y deja de leerse. */ ''}
      ${profiles.length > 1 ? html`<fieldset class="modes"><legend>Overlay other dates</legend>
        ${profiles.filter((p) => p.id !== cur.id).map((p) => html`<label class="check" key=${p.id}><input type="checkbox" checked=${sobre.includes(p.id)}
          onChange=${(e) => setSobre(e.target.checked ? sobre.concat([p.id]) : sobre.filter((x) => x !== p.id))} /> ${fmtDay(p.date)}${p.exercise ? ` · ${p.exercise}` : ''}</label>`)}
        ${sobre.length ? html`<button type="button" class="secondary" onClick=${() => setSobre([])}>Clear all</button>` : null}
      </fieldset>` : null}
      ${fit.points?.length ? html`<${FvChart} canvasRef=${canvasRef} config=${fvChartConfig({ series, reference, name: `${playerLabel(player)}${cur.exercise ? ' · ' + cur.exercise : ''}` })} label=${`Relación carga-velocidad de ${playerLabel(player)} el ${fmtDay(cur.date)}: ${fit.points.map((p) => `${p.load} kg ${nf(p.velocity)} m/s`).join(', ')}`} />
        <div class="actions"><button type="button" class="secondary" onClick=${() => canvasRef.current?.toBlob((b) => (b ? downloadBlob(b, `perfil-carga-velocidad-${playerLabel(player)}-${cur.date}.png`.replace(/[^\w.-]+/g, '_')) : setMsg({ level: 'fail', text: 'The image could not be created.' })))}>Download image (PNG)</button></div>` : null}
      <p class=${'fv-conclusion' + (fit.ok ? '' : ' sint')} role="status" title="Thresholds from your Excel; the slope also depends on the strength level, so this is not a validated classification"><span class="fv-conclusion-rot">Profile conclusion</span><strong>${classText(fit.class)}</strong> <span class="muted">(classification from your Excel, not validated)</span></p>
      ${fit.ok ? null : html`<p class="status fail" role="status">${fit.reason}</p>`}
      ${avisos.map((a, i) => html`<p class="status warn" role="status" key=${i}>${a}</p>`)}
      ${Number.isFinite(fit.fo) ? html`<dl class="stats">
        ${/* 30/11/2026, pedido del usuario: el 1RM estimado al frente, y Fo y Vo con la glosa que le gustaba del otro dashboard (L0 y V0). */ ''}
        <div><dt>1RM estimated (kg)</dt><dd>${nf(fit.rm1, 1)} <span class="muted">at ${nf(fit.mvt, 2)} m/s (MVT)${fit.rm1EsFdm ? ' · it is the same number as the MVT, because they use the same velocity' : ''}</span></dd></div>
        <div><dt>Fo (kg)</dt><dd>${nf(fit.fo, 1)} <span class="muted">theoretical load at 0 m/s</span></dd></div>
        <div><dt>Vo (m/s)</dt><dd>${nf(fit.vo, 3)} <span class="muted">theoretical velocity with no load</span></dd></div>
        <div><dt>Slope (−a × 1000)</dt><dd>${nf(fit.slope, 2)}</dd></div>
        <div><dt>FDM (${nf(fit.fdmVelocity, 2)} m/s) (kg)</dt><dd>${nf(fit.fdm, 1)}</dd></div>
        <div><dt>Relative force (Fo ÷ mass)</dt><dd>${fit.relativeForce === null ? '—' : nf(fit.relativeForce, 2)} <span class="muted">${mass ? (mass.reference ? `(reference weight ${nf(mass.kg, 1)} kg)` : `(${nf(mass.kg, 1)} kg measured on ${fmtDay(mass.date)}${mass.daysAway ? `, ${mass.daysAway} days away` : ''})`) : '(no player mass: add a measurement or their reference weight)'}</span></dd></div>
        ${/* La unidad faltaba y se leía como kilos: 80,9 NO es una carga, es una potencia (kg·m/s). La carga a la que ocurre es Fo ÷ 2. */ ''}
        <div><dt>Optimal power (Fo × Vo ÷ 4)</dt><dd>${nf(fit.pmax, 1)} <span class="muted">kg·m/s = ${nf(fit.pmaxW, 0)} W · with ${nf(fit.pmaxLoad, 1)} kg a ${nf(fit.pmaxVel, 2)} m/s</span></dd></div>
        <div><dt>Heaviest load tested</dt><dd>${nf(fit.cargaPesada, 1)} kg <span class="muted">${nf(fit.velPesada, 2)} m/s · ${nf(fit.pctPesada, 0)} % of the estimated 1RM</span></dd></div>
        <div><dt>Fo extrapolation</dt><dd>${nf(fit.extrapolacionFo, 0)} % <span class="muted">over the heaviest load tested (${nf(fit.cargaPesada, 0)} kg)</span></dd></div>
        <div><dt>R² · loads</dt><dd>${nf(fit.r2, 3)} · ${fit.n}</dd></div></dl>` : null}
      ${fit.ok ? html`<${SegundoMetodo} fit=${fit} ejer=${data.ejer} />` : null}
      ${fit.ok ? html`<${Comparacion} data=${data} cur=${cur} player=${player} />` : null}
      <div class="table-wrap"><table><caption>Loads of the profile from ${fmtDay(cur.date)}${cur.exercise ? ` (${cur.exercise})` : ''}</caption><thead><tr><th>Load (kg)</th><th class="num">MPV (m/s)</th><th class="num">Potencia externa (W)</th></tr></thead>
        <tbody>${fit.points.map((p) => html`<tr key=${p.load}><th scope="row">${nf(p.load, 1)}</th><td class="num">${nf(p.velocity, 3)}</td><td class="num">${nf(p.load * 9.81 * p.velocity, 1)}</td></tr>`)}</tbody></table></div>
      <p class="actions"><button type="button" class="secondary" onClick=${() => { setEditId(cur.id); setConfirmDel(null); }}>Correct this profile…</button>
        ${confirmDel === cur.id ? html` <button type="button" class="danger" onClick=${async () => { try { await deleteFvProfile(db, cur.id); setSel(null); setConfirmDel(null); reload(); } catch (e) { setMsg({ level: 'fail', text: e.message }); } }}>Confirm: delete this profile</button> <button type="button" class="secondary" onClick=${() => setConfirmDel(null)}>Cancel</button>` : html` <button type="button" class="secondary" onClick=${() => setConfirmDel(cur.id)}>Delete…</button>`}</p><${Msg} msg=${msg} />
      ${profiles.length > 1 ? html`<div class="table-wrap"><table><caption>Profile history</caption><thead><tr><th>Date</th><th>Exercise</th><th class="num">Fo (kg)</th><th class="num">Slope</th><th>Profile</th></tr></thead>
        <tbody>${profiles.map((p) => { const x = fitLoadVelocity(p.points, { fdmVelocity: p.fdmVelocity }); return html`<tr key=${p.id}><th scope="row">${fmtDay(p.date)}</th><td>${p.exercise || '—'}</td><td class="num">${nf(x.fo, 1)}</td><td class="num">${nf(x.slope, 2)}</td><td>${classText(x.class)}</td></tr>`; })}</tbody></table></div>` : null}`
      : html`<p class="muted">This player has no load-velocity profiles for this test yet. Enter one by hand or load it from your Excel («CARGA» and «VMP» rows).</p>`}
    ${editId !== null && editing ? html`<${FvForm} key=${'e' + editId} player=${player} test=${test} editing=${editId} initial=${editing} setInitial=${() => {}} onDone=${done} />` : html`<${FvForm} key=${'n' + profiles.length} player=${player} test=${test} editing=${null} initial=${null} setInitial=${() => {}} onDone=${() => { setSel(null); reload(); }} />`}
    <${ReferenceEditor} key=${'r' + tick} reference=${reference} onDone=${reload} />
    <${EjercicioRefEditor} key=${'m' + tick} ejer=${data.ejer} onDone=${reload} />
    <details class="notas"><summary>Method</summary><p class="muted"><strong>Method:</strong> least-squares line velocity = a × load + b with ≥ 3 different loads; Fo = −b/a (kg), Vo = b (m/s), slope = −a × 1000, FDM = the load at which the velocity reaches the FDM velocity, optimal power = Fo × Vo ÷ 4. The profile thresholds (slope ≥ 13,1 Moderate VELOCITY; ≥ 11,1 Slight VELOCITY; ≥ 9 BALANCED; ≥ 7 Slight FORCE; ≥ 1 Moderate FORCE) and the Balanced line are those of your Excel; they are not checked against a published source. The slope is V0 ÷ L0, so it depends on the level of strength as well as on the orientation: a stronger player has a lower slope without being «more of a strength athlete». Fo and Vo are extrapolations; the further from the loads tested, the less reliable. Your Excel computes «Vo» as a + b (velocity with 1 kg); here it is the intercept, and the difference with Ansu is 0,7 %.</p><p class="muted"><strong>Estimated 1RM (30/11/2026):</strong> it is the load this same line predicts at the <strong>minimum velocity threshold of the 1RM (MVT)</strong>, the velocity at which a 1RM moves in that exercise. With the default MVT (0,33 m/s, half squat) it coincides with the FDM, because it is the same sum at the same velocity. It uses no group equation: it comes only from this player’s loads, so it does not depend on them resembling any sample. In exchange, it is an <strong>extrapolation</strong>: the further the heaviest load tested sits from the MVT, the less reliable. That is why the %1RM the test reached is shown, with a warning if it does not get past 85 %.</p><p class="muted"><strong>Optimal power:</strong> Fo × Vo ÷ 4 is in <strong>kg·m/s</strong>, not in kilos; in watts it is that kg·m/s × 9,81. The <strong>load</strong> at which it is reached is Fo ÷ 2, and the velocity Vo ÷ 2. They are three different numbers and before only the first was shown, with no unit.</p></details>
  <//>`;
}
