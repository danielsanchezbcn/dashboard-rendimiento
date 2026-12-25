// sesiones-edicion.js — corregir, excluir y borrar una sesión ya guardada, y la tabla desde la que se hace.
//
// 24/12/2026: sale de `pages-evolucion.js` (ver la nota de grafico-config.js). Es lo único de aquella pantalla que ESCRIBE en la base de
// datos del usuario, así que tenerlo aparte y a la vista es lo que corresponde a lo que hace.

import { html, useState } from './libs.js';
import { useApp } from './context.js';
import { Desplegable, Msg, useRunner } from './componentes.js';
import { fmtDay } from './fechas.js';
import { isAsymVariable } from './catalogo.js';
import { AsimTexto } from './asim-ui.js';
import { setSessionExcluded, deleteSessionPermanently, correctSession } from './evolucion.js';
import { playerLabel, nameMatchesPlayer } from './jugadores.js';
import { dn } from './nombres.js';
import { nf2 as nf } from './util.js';

const numIn = (t) => { const x = String(t ?? '').trim(); return x === '' ? null : Number(x.replace(',', '.')); };

// Corrección de una sesión guardada: sustituye fecha, hora, valores de ESTA variable y repeticiones en la misma fila (no crea otra sesión).
export function FormCorregir({ s, variable, done, cancel }) {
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

export function AccionesSesion({ s, player, test, reload, many, variable }) {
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

export function TablaSesiones({ sessions, vars, variable, player, test, reload }) {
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
