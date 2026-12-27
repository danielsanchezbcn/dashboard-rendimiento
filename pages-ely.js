// pages-ely.js — pantallas de «Passive Ely's Test» y las parejas de correlación con el Jurdan Test (28/11/2026, pedido del usuario).
//
// Lo que se enseña arriba de la página, como en la cadera y el tobillo: una tabla con la valoración elegida. Aquí la tabla lleva ADEMÁS la fila del
// Jurdan que el usuario quiere mirar al lado para correlacionarlos a ojo:
//   · en el Toe-Touch, el «Jurdan hams (shin angle = tibia vs horizontal)»;
//   · en el Passive Ely's, el «Jurdan rectus femoris (fémur vs tibia)».
// Si el Jurdan es de otro día, se dice la fecha en vez de dar a entender que se midieron a la vez.
import { html, useState } from './libs.js';
import { esNombre } from './catalogo-definicion.js';
import { Card, Desplegable, useLoad } from './componentes.js';
import { useApp } from './context.js';
import { getSetting } from './db.js';
import { referenciaPlantilla, BANDS, MIN_N_DEFAULT } from './percentiles.js';
import { fmtDay } from './fechas.js';
import { dn } from './nombres.js';
import { asimetriaCm, redondea } from './tobillo.js';
import { datosEly, sesionMasCercana, textoDe, textoMenosFlexible, JURDAN_HAMS, JURDAN_RECTO } from './ely.js';

const valorCelda = (lado, unidad) => (lado.texto
  ? html`<span class="texto-pierna" title="Anotación en lugar de resultado">${lado.texto}</span>`
  : lado.valor !== null ? `${redondea(lado.valor)}${unidad ? ` ${unidad}` : ''}` : html`<span class="muted">Sin explorar</span>`);

// Color del percentil de La Liga (29/11/2026, pedido del usuario). Es EXACTAMENTE el mismo percentil que enseña «Normative Benchmarking»: sale de
// `referenciaPlantilla`, con los dos lados en la misma distribución y el jugador fuera de su propia referencia. Si no hay muestra suficiente, no hay
// color: un color sin respaldo sería peor que ninguno.
function useBandas(variables, playerId) {
  const { db, version } = useApp();
  const claves = variables.filter(Boolean).map((v) => v.id).join(',');
  const { data } = useLoad(async () => {
    const players = await db.players.toArray();
    const porId = Object.fromEntries(players.map((p) => [p.id, p]));
    const ajuste = await getSetting(db, 'percentileMinN');
    const minN = Number.isInteger(ajuste) && ajuste >= 1 ? ajuste : MIN_N_DEFAULT;
    const out = {};
    for (const v of variables.filter(Boolean)) {
      const sessions = await db.sessions.where('testId').equals(v.testId).toArray();
      out[v.id] = referenciaPlantilla({ sessions, variable: v, sides: v.sides === 'LR' ? ['L', 'R'] : ['S'], players: porId, basis: 'pa', minN }).evalDe;
    }
    return out;
  }, [db, version, claves, playerId]);
  return data ?? {};
}
const bandaDe = (evalDe, playerId, valor) => {
  const ev = evalDe ? evalDe(playerId, valor) : null;
  return ev && ev.sufficient && ev.band !== null ? BANDS[ev.band] : null;
};

// 29/11/2026, pedido del usuario: la diferencia entre piernas ya no dice cuál es «mayor» (un número mayor no significa lo mismo en un ángulo que en
// una distancia), sino cuál tiene MENOS FLEXIBILIDAD. El sentido de cada variable lo dio el usuario y vive en ely.js, no aquí.
const textoFlex = (f) => {
  const t = textoMenosFlexible(f.variable, f.L?.valor, f.R?.valor);
  if (t) return t;
  return f.asim?.mayor ? `mayor en la ${f.asim.mayor === 'L' ? 'izquierda' : 'derecha'}` : 'simétrico';
};

// Tabla común: una fila por test, con izquierda, derecha y la diferencia entre las dos.
function TablaCorrelacion({ filas, conAsimetria = true }) {
  // La izquierda SIEMPRE en la columna «Left» y la derecha en «Right» (29/11/2026): ahora el color dice el percentil, así que lo único que distingue
  // una pierna de otra es su columna. El valor bilateral (Toe-Touch) no se centra entre las dos: se queda a la izquierda y se dice que es bilateral.
  const celda = (lado, f, extra = '', span = 1) => {
    const b = lado.valor === null ? null : bandaDe(f.evalDe, f.playerId, lado.valor);
    return html`<td colSpan=${span} class=${[extra, b ? `band-${b.key}` : ''].filter(Boolean).join(' ')}
      title=${b ? `${b.name} · percentil de La Liga ${b.range}` : ''}>${valorCelda(lado, f.unidad)}${span === 2 ? html` <span class="bilateral-nota">· bilateral</span>` : null}</td>`;
  };
  return html`<div class="table-wrap rejilla-cadera"><table>
    <thead><tr><th scope="col">Test</th><th scope="col" class="col-l">Left</th><th scope="col" class="col-r">Right</th>${conAsimetria ? html`<th scope="col">Diferencia</th>` : null}</tr></thead>
    <tbody>${filas.map((f) => html`<tr key=${f.etiqueta}>
      <th scope="row">${f.etiqueta}${f.unidad ? html` <span class="muted">· ${f.unidad}</span>` : null}${f.fecha ? html` <span class="muted">· ${fmtDay(f.fecha)}</span>` : null}</th>
      ${f.span === 2
        ? celda(f.L, f, 'bilateral', 2)
        : html`${celda(f.L, f)}${celda(f.R, f)}`}
      ${conAsimetria ? html`<td>${f.asim?.defined
        ? html`${redondea(f.asim.cm)}${f.unidad ? ` ${f.unidad}` : ''}${textoFlex(f) ? html` <span class="muted">· ${textoFlex(f)}</span>` : null}`
        : html`<span class="muted">—</span>`}</td>` : null}
    </tr>`)}</tbody></table></div>`;
}

