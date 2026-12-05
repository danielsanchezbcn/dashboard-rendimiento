// pages-fiabilidad.js — «¿cuánto baila cada test por sí solo?» (5/12/2026).
//
// Es la pantalla que sostiene todo lo demás del suelo de ruido: aquí se ve, test por test y variable por variable, cuánto se mueve el número sin
// que haya pasado nada, y si ese baile es menor o mayor que el cambio que al usuario le importaría detectar. Las cuentas están en ruido.js.
//
// LO QUE NO HACE, A PROPÓSITO: no esconde ni corrige nada. Una variable que baila mucho sigue mostrándose en todas las demás pantallas; lo que
// cambia es que ahora se sabe cuánto fiarse. Y no inventa un suelo de ruido donde no hay datos: por debajo de diez parejas de sesiones cercanas
// no se publica ninguna cifra, porque un error típico mal medido es peor que ninguno.

import { html, useMemo, useState } from './libs.js';
import { useApp } from './context.js';
import { Card, Msg, useLoad } from './componentes.js';
import { Copiable } from './copiar.js';
import { dn } from './nombres.js';
import { nf } from './util.js';
import { isViewable } from './relativos.js';
import { isAsymVariable } from './catalogo.js';
import { Calidad } from './ruido-ui.js';
import * as RU from './ruido.js';

const VENTANAS = [[3, '3 días'], [7, '7 días'], [14, '14 días'], [21, '21 días'], [30, '30 días']];

