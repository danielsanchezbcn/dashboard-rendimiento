import { html, useState } from './libs.js';
import { useApp } from './context.js';
import { Card, Msg, Sintetico, useLoad, useRunner } from './componentes.js';
import { AJUSTE_VEL } from './excentrica.js';
import { AJUSTE_CONFIANZA, CONFIANZAS, CONFIANZA_DEFECTO } from './asimetria-contexto.js';
import { AJUSTE_CORTES, CORTES_DEFAULT, cortesDe } from './carta.js';
import { MIN_BANDA_ABSOLUTO } from './cohen.js';
import { getSetting, setSetting, clearSetting } from './db.js';
import { listPositions, createPosition, renamePosition, setPositionActive, movePosition, deletePosition, positionUsage } from './posiciones.js';
import { loadSyntheticDemo, deleteSynthetic, countSynthetic, totalOf } from './sinteticos.js';
import { CUALIDADES, UMBRALES_DEFAULT, pesosDe } from './composite.js';
import { comprobarNombres } from './usos.js';
import { listCatalog } from './catalogo.js';

// ---------- Posiciones: lista definida por el usuario con orden configurable (D9) ----------

function PositionRow({ p, first, last, used }) {
  const { db, bump } = useApp();
  const [edit, setEdit] = useState(false);
  const [name, setName] = useState(p.name);
  const { msg, run, busy } = useRunner();
  const act = (fn) => run(async () => { await fn(); bump(); });
  return html`<tr class=${p.active ? '' : 'inactive'}>
    <td>${edit
      ? html`<input type="text" aria-label="Position name" value=${name} onInput=${(e) => setName(e.target.value)} />`
      : html`${p.name} ${p.synthetic ? html`<${Sintetico} />` : null} ${p.active ? null : html`<span class="badge">ARCHIVED</span>`}`}
      <${Msg} msg=${msg} /></td>
    <td class="num">${used}</td>
    <td class="acts">
      <button type="button" class="secondary" aria-label=${`Move ${p.name} up`} disabled=${first || busy} onClick=${act(() => movePosition(db, p.id, 'up'))}>↑</button>
      <button type="button" class="secondary" aria-label=${`Move ${p.name} down`} disabled=${last || busy} onClick=${act(() => movePosition(db, p.id, 'down'))}>↓</button>
      ${edit
        ? html`<button type="button" disabled=${busy} onClick=${act(async () => { await renamePosition(db, p.id, name); setEdit(false); })}>Save</button><button type="button" class="secondary" onClick=${() => { setEdit(false); setName(p.name); }}>Cancel</button>`
        : html`<button type="button" class="secondary" onClick=${() => setEdit(true)}>Rename</button>`}
      <button type="button" class="secondary" disabled=${busy} onClick=${act(() => setPositionActive(db, p.id, !p.active))}>${p.active ? 'Archive' : 'Activate'}</button>
      <button type="button" class="secondary" disabled=${busy || used > 0} title=${used > 0 ? 'History records use it: archive it instead' : ''} onClick=${act(async () => { if (confirm(`Delete the «${p.name}» position?`)) await deletePosition(db, p.id); })}>Delete</button>
    </td></tr>`;
}

export function PosicionesCard() {
  const { db, version, bump } = useApp();
  const [name, setName] = useState('');
  const { msg, run, busy } = useRunner();
  const { data } = useLoad(async () => {
    const list = await listPositions(db);
    const usage = {};
    for (const p of list) usage[p.id] = await positionUsage(db, p.id);
    return { list, usage };
  }, [db, version]);
  if (!data) return html`<${Card} titulo="Positions"><p>Loading…</p><//>`;
  return html`
    <${Card} titulo="Positions" id="posiciones">
      <p>A list you define yourself; none is preloaded. <strong>The order is the one you set</strong> with the arrows: new positions are added at the end and there is no fixed order. A position used in any history is not deleted: it is archived.</p>
      ${data.list.length === 0 ? html`<p class="muted">No positions yet.</p>` : html`<div class="table-wrap"><table>
        <thead><tr><th scope="col">Position (in order)</th><th scope="col" class="num">Records using it</th><th scope="col"><span class="sr">Actions</span></th></tr></thead>
        <tbody>${data.list.map((p, i) => html`<${PositionRow} key=${p.id} p=${p} first=${i === 0} last=${i === data.list.length - 1} used=${data.usage[p.id]} />`)}</tbody></table></div>`}
      <form class="fields" onSubmit=${run(async () => { await createPosition(db, { name }); setName(''); bump(); }, 'position created at the end of the list.')}>
        <label>New position <input type="text" required value=${name} onInput=${(e) => setName(e.target.value)} /></label>
        <div class="actions"><button type="submit" disabled=${busy}>Add position</button></div>
      </form>
      <${Msg} msg=${msg} />
    <//>`;
}

