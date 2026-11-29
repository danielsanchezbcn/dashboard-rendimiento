// pages-ely.js — pantallas de «Passive Ely's Test» y las parejas de correlación con el Jurdan Test (28/11/2026, pedido del usuario).
//
// Lo que se enseña arriba de la página, como en la cadera y el tobillo: una tabla con la valoración elegida. Aquí la tabla lleva ADEMÁS la fila del
// Jurdan que el usuario quiere mirar al lado para correlacionarlos a ojo:
//   · en el Toe-Touch, el «Jurdan hams (shin angle = tibia vs horizontal)»;
//   · en el Passive Ely's, el «Jurdan rectus femoris (fémur vs tibia)».
// Si el Jurdan es de otro día, se dice la fecha en vez de dar a entender que se midieron a la vez.
import { html, useState } from './libs.js';
import { Card } from './componentes.js';
import { fmtDay } from './fechas.js';
import { dn } from './nombres.js';
import { asimetriaCm, redondea } from './tobillo.js';
import { datosEly, sesionMasCercana, textoDe, JURDAN_HAMS, JURDAN_RECTO } from './ely.js';

const valorCelda = (lado, unidad) => (lado.texto
  ? html`<span class="texto-pierna" title="Anotación en lugar de resultado">${lado.texto}</span>`
  : lado.valor !== null ? `${redondea(lado.valor)}${unidad ? ` ${unidad}` : ''}` : html`<span class="muted">Sin explorar</span>`);

// Tabla común: una fila por test, con izquierda, derecha y la diferencia entre las dos.
function TablaCorrelacion({ filas, conAsimetria = true }) {
  return html`<div class="table-wrap rejilla-cadera"><table>
    <thead><tr><th scope="col">Test</th><th scope="col">Left</th><th scope="col">Right</th>${conAsimetria ? html`<th scope="col">Diferencia</th>` : null}</tr></thead>
    <tbody>${filas.map((f) => html`<tr key=${f.etiqueta}>
      <th scope="row">${f.etiqueta}${f.unidad ? html` <span class="muted">· ${f.unidad}</span>` : null}${f.fecha ? html` <span class="muted">· ${fmtDay(f.fecha)}</span>` : null}</th>
      ${f.span === 2
        ? html`<td colSpan="2" class="bilateral">${valorCelda(f.L, f.unidad)}</td>`
        : html`<td>${valorCelda(f.L, f.unidad)}</td><td>${valorCelda(f.R, f.unidad)}</td>`}
      ${conAsimetria ? html`<td>${f.asim?.defined
        ? html`${redondea(f.asim.cm)}${f.unidad ? ` ${f.unidad}` : ''}${f.asim.mayor ? html` <span class="muted">· mayor en la ${f.asim.mayor === 'L' ? 'izquierda' : 'derecha'}</span>` : html` <span class="muted">· simétrico</span>`}`
        : html`<span class="muted">—</span>`}</td>` : null}
    </tr>`)}</tbody></table></div>`;
}

const ladoDe = (sesion, variable, sd) => {
  const x = sesion?.values?.[variable?.id]?.[sd];
  return { valor: Number.isFinite(x) ? x : null, texto: textoDe(sesion, variable?.id, sd) };
};

// Fila de un test del Jurdan, buscando la valoración más cercana a la fecha que se está mirando.
function filaJurdan({ catalog, todas, nombreVar, fecha }) {
  const v = catalog.variables.find((x) => !x.archived && x.name === nombreVar);
  if (!v) return null;
  const s = sesionMasCercana(todas, v.testId, fecha);
  if (!s) return null;
  const L = ladoDe(s, v, 'L'), R = ladoDe(s, v, 'R');
  return { etiqueta: dn(v.name), unidad: v.unit ?? '', L, R, asim: asimetriaCm(L.valor, R.valor), fecha: s.date === fecha ? null : s.date };
}

