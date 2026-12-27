// alta-manual-ui.js — los formularios de alta manual: cargas de Iso-Hold / RM y resultados de tests sin exportación de VALD.
//
// 24/12/2026: sale de `pages-evolucion.js` (ver la nota de grafico-config.js). La lógica de qué admite alta manual sigue en
// `alta-manual.js` e `isohold.js`; aquí solo está el formulario.

import { html, useState } from './libs.js';
import { useApp } from './context.js';
import { Card, Desplegable, Msg, useRunner } from './componentes.js';
import { todayIso } from './fechas.js';
import { addManualLoad, RM_MISMA_CARGA } from './isohold.js';
import { LOAD_VARIABLE_NAMES } from './catalogo-definicion.js';
import { addManualSession, variablesAltaManual } from './alta-manual.js';
import { escalaDe, gradosDeEscala, etiquetaValor, ESCALA_TOBILLO } from './hip.js';
import { testHip } from './hip-excel.js';
import { admiteTexto } from './ely.js';
import { RejillaEly } from './pages-ely.js';
import { RejillaCadera, RejillaTobillo } from './pages-hip.js';
import { UMBRAL_TOBILLO, UMBRAL_ASIMETRIA_CM } from './tobillo.js';
import { dn, mismoTest } from './nombres.js';

export function AltaManualCarga({ player, catalog, reload, fixedTest = null }) {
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
export function AltaManualResultado({ player, test, catalog, reload }) {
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