// ---------- Ventana antropométrica ----------

// ---------- Muestra mínima para percentiles (D52) ----------

export function PercentilCard() {
  const { db, version, bump } = useApp();
  const [input, setInput] = useState(null);
  const { msg, setMsg } = useRunner();
  const { data: saved } = useLoad(async () => (await getSetting(db, 'percentileMinN')) ?? null, [db, version]);
  const cur = Number.isInteger(saved) && saved >= 1 ? saved : 10;
  const shown = input ?? String(cur);
  const save = async (e) => {
    e.preventDefault();
    const n = Number(shown);
    if (!Number.isInteger(n) || n < 1 || n > 1000) return setMsg({ level: 'fail', text: 'Enter a whole number of players between 1 and 1000.' });
    await setSetting(db, 'percentileMinN', n);
    setInput(null);
    setMsg({ level: 'ok', text: `minimum of ${n} players saved.` });
    bump();
  };
  return html`
    <${Card} titulo="Minimum sample for percentiles">
      ${/* 27/12/2026: este número hace ahora DOS cosas y la tarjeta tiene que decirlo, o el usuario creerá que sigue decidiendo solo lo de
           los percentiles. Para la banda de asimetría dejó de ser un corte y pasó a ser la raya entre «confirmada» y «provisional». */ ''}
      <p>Minimum number of players in the «La Liga» reference for a percentile to be shown as a ranking and coloured. With fewer players it
        shows «too few players» with the N, without colour.</p>
      <p>It also sets where an <strong>asymmetry grade stops being provisional</strong>. Grades are drawn from         ${MIN_BANDA_ABSOLUTO} players up — below that the standard deviation describes nothing and no grade is given at all — but between
        ${MIN_BANDA_ABSOLUTO} and this number they are marked with a dashed outline, because a cut-off set on few players moves a lot and
        tends to sit low, so it flags more than it should. Raising this number marks more grades as provisional; it does not hide them.</p>
      <form class="fields" onSubmit=${save}>
        <label>Players <input type="number" min="1" max="1000" value=${shown} onInput=${(e) => setInput(e.target.value)} /></label>
        <div class="actions"><button type="submit">Save</button></div>
      </form>
      <${Msg} msg=${msg} />
    <//>`;
}

// ---------- Puerta de la fase excéntrica (23/12/2026) ----------

export function PuertaExcentricaCard() {
  const { db, version, bump } = useApp();
  const [input, setInput] = useState(null);
  const { msg, setMsg } = useRunner();
  const { data: saved } = useLoad(async () => (await getSetting(db, AJUSTE_VEL)) ?? null, [db, version]);
  const cur = Number.isFinite(Number(saved)) && Number(saved) > 0 ? Number(saved) : 0;
  const shown = input ?? String(cur);
  const save = async (e) => {
    e.preventDefault();
    const n = Number(shown);
    if (!Number.isFinite(n) || n < 0 || n > 5) return setMsg({ level: 'fail', text: 'Enter a velocity between 0 and 5 m/s. 0 switches the gate off.' });
    await setSetting(db, AJUSTE_VEL, n);
    setInput(null);
    setMsg({ level: 'ok', text: n > 0 ? `threshold of ${n} m/s saved.` : 'gate switched off: every repetition counts again.' });
    bump();
  };
  return html`
    <${Card} titulo="Minimum descent velocity in the SL CMJ">
      <p>To measure the ability to brake, braking has to have happened. A repetition in which the player descends slowly still produces an eccentric value, but it does not measure their deceleration ability. With a threshold above zero, the <strong>eccentric</strong> readings of repetitions that do not reach that velocity stop counting towards the between-player spread that sets Cohen’s bands. Nothing is deleted or excluded: the jump still counts in full for the height and for the concentric phase.</p>
      <p class="muted">Currently: <strong>${cur > 0 ? `${cur} m/s` : 'off'}</strong>. Cohen and colleagues propose 0,6 m/s for this test, as a potential target and not as a validated cut-off. In «Test reliability» you can see what it would do to your data before switching it on. SL CMJ only: ForceDecks stopped exporting the eccentric velocity of the bilateral CMJ.</p>
      <form class="fields" onSubmit=${save}>
        <label>m/s <input type="number" min="0" max="5" step="0.05" value=${shown} onInput=${(e) => setInput(e.target.value)} /></label>
        <div class="actions"><button type="submit">Save</button></div>
      </form>
      <${Msg} msg=${msg} />
    <//>`;
}