// Panel de una valoración de un test de NME con su pareja del Jurdan al lado.
function PanelConJurdan({ titulo, test, variable, catalog, sessions, todas, nombreJurdan, span }) {
  const valoraciones = (sessions ?? []).filter((s) => s.testId === test.id && s.status === 'valid')
    .sort((a, b) => String(b.date ?? '').localeCompare(String(a.date ?? '')) || (b.id ?? 0) - (a.id ?? 0));
  const [sel, setSel] = useState('');
  if (!variable || !valoraciones.length) return null;
  const sesion = valoraciones.find((s) => String(s.id) === sel) ?? valoraciones[0];
  const d = datosEly(variable, sesion);
  const nota = String(sesion.nota ?? '').trim();
  // El Toe-Touch es un único valor (sides 'single'), así que se lee del lado «S» y ocupa las dos columnas; el Ely's va por pierna.
  const propia = span === 2
    ? { etiqueta: dn(variable.name), unidad: variable.unit ?? '', L: ladoDe(sesion, variable, 'S'), R: null, asim: null, span: 2 }
    : { etiqueta: dn(variable.name), unidad: variable.unit ?? '', L: d.L, R: d.R, asim: d.asimetria };
  const jur = filaJurdan({ catalog, todas, nombreVar: nombreJurdan, fecha: sesion.date });
  return html`<${Card} titulo=${titulo}>
    ${valoraciones.length > 1 ? html`<div class="filters"><label>Valoración <select value=${String(sesion.id)} onChange=${(e) => setSel(e.target.value)}>
      ${valoraciones.map((s) => html`<option key=${s.id} value=${String(s.id)}>${fmtDay(s.date)}</option>`)}</select></label></div>`
      : html`<p class="muted">Valoración del ${fmtDay(sesion.date)}.</p>`}
    <${TablaCorrelacion} filas=${[propia, ...(jur ? [jur] : [])]} />
    <p class="muted">${jur
      ? html`Debajo, el <strong>${dn(nombreJurdan)}</strong> del mismo jugador${jur.fecha ? `, medido el ${fmtDay(jur.fecha)}` : ', de la misma fecha'}, para poder correlacionarlos. La diferencia es entre las dos piernas, en la unidad de cada test.`
      : html`Este jugador todavía no tiene medidas de <strong>${dn(nombreJurdan)}</strong>, que es lo que se enseñaría al lado para poder correlacionarlo.`}</p>
    ${nota ? html`<p class="hip-nota"><strong>Anotación de la valoración:</strong> ${nota}</p>` : null}
  <//>`;
}

export const PanelEly = ({ test, catalog, sessions, todas }) => html`<${PanelConJurdan} titulo="Passive Ely's assessment" test=${test} catalog=${catalog} sessions=${sessions} todas=${todas}
  variable=${catalog.variables.find((v) => v.testId === test.id && !v.archived && /passive\s*ely/i.test(v.name))} nombreJurdan=${JURDAN_RECTO} />`;

export const PanelToeTouch = ({ test, catalog, sessions, todas }) => html`<${PanelConJurdan} titulo="Toe-touch assessment" test=${test} catalog=${catalog} sessions=${sessions} todas=${todas}
  variable=${catalog.variables.find((v) => v.testId === test.id && !v.archived && /toe-touch/i.test(v.name))} nombreJurdan=${JURDAN_HAMS} span=${2} />`;

// Rejilla de escritura de Ely's: dos casillas, y en cada una se puede escribir un número o un texto («LCA»). Enter pasa a la siguiente.
export function RejillaEly({ variable, valores, setVal }) {
  const onKey = (e) => {
    if (e.key !== 'Enter' || e.target.tagName !== 'INPUT') return;
    e.preventDefault();
    const campos = [...e.currentTarget.querySelectorAll('input')];
    (campos[campos.indexOf(e.target) + 1] ?? e.currentTarget.parentElement?.querySelector('.nota-valoracion textarea'))?.focus();
  };
  const n = (sd) => { const t = String(valores[variable.id]?.[sd] ?? '').trim(); const x = Number(t.replace(',', '.')); return t === '' || !Number.isFinite(x) ? NaN : x; };
  return html`<div class="table-wrap rejilla-cadera" onKeyDown=${onKey}><table>
    <thead><tr><th scope="col">Test</th><th scope="col">Left</th><th scope="col">Right</th><th scope="col">Diferencia</th></tr></thead>
    <tbody><tr><th scope="row">${dn(variable.name)} <span class="muted">· ${variable.unit || 'cm'}</span></th>
      ${['L', 'R'].map((sd) => html`<td key=${sd}><input aria-label=${`${dn(variable.name)} · ${sd === 'L' ? 'izquierda' : 'derecha'}`}
        value=${valores[variable.id]?.[sd] ?? ''} onInput=${setVal(variable.id, sd)} placeholder="cm o texto" /></td>`)}
      <td>${asimetriaCm(n('L'), n('R')).defined ? `${redondea(asimetriaCm(n('L'), n('R')).cm)} cm` : html`<span class="muted">—</span>`}</td></tr></tbody></table></div>`;
}
