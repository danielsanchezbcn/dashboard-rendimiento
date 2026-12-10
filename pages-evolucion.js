// pages-evolucion.js — fase 5a: resultados del jugador por bloque, gráfico de evolución (G1), asimetría (G5) y gestión de sesiones.
import './fuentes.js';
import { html, useState, useEffect, useRef, Chart } from './libs.js';
import { useApp } from './context.js';
import { Card, Desplegable, Msg, useLoad, useRunner, agruparFiltros, SelectorVariable } from './componentes.js';
import { fmtDay, todayIso } from './fechas.js';
import { addManualLoad, LOAD_VARIABLE_NAMES, RM_MISMA_CARGA } from './isohold.js';
import { addManualSession, admiteAltaManual, variablesAltaManual } from './alta-manual.js';
import { escalaDe, gradosDeEscala, etiquetaValor, ESCALA_TOBILLO } from './hip.js';
import { testHip } from './hip-excel.js';
import { GRUPOS_NME } from './catalogo-inicial.js';
import { admiteTexto } from './ely.js';
import { PanelEly, PanelToeTouch, RejillaEly } from './pages-ely.js';
import { RejillaCadera, PanelCadera, RejillaTobillo, PanelTobillo } from './pages-hip.js';
import { UMBRAL_TOBILLO, UMBRAL_ASIMETRIA_CM } from './tobillo.js';
import { listCatalog, SIDES } from './catalogo.js';
import { replaceQuery, buildHash } from './rutas.js';
import { Migas, KEEP, NotaRelativa } from './pages-test.js';
import { RelacionTest, OrzTest, RatioTest } from './pages-relaciones.js';
import { PanelPerimetros, PanelRatioIso } from './pages-isoperim.js';
import { esIsoConPerimetros } from './iso-perimetros.js';
import { expandRelative, isViewable, hasData, orderVars, isRelative, defaultVar, prefiereRsi, variableDefectoDe } from './relativos.js';
import { PercentilesPanel, useRefData, refContext } from './pages-percentiles.js';
import { positionOnDate } from './posiciones.js';
import { withReferenceWeights } from './relaciones.js';
import { isAsymVariable, asymText, esDiferenciaAbsoluta, unidadAsimetria } from './catalogo.js';
import { signoDominancia } from './dominancia.js';
import { AsimTexto } from './asim-ui.js';
import { Deficits } from './pages-deficits.js';
import { CompositeProfile } from './pages-composite.js';
import { LoadMonitoring } from './pages-fatiga.js';
import { PanelAsimetrias } from './pages-asimetrias.js';
import { BloquesCohenCmj } from './pages-cohen.js';
import { buildSeries, personalAverage, personalBestFor, currentResult, asymmetrySeries, asymmetryValueSeries, setSessionExcluded, deleteSessionPermanently, correctSession } from './evolucion.js';
import { playerLabel, nameMatchesPlayer } from './jugadores.js';
import { findNatera, NATERA_HEX } from './natera.js';
import { PAL, colorLado, colorLadoSuave } from './colores.js';
import { buildReference, rangoGlobal, ejeLongitudinal } from './percentiles.js';
import { Copiable } from './copiar.js';
import { RadarPanel } from './pages-radar.js';
import { Angulos } from './pages-angulos.js';
import { NormativeBenchmarking } from './pages-normativo.js';
import { NormativoUnificado, parejaNormativa } from './pages-normativo-unificado.js';
import { dn, mismoTest } from './nombres.js';

const nf = (n, d = 2) => (n === null || n === undefined ? '—' : Number(n).toLocaleString('es-ES', { maximumFractionDigits: d }));
// Etiqueta de una variable en los selectores (el de arriba y los que hay bajo cada título): nombre, unidad si no viene ya en el nombre, y «I/D» si tiene dos lados.
const varLabel = (v) => `${dn(v.name)}${v.unit && !v.name.includes(`(${v.unit})`) ? ` (${v.unit})` : ''}${v.sides === 'LR' ? ' · I/D' : ''}`;
const dayNum = (iso) => Date.parse(iso + 'T00:00:00Z') / 86400000;
const dayFromNum = (n) => new Date(n * 86400000).toISOString().slice(0, 10);

// Colores del tema actual (variables CSS): el gráfico se vuelve a crear si cambia el tema del sistema.
const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
function useTheme() {
  const [n, setN] = useState(0);
  useEffect(() => {
    const m = window.matchMedia?.('(prefers-color-scheme: dark)');
    const f = () => setN((x) => x + 1);
    m?.addEventListener?.('change', f);
    return () => m?.removeEventListener?.('change', f);
  }, []);
  return n;
}

// Gráfico con Chart.js (solo líneas/puntos/barras, D20) con el aspecto de los informes del usuario (fondo oscuro, colores de colores.js).
// `build` recibe los colores y devuelve la configuración. Clic sobre el gráfico: copiar imagen.
function Grafico({ build, label, deps, nombre = 'grafico', alto, onPoint = null }) {
  const ref = useRef(null);
  const hit = useRef(null); // un clic sobre un punto selecciona la medida y no abre el menú de copiar
  useEffect(() => {
    if (!ref.current || !Chart) return undefined;
    const colors = { text: PAL.texto, muted: PAL.texto, line: PAL.rejilla, accent: PAL.jugador, ok: PAL.texto, fail: PAL.jugador, warn: PAL.texto };
    let chart;
    try {
      const cfg = build(colors);
      if (onPoint) {
        const punto = (els) => { const x = els.find((el) => cfg.data.datasets[el.datasetIndex].side && cfg.data.datasets[el.datasetIndex].data[el.index]?.p); return x ? { side: cfg.data.datasets[x.datasetIndex].side, p: cfg.data.datasets[x.datasetIndex].data[x.index].p } : null; };
        cfg.options.interaction = { mode: 'nearest', intersect: true };
        cfg.options.onClick = (e, els) => { const pt = punto(els); if (pt) onPoint(pt.side, pt.p); };
        hit.current = { punto, cfg };
        cfg.options.onHover = (e, els) => { if (e.native?.target) e.native.target.style.cursor = punto(els) ? 'pointer' : 'default'; };
      }
      chart = new Chart(ref.current, cfg);
      if (hit.current) hit.current.chart = chart;
    } catch (e) { /* sin gráfico: la tabla de datos sigue disponible */ }
    return () => chart?.destroy();
  }, [...deps]);
  return html`<${Copiable} nombre=${nombre} omitir=${(e) => !!(onPoint && hit.current?.chart && hit.current.punto(hit.current.chart.getElementsAtEventForMode(e, 'nearest', { intersect: true }, false)))}><div class="chart-box doc" style=${alto ? `height:${alto}` : ''}><canvas ref=${ref} role="img" aria-label=${label}></canvas></div><//>`;
}

const baseOptions = (c, unit, yMin, yMax) => ({
  responsive: true, maintainAspectRatio: false, animation: false,
  plugins: { legend: { labels: { color: c.text, usePointStyle: false, boxWidth: 28 } }, tooltip: { callbacks: { title: (items) => fmtDay(dayFromNum(items[0].parsed.x)) } } },
  scales: {
    x: { type: 'linear', ticks: { color: c.muted, maxTicksLimit: 8, callback: (v) => fmtDay(dayFromNum(v)) }, grid: { color: c.line } },
    y: { min: yMin, max: yMax, title: { display: !!unit, text: unit ?? '', color: c.muted }, ticks: { color: c.muted }, grid: { color: c.line } },
  },
});