// ---------- Nivel de confianza del margen de medición (23/12/2026) ----------

const ETIQUETA_CONFIANZA = {
  95: '95 % · the criterion of Exell et al. (2012) and the one assumed when «MDC» is written',
  90: '90 % · less demanding: it flags more asymmetries as real, and with them more false alarms',
};

export function ConfianzaMargenCard() {
  const { db, version, bump } = useApp();
  const { msg, setMsg } = useRunner();
  const { data: saved } = useLoad(async () => (await getSetting(db, AJUSTE_CONFIANZA)) ?? null, [db, version]);
  const cur = Number(saved) === 90 ? 90 : CONFIANZA_DEFECTO;
  const guardar = async (pct) => {
    await setSetting(db, AJUSTE_CONFIANZA, pct);
    setMsg({ level: 'ok', text: `margin at ${pct} % saved.` });
    bump();
  };
  return html`
    <${Card} titulo="How demanding the repeat range is (asymmetries)">
      <p>An asymmetry only counts as real if it falls outside the margin of the measurement itself. This setting decides how far outside. With <strong>95 %</strong> fewer asymmetries are flagged as real, but almost none of those flagged is a false alarm. With <strong>90 %</strong> more are flagged, and some will be by chance. It affects no data: only where the line is drawn.</p>
      <p class="muted">95 % is the one Exell and colleagues (2012) use when testing each asymmetry against the athlete’s own
        variability, and the one assumed when the literature writes «MDC» with no further detail. 90 % is preferred by part of sport science
        when letting a real problem through costs more than a false alarm. There is no single consensus, which is why it is chosen here.</p>
      <p class="muted">In that same work, of eight trained athletes, only 39 % of the kinematic variables and 23 % of the kinetic ones
        had a significant asymmetry, and there were asymmetries above 90 % that were not significant because the athlete’s own variability
        was enormous. That most do not pass the cut-off is the published finding, not a defect of the chart.</p>
      ${/* El rótulo vive aquí y no en `asimetria-contexto.js`: aquella es la lógica, y su texto visible va en inglés como el resto de los
           cuadros; esta pantalla está en español. */ ''}
      <div class="fields">${CONFIANZAS.map((c) => html`<label class="check" key=${c.pct}>
        <input type="radio" name="confianza-margen" checked=${cur === c.pct} onChange=${() => guardar(c.pct)} /> ${ETIQUETA_CONFIANZA[c.pct]}
      </label>`)}</div>
      <${Msg} msg=${msg} />
    <//>`;
}

// ---------- Niveles de la carta del jugador (23/12/2026) ----------

export function CortesCartaCard() {
  const { db, version, bump } = useApp();
  const [borr, setBorr] = useState(null);
  const { msg, setMsg } = useRunner();
  const { data: guardado } = useLoad(async () => cortesDe(await getSetting(db, AJUSTE_CORTES)), [db, version]);
  const cur = guardado ?? CORTES_DEFAULT;
  const val = (k) => (borr && borr[k] !== undefined ? borr[k] : String(cur[k]));
  const guardar = async (e) => {
    e.preventDefault();
    const plata = Number(val('plata')), oro = Number(val('oro'));
    if (![plata, oro].every((n) => Number.isFinite(n) && n >= 0 && n <= 100)) return setMsg({ level: 'fail', text: 'Both cut-offs go between 0 and 100.' });
    if (oro < plata) return setMsg({ level: 'fail', text: 'The gold cut-off cannot sit below the silver one: silver would be left with no band.' });
    await setSetting(db, AJUSTE_CORTES, { plata, oro });
    setBorr(null);
    setMsg({ level: 'ok', text: `bronce < ${plata} · plata ${plata}–${oro} · oro ≥ ${oro}.` });
    bump();
  };
  return html`
    <${Card} titulo="Player card levels">
      <p>The card shows gold, silver or bronze according to the overall score, which is the mean of the six COMPOSITE qualities. Here you decide where the two cut-offs sit.</p>
      <p class="muted">They come set at <strong>35</strong> and <strong>65</strong>, the same thresholds that already colour all your tables. EA uses bronze up to 64, silver 65–74 and gold from 75 upwards, but those cut-offs live on an absolute scale where the average professional is around 65; this score is the mean of six percentiles of your own database, whose median is 50 by construction. Measured on your players, EA’s cut-offs would leave 75 % in bronze and under 5 % in silver, because their silver band is 10 points wide and this scale has a standard deviation of 23.</p>
      <form class="fields" onSubmit=${guardar}>
        <label>Silver from <input type="number" min="0" max="100" step="1" value=${val('plata')} onInput=${(e) => setBorr({ ...borr, plata: e.target.value })} /></label>
        <label>Gold from <input type="number" min="0" max="100" step="1" value=${val('oro')} onInput=${(e) => setBorr({ ...borr, oro: e.target.value })} /></label>
        <div class="actions"><button type="submit">Save</button></div>
      </form>
      <p class="muted">Currently: bronze below ${cur.plata} · silver from ${cur.plata} to ${cur.oro} · gold from ${cur.oro} upwards.</p>
      <${Msg} msg=${msg} />
    <//>`;
}