export function Fiabilidad({ query = {}, setQ = null }) {
  const { db, version } = useApp();
  const [ventana, setVentana] = useState(RU.VENTANA_DIAS);
  const { data, error } = useLoad(async () => {
    const [sessions, tests, variables] = await Promise.all([db.sessions.toArray(), db.tests.toArray(), db.variables.toArray()]);
    return { sessions: sessions.filter((s) => !s.status || s.status === 'valid'), tests, variables };
  }, [db, version]);

  const filas = useMemo(() => {
    if (!data) return [];
    const nomTest = new Map(data.tests.map((t) => [t.id, t.name]));
    const porVar = new Map(data.variables.map((v) => [v.id, v]));
    const mapa = RU.ruidoPorColumna(data.sessions, { ventana });
    const out = [];
    for (const r of mapa.values()) {
      const v = porVar.get(r.variableId);
      if (!v || !isViewable(v)) continue;
      out.push({ ...r, test: nomTest.get(r.testId) ?? '—', variable: v.name, esAsim: isAsymVariable(v), unidad: v.unit ?? '' });
    }
    // Primero lo que peor se porta: es lo que hay que saber.
    return out.sort((a, b) => (b.calidad?.ratio ?? -1) - (a.calidad?.ratio ?? -1));
  }, [data, ventana]);

  const parejas = useMemo(() => (data ? RU.parejasCercanas(data.sessions, { ventana }).length : 0), [data, ventana]);
  const malas = filas.filter((f) => f.calidad?.clave === 'mala').length;

  return html`<div>
    <h1 class="page-title">Fiabilidad de los tests</h1>
    <${Card} titulo="Cuánto baila cada test por sí solo">
      <p>Si repites un test a un jugador sin que haya pasado nada entre medias, el número no sale igual. Esta pantalla mide ese baile con <strong>tus propios datos</strong>: busca parejas de sesiones del mismo jugador y el mismo test separadas por pocos días y mira cuánto se movió el valor.</p>
      <p class="muted">Las dos columnas que importan son <strong>«Baila»</strong> —cuánto se mueve el número solo— y <strong>«Cambio que importa»</strong> —a partir de cuánto un cambio significaría algo—. Si lo primero es mayor que lo segundo, ese test no sirve para seguir a un jugador en el tiempo, aunque siga sirviendo para compararlo con sus compañeros.</p>
      <div class="filters">
        <label>Separación máxima entre las dos sesiones
          <select value=${String(ventana)} onChange=${(e) => { setVentana(Number(e.target.value)); setQ?.({ fv: e.target.value }); }}>
            ${VENTANAS.map(([d, n]) => html`<option key=${d} value=${String(d)}>${n}</option>`)}
          </select>
        </label>
      </div>
      <p class="muted">Cuanto más larga es la ventana, más parejas hay —y la medida es más estable— pero también se cuela más cambio real del jugador, y el baile sale inflado. Siete días es el punto por defecto.</p>
      ${error ? html`<p class="status fail" role="status">${error}</p>` : null}
      ${!data ? html`<p class="muted">Calculando…</p>` : html`
        <p><strong>${parejas}</strong> parejas de sesiones utilizables con esta ventana. Se publican ${filas.length} variables; el resto no llega a ${RU.MIN_PAREJAS} parejas y se deja en blanco a propósito, porque con menos la medida del baile es a su vez ruido.</p>
        ${malas ? html`<p class="status warn" role="status">${malas} de ${filas.length} variables bailan más de lo que te importaría detectar. Sirven para comparar entre jugadores, no para seguir a uno solo.</p>` : null}`}
    <//>
    ${filas.length ? html`<${Card} titulo="Variable a variable">
      <${Copiable} nombre="fiabilidad"><div class="table-wrap alto-limitado"><table class="calor fiabilidad">
        <thead><tr>
          <th scope="col">Test · variable</th>
          <th scope="col" class="num" title="Cuánto se mueve el número solo, en sus propias unidades. Es el error típico.">Baila</th>
          <th scope="col" class="num" title="El mismo baile en porcentaje. No se calcula en variables que pueden ser negativas, como las asimetrías.">Baila %</th>
          <th scope="col" class="num" title="A partir de cuánto un cambio significaría algo: una quinta parte de lo que se reparten los jugadores entre sí.">Cambio que importa</th>
          <th scope="col" class="num" title="Cuánto tiene que moverse un jugador entre dos tests para poder decir que se ha movido de verdad.">Cambio detectable</th>
          <th scope="col" class="num" title="Cuánto puede valer de más o de menos una medida suelta. Una asimetría más pequeña que esto no se distingue de cero.">Margen de una medida</th>
          <th scope="col" class="num">Parejas</th>
          <th scope="col">Para qué sirve</th>
        </tr></thead>
        <tbody>${filas.map((f) => html`<tr key=${f.clave}>
          <th scope="row">${dn(f.test)} · ${dn(f.variable)}${f.lado !== 'S' ? html` <small class=${f.lado === 'L' ? 'asim-l' : f.lado === 'R' ? 'asim-r' : 'asim-m'}>${f.lado}</small>` : null}</th>
          <td class="num">${nf(f.te, 2)}${f.unidad ? html` <small class="muted">${f.unidad}</small>` : null}</td>
          <td class="num">${f.cv === null ? html`<span class="muted">—</span>` : `${nf(f.cv, 1)} %`}</td>
          <td class="num">${f.swc === null ? html`<span class="muted">—</span>` : nf(f.swc, 2)}</td>
          <td class="num">${nf(f.mdc95, 2)}</td>
          <td class="num">${f.esAsim || f.lado !== 'S' ? `± ${nf(f.margen, 1)}` : html`<span class="muted">± ${nf(f.margen, 1)}</span>`}</td>
          <td class="num">${f.n}</td>
          <td><${Calidad} calidad=${f.calidad} /></td>
        </tr>`)}</tbody>
      </table></div><//>
      <p class="muted">Método de Hopkins: el baile es la desviación típica de las diferencias entre las dos sesiones dividida por √2 (se divide porque la diferencia entre dos medidas arrastra el error de las dos). El cambio que importa es 0,2 × la dispersión entre jugadores, el convenio de Cohen para «efecto pequeño». El cambio detectable es el baile × 2,77.</p>
    <//>` : null}
  </div>`;
}