// Gráfico único con los dos lados (azul = izquierda, naranja = derecha): sesiones, Personal Average (discontinua) y Personal Best (punteada).
function lineConfig(c, { sides, series, unit, yMin, yMax, refLines = [], info, sel = [], relleno = true }) {
  const lr = sides.length === 2;
  const sfx = (sd) => (lr ? ` (${sd})` : '');
  const all = sides.flatMap((sd) => series[sd].valid.map((p) => dayNum(p.date)));
  const x0 = all.length ? Math.min(...all) : 0, x1 = all.length ? Math.max(...all) : 1;
  const datasets = [];
  for (const sd of sides) {
    const col = colorLado(sd);
    datasets.push({ side: sd, label: `Session average${sfx(sd)}`, data: series[sd].valid.map((p) => ({ x: dayNum(p.date), y: p.value, p })), borderColor: col, backgroundColor: col, pointRadius: series[sd].valid.map((p) => (sel.includes(sd + ':' + p.sessionId) ? 9 : 4)), pointBorderColor: series[sd].valid.map((p) => (sel.includes(sd + ':' + p.sessionId) ? '#FFFFFF' : col)), pointBorderWidth: series[sd].valid.map((p) => (sel.includes(sd + ':' + p.sessionId) ? 3 : 1)), hitRadius: 12, tension: 0, borderWidth: 2 });
    if (series[sd].excluded.length) datasets.push({ label: `Excluded session${sfx(sd)}`, data: series[sd].excluded.map((p) => ({ x: dayNum(p.date), y: p.value })), showLine: false, borderColor: PAL.texto, backgroundColor: 'transparent', pointStyle: 'crossRot', pointRadius: 6, borderWidth: 2 });
    // el Personal Best no se dibuja como línea (es el punto más alto) y el Personal Average solo si se marca entre las líneas de referencia (10/11/2026)
  }
  // 29/11/2026, pedido del usuario: el hueco entre las dos piernas se rellena con el color de la que va por ENCIMA, en tono suave. Es una sola
  // superficie entre las dos líneas: donde la izquierda va arriba se tiñe de azul y donde va arriba la derecha, de naranja. Se monta sobre la serie
  // de la izquierda, con la de la derecha como objetivo (`fill.target`), y los índices se buscan por el lado y no por su posición en el array: entre
  // una serie y otra puede haberse colado la de las sesiones excluidas. Sin dos piernas no hay hueco que rellenar y no se toca nada.
  if (relleno && lr) {
    const idx = (sd) => datasets.findIndex((d) => d.side === sd);
    const iL = idx('L'), iR = idx('R');
    // `above` es el área en la que ESTA serie (la izquierda) queda por encima del objetivo (la derecha); `below`, al revés. Así cada zona lleva el
    // color de la pierna que la domina, que es lo que se quiere leer de un vistazo.
    if (iL >= 0 && iR >= 0) datasets[iL].fill = { target: iR, above: colorLadoSuave('L'), below: colorLadoSuave('R') };
  }
  refLines.forEach((r) => datasets.push({ label: r.label, data: [{ x: x0, y: r.value }, { x: x1 === x0 ? x0 + 1 : x1, y: r.value }], borderColor: r.color, borderDash: r.dash, pointRadius: 0, borderWidth: r.w, fill: false }));
  const o = baseOptions(c, unit, yMin, yMax);
  o.plugins.tooltip.callbacks.label = (it) => {
    const p = it.raw?.p;
    return p ? `${it.dataset.label}: ${nf(p.value)} ${unit ?? ''} · ${p.reps ?? '?'} reps` : `${it.dataset.label}: ${nf(it.parsed.y)} ${unit ?? ''}`;
  };
  o.plugins.tooltip.callbacks.afterLabel = (it) => (it.raw?.p && info ? info(it.raw.p.value) : []); // percentil de La Liga y zona de la Premier League del punto
  return { type: 'line', data: { datasets }, options: o };
}

const numIn = (t) => { const x = String(t ?? '').trim(); return x === '' ? null : Number(x.replace(',', '.')); };

// Corrección de una sesión guardada: sustituye fecha, hora, valores de ESTA variable y repeticiones en la misma fila (no crea otra sesión).
function FormCorregir({ s, variable, done, cancel }) {
  const { db } = useApp();
  const { msg, busy, run } = useRunner();
  const sides = variable.sides === 'LR' ? ['L', 'R'] : ['S'];
  const [f, setF] = useState(() => ({
    date: s.date, time: s.time ?? '',
    ...Object.fromEntries(sides.map((sd) => ['v' + sd, String(s.values?.[variable.id]?.[sd] ?? '').replace('.', ',')])),
    ...Object.fromEntries(sides.map((sd) => ['r' + sd, String((sd === 'S' ? s.reps?.total : s.reps?.[sd]) ?? '')])),
  }));
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const name = { L: 'Left', R: 'Right', S: 'Valor' };
  const save = run(async () => {
    const values = { [variable.id]: Object.fromEntries(sides.filter((sd) => sd in (s.values?.[variable.id] ?? {})).map((sd) => [sd, numIn(f['v' + sd])])) };
    for (const sd of Object.keys(values[variable.id])) if (values[variable.id][sd] === null || Number.isNaN(values[variable.id][sd])) throw new Error('Escribe un número en cada valor.');
    const reps = {};
    for (const sd of sides) { const k = sd === 'S' ? 'total' : sd; const x = numIn(f['r' + sd]); if (Number.isNaN(x)) throw new Error('Las repeticiones deben ser un número entero.'); if (x !== null || k in (s.reps ?? {})) reps[k] = x; }
    await correctSession(db, s.id, { date: f.date, time: f.time, values, reps });
    done();
  });
  return html`<form class="inline-form" role="group" aria-label="Corregir sesión" onSubmit=${save}>
    <p><strong>Corregir esta sesión</strong>: sustituye los datos guardados (no se crea otra sesión). Queda anotado en el registro de auditoría qué campos cambian, sin los valores.</p>
    <label>Fecha <input type="date" value=${f.date} onInput=${set('date')} required /></label>
    <label>Hora (opcional) <input type="time" value=${f.time} onInput=${set('time')} /></label>
    ${sides.map((sd) => html`<label key=${'v' + sd}>${name[sd]} (${dn(variable.name)}${variable.unit ? `, ${variable.unit}` : ''}) <input inputmode="decimal" value=${f['v' + sd]} onInput=${set('v' + sd)} /></label>`)}
    ${sides.map((sd) => html`<label key=${'r' + sd}>Repeticiones${sides.length === 2 ? ' ' + name[sd].toLowerCase() : ''} <input inputmode="numeric" value=${f['r' + sd]} onInput=${set('r' + sd)} /></label>`)}
    <${Desplegable} titulo="Sobre las repeticiones"><p class="muted">Cambiar las repeticiones modifica el peso de la sesión en el Personal Average. Solo se corrige la variable que estás viendo; las demás variables de la sesión no cambian.</p><//>
    <button type="submit" disabled=${busy}>Guardar corrección</button> <button type="button" class="secondary" onClick=${cancel}>Cancelar</button><${Msg} msg=${msg} /></form>`;
}

function AccionesSesion({ s, player, test, reload, many, variable }) {
  const { db } = useApp();
  const [open, setOpen] = useState(null);
  const [reason, setReason] = useState('');
  const [cn, setCn] = useState(''); const [cd, setCd] = useState('');
  const { msg, busy, run } = useRunner();
  const done = () => { setOpen(null); reload(); };
  if (open === 'corregir') return html`<${FormCorregir} s=${s} variable=${variable} done=${done} cancel=${() => setOpen(null)} />`;
  if (open === 'excluir') return html`<div class="inline-form"><label>Motivo (opcional) <input value=${reason} onInput=${(e) => setReason(e.target.value)} /></label>
    <button type="button" disabled=${busy} onClick=${run(async () => { await setSessionExcluded(db, s.id, true, reason); done(); })}>Excluir (reversible)</button>
    <button type="button" class="secondary" onClick=${() => setOpen(null)}>Cancelar</button><${Msg} msg=${msg} /></div>`;
  if (open === 'eliminar') return html`<div class="inline-form" role="group" aria-label="Eliminación definitiva">
    <p><strong>Eliminar definitivamente</strong> la sesión de <em>${playerLabel(player)}</em> en <em>${dn(test.name)}</em> del <em>${fmtDay(s.date)}</em>${s.time ? ` (${s.time})` : ''}. No se borra ninguna otra sesión. Las copias de seguridad antiguas pueden conservarla.</p>
    <label>Escribe el nombre del jugador <input value=${cn} onInput=${(e) => setCn(e.target.value)} /></label>
    <label>Escribe la fecha (AAAA-MM-DD) <input value=${cd} onInput=${(e) => setCd(e.target.value)} placeholder=${s.date} /></label>
    <button type="button" class="danger" disabled=${busy || !nameMatchesPlayer(player, cn) || cd.trim() !== s.date} onClick=${run(async () => { await deleteSessionPermanently(db, s.id, { playerName: cn, date: cd }); done(); })}>Eliminar para siempre</button>
    <button type="button" class="secondary" onClick=${() => setOpen(null)}>Cancelar</button><${Msg} msg=${msg} /></div>`;
  return html`<span class="row-actions">
    ${s.status === 'excluded'
      ? html`<button type="button" class="secondary" disabled=${busy} onClick=${run(async () => { await setSessionExcluded(db, s.id, false); reload(); })}>Reincorporar</button>`
      : html`<button type="button" class="secondary" onClick=${() => setOpen('excluir')}>Excluir</button>`}
    ${variable && variable.kind !== 'derived' ? html`<button type="button" class="secondary" onClick=${() => setOpen('corregir')}>Corregir…</button>` : null}
    <button type="button" class="secondary" onClick=${() => setOpen('eliminar')}>Eliminar…</button></span>`;
}