// ---------- Datos sintéticos ----------

export function SinteticosCard() {
  const { db, version, bump } = useApp();
  const { msg, run, busy } = useRunner();
  const { data } = useLoad(() => countSynthetic(db), [db, version]);
  const total = data ? totalOf(data) : 0;
  return html`
    <${Card} titulo="Synthetic demo data" id="sinteticos">
      <p>Fictional data for testing the application. They carry the <${Sintetico} /> tag and are all deleted together with one button. <strong>They do not represent real players, positions or measurements.</strong> They include the two synthetic positions and players A to F from the acceptance set in <code>REQUISITOS.md</code>, plus a pair of names that differ only by an accent, to test the candidate suggestions.</p>
      ${data ? html`<p class=${'status ' + (total ? 'warn' : '')}>${total ? `There are ${total} synthetic records: ${data.players} players, ${data.playerAliases} aliases, ${data.positions} positions, ${data.playerPositions} position records and ${data.anthropometry} measurements.` : 'No synthetic data loaded.'}</p>` : null}
      <div class="actions">
        <button type="button" disabled=${busy || total > 0} onClick=${run(async () => { const r = await loadSyntheticDemo(db); bump(); return r; }, (r) => `${r.counts.players} synthetic players loaded (batch ${r.batch}).`)}>Load synthetic data</button>
        <button type="button" class="danger" disabled=${busy || total === 0} onClick=${run(async () => {
          if (!confirm(`ALL synthetic data will be deleted (${total} records: players, aliases, synthetic positions, history and synthetic measurements). Real data is not touched. Continue?`)) throw new Error('Deletion cancelled: nothing was deleted.');
          const r = await deleteSynthetic(db);
          bump();
          return r;
        }, (r) => `${totalOf(r)} synthetic records deleted.`)}>Delete all synthetic data</button>
      </div>
      <p class="muted">If you restore a backup made while synthetic data was loaded, it will come back. If any real record depends on a synthetic one (a real player with a synthetic position, for example), nothing is deleted until you reassign it.</p>
      <${Msg} msg=${msg} />
    <//>`;
}

// ---------- COMPOSITE PROFILE SCORE: pesos de cada cualidad y umbrales de las reglas (13/11/2026, especificación v0.3 §3.10) ----------

