// pages-evolucion.js — fase 5a: resultados del jugador por bloque, gráfico de evolución (G1), asimetría (G5) y gestión de sesiones.
import { FUENTE_GRAFICOS } from './fuentes.js';
import './fuentes.js';
import { html, useState, useEffect, useRef, useMemo, Chart } from './libs.js';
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
import { AsimetriaMetricas, LeyendaAsimetria } from './asimetria-metricas.js';
import { contextoAsimetria, nivelDe, referenciaDe, MIN_JUGADORES } from './asimetria-contexto.js';
import { MIN_PAREJAS } from './ruido.js';
import { asimetriaCohen } from './percentiles.js';
import { findPremier } from './premier.js';
import { estiloRef, rotuloRef } from './convenio.js';
import { puertaPara } from './excentrica.js';
import { replaceQuery, buildHash } from './rutas.js';
import { Migas, KEEP } from './navegacion.js';
import { NotaRelativa } from './vista-plantilla-variable.js';
import { RelacionTest, OrzTest, RatioTest } from './pages-relaciones.js';
import { PanelPerimetros, PanelRatioIso } from './pages-isoperim.js';
import { esIsoConPerimetros } from './iso-perimetros.js';
import { expandRelative, isViewable, hasData, orderVars, isRelative, defaultVar, prefiereRsi, variableDefectoDe } from './relativos.js';
import { PercentilesPanel, useRefData, refContext } from './vista-percentiles.js';
import { positionOnDate } from './posiciones.js';
import { withReferenceWeights } from './relaciones.js';
import { isAsymVariable, asymText, esDiferenciaAbsoluta, unidadAsimetria } from './catalogo.js';
import { signoDominancia } from './dominancia.js';
import { AsimTexto } from './asim-ui.js';
import { Deficits } from './pages-deficits.js';
import { PropuestaIntervencion } from './pages-intervencion.js';
import { CompositeProfile } from './pages-composite.js';
import { PerfilPosicionPanel } from './pages-perfil-posicion.js';
import { LoadMonitoring } from './pages-fatiga.js';
import { PanelAsimetrias } from './pages-asimetrias.js';
import { BloquesCohenCmj } from './pages-cohen.js';
import { buildSeries, personalAverage, personalBestFor, currentResult, asymmetrySeries, asymmetryValueSeries, setSessionExcluded, deleteSessionPermanently, correctSession } from './evolucion.js';
import { playerLabel, nameMatchesPlayer } from './jugadores.js';
import { findNatera, NATERA_HEX } from './natera.js';
import { BANDA_HEX, PAL, colorLado, colorLadoSuave, modoGraficos } from './colores.js';
import { buildReference, rangoGlobal, ejeLongitudinal } from './percentiles.js';
import { Copiable } from './copiar.js';
import { RadarPanel } from './pages-radar.js';
import { Angulos } from './pages-angulos.js';
import { NormativeBenchmarking } from './pages-normativo.js';
import { NormativoUnificado, parejaNormativa } from './pages-normativo-unificado.js';
import { dn, mismoTest } from './nombres.js';
import { nf as nfBase } from './util.js';

// 23/12/2026: copia local de `nf` sustituida por la compartida de util.js. Había DIECISIETE, con tres decimales por defecto distintos
// (0, 1 y 2) y tres comprobaciones distintas de «esto no es un número»: unas escribían «NaN» en pantalla y otras «—». El nombre y los
// decimales de esta pantalla se conservan; la implementación es una sola.
const nf = (n, d = 2) => nfBase(n, d);
// Etiqueta de una variable en los selectores (el de arriba y los que hay bajo cada título): nombre, unidad si no viene ya en el nombre, y «I/D» si tiene dos lados.
const varLabel = (v) => `${dn(v.name)}${v.unit && !v.name.includes(`(${v.unit})`) ? ` (${v.unit})` : ''}${v.sides === 'LR' ? ' · L/R' : ''}`;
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
    } catch (e) {
      // 23/12/2026: este `catch` se tragaba el error y dejaba un lienzo en blanco sin una sola pista. Al reescribir el fondo se perdió el
      // complemento de los rótulos y el gráfico desapareció entero: las pruebas pasaron, la consola estaba limpia y solo se vio mirando la
      // captura. Ahora el fallo se escribe en la consola, que es donde la prueba de navegador sí lo caza.
      console.error('The asymmetry chart could not be built:', e?.message ?? e);
    }
    return () => chart?.destroy();
    // 22/12/2026 — `modoGraficos()` ES una dependencia, y olvidarla fue el fallo del primer intento del modo blanco. Un gráfico de
    // lienzo no reacciona a un cambio de CSS: sus colores están DENTRO de la configuración con la que se creó. Al pasar a blanco, el
    // contenedor se ponía blanco y el gráfico seguía con el texto, la rejilla y los ejes en blanco: desaparecían. Hay que destruirlo y
    // volver a construirlo, que es lo que hace este efecto cuando cambia esta dependencia.
  }, [...deps, modoGraficos()]);
  return html`<${Copiable} nombre=${nombre} omitir=${(e) => !!(onPoint && hit.current?.chart && hit.current.punto(hit.current.chart.getElementsAtEventForMode(e, 'nearest', { intersect: true }, false)))}><div class="chart-box doc" style=${alto ? `height:${alto}` : ''}><canvas ref=${ref} role="img" aria-label=${label}></canvas></div><//>`;
}