function TablaSesiones({ sessions, vars, variable, player, test, reload }) {
  const lr = variable.sides === 'LR';
  const sorted = [...sessions].sort((a, b) => (b.date + (b.time || '')).localeCompare(a.date + (a.time || '')) || b.id - a.id);
  const cell = (s, side) => { const v = s.values?.[variable.id]?.[side]; return Number.isFinite(v) ? (isAsymVariable(variable) ? html`<${AsimTexto} pct=${v} />` : nf(v)) : '—'; };
  const reps = (s, side) => (side === 'S' ? s.reps?.total : s.reps?.[side]) ?? '—';
  // 26/11/2026: el listado de sesiones pasa a ser un apartado con su encabezado, «Timeline», como el resto de la pantalla.
  return html`<section class="timeline"><h4 class="sec-titulo">Timeline</h4>
    <div class="table-wrap"><table><caption>Sesiones de ${dn(test.name)} · ${dn(variable.name)}${variable.unit ? ` (${variable.unit})` : ''}</caption>
    <thead><tr><th>Fecha</th>${lr ? html`<th>Left</th><th>Right</th><th>Rep. L / R</th>` : html`<th>Valor</th><th>Rep.</th>`}<th>Estado</th><th>Origen</th><th>Acciones</th></tr></thead>
    <tbody>${sorted.map((s) => html`<tr key=${s.id} class=${s.status === 'excluded' ? 'excluded' : ''}>
      <td>${fmtDay(s.date)}${s.time ? ` ${s.time}` : ''}</td>
      ${lr ? html`<td>${cell(s, 'L')}</td><td>${cell(s, 'R')}</td><td>${reps(s, 'L')} / ${reps(s, 'R')}</td>` : html`<td>${cell(s, 'S')}</td><td>${reps(s, 'S')}</td>`}
      <td>${s.status === 'excluded' ? html`Excluida${s.excludedReason ? `: ${s.excludedReason}` : ''}` : 'Válida'}${Array.isArray(s.mergedRows) ? ` · fusión de ${s.mergedRows.length} filas` : ''}</td>
      <td>${s.source ?? '—'}${s.synthetic ? ' (sintético)' : ''}</td>
      <td><${AccionesSesion} s=${s} player=${player} test=${test} reload=${reload} variable=${variable} /></td></tr>`)}</tbody></table></div>
  </section>`;
}

// Asimetría horizontal como en VALD: eje central en 0, azul (izquierda) hacia la izquierda y naranja (derecha) hacia la derecha, con la fecha en el eje vertical.
function asymConfig(c, asym, variable, deg = false) {
  // 30/11/2026, decisión del usuario («quiero todos alineados»): el gráfico marca el mismo lado dominante que las tablas. En las variables donde el
  // número más alto es el PEOR —movilidad, tiempo de contacto y demás «más bajo es mejor»— la barra se va hacia el lado bueno, no hacia el grande.
  // Las variables de asimetría de VALD se quedan como están: ahí el signo YA es el lado, no una calidad, y voltearlo sería mentir sobre la pierna.
  const sg = isAsymVariable(variable) ? 1 : signoDominancia(variable);
  const pct = (a) => a.pct * sg;
  const fmtA = (v, d = 1) => (deg ? `${nf(Math.abs(v), d)} °${Math.abs(v) < 0.05 ? '' : v > 0 ? ' R' : ' L'}` : asymText(v, d));
  const m = Math.max(1, ...asym.map((a) => Math.abs(a.pct))); const lim = Math.ceil(m * 1.35);
  const etiquetas = { id: 'etiquetasAsim', afterDatasetsDraw(ch) {
    const meta = ch.getDatasetMeta(0); const g = ch.ctx; g.save(); g.font = 'bold 12px sans-serif'; g.fillStyle = PAL.texto; g.textBaseline = 'middle';
    meta.data.forEach((bar, i) => { const v = pct(asym[i]); g.textAlign = v >= 0 ? 'left' : 'right'; g.fillText(deg ? `${nf(Math.abs(v), 1)} °` : `${nf(Math.abs(v), 1)} %`, bar.x + (v >= 0 ? 6 : -6), bar.y); });
    g.restore(); } };
  return { type: 'bar', plugins: [etiquetas], data: { labels: asym.map((a) => fmtDay(a.date)), datasets: [{ label: deg ? 'Asymmetry (°)' : 'Asymmetry (%)', data: asym.map(pct), backgroundColor: asym.map((a) => (pct(a) >= 0 ? PAL.der : PAL.izq)), barPercentage: 0.7 }] },
    options: { indexAxis: 'y', responsive: true, maintainAspectRatio: false, animation: false, layout: { padding: { right: 36, left: 4 } },
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: (it) => { const a = asym[it.dataIndex]; return `${fmtA(it.parsed.x)}${a.left === null || a.right === null ? '' : ` · L ${nf(a.left)} / R ${nf(a.right)} ${variable.unit ?? ''}`}`; } } } },
      scales: { x: { min: -lim, max: lim, title: { display: true, text: deg ? 'Interlimb asymmetry (°, right − left) · left ◄  ► right' : 'Interlimb asymmetry (%) · left ◄  ► right', color: PAL.texto }, ticks: { color: PAL.texto, callback: (v) => `${Math.abs(v)}` }, grid: { color: (ctx) => (ctx.tick.value === 0 ? PAL.texto : PAL.rejilla) } },
        y: { ticks: { color: PAL.texto }, grid: { display: false } } } } };
}

// Comparar dos medidas de un jugador (clic en dos puntos del gráfico o elección aquí). 26/11/2026, pedido del usuario: el cuadro deja de hacer
// análisis estadístico —fuera el valor de p, el intervalo de confianza, el cambio mínimo detectable y el cambio mínimo importante (SWC)— y pasa a
// enseñar las tres diferencias que se miran de verdad: entre las dos medidas elegidas, y la medida posterior frente al Personal Average y al
// Personal Best del jugador en esa variable y ese lado.
function CompararPanel({ variable, sides, series, cmp, setCmp, stats }) {
  const side = sides.includes(cmp.side) ? cmp.side : sides[0];
  const pts = series[side].valid;
  const pa = pts.find((p) => p.sessionId === cmp.a), pb = pts.find((p) => p.sessionId === cmp.b);
  const u = variable.unit ? ` ${variable.unit}` : '';
  const lbl = (p) => `${fmtDay(p.date)}${p.time ? ' ' + p.time : ''} · ${nf(p.value)}${u}`;
  const sideName = { L: 'Left', R: 'Right', S: 'Value' };
  let ant = null, pos = null;
  if (pa && pb && pa.sessionId !== pb.sessionId) [ant, pos] = (pa.date + pa.time) <= (pb.date + pb.time) ? [pa, pb] : [pb, pa];
  const sgn = (x) => (x > 0 ? '+' : x < 0 ? '−' : '') + nf(Math.abs(x));
  // Diferencia en valor y en porcentaje sobre la referencia. El porcentaje no se da si la referencia es 0 (sería una división por cero).
  const dif = (ref) => (ref == null || pos == null ? null : { d: pos.value - ref, pct: ref === 0 ? null : ((pos.value - ref) / Math.abs(ref)) * 100 });
  const celda = (x) => (x === null ? '—' : `${sgn(x.d)}${u}${x.pct === null ? '' : ` (${x.pct > 0 ? '+' : x.pct < 0 ? '−' : ''}${nf(Math.abs(x.pct), 1)} %)`}`);
  const st = stats?.[side] ?? null;
  const vPA = st?.pa?.defined ? st.pa.value : null;
  const vPB = st?.pb?.defined ? st.pb.value : null;
  return html`<section class="comparar"><h4 class="sec-titulo">Comparar dos medidas</h4>
    <${Desplegable} titulo="Cómo comparar dos puntos"><p class="muted">Pulsa dos puntos del gráfico (del mismo lado) o elígelos aquí. El cuadro muestra la diferencia entre las dos medidas y, además, la medida posterior frente al Personal Average y al Personal Best de este jugador en esta variable y este lado, calculados con las sesiones válidas del periodo y protocolo elegidos.</p><//>
    <div class="filters">
      ${sides.length === 2 ? html`<label>Lado <select value=${side} onChange=${(e) => setCmp({ side: e.target.value, a: null, b: null })}>${sides.map((sd) => html`<option key=${sd} value=${sd}>${sideName[sd]}</option>`)}</select></label>` : null}
      <label>Medida A <select value=${cmp.a ?? ''} onChange=${(e) => setCmp({ side, a: e.target.value ? Number(e.target.value) : null, b: cmp.b })}><option value="">Elige…</option>${pts.map((p) => html`<option key=${p.sessionId} value=${p.sessionId}>${lbl(p)}</option>`)}</select></label>
      <label>Medida B <select value=${cmp.b ?? ''} onChange=${(e) => setCmp({ side, a: cmp.a, b: e.target.value ? Number(e.target.value) : null })}><option value="">Elige…</option>${pts.map((p) => html`<option key=${p.sessionId} value=${p.sessionId}>${lbl(p)}</option>`)}</select></label>
      ${cmp.a != null || cmp.b != null ? html`<button type="button" class="secondary" onClick=${() => setCmp({ side, a: null, b: null })}>Quitar selección</button>` : null}
    </div>
    ${pa && pb && pa.sessionId === pb.sessionId ? html`<p class="status warn">Elige dos medidas distintas.</p>` : null}
    ${ant ? html`
      <div class="table-wrap"><table class="comparar-tabla"><caption>${dn(variable.name)}${sides.length === 2 ? ` · ${sideName[side]}` : ''}: ${fmtDay(ant.date)} → ${fmtDay(pos.date)}</caption><tbody>
        <tr><th scope="row">Medida anterior</th><td>${fmtDay(ant.date)}${ant.time ? ' ' + ant.time : ''}</td><td class="num">${nf(ant.value)}${u}</td></tr>
        <tr><th scope="row">Medida posterior</th><td>${fmtDay(pos.date)}${pos.time ? ' ' + pos.time : ''}</td><td class="num">${nf(pos.value)}${u}</td></tr>
        <tr class="grupo-ini"><th scope="row">Diferencia (${fmtDay(pos.date)}) vs (${fmtDay(ant.date)})</th><td class="muted">posterior − anterior</td><td class="num">${celda(dif(ant.value))}</td></tr>
        <tr><th scope="row">Diferencia (${fmtDay(pos.date)}) vs Personal Average</th><td class="muted">${vPA === null ? (st?.pa?.reason ?? 'sin Personal Average') : `Personal Average = ${nf(vPA)}${u}`}</td><td class="num">${celda(dif(vPA))}</td></tr>
        <tr><th scope="row">Diferencia (${fmtDay(pos.date)}) vs Personal Best</th><td class="muted">${vPB === null ? (st?.pb?.reason ?? 'sin Personal Best') : `Personal Best = ${nf(vPB)}${u}${st.pb.date ? ` · ${fmtDay(st.pb.date)}` : ''}`}</td><td class="num">${celda(dif(vPB))}</td></tr>
      </tbody></table></div>` : null}
  </section>`;
}

