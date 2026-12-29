// vista-historico-tests.js — pestaña «Testing timeline» del perfil del jugador (29/12/2026, pedido de Dani).
//
// Qué se ve: una línea de tiempo de arriba abajo, de lo más antiguo a lo más reciente, con el último registro de cada test del jugador. Encima
// de todo, los tests que nunca se le han hecho. El cálculo entero vive en `historico-tests.js`; aquí solo se coloca.
//
// POR QUÉ ES `vista-` Y NO `pages-`. Es un panel que compone la ficha del jugador, y la ficha (`pages-evolucion.js`) es una pantalla: si esto
// fuera `pages-historico.js`, importarlo desde ahí sería una importación pantalla a pantalla, que es justo lo que el trinquete de
// `prueba-arquitectura.test.mjs` tiene congelado en 33 y solo deja bajar. Mismo sitio que `vista-compensacion.js` y `vista-patrones.js`.
//
// POR QUÉ EL ORDEN ES «LO VIEJO ARRIBA». Lo pidió así Dani («2023, 2024, 2025, 2026 mes a mes») y además es lo que conviene: lo que hay que
// mirar es lo que lleva tiempo sin hacerse, y así cae donde primero llega la vista. Bajando por la lista las fechas son cada vez más frescas.
//
// POR QUÉ SALEN LOS MESES VACÍOS. Un mes sin nada también informa: en ese mes no quedó la última medición de ningún test. Quitarlos rompería el
// ritmo regular que es lo que deja leer esto como una línea de tiempo y no como una lista suelta. Van en una fila fina y gris.
//
// POR QUÉ NO HAY COLORES DE URGENCIA. La posición en la línea ya dice cuánto hace de cada test; pintar además una escala de «fresco / caducado»
// sería inventarse un criterio que Dani no ha fijado (cuántos meses son demasiados depende del test, y eso no está decidido). Azul y naranja
// están reservados para izquierda y derecha en todo el dashboard, así que tampoco cabrían aquí.

import { html } from './libs.js';
import { Card, Desplegable } from './componentes.js';
import { fmtDay, todayIso } from './fechas.js';
import { dn } from './nombres.js';
import { historicoDe } from './historico-tests.js';

const plural = (n, s) => `${n} ${s}${n === 1 ? '' : 's'}`;

// El grupo de arriba: los tests que nunca se le han hecho. El recuento total y el desglose por manifestación están a la vista; los nombres,
// en un desplegable. Es lo que escogió Dani el 29/12/2026: en el jugador medio son 31 de 42, y 31 nombres abiertos taparían la línea de tiempo.
const NuncaTestados = ({ grupos, cuantos, total }) => (!cuantos ? null : html`
  <section class="hist-nunca">
    <h3 class="hist-nunca-h">Never tested <span class="hist-nunca-n">${cuantos} of ${total}</span></h3>
    <p class="hist-nunca-desglose">${grupos.map((g, i) => html`<span key=${g.clave} class="hist-nunca-grupo"><strong>${g.tests.length}</strong> ${g.nombre}</span>${i < grupos.length - 1 ? html`<span class="hist-sep" aria-hidden="true">·</span>` : null}`)}</p>
    <${Desplegable} titulo="Which tests">
      <ul class="hist-nunca-lista">${grupos.map((g) => html`<li key=${g.clave}><strong>${g.nombre}</strong><span class="hist-chips">${g.tests.map((t) => html`<span key=${t.id} class="hist-chip hist-chip-no">${dn(t.name)}</span>`)}</span></li>`)}</ul>
    <//>
  </section>`);

const Fila = ({ p }) => html`
  <li class=${`hist-fila hist-${p.tipo}${p.tests.length ? '' : ' hist-vacia'}`}>
    <span class="hist-rotulo">${p.etiqueta}</span>
    <span class="hist-cuenta">${p.tests.length || '—'}</span>
    <span class="hist-chips">${p.tests.map(({ test, fecha }) => html`
      <span key=${test.id} class="hist-chip"><span class="hist-chip-n">${dn(test.name)}</span><span class="hist-fecha">${fmtDay(fecha)}</span></span>`)}</span>
  <//>`;

export function HistoricoTests({ catalog, sessions, hoy = null }) {
  const h = historicoDe({ catalog, sessions, hoy: hoy ?? todayIso() });

  if (!h.total) return html`<${Card} titulo="Testing timeline"><p class="muted">There are no tests in the catalogue yet.</p><//>`;

  // La frase de cabecera: lo que se quiere saber de un vistazo antes de leer nada. El test más antiguo es el que manda en «lo que lleva más
  // tiempo sin tocarse», y por eso se nombra aquí aunque esté también en su fila.
  const viejo = h.hechos.length ? h.hechos.reduce((a, b) => (a.fecha <= b.fecha ? a : b)) : null;

  return html`<${Card} titulo="Testing timeline">
    <p class="hist-resumen"><strong>${plural(h.hechos.length, 'test')} of ${h.total}</strong> have been done at least once${
      viejo ? html`. The one longest untouched is <strong>${dn(viejo.test.name)}</strong>, last measured on ${fmtDay(viejo.fecha)}` : null}.</p>

    <${Desplegable} titulo="What this shows, and what it does not">
      <p class="muted">Each test appears <strong>once</strong>, on the date it was last measured on this player — not every time it was done. So a test measured in June and again in November appears under November and nowhere else, and <strong>an empty month does not mean nothing was tested that month</strong>: it means no test's latest measurement falls there. The last ${h.periodos.filter((p) => p.tipo === 'mes').length} months are shown one by one; everything before them is grouped by year, starting at this player's oldest record, so a player signed last season has a shorter timeline than one measured since 2019. Sessions marked as excluded are not counted. Tests archived in the catalogue are left out altogether; tests that exist in the catalogue but have never been measured on anyone still count as pending, and appear under «Never tested».</p>
    <//>

    <${NuncaTestados} grupos=${h.nunca} cuantos=${h.nuncaTotal} total=${h.total} />

    ${h.periodos.length ? html`<ol class="hist-linea">${h.periodos.map((p) => html`<${Fila} key=${p.clave} p=${p} />`)}</ol>`
    : html`<p class="muted">This player has no measurements yet.</p>`}
  <//>`;
}