// Puntos donde una serie con signo cruza el cero. Sin ellos el color del tramo tendría que decidirse en el punto de dato y medio tramo quedaría
// pintado del lado equivocado: el gráfico diría que la asimetría es de una pierna cuando ya es de la otra. Se interpola la fecha del cruce y se
// marca `cruce` para que ese punto no lleve marcador ni salga en el tooltip: es geometría, no una sesión (14/12/2026, pedido del usuario).
export function conCrucesCero(datos) {
  const out = [];
  for (let i = 0; i < datos.length; i++) {
    const a = datos[i], b = datos[i + 1];
    out.push(a);
    if (!b || !Number.isFinite(a.y) || !Number.isFinite(b.y)) continue;
    if ((a.y < 0 && b.y > 0) || (a.y > 0 && b.y < 0)) {
      const t = a.y / (a.y - b.y); // proporción del tramo hasta el cero
      out.push({ x: a.x + (b.x - a.x) * t, y: 0, cruce: true });
    }
  }
  return out;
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
function lineConfig(c, { sides, series, unit, yMin, yMax, refLines = [], info, sel = [], relleno = true, asimetria = false, margenRuido = null }) {
  const lr = sides.length === 2;
  const sfx = (sd) => (lr ? ` (${sd})` : '');
  const all = sides.flatMap((sd) => series[sd].valid.map((p) => dayNum(p.date)));
  const x0 = all.length ? Math.min(...all) : 0, x1 = all.length ? Math.max(...all) : 1;
  const datasets = [];
  for (const sd of sides) {
    const col = colorLado(sd);
    // 14/12/2026, pedido del usuario: en una variable de asimetría el signo ES la pierna (derecha positiva), así que la serie se pinta con el código
    // de color del resto del dashboard —azul la izquierda, naranja la derecha— y cambia EN EL CRUCE del cero, no en la sesión siguiente.
    const datos = asimetria ? conCrucesCero(series[sd].valid.map((p) => ({ x: dayNum(p.date), y: p.value, p }))) : series[sd].valid.map((p) => ({ x: dayNum(p.date), y: p.value, p }));
    const colorSigno = (y) => colorLado(y >= 0 ? 'R' : 'L');
    const marca = (d, grande, normal) => (d.cruce ? 0 : sel.includes(sd + ':' + d.p.sessionId) ? grande : normal);
    if (asimetria) datasets.push({ side: sd, label: `Session average${sfx(sd)}`, data: datos,
      borderColor: PAL.texto, backgroundColor: PAL.texto,
      segment: { borderColor: (x) => colorSigno((x.p0.parsed.y + x.p1.parsed.y) / 2) },
      pointBackgroundColor: datos.map((d) => (d.cruce ? 'transparent' : colorSigno(d.y))),
      pointBorderColor: datos.map((d) => (d.cruce ? 'transparent' : sel.includes(sd + ':' + d.p.sessionId) ? PAL.texto : colorSigno(d.y))),
      pointBorderWidth: datos.map((d) => marca(d, 3, 1)), pointRadius: datos.map((d) => marca(d, 9, 4)),
      fill: relleno ? { value: 0, above: colorLadoSuave('R'), below: colorLadoSuave('L') } : false,
      hitRadius: 12, tension: 0, borderWidth: 2 });
    else datasets.push({ side: sd, label: `Session average${sfx(sd)}`, data: datos, borderColor: col, backgroundColor: col, pointRadius: series[sd].valid.map((p) => (sel.includes(sd + ':' + p.sessionId) ? 9 : 4)), pointBorderColor: series[sd].valid.map((p) => (sel.includes(sd + ':' + p.sessionId) ? PAL.texto : col)), pointBorderWidth: series[sd].valid.map((p) => (sel.includes(sd + ':' + p.sessionId) ? 3 : 1)), hitRadius: 12, tension: 0, borderWidth: 2 });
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
  // El cero es la línea más importante de un gráfico de asimetría, porque es donde cambia la pierna, y hasta hoy era una raya de rejilla más. Se
  // dibuja aparte (no como dataset) para que no aparezca en la leyenda ni en el tooltip, junto a los rótulos que dicen qué lado es cada extremo:
  // así no hay que recordar que el positivo es la derecha (14/12/2026, pedido del usuario).
  const ladosCero = { id: 'asimetriaLados', beforeDatasetsDraw(ch) {
    // La banda del suelo de ruido va DEBAJO de las series: marca la zona indistinguible de cero, donde el vaivén no es información
    // (16/12/2026, pedido del usuario). Solo se pinta si hay margen medido; si no, no hay banda.
    if (!Number.isFinite(margenRuido) || margenRuido <= 0) return;
    const { ctx: g, chartArea: ar, scales } = ch;
    const yA = scales.y.getPixelForValue(margenRuido), yB = scales.y.getPixelForValue(-margenRuido);
    g.save(); g.fillStyle = PAL.ruido; g.fillRect(ar.left, Math.min(yA, yB), ar.right - ar.left, Math.abs(yB - yA)); g.restore();
  },
  afterDatasetsDraw(ch) {
    const { ctx: g, chartArea: ar, scales } = ch; const y0 = scales.y.getPixelForValue(0);
    g.save();
    if (y0 >= ar.top && y0 <= ar.bottom) { g.strokeStyle = PAL.texto; g.lineWidth = 1.5; g.beginPath(); g.moveTo(ar.left, y0); g.lineTo(ar.right, y0); g.stroke(); }
    g.font = `${Chart.defaults.font.size}px ${FUENTE_GRAFICOS}`; g.textAlign = 'right';
    g.fillStyle = colorLado('R'); g.textBaseline = 'top'; g.fillText('Right higher', ar.right - 4, ar.top + 3);
    g.fillStyle = colorLado('L'); g.textBaseline = 'bottom'; g.fillText('Left higher', ar.right - 4, ar.bottom - 3);
    if (Number.isFinite(margenRuido) && margenRuido > 0) {
      g.fillStyle = PAL.muted; g.textAlign = 'left'; g.textBaseline = 'top';
      g.fillText(`± ${nf(margenRuido, 1)} · measurement margin`, ar.left + 4, ar.top + 3);
    }
    g.restore();
  } };
  const o = baseOptions(c, unit, yMin, yMax);
  if (asimetria) o.plugins.tooltip.filter = (it) => !it.raw?.cruce; // los cruces son geometría, no sesiones
  o.plugins.tooltip.callbacks.label = (it) => {
    const p = it.raw?.p;
    return p ? `${it.dataset.label}: ${nf(p.value)} ${unit ?? ''} · ${p.reps ?? '?'} reps` : `${it.dataset.label}: ${nf(it.parsed.y)} ${unit ?? ''}`;
  };
  o.plugins.tooltip.callbacks.afterLabel = (it) => (it.raw?.p && info ? info(it.raw.p.value) : []); // percentil de La Liga y zona de la Premier League del punto
  return { type: 'line', data: { datasets }, options: o, plugins: asimetria ? [ladosCero] : [] };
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
  const name = { L: 'Left', R: 'Right', S: 'Value' };
  const save = run(async () => {
    const values = { [variable.id]: Object.fromEntries(sides.filter((sd) => sd in (s.values?.[variable.id] ?? {})).map((sd) => [sd, numIn(f['v' + sd])])) };
    for (const sd of Object.keys(values[variable.id])) if (values[variable.id][sd] === null || Number.isNaN(values[variable.id][sd])) throw new Error('Type a number in every value.');
    const reps = {};
    for (const sd of sides) { const k = sd === 'S' ? 'total' : sd; const x = numIn(f['r' + sd]); if (Number.isNaN(x)) throw new Error('Reps must be a whole number.'); if (x !== null || k in (s.reps ?? {})) reps[k] = x; }
    await correctSession(db, s.id, { date: f.date, time: f.time, values, reps });
    done();
  });
  return html`<form class="inline-form" role="group" aria-label="Correct session" onSubmit=${save}>
    <p><strong>Correct this session</strong>: it replaces the saved data (no second session is created). The audit log records which fields change, without the values.</p>
    <label>Date <input type="date" value=${f.date} onInput=${set('date')} required /></label>
    <label>Time (optional) <input type="time" value=${f.time} onInput=${set('time')} /></label>
    ${sides.map((sd) => html`<label key=${'v' + sd}>${name[sd]} (${dn(variable.name)}${variable.unit ? `, ${variable.unit}` : ''}) <input inputmode="decimal" value=${f['v' + sd]} onInput=${set('v' + sd)} /></label>`)}
    ${sides.map((sd) => html`<label key=${'r' + sd}>Reps${sides.length === 2 ? ' ' + name[sd].toLowerCase() : ''} <input inputmode="numeric" value=${f['r' + sd]} onInput=${set('r' + sd)} /></label>`)}
    <${Desplegable} titulo="About the reps"><p class="muted">Cambiar las repeticiones modifica el peso de la sesión en el Personal Average. Solo se corrige la variable que estás viendo; las demás variables de la sesión no cambian.</p><//>
    <button type="submit" disabled=${busy}>Save correction</button> <button type="button" class="secondary" onClick=${cancel}>Cancel</button><${Msg} msg=${msg} /></form>`;
}

function AccionesSesion({ s, player, test, reload, many, variable }) {
  const { db } = useApp();
  const [open, setOpen] = useState(null);
  const [reason, setReason] = useState('');
  const [cn, setCn] = useState(''); const [cd, setCd] = useState('');
  const { msg, busy, run } = useRunner();
  const done = () => { setOpen(null); reload(); };
  if (open === 'corregir') return html`<${FormCorregir} s=${s} variable=${variable} done=${done} cancel=${() => setOpen(null)} />`;
  if (open === 'excluir') return html`<div class="inline-form"><label>Reason (optional) <input value=${reason} onInput=${(e) => setReason(e.target.value)} /></label>
    <button type="button" disabled=${busy} onClick=${run(async () => { await setSessionExcluded(db, s.id, true, reason); done(); })}>Exclude (reversible)</button>
    <button type="button" class="secondary" onClick=${() => setOpen(null)}>Cancel</button><${Msg} msg=${msg} /></div>`;
  if (open === 'eliminar') return html`<div class="inline-form" role="group" aria-label="Permanent deletion">
    <p><strong>Delete permanently</strong> the session of <em>${playerLabel(player)}</em> in <em>${dn(test.name)}</em> from <em>${fmtDay(s.date)}</em>${s.time ? ` (${s.time})` : ''}. No other session is deleted. Older backups may still hold it.</p>
    <label>Type the player's name <input value=${cn} onInput=${(e) => setCn(e.target.value)} /></label>
    <label>Type the date (YYYY-MM-DD) <input value=${cd} onInput=${(e) => setCd(e.target.value)} placeholder=${s.date} /></label>
    <button type="button" class="danger" disabled=${busy || !nameMatchesPlayer(player, cn) || cd.trim() !== s.date} onClick=${run(async () => { await deleteSessionPermanently(db, s.id, { playerName: cn, date: cd }); done(); })}>Delete for good</button>
    <button type="button" class="secondary" onClick=${() => setOpen(null)}>Cancel</button><${Msg} msg=${msg} /></div>`;
  return html`<span class="row-actions">
    ${s.status === 'excluded'
      ? html`<button type="button" class="secondary" disabled=${busy} onClick=${run(async () => { await setSessionExcluded(db, s.id, false); reload(); })}>Reinstate</button>`
      : html`<button type="button" class="secondary" onClick=${() => setOpen('excluir')}>Exclude</button>`}
    ${variable && variable.kind !== 'derived' ? html`<button type="button" class="secondary" onClick=${() => setOpen('corregir')}>Correct…</button>` : null}
    <button type="button" class="secondary" onClick=${() => setOpen('eliminar')}>Delete…</button></span>`;
}

function TablaSesiones({ sessions, vars, variable, player, test, reload }) {
  const lr = variable.sides === 'LR';
  const sorted = [...sessions].sort((a, b) => (b.date + (b.time || '')).localeCompare(a.date + (a.time || '')) || b.id - a.id);
  const cell = (s, side) => { const v = s.values?.[variable.id]?.[side]; return Number.isFinite(v) ? (isAsymVariable(variable) ? html`<${AsimTexto} pct=${v} />` : nf(v)) : '—'; };
  const reps = (s, side) => (side === 'S' ? s.reps?.total : s.reps?.[side]) ?? '—';
  // 26/11/2026: el listado de sesiones pasa a ser un apartado con su encabezado, «Timeline», como el resto de la pantalla.
  return html`<section class="timeline"><h4 class="sec-titulo">Timeline</h4>
    <div class="table-wrap"><table><caption>Sessions of ${dn(test.name)} · ${dn(variable.name)}${variable.unit ? ` (${variable.unit})` : ''}</caption>
    <thead><tr><th>Date</th>${lr ? html`<th>Left</th><th>Right</th><th>Reps L / R</th>` : html`<th>Value</th><th>Reps</th>`}<th>Status</th><th>Source</th><th>Actions</th></tr></thead>
    <tbody>${sorted.map((s) => html`<tr key=${s.id} class=${s.status === 'excluded' ? 'excluded' : ''}>
      <td>${fmtDay(s.date)}${s.time ? ` ${s.time}` : ''}</td>
      ${lr ? html`<td>${cell(s, 'L')}</td><td>${cell(s, 'R')}</td><td>${reps(s, 'L')} / ${reps(s, 'R')}</td>` : html`<td>${cell(s, 'S')}</td><td>${reps(s, 'S')}</td>`}
      <td>${s.status === 'excluded' ? html`Excluded${s.excludedReason ? `: ${s.excludedReason}` : ''}` : 'Valid'}${Array.isArray(s.mergedRows) ? ` · merge of ${s.mergedRows.length} rows` : ''}</td>
      <td>${s.source ?? '—'}${s.synthetic ? ' (synthetic)' : ''}</td>
      <td><${AccionesSesion} s=${s} player=${player} test=${test} reload=${reload} variable=${variable} /></td></tr>`)}</tbody></table></div>
  </section>`;
}

// Asimetría horizontal como en VALD: eje central en 0, azul (izquierda) hacia la izquierda y naranja (derecha) hacia la derecha, con la fecha en el eje vertical.
const ESCALA_FONDO = 2;

function asymConfig(c, asym, variable, deg = false, ctx = null) {
  // 30/11/2026, decisión del usuario («quiero todos alineados»): el gráfico marca el mismo lado dominante que las tablas. En las variables donde el
  // número más alto es el PEOR —movilidad, tiempo de contacto y demás «más bajo es mejor»— la barra se va hacia el lado bueno, no hacia el grande.
  // Las variables de asimetría de VALD se quedan como están: ahí el signo YA es el lado, no una calidad, y voltearlo sería mentir sobre la pierna.
  const sg = isAsymVariable(variable) ? 1 : signoDominancia(variable);
  const pct = (a) => a.pct * sg;
  const fmtA = (v, d = 1) => (deg ? `${nf(Math.abs(v), d)} °${Math.abs(v) < 0.05 ? '' : v > 0 ? ' R' : ' L'}` : asymText(v, d));
  // 23/12/2026 — EL FONDO DEL GRÁFICO. Dos capas, dibujadas antes que las barras, que contestan lo que una barra sola no puede:
  //   · la franja central gris es el SUELO DE RUIDO: dentro de ella la asimetría no se distingue del error de medición;
  //   · las dos bandas de color son la DISTRIBUCIÓN DE LA PLANTILLA en esa variable (P25–P75 la interior, P5–P95 la exterior),
  //     partidas por el cero para que el azul siga siendo izquierda y el naranja derecha también en el fondo.
  // Chart.js no lee variables CSS, así que los colores entran como texto desde `colores.js` (esa es la regla de los gráficos de lienzo).
  const bz = ctx?.actual?.cohen?.bandas ?? null;
  const l05 = Number.isFinite(bz?.limite05) ? bz.limite05 : null;
  const l1 = Number.isFinite(bz?.limite1) ? bz.limite1 : null;
  const mediana = Number.isFinite(ctx?.ref?.cortes?.[2]) ? ctx.ref.cortes[2] : null;
  const mdc = Number.isFinite(ctx?.margen) ? ctx.margen : null;
  const m = Math.max(1, ...asym.map((a) => Math.abs(a.pct)), l1 ? l1 * 1.2 : 0, mdc ?? 0); const lim = Math.ceil(m * 1.2);
  const fondo = { id: 'fondoAsim', beforeDatasetsDraw(ch) {
    const { ctx: g, chartArea: ar, scales } = ch; if (!ar || !scales.x) return;
    const X = (v) => scales.x.getPixelForValue(v);
    const franja = (a, b, color, alfa) => { const d = X(Math.min(a, b)), h = X(Math.max(a, b)); g.save(); g.globalAlpha = alfa; g.fillStyle = color; g.fillRect(d, ar.top, Math.max(0, h - d), ar.bottom - ar.top); g.restore(); };
    // Las mismas zonas de Cohen que el cuadro métrica a métrica: verde hasta ½ SD, amarillo hasta 1 SD, rojo más allá. La barra que entra en
    // una zona tiene ese grado, y no hay que leer nada para saberlo.
    if (l05 && l1) {
      franja(-lim, lim, BANDA_HEX.verde, 0.26);
      for (const [a, b] of [[-l1, -l05], [l05, l1]]) franja(a, b, BANDA_HEX.amarillo, 0.30);
      for (const [a, b] of [[-lim, -l1], [l1, lim]]) franja(a, b, BANDA_HEX.rojo, 0.32);
    }
    const raya = (v, color, ancho, guion) => { g.save(); g.strokeStyle = color; g.lineWidth = ancho; if (guion) g.setLineDash(guion); g.beginPath(); g.moveTo(X(v), ar.top); g.lineTo(X(v), ar.bottom); g.stroke(); g.restore(); };
    // Del convenio, no a mano: es la misma referencia que dibuja el cuadro métrica a métrica, así que tiene que salir del mismo sitio.
    if (mediana !== null) { const e = estiloRef('p50', ESCALA_FONDO); raya(mediana, e.color, e.w, null); }
    if (mdc !== null) for (const v of [-mdc, mdc]) raya(v, PAL.muted, 1.2, [3, 2]);
  } };
  const etiquetas = { id: 'etiquetasAsim', afterDatasetsDraw(ch) {
    const meta = ch.getDatasetMeta(0); const g = ch.ctx; g.save(); // 13/12/2026: estos rótulos se dibujaban con «bold 12px sans-serif» escrito a mano, así que NUNCA usaron la letra de los gráficos: dentro
    // del mismo dibujo convivían dos tipografías. Lo vio el usuario en una captura. Ahora usan la misma que Chart.js.
    g.font = `bold ${Chart.defaults.font.size}px ${FUENTE_GRAFICOS}`; g.fillStyle = PAL.texto; g.textBaseline = 'middle';
    meta.data.forEach((bar, i) => { const v = pct(asym[i]); g.textAlign = v >= 0 ? 'left' : 'right'; g.fillText(deg ? `${nf(Math.abs(v), 1)} °` : `${nf(Math.abs(v), 1)} %`, bar.x + (v >= 0 ? 6 : -6), bar.y); });
    g.restore(); } };
  return { type: 'bar', plugins: [fondo, etiquetas], data: { labels: asym.map((a) => fmtDay(a.date)), datasets: [{ label: deg ? 'Asymmetry (°)' : 'Asymmetry (%)', data: asym.map(pct), backgroundColor: asym.map((a) => (pct(a) >= 0 ? PAL.der : PAL.izq)), barPercentage: 0.7 }] },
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
  return html`<section class="comparar"><h4 class="sec-titulo">Compare two measurements</h4>
    <${Desplegable} titulo="How to compare two points"><p class="muted">Pulsa dos puntos del gráfico (del mismo lado) o elígelos aquí. El cuadro muestra la diferencia entre las dos medidas y, además, la medida posterior frente al Personal Average y al Personal Best de este jugador en esta variable y este lado, calculados con las sesiones válidas del periodo y protocolo elegidos.</p><//>
    <div class="filters">
      ${sides.length === 2 ? html`<label>Lado <select value=${side} onChange=${(e) => setCmp({ side: e.target.value, a: null, b: null })}>${sides.map((sd) => html`<option key=${sd} value=${sd}>${sideName[sd]}</option>`)}</select></label>` : null}
      <label>Measurement A <select value=${cmp.a ?? ''} onChange=${(e) => setCmp({ side, a: e.target.value ? Number(e.target.value) : null, b: cmp.b })}><option value="">Choose…</option>${pts.map((p) => html`<option key=${p.sessionId} value=${p.sessionId}>${lbl(p)}</option>`)}</select></label>
      <label>Measurement B <select value=${cmp.b ?? ''} onChange=${(e) => setCmp({ side, a: cmp.a, b: e.target.value ? Number(e.target.value) : null })}><option value="">Choose…</option>${pts.map((p) => html`<option key=${p.sessionId} value=${p.sessionId}>${lbl(p)}</option>`)}</select></label>
      ${cmp.a != null || cmp.b != null ? html`<button type="button" class="secondary" onClick=${() => setCmp({ side, a: null, b: null })}>Clear selection</button>` : null}
    </div>
    ${pa && pb && pa.sessionId === pb.sessionId ? html`<p class="status warn">Pick two different measurements.</p>` : null}
    ${ant ? html`
      <div class="table-wrap"><table class="comparar-tabla"><caption>${dn(variable.name)}${sides.length === 2 ? ` · ${sideName[side]}` : ''}: ${fmtDay(ant.date)} → ${fmtDay(pos.date)}</caption><tbody>
        <tr><th scope="row">Earlier measurement</th><td>${fmtDay(ant.date)}${ant.time ? ' ' + ant.time : ''}</td><td class="num">${nf(ant.value)}${u}</td></tr>
        <tr><th scope="row">Later measurement</th><td>${fmtDay(pos.date)}${pos.time ? ' ' + pos.time : ''}</td><td class="num">${nf(pos.value)}${u}</td></tr>
        <tr class="grupo-ini"><th scope="row">Difference (${fmtDay(pos.date)}) vs (${fmtDay(ant.date)})</th><td class="muted">later − earlier</td><td class="num">${celda(dif(ant.value))}</td></tr>
        <tr><th scope="row">Difference (${fmtDay(pos.date)}) vs Personal Average</th><td class="muted">${vPA === null ? (st?.pa?.reason ?? 'no Personal Average') : `Personal Average = ${nf(vPA)}${u}`}</td><td class="num">${celda(dif(vPA))}</td></tr>
        <tr><th scope="row">Difference (${fmtDay(pos.date)}) vs Personal Best</th><td class="muted">${vPB === null ? (st?.pb?.reason ?? 'no Personal Best') : `Personal Best = ${nf(vPB)}${u}${st.pb.date ? ` · ${fmtDay(st.pb.date)}` : ''}`}</td><td class="num">${celda(dif(vPB))}</td></tr>
      </tbody></table></div>` : null}
  </section>`;
}


// Todo lo que depende de UNA variable: sus series por lado, las referencias elegidas y el eje vertical. El gráfico grande y cada miniatura de la
// rejilla «All variables» llaman a esta MISMA función (14/12/2026, pedido del usuario), para que una miniatura no pueda decir algo distinto del
// gráfico que se abre al pulsarla. El cuerpo es el que vivía dentro del componente: no cambia ninguna cuenta, solo deja de estar escrita dos veces.
export function calculoVariable({ variable, sessions, f, catalog, test, refData, playerId, positionId, posNombre, chosen }) {
    const sides = variable.sides === 'LR' ? ['L', 'R'] : ['S'];
    const series = Object.fromEntries(sides.map((sd) => [sd, buildSeries(sessions, variable.id, sd, f)]));
    const stats = Object.fromEntries(sides.map((sd) => [sd, { pa: personalAverage(series[sd].valid), pb: personalBestFor(sessions, variable, sd, f) }]));
    // Variable relativa (BW/SW): la Premier League solo publica valores absolutos (N), así que su zona se calcula con el valor absoluto equivalente del jugador.
    const srcVar = isRelative(variable) ? catalog.variables.find((x) => x.id === variable.formula.operands[0]) : null;
    const ctx = refData ? refContext({ refData, test, variable, sides, filters: f, playerId, positionId, srcVar }) : null;
    // Referencias de Natera (solo Peak Force relativo de los Run-Specific Iso-Push): tres marcas opcionales, con los colores de sus bandas.
    const nat = findNatera(test, variable);
    const NAT_OPTS = nat ? [['natNormal', 'Natera Normal', [4, 4], 2, NATERA_HEX.normal, nat.normal], ['natGood', 'Natera Good', [4, 4], 2, NATERA_HEX.good, nat.good], ['natExcellent', 'Natera Excellent', [4, 4], 2, NATERA_HEX.excellent, nat.excellent]] : [];
    // 23/12/2026: color, trazo y jerarquía salen de `convenio.js`. Aquí solo se elige el grosor base de ESTE gráfico. Antes esta lista daba
    // a P75 La Liga el trazo «2 3» y dibujaba la mediana de la Premier CONTINUA, igual que la de La Liga: dos referencias distintas con el
    // mismo dibujo, separadas solo por el color.
    const ESCALA_EVO = 2;
    const REF_OPTS = ['p50', 'p50pos', 'p75', 'p75pos', 'premier50', 'premier75']
      .map((k) => { const e = estiloRef(k, ESCALA_EVO); return [k, rotuloRef(k, posNombre), k, e.dash ?? [], e.w, e.color]; });
    const paOpts = sides.map((sd) => ['pa' + sd, variable.sides === 'LR' ? `Personal Average (${sd})` : 'Personal Average', [6, 4], 2, variable.sides === 'LR' ? colorLado(sd) : PAL.texto, stats[sd].pa.defined ? stats[sd].pa.value : null]);
    const opts = [...REF_OPTS.map(([k, label, , dash, w, color]) => [k, label, dash, w, color, ctx?.lines[k] ?? null]), ...NAT_OPTS, ...paOpts];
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
    // 14/12/2026, pedido del usuario: en una variable de asimetría el eje se centra en el cero. Con el rango global tal cual el cero caía a una
    // altura cualquiera (en la captura del usuario, al 46 %) y un 6 % de la izquierda no ocupaba lo mismo en pantalla que un 6 % de la derecha,
    // que es justo la comparación que el gráfico tiene que permitir. Se toma el extremo más lejano y se espeja: la escala no se encoge, se equilibra.
    const simetrico = isAsymVariable(variable) && Number.isFinite(eje.min) && Number.isFinite(eje.max);
    const medio = simetrico ? Math.max(Math.abs(eje.min), Math.abs(eje.max)) : null;
    const yMin = simetrico ? -medio : eje.min, yMax = simetrico ? medio : eje.max; // mismo eje para ambos lados
  // 16/12/2026, pedido del usuario: margen de medida de ESTA variable, para dibujar la banda de ruido en las asimetrías. Sale del mapa que
  // `useRefData` calcula una vez por test a partir de las parejas de sesiones próximas de toda la plantilla. `null` cuando no hay parejas
  // suficientes: un hueco es honesto, una banda inventada no. Se mide sobre el lado único de la variable, que es como se guarda la asimetría.
  const ruidoVar = refData?.ruido?.get(`${test?.id}.${variable.id}.S`) ?? null;
  const margenRuido = Number.isFinite(ruidoVar?.margen) ? ruidoVar.margen : null;
  return { sides, series, stats, srcVar, ctx, opts, refLines, yMin, yMax, margenRuido, ruidoVar };
}

// Rejilla «All variables» (14/12/2026, pedido del usuario): una miniatura por variable CON DATO, todas con los mismos filtros y las mismas
// referencias que el gráfico grande, porque las tres cosas salen de `calculoVariable`. Al pulsar el nombre de una, esa variable pasa a ser la
// de la pantalla y se vuelve al gráfico grande, que es el detalle que ya existía. En miniatura se quitan leyenda y rótulos de los ejes: con 21
// paneles esa tinta solo estorba. El eje vertical SÍ se conserva tal cual (rango global de la base), que es lo que hace comparables las formas.
function RejillaVariables({ vars, sessions, f, catalog, test, refData, playerId, positionId, posNombre, chosen, claveBase, elegir }) {
  return html`<div class="rejilla-variables">
    ${vars.map((v) => {
      const c = calculoVariable({ variable: v, sessions, f, catalog, test, refData, playerId, positionId, posNombre, chosen });
      const hay = c.sides.some((sd) => c.series[sd].valid.length);
      return html`<div class="mini" key=${v.id}>
        <button type="button" class="mini-abrir" onClick=${() => elegir(v.id)} title=${`Open ${varLabel(v)} in detail`}>${varLabel(v)}</button>
        ${hay
          ? html`<${Grafico} deps=${[claveBase, 'mini', v.id, c.refLines.map((r) => r.k + r.value).join()]} nombre=${`evolucion-${v.name}`}
              label=${`Evolución de ${dn(v.name)}: ${c.sides.map((sd) => `${c.series[sd].valid.length} sesiones`).join(', ')}`}
              build=${(col) => { const cfg = lineConfig(col, { sides: c.sides, series: c.series, unit: v.unit, yMin: c.yMin, yMax: c.yMax, refLines: c.refLines, asimetria: isAsymVariable(v), margenRuido: c.margenRuido });
                cfg.options.plugins.legend.display = false; cfg.options.scales.x.ticks.display = false; cfg.options.scales.y.ticks.display = false;
                if (cfg.options.scales.y.title) cfg.options.scales.y.title.display = false;
                return cfg; }} />`
          : html`<p class="muted">No valid sessions in the period.</p>`}
      </div>`;
    })}
  </div>`;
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
  if (!variable) return html`<p class="muted">This test has no variables with data.</p>`;
  const varOpts = vars.map((v) => ({ id: v.id, label: varLabel(v) }));
  const protocolId = proto === 'all' ? undefined : proto === 'none' ? null : Number(proto);
  const f = { from: from || null, to: to || null, protocolId };
  const posNombre = positions.find((p) => p.id === positionId)?.name;
  // Por defecto: P50 La Liga y P50 Premier League. «none» = ninguna marcada.
  // 13/12/2026, petición del usuario: de partida solo P50 La Liga. La Premier sigue estando, pero hay que marcarla.
  const chosen = q.rl === undefined ? ['p50'] : String(q.rl).split(',').filter((x) => x && x !== 'none');
  const rejilla = q.rejilla === '1'; // 14/12/2026: ver todas las variables a la vez, con estos mismos filtros
  // El cálculo de la variable seleccionada sale de `calculoVariable`, la misma función con la que se dibuja cada miniatura de la rejilla.
  const { sides, series, stats, srcVar, ctx, opts, refLines, yMin, yMax, margenRuido } = calculoVariable({ variable, sessions, f, catalog, test, refData, playerId: player.id, positionId, posNombre, chosen });
  const abs = srcVar ? (() => { const ser = Object.fromEntries(sides.map((sd) => [sd, buildSeries(sessions, srcVar.id, sd, f)])); return { variable: srcVar, stats: Object.fromEntries(sides.map((sd) => [sd, { pa: personalAverage(ser[sd].valid), pb: personalBestFor(sessions, srcVar, sd, f) }])), current: Object.fromEntries(sides.map((sd) => [sd, currentResult(ser[sd].valid)])) }; })() : null;
  // Asimetrías del test (13/11/2026, pedido por el usuario): entran tanto las variables por lados (asimetría calculada) como las variables de asimetría
  // que VALD ya trae calculadas (CMJ, Hop, Drop Jump: un valor con signo). Se eligen con un selector propio, independiente de la variable de la página.
  const asimVars = orderVars(catalog.variables.filter((v) => v.testId === test.id && isViewable(v) && hasData(v, sessions) && (v.sides === 'LR' || isAsymVariable(v))));
  const asimSerie = (v) => (v.sides === 'LR' ? asymmetrySeries(sessions, v.id, { ...f, diff: esDiferenciaAbsoluta(v) }) : asymmetryValueSeries(sessions, v.id, f));
  const asimCon = asimVars.map((v) => ({ v, serie: asimSerie(v) })).filter((x) => x.serie.length);
  // Por defecto, la asimetría de la variable seleccionada arriba (si la tiene); si no, la primera del test. Una vez elegida una en el selector, manda ella.
  const asimSel = asimCon.find((x) => String(x.v.id) === String(q.va)) ?? asimCon.find((x) => x.v.id === variable.id) ?? asimCon[0] ?? null;
  // 23/12/2026 — EL CONTEXTO DE LAS ASIMETRÍAS. Dos capas detrás de la barra del jugador: el suelo de ruido (¿se distingue del error de
  // medición?) y la distribución de la plantilla (¿es grande entre mis jugadores?). Las dos salen de `asimetria-contexto.js`, que es el
  // único sitio donde se definen, y la segunda se gradúa con la MISMA banda de Cohen que usan las tablas.
  const ctxAsimOf = (v) => {
    if (!v || !refData) return null;
    const puerta = puertaPara(test, catalog.variables, refData.umbralesExc ?? {});
    return contextoAsimetria({ sessions: refData.sessions, variable: v, players: Object.fromEntries((refData.players ?? []).map((pl) => [pl.id, pl])),
      basis: 'pa', protocolId: f?.protocolId, puerta, minN: refData.minN ?? MIN_JUGADORES,
      ruido: refData.ruidoAsim?.get(`${test.id}.${v.id}.ASIM`) ?? null, confianza: refData.confianza });
  };
  const conReferencia = (ctx, v, serie = null) => {
    if (!ctx) return null;
    const pr = findPremier(test, v);
    // 23/12/2026, pedido del usuario: el grado de Cohen también ESCRITO, no solo en la intensidad del color. Aquí se gradúa la última
    // medición contra las bandas de la plantilla, que es el mismo cálculo y las mismas palabras que usan las tablas.
    const ult = serie?.length ? serie[serie.length - 1] : null;
    let actual = null;
    if (ult && Number.isFinite(ult.pct) && refData) {
      const puerta = puertaPara(test, catalog.variables, refData.umbralesExc ?? {});
      const cohen = asimetriaCohen({ sessions: refData.sessions, variable: v, players: Object.fromEntries((refData.players ?? []).map((pl) => [pl.id, pl])),
        basis: 'pa', minN: refData.minN ?? MIN_JUGADORES, magnitud: ult.pct, puerta });
      actual = { pct: ult.pct, fecha: ult.date ? fmtDay(ult.date) : null, cohen, nivel: nivelDe(ult.pct, { ruido: ctx.ruido, cohen, confianza: ctx.confianza }) };
    }
    return { ...ctx, actual, ref: referenciaDe(ctx.plantilla, pr && pr.signed ? pr.cuts : null), premier: pr && pr.signed ? pr.cuts : null };
  };
  const ctxAsim = useMemo(() => conReferencia(ctxAsimOf(asimSel?.v ?? null), asimSel?.v ?? null, asimSel?.serie ?? null), [refData, asimSel?.v?.id ?? null, test.id]);
  // Las filas del cuadro métrica a métrica: solo las asimetrías en PORCENTAJE. Las de diferencia absoluta (grados del Jurdan, centímetros
  // del tobillo, puntos de la escala de cadera) no pueden compartir eje con un porcentaje, así que se quedan fuera y se dice cuáles son.
  const filasMetricas = useMemo(() => {
    if (!refData) return { filas: [], fuera: [] };
    const players = Object.fromEntries((refData.players ?? []).map((pl) => [pl.id, pl]));
    const puerta = puertaPara(test, catalog.variables, refData.umbralesExc ?? {});
    const filas = [], fuera = [];
    for (const { v, serie } of asimCon) {
      if (esDiferenciaAbsoluta(v)) { fuera.push(v); continue; }
      const ult = serie[serie.length - 1];
      if (!ult || !Number.isFinite(ult.pct)) continue;
      const ctx = contextoAsimetria({ sessions: refData.sessions, variable: v, players, basis: 'pa', protocolId: f?.protocolId, puerta,
        minN: refData.minN ?? MIN_JUGADORES, ruido: refData.ruidoAsim?.get(`${test.id}.${v.id}.ASIM`) ?? null, confianza: refData.confianza });
      const cohen = asimetriaCohen({ sessions: refData.sessions, variable: v, players, basis: 'pa', minN: refData.minN ?? MIN_JUGADORES, magnitud: ult.pct, puerta });
      const pr = findPremier(test, v);
      const r = referenciaDe(ctx.plantilla, pr && pr.signed ? pr.cuts : null);
      filas.push({ v, pct: ult.pct, fecha: ult.date, unidad: '%', fuente: r.fuente, n: r.n,
        // La mediana de la plantilla es lo ÚNICO que se conserva del dibujo por percentiles: las zonas de Cohen son simétricas por
        // definición y no pueden enseñar que el grupo entero esté escorado a una pierna.
        mediana: r.cortes ? r.cortes[2] : null,
        razon: r.razon ?? null, ruido: ctx.ruido, margen: ctx.margen, confianza: ctx.confianza, cohen,
        // La mediana de la Premier se marca encima solo cuando la banda ES de la plantilla: si la banda ya es la Premier, marcar su propia
        // mediana otra vez no añade nada.
        premier: r.fuente === 'plantilla' && pr && pr.signed ? pr.cuts : null });
    }
    return { filas, fuera };
  }, [refData, test.id, asimCon.map((x) => x.v.id).join()]);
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
      <label>Protocol <select value=${proto} onChange=${(e) => setQ({ p: e.target.value })}><option value="all">All</option><option value="none">No protocol</option>${protocols.map((p) => html`<option key=${p.id} value=${p.id}>${p.name}</option>`)}</select></label>
    </div>` : null}
    <${NotaRelativa} variable=${variable} omitted=${omitted} catalog=${catalog} />
    <fieldset class="modes filas"><legend class="sec-titulo">Longitudinal Performance Relative to Benchmarks</legend>
      ${varOpts.length > 1 ? html`<${SelectorVariable} vars=${varOpts} value=${variable.id} onChange=${(v) => setQ({ v })} ancla="longitudinal" />` : null}
      ${/* En la exploración de cadera no se ofrecen referencias de La Liga ni de la Premier: un percentil sobre un grado clínico no significa nada.
           Se conserva el gráfico, que sí sirve para ver cómo evoluciona el grado entre valoraciones (28/11/2026). */ ''}
      ${esCadera ? null : agruparFiltros(opts, (o) => o[0]).map((fila, i) => html`<div class="ref-fila" key=${'f' + i}>${fila.map(([k, label, , , , v]) => { const off = v == null; return html`<label class="check" key=${k} title=${off ? (k.startsWith('pa') ? 'No valid sessions in the period.' : k.endsWith('pos') && positionId == null ? 'The player has no main position.' : k.startsWith('premier') ? 'This variable is not in the Premier League tables.' : `Insufficient sample (minimum ${ctx?.minN ?? MIN_JUGADORES} players).`) : ''}><input type="checkbox" disabled=${off} checked=${!off && chosen.includes(k)} onChange=${(e) => setQ({ rl: (e.target.checked ? [...chosen, k] : chosen.filter((x) => x !== k)).join(',') || 'none' })} /> ${label}</label>`; })}</div>`)}
      ${/* 14/12/2026 (pedido del usuario): el conmutador de la rejilla va DETRÁS de las filas de referencias, pegado al gráfico que gobierna. Si va
           delante, pasa a ser el primer `label.check` del bloque y la letra reducida de las filas deja de medirse donde toca. */ ''}
      ${varOpts.length > 1 ? html`<div class="fila-rejilla"><label class="check" title="One small chart per variable, all with the references chosen here"><input type="checkbox" checked=${rejilla} onChange=${(e) => setQ({ rejilla: e.target.checked ? '1' : '0' })} /> All variables at once</label></div>` : null}</fieldset>
    ${rejilla
      ? html`<${RejillaVariables} vars=${vars} sessions=${sessions} f=${f} catalog=${catalog} test=${test} refData=${refData} playerId=${player.id}
          positionId=${positionId} posNombre=${posNombre} chosen=${chosen} claveBase=${key} elegir=${(id) => setQ({ v: id, rejilla: '0' })} />`
      : sides.some((sd) => series[sd].valid.length)
      ? html`<${Grafico} onPoint=${onPoint} deps=${[key, 'lineas', refLines.map((r) => r.k + r.value).join(), !!ctx, selIds.join()]} nombre=${`evolucion-${variable.name}`} label=${`Evolución de ${dn(variable.name)}: ${sides.map((sd) => `${sideName[sd]} ${series[sd].valid.length} sesiones`).join(', ')}`} build=${(c) => lineConfig(c, { sides, series, unit: variable.unit, yMin, yMax, refLines, asimetria: isAsymVariable(variable), margenRuido, info: ctx ? (v) => ctx.info(v, 'last') : null, sel: selIds })} />`
      : html`<p class="muted">No valid sessions in the period.</p>`}
    ${sides.some((sd) => series[sd].valid.length >= 2) ? html`<${CompararPanel} key=${'cmp' + variable.id} variable=${variable} sides=${sides} series=${series} cmp=${cmpV} setCmp=${setCmpV} stats=${stats} />` : null}
    ${!esCadera && asym && asym.length ? html`<section><h4 class="sec-titulo">Interlimb Asymmetry Over Time</h4>
      ${asimCon.length > 1 ? html`<${SelectorVariable} vars=${asimCon.map(({ v }) => ({ id: v.id, label: varLabel(v) + (isAsymVariable(v) ? ' · ya calculada (VALD)' : '') }))} value=${asimVar.id} onChange=${(va) => setQ({ va })} etiqueta="Asimetría de" ancla="asimetria" />` : null}
      <p class="leyenda" aria-label="Leyenda"><span class="leyenda-chip" style=${`background:${PAL.izq}`}>LEFT</span> <span class="leyenda-chip" style=${`background:${PAL.der}`}>RIGHT</span></p>
      <details class="notas"><summary>How the asymmetry is computed</summary>
      ${isAsymVariable(asimVar)
        ? html`<p class="muted">This variable is an asymmetry already computed in the VALD file («12 R», «5.9 L»): it is stored as a single signed value (right positive) and drawn as it is, without recomputing it. Blue bar to the left if the left side dominates, orange to the right if the right side does.</p>`
        : html`<p class="muted">${esDiferenciaAbsoluta(asimVar) ? `Esta variable se mide en diferencia absoluta: right − left, en ${unidadAsimetria(asimVar)}; positivo = valor mayor en el lado right. ` : null}|D − I| ÷ máx × 100 (en variables que no son grados) y la letra del lado con el valor más alto (L left, R right). Como en VALD: barra azul hacia la izquierda del eje si el lado left es mayor, naranja hacia la derecha si lo es el right.</p>`}
      </details>
      <${Grafico} key=${'asim' + asimVar.id} deps=${[key, 'asim', asimVar.id, asym.map((a) => a.date + a.pct).join(), modoGraficos(), ctxAsim?.plantilla?.n ?? 0, ctxAsim?.margen ?? 0]} nombre=${`asimetria-${asimVar.name}`} alto=${`${Math.max(9, 3.2 + asym.length * 2.2)}rem`} label=${`Asymmetry of ${dn(asimVar.name)}: ${asym.length} sessions`} build=${(c) => asymConfig(c, asym, asimVar, esDiferenciaAbsoluta(asimVar), ctxAsim)} />
      <${LeyendaAsimetria} ctx=${ctxAsim} />
      ${filasMetricas.filas.length ? html`<h4 class="sec-titulo">Asymmetry by metric</h4>
        <${AsimetriaMetricas} filas=${filasMetricas.filas} nota=${html`<${LeyendaAsimetria} filas=${filasMetricas.filas} />`} />
        ${filasMetricas.fuera.length ? html`<p class="muted">Left out of this chart, because their asymmetry is not a percentage and cannot share an axis with one: ${filasMetricas.fuera.map((v) => dn(v.name)).join(', ')}.</p>` : null}` : null}</section>` : null}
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
    <details class="notas"><summary>Notes on the chart and table data</summary>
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
  }, 'Session saved.');
  return html`<${Card} titulo="Manual load entry (Iso-Hold and RM)" id="alta-manual">
    <${Desplegable} titulo="About the external load"><p class="muted">La carga de estos tests no viene de VALD: escríbela aquí. Se guarda una sesión con la carga (kg); las variables calculadas (MVIC, %PIMA, %BW/%SW, 1RM estimado) se obtienen solas. Si te equivocas, corrígela desde la tabla de sesiones del test.</p><//>
    <${Desplegable} titulo="Load-derived variables"><p class="muted">Las variables calculadas (MVIC iso-push, %PIMA, %BW/%SW) <strong>aparecen en el selector de variables solo después de guardar la primera carga</strong> y requieren, además, una sesión del Iso-Push emparejado y la masa corporal (o el peso de referencia) del jugador.</p><//>
    <form class="filters" onSubmit=${save} aria-label="Manual load entry">
      ${fixedTest ? html`<p><strong>${fixedTest.name}</strong></p>` : html`<label>Test <select value=${f.testId} onChange=${set('testId')} required><option value="">Choose…</option>${tests.map((t) => html`<option key=${t.id} value=${t.id}>${dn(t.name)}</option>`)}</select></label>`}
      <label>Date <input type="date" value=${f.date} onInput=${set('date')} required /></label>
      <label>Time (optional) <input type="time" value=${f.time} onInput=${set('time')} /></label>
      ${porPierna
        ? html`<label>Left load (kg) <input inputmode="decimal" value=${f.loadL} onInput=${set('loadL')} /></label>
          <label>Right load (kg) <input inputmode="decimal" value=${f.loadR} onInput=${set('loadR')} /></label>`
        : html`<label>Load (kg) <input inputmode="decimal" value=${f.load} onInput=${set('load')} required /></label>`}
      <button type="submit" disabled=${busy || !f.testId || (porPierna ? !String(f.loadL).trim() && !String(f.loadR).trim() : !String(f.load).trim())}>Save load</button>
      ${espejo ? html`<p class="muted">In this test the load is the same on both legs: if you type only one, it is saved the same on the other.</p>` : null}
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
  }, 'Result saved.');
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
        <option value="">Not assessed</option>
        ${gradosDeEscala(esc).map((g) => html`<option key=${g.valor} value=${String(g.valor)}>${etiquetaValor(esc, g.valor)}</option>`)}
      </select></label>`;
    return html`<label key=${`${v.id}-${sd}`}>${etiqueta}${v.unit ? html` <span class="muted">(${v.unit})</span>` : null}
      <input inputmode="decimal" value=${f.valores[v.id]?.[sd] ?? ''} onInput=${setVal(v.id, sd)} /></label>`;
  };
  return html`<${Card} titulo="Manual results entry" id="alta-manual-resultado">
    ${varEly
      ? html`<p class="muted">Type the player's measure here, in centimetres and with decimals if it has them. On one leg you may type a <strong>text</strong> instead of the result (for example «ACL») when the measure is not relevant: that leg is left without a value and does not enter the percentile, the between-leg difference or Deficits. If you get it wrong, correct it in the sessions table.</p>`
      : varTobillo
      ? html`<p class="muted">Type the player's measure here, in centimetres and with decimals if it has them (12.5). It is stored as an assessment with its date: each leg below ${UMBRAL_TOBILLO} cm goes to «Deficits», and the asymmetry from ${UMBRAL_ASIMETRIA_CM} cm of difference. It does not enter the La Liga percentiles or the percentage asymmetries: this test is assessed by criterion. If you get it wrong, correct it in the sessions table.</p>`
      : conEscala
      ? html`<p class="muted">Type the player's assessment here. Each grade is picked from its dropdown, the only value the scale accepts; «Not assessed» stores nothing, and it is not the same as a 0. It is stored as an assessment with its date: <strong>positive impingements</strong> and <strong>range-of-motion deficits of 2 or more</strong> appear in the «Deficits» block, with the origin note for the rotations. It does not enter the La Liga percentiles or the asymmetries: these are clinical grades, not measures comparable across players. If you get it wrong, correct it in the sessions table.</p>`
      : html`<p class="muted">This test is not imported: type the player's result here. It is stored as one more session, with its date, and enters the percentiles, the asymmetries and the deficits like any other. Boxes you leave blank are not stored; if you get it wrong, correct it in the sessions table.</p>`}
    ${vars.length === 0 ? html`<p class="status warn" role="status">This test has no variables yet. Create them in the test catalogue and come back here.</p>` : html`
    <form onSubmit=${save} aria-label="Manual results entry">
      <div class="fields">
        <label>Date <input type="date" value=${f.date} onInput=${set('date')} required /></label>
        <label>Time (optional) <input type="time" value=${f.time} onInput=${set('time')} /></label>
      </div>
      ${varEly
        ? html`<${RejillaEly} variable=${varEly} valores=${f.valores} setVal=${setVal} />`
        : varTobillo
        ? html`<${RejillaTobillo} variable=${varTobillo} valores=${f.valores} setVal=${setVal} />`
        : hip
        ? html`<${RejillaCadera} porClave=${hip.porClave} valores=${f.valores} setVal=${setVal} />`
        : html`<div class="fields alta-manual-vars">${vars.flatMap((v) => (v.sides === 'LR'
          ? [campo(v, 'L', html`${dn(v.name)} · left`), campo(v, 'R', html`${dn(v.name)} · right`)]
          : [campo(v, 'S', dn(v.name))]))}</div>`}
      ${conEscala ? html`<label class="nota-valoracion">Assessment note (optional)
        <textarea rows="2" value=${f.nota} onInput=${set('nota')} placeholder="Notes on this assessment: reported discomfort, findings, context…"></textarea></label>` : null}
      <button type="submit" disabled=${busy}>Save result</button>
    </form>`}
    <${Msg} msg=${msg} /><//>`;
}

// 3/12/2026: se retira «PERFIL DE SALTO», que estuvo aquí dos días. Duplicaba el Composite (sus cualidades reactiva y propulsiva son las mismas
// variables, y ponderadas), así que la conclusión de Cohen se ha movido dentro del propio Composite.
const BLOQUES = [['edicion', 'Edición'], ['fuerza', 'Manifestaciones de la fuerza'], ['perimetros', 'Datos antropométricos'], ['nme', 'NME'], ['asimetrias', 'Asimetrías'], ['deficits', 'Déficits'], ['composite', 'COMPOSITE PROFILE SCORE'], ['carga', 'LOAD MONITORING'], ['intervencion', 'Specific Intervention Proposal']];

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
  const cuerpoTest = () => !test ? html`<p class="muted">Pick a test from the list.</p>` : html`
      <div class="test-sticky"><span class="muted">${playerLabel(player)} ·</span> <h3>${dn(test.name)}</h3>${hasSessions(test) ? html`<a class="button sticky-link" href=${buildHash(`test-${test.id}`, { ...KEEP(query), m: query.m ?? 'last', j: player.id })}>See all players in this test</a>` : null}</div>
      ${hasSessions(test) ? html`<${PanelTest} key=${test.id} player=${player} test=${test} catalog=${catalog} sessions=${sessions.filter((s) => s.testId === test.id)} todas=${sessions} omitted=${omitted} reload=${reload} q=${query} setQ=${setQ} positions=${positions} positionId=${positionId} />` : vbtTest(test) ? null : html`<p class="muted">This player has no sessions for this test yet.</p>`}
      ${loadTest(test) ? html`<${AltaManualCarga} key=${'am' + test.id} player=${player} catalog=${catalog} reload=${reload} fixedTest=${test} />` : null}
      ${vbtTest(test) ? (typeof fv === 'function' ? fv(test) : fv) : null}
      ${angTest(test) ? html`<${Card} titulo="Measure angles from photographs"><p class="muted">Load the two photos, check the points and save: the measures are added to this player.</p><${Angulos} key=${'ang' + player.id} jugadorId=${player.id} /><//>` : null}
      ${admiteAltaManual(test) ? html`<${AltaManualResultado} key=${'amr' + test.id} player=${player} test=${test} catalog=${catalog} reload=${reload} />` : null}`;
  const listaTests = () => !tests.length ? html`<p class="muted">Block with no tests defined.</p>` : html`
      <div class=${`test-list cols-${Math.min(5, groups.length)}`}>${groups.map((g) => html`<div key=${g}>${g === 'Sin manifestación' ? null : html`<h3>${g}</h3>`}<div class="test-items">${ordered(g).map((t) => { const ok = selectable(t); return html`<button type="button" key=${t.id} disabled=${!ok} title=${!ok ? 'No sessions for this test' : sinAsignar(t) ? 'It has a profile with no test assigned: open it and assign one' : conDatos(t) ? t.name : 'No data yet: click to add it'} class=${(test && t.id === test.id ? 'test-item on' : 'test-item') + (!conDatos(t) && ok ? ' vacio' : '')} aria-pressed=${!!test && t.id === test.id} onClick=${() => elegirTest(t.id)}>${zName(t) ? zName(t) + ' · ' : ''}${dn(t.name)}${!conDatos(t) && ok ? html` <span class="sin-datos">· no data yet</span>` : null}</button>`; })}</div></div>`)}</div>
      ${cuerpoTest()}`;
  return html`<${Card} titulo="Results by block">
    ${test ? html`<${Migas} items=${[{ label: 'Players', href: '#jugadores' }, { label: playerLabel(player) }, { label: dn(test.name) }]} />` : null}
    <div role="tablist" aria-label="Blocks" class="tabs">${BLOQUES.map(([k, n]) => html`<button type="button" role="tab" key=${k} aria-selected=${block === k} class=${block === k ? 'tab on' : 'tab'} onClick=${() => setQ({ b: k, t: undefined, v: undefined, va: undefined })}>${n}${['edicion', 'asimetrias', 'deficits', 'composite', 'carga', 'intervencion'].includes(k) ? '' : html` <span class="muted">(${allOf(k).filter(hasSessions).length})</span>`}</button>`)}</div>
    ${block === 'edicion' ? edicion : block === 'intervencion' ? html`<${PropuestaIntervencion} player=${player} />` : block === 'composite' ? html`<${CompositeProfile} player=${player} positionId=${positionId} /><${PerfilPosicionPanel} playerId=${player.id} titulo="Against his position" />` : block === 'carga' ? html`<${LoadMonitoring} player=${player} q=${query} setQ=${setQ} />` : block === 'deficits' ? html`<${Deficits} player=${player} />` : block === 'asimetrias' ? html`<${PanelAsimetrias} catalog=${catalog} sessions=${sessions} q=${query} setQ=${setQ} jugador=${playerLabel(player)} player=${player} />` : block === 'perimetros' ? html`${listaTests()}${antrop}` : listaTests()}
  <//>`;
}