function PanelTest({ player, test, catalog, sessions, todas = [], omitted = {}, reload, q, setQ, positions = [], positionId = null }) {
  const refData = useRefData(test);
  // 6/12/2026 (pedido del usuario): CMJ y SL CMJ comparten UN SOLO cuadro Normative Benchmarking, el mismo en los dos tests. Hace falta también la
  // referencia del test compañero; el hook se llama SIEMPRE (con null en el resto de tests, donde no carga nada) porque no puede ir dentro de un `if`.
  const pareja = parejaNormativa(test, catalog);
  const refDataOtro = useRefData(pareja?.otro ?? null);
  const [cmp, setCmp] = useState({ varId: null, side: null, a: null, b: null });
  const protocols = catalog.protocols.filter((p) => p.testId === test.id);
  const vars = orderVars(catalog.variables.filter((v) => v.testId === test.id && isViewable(v) && hasData(v, sessions)));
  const proto = q.p ?? 'all';
  const from = q.from ?? '', to = q.to ?? '';
  const variable = vars.find((v) => String(v.id) === String(q.v)) ?? defaultVar(vars, sessions, prefiereRsi(test, catalog), variableDefectoDe(test));
  if (!variable) return html`<p class="muted">Este test no tiene variables con datos.</p>`;
  const varOpts = vars.map((v) => ({ id: v.id, label: varLabel(v) }));
  const protocolId = proto === 'all' ? undefined : proto === 'none' ? null : Number(proto);
  const f = { from: from || null, to: to || null, protocolId };
  const sides = variable.sides === 'LR' ? ['L', 'R'] : ['S'];
  const series = Object.fromEntries(sides.map((sd) => [sd, buildSeries(sessions, variable.id, sd, f)]));
  const stats = Object.fromEntries(sides.map((sd) => [sd, { pa: personalAverage(series[sd].valid), pb: personalBestFor(sessions, variable, sd, f) }]));
  // Variable relativa (BW/SW): la Premier League solo publica valores absolutos (N), así que su zona se calcula con el valor absoluto equivalente del jugador.
  const srcVar = isRelative(variable) ? catalog.variables.find((x) => x.id === variable.formula.operands[0]) : null;
  const abs = srcVar ? (() => { const ser = Object.fromEntries(sides.map((sd) => [sd, buildSeries(sessions, srcVar.id, sd, f)])); return { variable: srcVar, stats: Object.fromEntries(sides.map((sd) => [sd, { pa: personalAverage(ser[sd].valid), pb: personalBestFor(sessions, srcVar, sd, f) }])), current: Object.fromEntries(sides.map((sd) => [sd, currentResult(ser[sd].valid)])) }; })() : null;
  const ctx = refData ? refContext({ refData, test, variable, sides, filters: f, playerId: player.id, positionId, srcVar }) : null;
  const posNombre = positions.find((p) => p.id === positionId)?.name;
  // Referencias de Natera (solo Peak Force relativo de los Run-Specific Iso-Push): tres marcas opcionales, con los colores de sus bandas.
  const nat = findNatera(test, variable);
  const NAT_OPTS = nat ? [['natNormal', 'Natera Normal', [4, 4], 2, NATERA_HEX.normal, nat.normal], ['natGood', 'Natera Good', [4, 4], 2, NATERA_HEX.good, nat.good], ['natExcellent', 'Natera Excellent', [4, 4], 2, NATERA_HEX.excellent, nat.excellent]] : [];
  const REF_OPTS = [['p50', 'P50 La Liga', 'p50', [], 2], ['p50pos', `P50 La Liga (${posNombre ?? 'position'})`, 'p50pos', [8, 4], 2], ['p75', 'P75 La Liga', 'p75', [2, 3], 2], ['p75pos', `P75 La Liga (${posNombre ?? 'position'})`, 'p75pos', [10, 3, 2, 3], 2], ['premier50', 'P50 Premier League', 'premier50', [], 1.5], ['premier75', 'P75 Premier League', 'premier75', [8, 3], 1.5]];
  // Por defecto: P50 La Liga y P50 Premier League. «none» = ninguna marcada.
  const chosen = q.rl === undefined ? ['p50', 'premier50'] : String(q.rl).split(',').filter((x) => x && x !== 'none');
  const paOpts = sides.map((sd) => ['pa' + sd, variable.sides === 'LR' ? `Personal Average (${sd})` : 'Personal Average', [6, 4], 2, variable.sides === 'LR' ? colorLado(sd) : PAL.texto, stats[sd].pa.defined ? stats[sd].pa.value : null]);
  const opts = [...REF_OPTS.map(([k, label, , dash, w]) => [k, label, dash, w, k.startsWith('premier') ? PAL.premier : PAL.laLiga, ctx?.lines[k] ?? null]), ...NAT_OPTS, ...paOpts];
  const refLines = opts.filter(([k, , , , , v]) => chosen.includes(k) && v != null).map(([k, label, dash, w, color, v]) => ({ k, label, value: v, dash, w, color }));
  // Escala del gráfico (26/11/2026, pedido del usuario): el eje abarca el MÍNIMO y el MÁXIMO registrados en toda la base de datos para esta variable,
  // no solo los de este jugador. Con el eje ajustado a sus datos, una subida del 2 % llenaba la pantalla y parecía un cambio enorme. Si la variable no
  // tiene rango global (un solo valor en toda la base), se vuelve al comportamiento anterior. Las referencias dibujadas siempre caben: si alguna se sale
  // del rango global, el eje se amplía hasta ella.
  // 29/11/2026: la cuenta del eje pasa a `ejeLongitudinal` (percentiles.js), con sus pruebas. Aquí solo se le dan los datos; la regla es la misma para
  // TODOS los tests, incluidos los de NME, porque es una sola función y esta pantalla es la única que dibuja este gráfico.
  const all = sides.flatMap((sd) => [...series[sd].valid, ...series[sd].excluded].map((p) => p.value)).concat(refLines.map((r) => r.value));
  const global = refData ? rangoGlobal(refData.sessions, variable, Object.fromEntries(refData.players.map((p) => [p.id, p]))) : { defined: false }; // refData llega un instante después
  const eje = ejeLongitudinal({ global, valores: all });
  const yMin = eje.min, yMax = eje.max; // mismo eje para ambos lados
  // Asimetrías del test (13/11/2026, pedido por el usuario): entran tanto las variables por lados (asimetría calculada) como las variables de asimetría
  // que VALD ya trae calculadas (CMJ, Hop, Drop Jump: un valor con signo). Se eligen con un selector propio, independiente de la variable de la página.
  const asimVars = orderVars(catalog.variables.filter((v) => v.testId === test.id && isViewable(v) && hasData(v, sessions) && (v.sides === 'LR' || isAsymVariable(v))));
  const asimSerie = (v) => (v.sides === 'LR' ? asymmetrySeries(sessions, v.id, { ...f, diff: esDiferenciaAbsoluta(v) }) : asymmetryValueSeries(sessions, v.id, f));
  const asimCon = asimVars.map((v) => ({ v, serie: asimSerie(v) })).filter((x) => x.serie.length);
  // Por defecto, la asimetría de la variable seleccionada arriba (si la tiene); si no, la primera del test. Una vez elegida una en el selector, manda ella.
  const asimSel = asimCon.find((x) => String(x.v.id) === String(q.va)) ?? asimCon.find((x) => x.v.id === variable.id) ?? asimCon[0] ?? null;
  const asym = asimSel?.serie ?? null;
  const asimVar = asimSel?.v ?? null;
  const sideName = { L: 'Left', R: 'Right', S: 'Value' };
  const cmpV = cmp.varId === variable.id ? cmp : { varId: variable.id, side: null, a: null, b: null };
  const setCmpV = (c) => setCmp({ ...c, varId: variable.id });
  const onPoint = (side, p) => setCmp(() => { const c = cmpV; if (c.side !== side) return { varId: variable.id, side, a: p.sessionId, b: null }; if (c.a === p.sessionId) return { ...c, a: c.b, b: null }; if (c.b === p.sessionId) return { ...c, b: null }; if (c.a == null) return { ...c, a: p.sessionId }; if (c.b == null) return { ...c, b: p.sessionId }; return { varId: variable.id, side, a: p.sessionId, b: null }; });
  const selSide = sides.includes(cmpV.side) ? cmpV.side : sides[0];
  const selIds = [cmpV.a, cmpV.b].filter((x) => x != null).map((id) => selSide + ':' + id);
  const key = [player.id, test.id, variable.id, proto, from, to, sessions.map((s) => s.id + s.status).join()].join('|');
  const cmj = mismoTest(test.name, 'CMJ'), relArriba = ['Squat Jump', 'SL CMJ'].some((n) => mismoTest(n, test.name)); // Squat Jump (EUR) y SL CMJ (DSI): su cuadrante va arriba del todo // CMJ y Perímetros: cuadro con todas las variables arriba del todo; en CMJ, justo debajo el radar y el cuadrante EUR
  const radarEl = html`<${RadarPanel} key=${'radar' + test.id + player.id} player=${player} testName=${test.name} />`;
  const relEl = html`<${RelacionTest} key=${'rel' + test.id + player.id} player=${player} test=${test} />`;
  // 28/11/2026 (pedido del usuario): en NME → Hip, la tabla de la valoración va la PRIMERA, y no se dibujan «Interlimb Asymmetry Over Time» ni
  // «Benchmark-Contextualized Positioning»: la asimetría entre dos grados clínicos no es un porcentaje, y la escala de percentiles no aplica aquí.
  const esCadera = catalog.variables.some((v) => v.testId === test.id && escalaDe(v));
  // 28/11/2026: Ely's y Toe-Touch enseñan arriba su valoración con la medida del Jurdan que les corresponde al lado, para correlacionarlas.
  const esEly = catalog.variables.some((v) => v.testId === test.id && admiteTexto(v));
  const esToe = catalog.variables.some((v) => v.testId === test.id && /toe-touch/i.test(v.name));
  return html`<div class="evo">
    ${esEly ? html`<${PanelEly} key=${'ely' + test.id + player.id} test=${test} catalog=${catalog} sessions=${sessions} todas=${todas} playerId=${player.id} />` : null}
    ${esToe ? html`<${PanelToeTouch} key=${'toe' + test.id + player.id} test=${test} catalog=${catalog} sessions=${sessions} todas=${todas} playerId=${player.id} />` : null}
    ${esCadera ? (catalog.variables.some((v) => v.testId === test.id && escalaDe(v) === ESCALA_TOBILLO)
      ? html`<${PanelTobillo} key=${'tob' + test.id + player.id} test=${test} catalog=${catalog} sessions=${sessions} />`
      : html`<${PanelCadera} key=${'hip' + test.id + player.id} test=${test} catalog=${catalog} sessions=${sessions} />`) : null}
    <${OrzTest} key=${'orz' + test.id + player.id} player=${player} test=${test} />
    ${relArriba ? relEl : null}
    ${pareja
      ? html`<${NormativoUnificado} key=${'nu' + test.id + player.id} player=${player} catalog=${catalog} pareja=${pareja} testActual=${test}
          sesionesBil=${pareja.esBil ? sessions : todas.filter((s) => s.testId === pareja.bil.id)}
          sesionesUni=${pareja.esBil ? todas.filter((s) => s.testId === pareja.uni.id) : sessions}
          refDataBil=${pareja.esBil ? refData : refDataOtro} refDataUni=${pareja.esBil ? refDataOtro : refData}
          q=${q} setQ=${setQ} selectedId=${variable.id} posJugador=${positionId} />`
      : html`<${NormativeBenchmarking} key=${'nb' + test.id + player.id} player=${player} test=${test} catalog=${catalog} sessions=${sessions} refData=${refData} q=${q} setQ=${setQ} selectedId=${variable.id} abs=${abs} posJugador=${positionId} />`}
    ${cmj ? html`${radarEl}${relEl}` : null}
    ${/* 26/11/2026 (pedido del usuario): fuera el selector de «Variable» y el rango «Desde/Hasta». La variable se elige en los cuadros de
         referencias, que es donde se decide lo que mira toda la pantalla, y el rango de fechas no se usa: se mira siempre el historial completo.
         Solo se conserva el protocolo, en los tests que lo tienen. */ ''}
    ${protocols.length ? html`<div id="detalle-variable" class="filters">
      <label>Protocolo <select value=${proto} onChange=${(e) => setQ({ p: e.target.value })}><option value="all">Todos</option><option value="none">Sin protocolo</option>${protocols.map((p) => html`<option key=${p.id} value=${p.id}>${p.name}</option>`)}</select></label>
    </div>` : null}
    <${NotaRelativa} variable=${variable} omitted=${omitted} catalog=${catalog} />
    <fieldset class="modes filas"><legend class="sec-titulo">Longitudinal Performance Relative to Benchmarks</legend>
      ${varOpts.length > 1 ? html`<${SelectorVariable} vars=${varOpts} value=${variable.id} onChange=${(v) => setQ({ v })} ancla="longitudinal" />` : null}
      ${/* En la exploración de cadera no se ofrecen referencias de La Liga ni de la Premier: un percentil sobre un grado clínico no significa nada.
           Se conserva el gráfico, que sí sirve para ver cómo evoluciona el grado entre valoraciones (28/11/2026). */ ''}
      ${esCadera ? null : agruparFiltros(opts, (o) => o[0]).map((fila, i) => html`<div class="ref-fila" key=${'f' + i}>${fila.map(([k, label, , , , v]) => { const off = v == null; return html`<label class="check" key=${k} title=${off ? (k.startsWith('pa') ? 'Sin sesiones válidas en el periodo.' : k.endsWith('pos') && positionId == null ? 'El jugador no tiene posición principal.' : k.startsWith('premier') ? 'Esta variable no figura en las tablas de la Premier League.' : `Sin muestra suficiente (mínimo ${ctx?.minN ?? 10} jugadores).`) : ''}><input type="checkbox" disabled=${off} checked=${!off && chosen.includes(k)} onChange=${(e) => setQ({ rl: (e.target.checked ? [...chosen, k] : chosen.filter((x) => x !== k)).join(',') || 'none' })} /> ${label}</label>`; })}</div>`)}</fieldset>
    ${sides.some((sd) => series[sd].valid.length)
      ? html`<${Grafico} onPoint=${onPoint} deps=${[key, 'lineas', refLines.map((r) => r.k + r.value).join(), !!ctx, selIds.join()]} nombre=${`evolucion-${variable.name}`} label=${`Evolución de ${dn(variable.name)}: ${sides.map((sd) => `${sideName[sd]} ${series[sd].valid.length} sesiones`).join(', ')}`} build=${(c) => lineConfig(c, { sides, series, unit: variable.unit, yMin, yMax, refLines, info: ctx ? (v) => ctx.info(v, 'last') : null, sel: selIds })} />`
      : html`<p class="muted">Sin sesiones válidas en el periodo.</p>`}
    ${sides.some((sd) => series[sd].valid.length >= 2) ? html`<${CompararPanel} key=${'cmp' + variable.id} variable=${variable} sides=${sides} series=${series} cmp=${cmpV} setCmp=${setCmpV} stats=${stats} />` : null}
    ${!esCadera && asym && asym.length ? html`<section><h4 class="sec-titulo">Interlimb Asymmetry Over Time</h4>
      ${asimCon.length > 1 ? html`<${SelectorVariable} vars=${asimCon.map(({ v }) => ({ id: v.id, label: varLabel(v) + (isAsymVariable(v) ? ' · ya calculada (VALD)' : '') }))} value=${asimVar.id} onChange=${(va) => setQ({ va })} etiqueta="Asimetría de" ancla="asimetria" />` : null}
      <p class="leyenda" aria-label="Leyenda"><span class="leyenda-chip" style=${`background:${PAL.izq}`}>LEFT</span> <span class="leyenda-chip" style=${`background:${PAL.der}`}>RIGHT</span></p>
      <details class="notas"><summary>Cómo se calcula la asimetría</summary>
      ${isAsymVariable(asimVar)
        ? html`<p class="muted">Esta variable es una asimetría que ya viene calculada en el fichero de VALD («12 R», «5,9 L»): se guarda como un solo valor con signo (derecha positiva) y se dibuja tal cual, sin recalcularla. Barra azul hacia la izquierda si domina el lado left, naranja hacia la derecha si domina el right.</p>`
        : html`<p class="muted">${esDiferenciaAbsoluta(asimVar) ? `Esta variable se mide en diferencia absoluta: right − left, en ${unidadAsimetria(asimVar)}; positivo = valor mayor en el lado right. ` : null}|D − I| ÷ máx × 100 (en variables que no son grados) y la letra del lado con el valor más alto (L left, R right). Como en VALD: barra azul hacia la izquierda del eje si el lado left es mayor, naranja hacia la derecha si lo es el right.</p>`}
      </details>
      <${Grafico} key=${'asim' + asimVar.id} deps=${[key, 'asim', asimVar.id, asym.map((a) => a.date + a.pct).join()]} nombre=${`asimetria-${asimVar.name}`} alto=${`${Math.max(9, 3.2 + asym.length * 2.2)}rem`} label=${`Asimetría de ${dn(asimVar.name)}: ${asym.length} sesiones`} build=${(c) => asymConfig(c, asym, asimVar, esDiferenciaAbsoluta(asimVar))} /></section>` : null}
    ${/* 3/12/2026 (pedido del usuario): «CMJ asymmetries by jump phase» va JUSTO DESPUÉS de «Interlimb Asymmetry Over Time». Antes estaba al final
         del CMJ, detrás de la Timeline. Esto empuja «Benchmark-Contextualized Positioning» una posición hacia abajo: el 26/11 el usuario pidió que
         ese fuera el que siguiera a las asimetrías, y la petición nueva es posterior. En el resto de los tests no se dibuja nada. */ ''}
    ${cmj ? html`<${BloquesCohenCmj} key=${'cohen' + test.id + player.id} player=${player} test=${test} catalog=${catalog} sessions=${sessions} refData=${refData} />` : null}
    ${/* 26/11/2026: «Benchmark-Contextualized Positioning» va justo después de las asimetrías (pedido del usuario). */ ''}
    ${esCadera ? null : html`<${PercentilesPanel} key=${variable.id} player=${player} test=${test} variable=${variable} vars=${varOpts} mine=${sessions} q=${q} setQ=${setQ} filters=${f} refData=${refData} abs=${abs} stats=${stats} current=${Object.fromEntries(sides.map((sd) => [sd, currentResult(series[sd].valid)]))} parte="escala" posJugador=${positionId} />`}
    ${/* 29/11/2026 (pedido del usuario): en Knee y Ankle Iso-Push, el percentil de cada pierna junto al de los perímetros de su segmento. Va entre
         «Benchmark-Contextualized Positioning» y «Timeline». En el resto de los tests no se dibuja nada. */ ''}
    ${esIsoConPerimetros(test) ? html`<${PanelPerimetros} key=${'perim' + test.id + player.id} player=${player} test=${test} q=${q} />` : null}
    ${cmj || relArriba ? null : relEl}
    <${RatioTest} key=${'rat' + test.id + player.id} player=${player} test=${test} />
    ${cmj ? null : radarEl}
    ${/* El ratio knee ÷ ankle va JUSTO ANTES de «Timeline», en las dos pantallas (29/11/2026, pedido del usuario). */ ''}
    ${esIsoConPerimetros(test) ? html`<${PanelRatioIso} key=${'ratio' + test.id + player.id} player=${player} test=${test} />` : null}
    <${TablaSesiones} sessions=${sessions.filter((s) => s.values?.[variable.id] && (protocolId === undefined || (s.protocolId ?? null) === protocolId) && (!f.from || s.date >= f.from) && (!f.to || s.date <= f.to))} variable=${variable} player=${player} test=${test} reload=${reload} />
    <details class="notas"><summary>Notas sobre los datos del gráfico y la tabla</summary>
    <p class="muted">Cada punto es el Average de una sesión (media de sus repeticiones). Las sesiones excluidas no cuentan en el Personal Best, el Personal Average ni en ningún análisis. La Máxima repetición no está disponible: los datos importados traen una media por sesión.</p>
    </details>
  </div>`;
}