const ladoDe = (sesion, variable, sd) => {
  const x = sesion?.values?.[variable?.id]?.[sd];
  return { valor: Number.isFinite(x) ? x : null, texto: textoDe(sesion, variable?.id, sd) };
};

// Fila de un test del Jurdan, buscando la valoración más cercana a la fecha que se está mirando.
function filaJurdan({ catalog, todas, nombreVar, fecha }) {
  const v = catalog.variables.find((x) => !x.archived && esNombre(x.name, nombreVar));
  if (!v) return null;
  const s = sesionMasCercana(todas, v.testId, fecha);
  if (!s) return null;
  const L = ladoDe(s, v, 'L'), R = ladoDe(s, v, 'R');
  return { etiqueta: dn(v.name), unidad: v.unit ?? '', L, R, asim: asimetriaCm(L.valor, R.valor), fecha: s.date === fecha ? null : s.date, variable: v };
}

// Panel de una valoración de un test de NME con su pareja del Jurdan al lado.
function PanelConJurdan({ titulo, test, variable, catalog, sessions, todas, nombreJurdan, span, playerId }) {
  const valoraciones = (sessions ?? []).filter((s) => s.testId === test.id && s.status === 'valid')
    .sort((a, b) => String(b.date ?? '').localeCompare(String(a.date ?? '')) || (b.id ?? 0) - (a.id ?? 0));
  const [sel, setSel] = useState('');
  if (!variable || !valoraciones.length) return null;
  const sesion = valoraciones.find((s) => String(s.id) === sel) ?? valoraciones[0];
  const d = datosEly(variable, sesion);
  const nota = String(sesion.nota ?? '').trim();
  // El Toe-Touch es un único valor (sides 'single'), así que se lee del lado «S» y ocupa las dos columnas; el Ely's va por pierna.
  const propia = span === 2
    ? { etiqueta: dn(variable.name), unidad: variable.unit ?? '', L: ladoDe(sesion, variable, 'S'), R: null, asim: null, span: 2, variable }
    : { etiqueta: dn(variable.name), unidad: variable.unit ?? '', L: d.L, R: d.R, asim: d.asimetria, variable };
  const jur = filaJurdan({ catalog, todas, nombreVar: nombreJurdan, fecha: sesion.date });
  const bandas = useBandas([variable, jur?.variable], playerId);
  const conBanda = (f) => ({ ...f, evalDe: bandas[f.variable?.id], playerId });
  return html`<${Card} titulo=${titulo}>
    ${valoraciones.length > 1 ? html`<div class="filters"><label>Valoración <select value=${String(sesion.id)} onChange=${(e) => setSel(e.target.value)}>
      ${valoraciones.map((s) => html`<option key=${s.id} value=${String(s.id)}>${fmtDay(s.date)}</option>`)}</select></label></div>`
      : html`<p class="muted">Valoración del ${fmtDay(sesion.date)}.</p>`}
    <${TablaCorrelacion} filas=${[propia, ...(jur ? [jur] : [])].map(conBanda)} />
    ${/* 29/11/2026, pedido del usuario: la explicación va plegada, como el resto de las del dashboard. El aviso de que FALTA la medida del Jurdan no
         se pliega: eso no es una explicación, es la razón de que la tabla tenga una fila menos, y escondido no se vería. */ ''}
    ${jur
      ? html`<${Desplegable} titulo="Cómo se lee esta tabla">
          <p class="muted">Debajo, el <strong>${dn(nombreJurdan)}</strong> del mismo jugador${jur.fecha ? `, su última medida, del ${fmtDay(jur.fecha)}` : ', de la misma fecha'}, para poder correlacionarlos. El color es el percentil de La Liga de cada valor, el mismo que enseña «Normative Benchmarking»; sin muestra suficiente no se pinta.</p>
          <p class="muted">La diferencia es entre las dos piernas, en la unidad de cada test, y al lado se dice qué pierna tiene <strong>menos flexibilidad</strong>: en el Ely's, la de más centímetros; en el Jurdan, la de menos grados, salvo el psoas, que va al revés.</p>
        <//>`
      : html`<p class="muted">Este jugador todavía no tiene medidas de <strong>${dn(nombreJurdan)}</strong>, que es lo que se enseñaría al lado para poder correlacionarlo.</p>`}
    ${nota ? html`<p class="hip-nota"><strong>Anotación de la valoración:</strong> ${nota}</p>` : null}
  <//>`;
}

export const PanelEly = ({ test, catalog, sessions, todas, playerId }) => html`<${PanelConJurdan} titulo="Passive Ely's assessment" test=${test} catalog=${catalog} sessions=${sessions} todas=${todas} playerId=${playerId}
  variable=${catalog.variables.find((v) => v.testId === test.id && !v.archived && /passive\s*ely/i.test(v.name))} nombreJurdan=${JURDAN_RECTO} />`;

export const PanelToeTouch = ({ test, catalog, sessions, todas, playerId }) => html`<${PanelConJurdan} titulo="Toe-touch assessment" test=${test} catalog=${catalog} sessions=${sessions} todas=${todas} playerId=${playerId}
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