export function CompositeCard() {
  const { db, version, bump } = useApp();
  const [borrador, setBorrador] = useState(null);
  const { msg, setMsg } = useRunner();
  const { data: cfg } = useLoad(async () => (await getSetting(db, 'compositeConfig')) ?? {}, [db, version]);
  if (!cfg) return null;
  const umbrales = { ...UMBRALES_DEFAULT, ...(cfg.umbrales ?? {}) };
  const pesos = cfg.pesos ?? {};
  const d = borrador ?? { pesos: Object.fromEntries(CUALIDADES.map((c) => [c.id, pesosDe(c, pesos).map((p) => String(Math.round(p * 1000) / 10))])), umbrales: Object.fromEntries(Object.entries(umbrales).map(([k, v]) => [k, String(v)])) };
  const set = (patch) => setBorrador({ ...d, ...patch });
  const setPeso = (id, i, val) => set({ pesos: { ...d.pesos, [id]: d.pesos[id].map((x, k) => (k === i ? val : x)) } });
  const guardar = async (e) => {
    e.preventDefault();
    const out = { pesos: {}, umbrales: {} };
    for (const c of CUALIDADES) {
      const vals = d.pesos[c.id].map((x) => Number(String(x).replace(',', '.')));
      if (vals.some((v) => !Number.isFinite(v) || v < 0)) return setMsg({ level: 'fail', text: `The weights of ${c.nombre} have to be numbers from 0 upwards.` });
      if (!(vals.reduce((a, b) => a + b, 0) > 0)) return setMsg({ level: 'fail', text: `${c.nombre} cannot have all its weights at zero.` });
      out.pesos[c.id] = vals.map((v) => v / 100);
    }
    for (const k of Object.keys(UMBRALES_DEFAULT)) {
      const v = Number(d.umbrales[k]);
      if (!Number.isFinite(v) || v < 0 || v > 100) return setMsg({ level: 'fail', text: 'The thresholds are percentiles between 0 and 100.' });
      out.umbrales[k] = v;
    }
    await setSetting(db, 'compositeConfig', out);
    setBorrador(null); setMsg({ level: 'ok', text: 'Weights and thresholds saved.' }); bump();
  };
  const volver = async () => { await clearSetting(db, 'compositeConfig'); setBorrador(null); setMsg({ level: 'ok', text: 'The weights and thresholds from the specification have been restored.' }); bump(); };
  return html`<${Card} titulo="COMPOSITE PROFILE SCORE">
    <p>Weights of each quality’s scoring variables (in %, over the quality’s total: if they do not add up to 100 they are shared out in proportion) and thresholds for the orientation texts. The starting values are those of the specification.</p>
    <form class="fields" onSubmit=${guardar}>
      ${CUALIDADES.map((c) => html`<fieldset key=${c.id}><legend>${c.nombre}</legend>
        ${c.scores.map((s, i) => html`<label key=${i}>${s.tipo === 'fvpmax' ? 'Back Squat F–V · optimal power (W/kg)' : html`${s.orz ? 'Drop Jump (ORZ) · ' : s.test + ' · '}${s.variable}${s.rel ? '/BM' : ''}`} <input type="number" min="0" max="100" step="0.1" value=${d.pesos[c.id][i]} onInput=${(e) => setPeso(c.id, i, e.target.value)} /></label>`)}
      </fieldset>`)}
      <fieldset><legend>Thresholds for the orientation texts (percentile)</legend>
        <label>Low threshold (p35): jump height, Knee Iso-Push, Dynamic Strength, DSI, depth and contraction time <input type="number" min="0" max="100" value=${d.umbrales.p35} onInput=${(e) => set({ umbrales: { ...d.umbrales, p35: e.target.value } })} /></label>
        <label>High threshold (p65): Prioritize Power, Reactive strategy, «Snappy» (contraction time) and the three weighted Eccentric Deceleration variables <input type="number" min="0" max="100" value=${d.umbrales.p65} onInput=${(e) => set({ umbrales: { ...d.umbrales, p65: e.target.value } })} /></label>
        <label>Very high threshold (p90): depth, «Prioritize increase depth» <input type="number" min="0" max="100" value=${d.umbrales.p90} onInput=${(e) => set({ umbrales: { ...d.umbrales, p90: e.target.value } })} /></label>
      </fieldset>
      <div class="actions"><button type="submit">Save</button> <button type="button" class="secondary" onClick=${volver}>Back to the specification values</button></div>
    </form>
    <${Msg} msg=${msg} />
  <//>`;
}

// ---------- Comprobación de nombres (14/11/2026): el código localiza tests y variables por su NOMBRE; esta tarjeta comprueba que los encuentra todos ----------

export function NombresCard() {
  const { db, version } = useApp();
  const { data } = useLoad(async () => comprobarNombres(await listCatalog(db)), [db, version]);
  if (!data) return null;
  const porTipo = { test: 'Test not found', variable: 'Variable not found', duplicado: 'Repeated name', equivalente: 'Equivalent names' };
  return html`<${Card} titulo="Name check">
    <p>Several parts of the dashboard locate a test or a variable by its name: the radar, the Premier League and Natera references, the iso-hold/iso-push pairing, the DSI, EUR and ORZ panels, and the COMPOSITE PROFILE SCORE block. If you rename something they use, they stop finding it without raising any error. This is checked against your catalogue.</p>
    ${!data.length
      ? html`<p class="status ok" role="status">All correct: every test and every variable the code looks up by name is in your catalogue, and there are no repeated or equivalent names.</p>`
      : html`<p class="status warn" role="status">${data.length} ${data.length === 1 ? 'warning' : 'warnings'}.</p>
        <div class="table-wrap"><table>
          <thead><tr><th scope="col">Warning</th><th scope="col">Where</th><th scope="col">What it looks for</th><th scope="col">Detail</th></tr></thead>
          <tbody>${data.map((p, i) => html`<tr key=${i}><td>${porTipo[p.tipo] ?? p.tipo}</td><td>${p.quien ?? '—'}</td><td>${p.test ?? '—'}${p.variable ? ` · ${p.variable}` : ''}</td><td>${p.detalle}</td></tr>`)}</tbody>
        </table></div>
        <p class="muted">To fix it, give the test or the variable back the name the dashboard expects (in the Catalogue), or tell me the new name and I will add it as an equivalent in the code.</p>`}
  <//>`;
}