// Alta manual (opción A, 8/11/2026): la carga de Iso-Hold y RM no viene de VALD; se escribe aquí y crea una sesión con la variable de carga del test.
function AltaManualCarga({ player, catalog, reload, fixedTest = null }) {
  const { db } = useApp();
  const { msg, busy, run } = useRunner();
  const tests = catalog.tests.filter((t) => (!fixedTest || t.id === fixedTest.id) && !t.archived && catalog.variables.some((v) => v.testId === t.id && !v.archived && v.kind !== 'derived' && LOAD_VARIABLE_NAMES.includes(v.name)));
  const [f, setF] = useState({ testId: fixedTest ? String(fixedTest.id) : '', date: todayIso(), time: '', load: '', loadL: '', loadR: '' });
  if (!tests.length) return null;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  // Hay tests cuya carga se registra por pierna (23/11/2026): entonces el formulario pide izquierda y derecha en vez de un solo valor.
  const varCarga = catalog.variables.find((v) => v.testId === Number(f.testId) && !v.archived && v.kind !== 'derived' && LOAD_VARIABLE_NAMES.includes(v.name));
  const porPierna = varCarga?.sides === 'LR';
  // En los calf raise la carga es la misma en las dos piernas, así que basta con escribir una (25/11/2026).
  const testSel = tests.find((x) => x.id === Number(f.testId));
  const espejo = porPierna && testSel && RM_MISMA_CARGA.some((n) => mismoTest(n, testSel.name));
  const save = run(async () => {
    await addManualLoad(db, { playerId: player.id, testId: Number(f.testId), date: f.date, time: f.time, load: f.load, loadL: f.loadL, loadR: f.loadR });
    setF({ ...f, load: '', loadL: '', loadR: '' }); reload();
  }, 'Sesión guardada.');
  return html`<${Card} titulo="Alta manual de carga (Iso-Hold y RM)" id="alta-manual">
    <${Desplegable} titulo="Sobre la carga externa"><p class="muted">La carga de estos tests no viene de VALD: escríbela aquí. Se guarda una sesión con la carga (kg); las variables calculadas (MVIC, %PIMA, %BW/%SW, 1RM estimado) se obtienen solas. Si te equivocas, corrígela desde la tabla de sesiones del test.</p><//>
    <${Desplegable} titulo="Variables calculadas de carga"><p class="muted">Las variables calculadas (MVIC iso-push, %PIMA, %BW/%SW) <strong>aparecen en el selector de variables solo después de guardar la primera carga</strong> y requieren, además, una sesión del Iso-Push emparejado y la masa corporal (o el peso de referencia) del jugador.</p><//>
    <form class="filters" onSubmit=${save} aria-label="Alta manual de carga">
      ${fixedTest ? html`<p><strong>${fixedTest.name}</strong></p>` : html`<label>Test <select value=${f.testId} onChange=${set('testId')} required><option value="">Elige…</option>${tests.map((t) => html`<option key=${t.id} value=${t.id}>${dn(t.name)}</option>`)}</select></label>`}
      <label>Fecha <input type="date" value=${f.date} onInput=${set('date')} required /></label>
      <label>Hora (opcional) <input type="time" value=${f.time} onInput=${set('time')} /></label>
      ${porPierna
        ? html`<label>Carga izquierda (kg) <input inputmode="decimal" value=${f.loadL} onInput=${set('loadL')} /></label>
          <label>Carga derecha (kg) <input inputmode="decimal" value=${f.loadR} onInput=${set('loadR')} /></label>`
        : html`<label>Carga (kg) <input inputmode="decimal" value=${f.load} onInput=${set('load')} required /></label>`}
      <button type="submit" disabled=${busy || !f.testId || (porPierna ? !String(f.loadL).trim() && !String(f.loadR).trim() : !String(f.load).trim())}>Guardar carga</button>
      ${espejo ? html`<p class="muted">En este test la carga es la misma en las dos piernas: si escribes solo una, se guarda igual en la otra.</p>` : null}
    </form><${Msg} msg=${msg} /><//>`;
}

// Alta manual de resultados (15/11/2026): tests que no vienen de VALD ni de Excel. Va al final de la pantalla del test, debajo de todo lo demás.
function AltaManualResultado({ player, test, catalog, reload }) {
  const { db } = useApp();
  const { msg, busy, run } = useRunner();
  const vars = variablesAltaManual(catalog.variables, test.id);
  const [f, setF] = useState({ date: todayIso(), time: '', valores: {}, nota: '' });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const setVal = (vid, sd) => (e) => setF({ ...f, valores: { ...f.valores, [vid]: { ...(f.valores[vid] ?? {}), [sd]: e.target.value } } });
  const save = run(async () => {
    await addManualSession(db, { playerId: player.id, testId: test.id, date: f.date, time: f.time, valores: f.valores, nota: f.nota });
    setF({ date: f.date, time: '', valores: {}, nota: '' }); reload();
  }, 'Resultado guardado.');
  // Variables con escala cerrada (los grados clínicos de la cadera): desplegable con el texto de cada grado, no una casilla numérica. Así no se puede
  // escribir un 4 ni un 2,5, y se ve lo que significa cada número sin tener que recordarlo (27/11/2026).
  const conEscala = vars.some((v) => escalaDe(v)) || vars.some((v) => admiteTexto(v));
  const hip = conEscala ? testHip(catalog) : null; // la exploración de cadera se escribe en rejilla, no en una lista de casillas (28/11/2026)
  const varTobillo = conEscala ? vars.find((v) => escalaDe(v) === ESCALA_TOBILLO) : null; // el tobillo, igual pero con una sola fila y centímetros
  const varEly = vars.find((v) => admiteTexto(v)) ?? null; // Ely's: una casilla por pierna que admite un número o un texto («LCA»)
  const campo = (v, sd, etiqueta) => {
    const esc = escalaDe(v);
    if (esc) return html`<label key=${`${v.id}-${sd}`}>${etiqueta}
      <select value=${f.valores[v.id]?.[sd] ?? ''} onChange=${setVal(v.id, sd)}>
        <option value="">Sin explorar</option>
        ${gradosDeEscala(esc).map((g) => html`<option key=${g.valor} value=${String(g.valor)}>${etiquetaValor(esc, g.valor)}</option>`)}
      </select></label>`;
    return html`<label key=${`${v.id}-${sd}`}>${etiqueta}${v.unit ? html` <span class="muted">(${v.unit})</span>` : null}
      <input inputmode="decimal" value=${f.valores[v.id]?.[sd] ?? ''} onInput=${setVal(v.id, sd)} /></label>`;
  };
  return html`<${Card} titulo="Alta manual de resultados" id="alta-manual-resultado">
    ${varEly
      ? html`<p class="muted">Escribe aquí la medida del jugador, en centímetros y con decimales si los tiene. En una pierna puedes escribir un <strong>texto</strong> en lugar del resultado (por ejemplo «LCA») cuando la medida no sea relevante: esa pierna se queda sin valor y no entra ni en el percentil, ni en la diferencia entre piernas, ni en Déficits. Si te equivocas, corrígelo en la tabla de sesiones.</p>`
      : varTobillo
      ? html`<p class="muted">Escribe aquí la medida del jugador, en centímetros y con decimales si los tiene (12,5). Se guarda como una valoración con su fecha: a «Déficits» va cada pierna por debajo de ${UMBRAL_TOBILLO} cm y la asimetría a partir de ${UMBRAL_ASIMETRIA_CM} cm de diferencia. No entra en los percentiles de La Liga ni en las asimetrías en porcentaje: este test se evalúa por criterio. Si te equivocas, corrígelo en la tabla de sesiones.</p>`
      : conEscala
      ? html`<p class="muted">Escribe aquí la valoración del jugador. Cada grado se elige en su desplegable, que es el único valor que admite la escala; «Sin explorar» no guarda nada, y no es lo mismo que un 0. Se guarda como una valoración con su fecha: los <strong>impingement positivos</strong> y los <strong>déficits de rango articular de 2 o más</strong> aparecen en el bloque «Déficits», con la anotación de origen de las rotaciones. No entra en los percentiles de La Liga ni en las asimetrías: son grados clínicos, no medidas comparables entre jugadores. Si te equivocas, corrígelo en la tabla de sesiones.</p>`
      : html`<p class="muted">Este test no se importa: escribe aquí el resultado del jugador. Se guarda como una sesión más, con su fecha, y entra en los percentiles, las asimetrías y los déficits como cualquier otra. Las casillas que dejes en blanco no se guardan; si te equivocas, corrígelo en la tabla de sesiones.</p>`}
    ${vars.length === 0 ? html`<p class="status warn" role="status">Este test todavía no tiene variables. Créalas en «Catálogo de tests» y vuelve aquí.</p>` : html`
    <form onSubmit=${save} aria-label="Alta manual de resultados">
      <div class="fields">
        <label>Fecha <input type="date" value=${f.date} onInput=${set('date')} required /></label>
        <label>Hora (opcional) <input type="time" value=${f.time} onInput=${set('time')} /></label>
      </div>
      ${varEly
        ? html`<${RejillaEly} variable=${varEly} valores=${f.valores} setVal=${setVal} />`
        : varTobillo
        ? html`<${RejillaTobillo} variable=${varTobillo} valores=${f.valores} setVal=${setVal} />`
        : hip
        ? html`<${RejillaCadera} porClave=${hip.porClave} valores=${f.valores} setVal=${setVal} />`
        : html`<div class="fields alta-manual-vars">${vars.flatMap((v) => (v.sides === 'LR'
          ? [campo(v, 'L', html`${dn(v.name)} · izquierda`), campo(v, 'R', html`${dn(v.name)} · derecha`)]
          : [campo(v, 'S', dn(v.name))]))}</div>`}
      ${conEscala ? html`<label class="nota-valoracion">Anotación de la valoración (opcional)
        <textarea rows="2" value=${f.nota} onInput=${set('nota')} placeholder="Observaciones de esta exploración: molestia referida, hallazgos, contexto…"></textarea></label>` : null}
      <button type="submit" disabled=${busy}>Guardar resultado</button>
    </form>`}
    <${Msg} msg=${msg} /><//>`;
}

// 3/12/2026: se retira «PERFIL DE SALTO», que estuvo aquí dos días. Duplicaba el Composite (sus cualidades reactiva y propulsiva son las mismas
// variables, y ponderadas), así que la conclusión de Cohen se ha movido dentro del propio Composite.
const BLOQUES = [['edicion', 'Edición'], ['fuerza', 'Manifestaciones de la fuerza'], ['perimetros', 'Datos antropométricos'], ['nme', 'NME'], ['asimetrias', 'Asimetrías'], ['deficits', 'Déficits'], ['composite', 'COMPOSITE PROFILE SCORE'], ['carga', 'LOAD MONITORING']];

// Edición y Datos antropométricos llegan ya hechos desde la ficha (`edicion`, `antrop`); el perfil carga-velocidad (`fv`) solo se muestra en los tests de perfil F–V.
export function ResultadosJugador({ player, query = {}, edicion = null, antrop = null, fv = null }) {
  const { db, version } = useApp();
  const [tick, setTick] = useState(0);
  const reload = () => setTick((t) => t + 1);
  const { data, error } = useLoad(async () => {
    const catalog = await listCatalog(db);
    const raw = await db.sessions.where('playerId').equals(player.id).toArray();
    const anthropometry = withReferenceWeights(await db.anthropometry.where('playerId').equals(player.id).toArray(), [await db.players.get(player.id)]);
    let sessions = []; const omitted = {};
    for (const t of catalog.tests) { const e = expandRelative(catalog.variables, t.id, raw.filter((s) => s.testId === t.id), anthropometry, { tests: catalog.tests, allSessions: raw }); sessions = sessions.concat(e.sessions); Object.assign(omitted, e.omitted); }
    const [positions, hist, fvProfiles] = await Promise.all([db.positions.toArray(), db.playerPositions.where('playerId').equals(player.id).toArray(), db.fvProfiles.where('playerId').equals(player.id).toArray()]);
    return { catalog, sessions, omitted, positions, fvProfiles, positionId: positionOnDate(hist).principal?.positionId ?? null };
  }, [db, player.id, version, tick]);
  const block = BLOQUES.some(([k]) => k === query.b) ? query.b : 'composite'; // 15/11/2026: al escoger jugador se abre COMPOSITE PROFILE SCORE (decisión del usuario)
  const testId = query.t ? Number(query.t) : null;
  const setQ = (patch) => replaceQuery(`jugador-${player.id}`, { ...query, ...patch });
  // Al elegir un test, la pantalla baja sola hasta «Normative Benchmarking» (15/11/2026, pedido del usuario): es lo primero que se mira del test.
  // Se espera a que el cuadro del test nuevo esté dibujado y se busca por su marca, no por una referencia al nodo, porque se vuelve a crear entero.
  const elegirTest = (id) => {
    setQ({ t: id, v: undefined, va: undefined });
    if (typeof document === 'undefined') return;
    let intentos = 0;
    const baja = () => {
      const nodo = document.querySelector('[data-ancla="normativo"]');
      if (nodo) nodo.scrollIntoView({ behavior: 'smooth', block: 'start' });
      else if (++intentos < 12) setTimeout(baja, 120);
    };
    setTimeout(baja, 120);
  };
  if (error) return html`<p class="status fail">${error}</p>`;
  if (!data) return html`<p>Cargando…</p>`;
  const { catalog, sessions, omitted, positions, fvProfiles, positionId } = data;
  const hasSessions = (t) => sessions.some((s) => s.testId === t.id);
  // Los perfiles carga-velocidad no se guardan como sesiones: el test tiene datos si hay un perfil SUYO (uno sin test asignado no cuenta: no se sabe de qué test es).
  const hasFv = (t) => vbtTest(t) && fvProfiles.some((p) => (p.testId ?? null) === t.id);
  const sinAsignar = (t) => vbtTest(t) && !fvProfiles.some((p) => (p.testId ?? null) === t.id) && fvProfiles.some((p) => (p.testId ?? null) === null);
  const loadTest = (t) => catalog.variables.some((v) => v.testId === t.id && !v.archived && v.kind !== 'derived' && LOAD_VARIABLE_NAMES.includes(v.name)); // Iso-Hold y RM: la carga se escribe a mano
  const vbtTest = (t) => /velocity profile/i.test(t.name); // perfiles fuerza–velocidad: el perfil carga-velocidad se introduce aquí
  const angTest = (t) => t.name === 'Jurdan Test'; // test de ángulos: se mide a partir de fotografías (herramienta integrada)
  const conDatos = (t) => hasSessions(t) || hasFv(t);
  const selectable = (t) => hasSessions(t) || loadTest(t) || vbtTest(t) || angTest(t) || admiteAltaManual(t); // los de alta manual se abren aunque aún no tengan nada
  const allOf = (b) => catalog.tests.filter((t) => (t.blockKey ?? 'fuerza') === b && !t.archived);
  const tests = allOf(block);
  const test = tests.find((t) => t.id === testId && selectable(t)) ?? tests.find(hasSessions) ?? null;
  const mName = (t) => catalog.manifestations.find((m) => m.id === t.manifestationId)?.name ?? 'Sin manifestación';
  const zName = (t) => catalog.zones.find((z) => z.id === t.zoneId)?.name ?? null;
  // 28/11/2026 (pedido del usuario): en NME los sub-apartados van en DOS columnas, Flexibility y Range of Motion, en lugar de una por sub-apartado.
  const nrm = (x) => String(x ?? '').trim().toLowerCase();
  const grupoNme = (t) => GRUPOS_NME.find(([, ms]) => ms.some((m) => nrm(m) === nrm(mName(t))))?.[0] ?? null;
  const grupoDe = block === 'nme' ? (t) => grupoNme(t) ?? mName(t) : mName;
  const orden = block === 'nme' ? GRUPOS_NME.map(([g]) => g) : null;
  const groups = [...new Set(tests.map(grupoDe))].sort((a, b) => (orden ? (orden.indexOf(a) + 1 || 99) - (orden.indexOf(b) + 1 || 99) : 0));
  const rank = (t) => { const z = (zName(t) ?? '').toLowerCase(); return z.startsWith('ankle') ? 0 : z.startsWith('knee') ? 1 : z.startsWith('hip') ? 2 : z.startsWith('groin') ? 3 : 4; }; // Ankle, Knee, Hip, Groin; sin zona al final
  const ordered = (g) => tests.filter((t) => grupoDe(t) === g).map((t, i) => [t, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map(([t]) => t);
  const cuerpoTest = () => !test ? html`<p class="muted">Elige un test de la lista.</p>` : html`
      <div class="test-sticky"><span class="muted">${playerLabel(player)} ·</span> <h3>${dn(test.name)}</h3>${hasSessions(test) ? html`<a class="button sticky-link" href=${buildHash(`test-${test.id}`, { ...KEEP(query), m: query.m ?? 'last', j: player.id })}>Ver todos los jugadores en este test</a>` : null}</div>
      ${hasSessions(test) ? html`<${PanelTest} key=${test.id} player=${player} test=${test} catalog=${catalog} sessions=${sessions.filter((s) => s.testId === test.id)} todas=${sessions} omitted=${omitted} reload=${reload} q=${query} setQ=${setQ} positions=${positions} positionId=${positionId} />` : vbtTest(test) ? null : html`<p class="muted">Este jugador aún no tiene sesiones de este test.</p>`}
      ${loadTest(test) ? html`<${AltaManualCarga} key=${'am' + test.id} player=${player} catalog=${catalog} reload=${reload} fixedTest=${test} />` : null}
      ${vbtTest(test) ? (typeof fv === 'function' ? fv(test) : fv) : null}
      ${angTest(test) ? html`<${Card} titulo="Medir ángulos con fotografías"><p class="muted">Carga las dos fotos, revisa los puntos y guarda: las medidas se añaden a este jugador.</p><${Angulos} key=${'ang' + player.id} jugadorId=${player.id} /><//>` : null}
      ${admiteAltaManual(test) ? html`<${AltaManualResultado} key=${'amr' + test.id} player=${player} test=${test} catalog=${catalog} reload=${reload} />` : null}`;
  const listaTests = () => !tests.length ? html`<p class="muted">Bloque sin tests definidos.</p>` : html`
      <div class=${`test-list cols-${Math.min(5, groups.length)}`}>${groups.map((g) => html`<div key=${g}>${g === 'Sin manifestación' ? null : html`<h3>${g}</h3>`}<div class="test-items">${ordered(g).map((t) => { const ok = selectable(t); return html`<button type="button" key=${t.id} disabled=${!ok} title=${!ok ? 'Sin sesiones de este test' : sinAsignar(t) ? 'Tiene un perfil sin test asignado: ábrelo y asígnalo' : conDatos(t) ? t.name : 'Aún sin datos: pulsa para añadirlos'} class=${(test && t.id === test.id ? 'test-item on' : 'test-item') + (!conDatos(t) && ok ? ' vacio' : '')} aria-pressed=${!!test && t.id === test.id} onClick=${() => elegirTest(t.id)}>${zName(t) ? zName(t) + ' · ' : ''}${dn(t.name)}${!conDatos(t) && ok ? html` <span class="sin-datos">· sin datos aún</span>` : null}</button>`; })}</div></div>`)}</div>
      ${cuerpoTest()}`;
  return html`<${Card} titulo="Resultados por bloque">
    ${test ? html`<${Migas} items=${[{ label: 'Players', href: '#jugadores' }, { label: playerLabel(player) }, { label: dn(test.name) }]} />` : null}
    <div role="tablist" aria-label="Bloques" class="tabs">${BLOQUES.map(([k, n]) => html`<button type="button" role="tab" key=${k} aria-selected=${block === k} class=${block === k ? 'tab on' : 'tab'} onClick=${() => setQ({ b: k, t: undefined, v: undefined, va: undefined })}>${n}${['edicion', 'asimetrias', 'deficits', 'composite', 'carga'].includes(k) ? '' : html` <span class="muted">(${allOf(k).filter(hasSessions).length})</span>`}</button>`)}</div>
    ${block === 'edicion' ? edicion : block === 'composite' ? html`<${CompositeProfile} player=${player} positionId=${positionId} />` : block === 'carga' ? html`<${LoadMonitoring} player=${player} q=${query} setQ=${setQ} />` : block === 'deficits' ? html`<${Deficits} player=${player} />` : block === 'asimetrias' ? html`<${PanelAsimetrias} catalog=${catalog} sessions=${sessions} q=${query} setQ=${setQ} jugador=${playerLabel(player)} player=${player} />` : block === 'perimetros' ? html`${listaTests()}${antrop}` : listaTests()}
  <//>`;
}
