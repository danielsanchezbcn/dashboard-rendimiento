// vista-patrones.js — «Findings that repeat», el bloque compartido (28/12/2026).
//
// Vivía dentro de la pantalla de Déficits. El usuario pidió moverlo a Asimetrías —«creo q es mejor mover la sección a asimetrías tal cual está
// diseñada»— y tiene sentido: todo lo que dice concluye sobre un LADO, y Déficits no va de lados, va de nivel.
//
// Vive en la capa `vista-*` y no dentro de Asimetrías por la regla de arquitectura del 22/12/2026: una pantalla importa componentes, nunca otra
// pantalla. Si mañana vuelve a hacer falta en otro sitio, se importa desde aquí en lugar de copiarlo.
import { html } from './libs.js';
import { dn } from './nombres.js';

// `PanelVeredictosSalto` vivió aquí unas horas el 27/12/2026 y se retiró a petición del usuario: reempaquetaba en una lista lo que el cuadro
// «Compensation or capacity?» ya dice mejor en una tabla. Ese cuadro es ahora el cierre de Fast Dynamic Strength, más abajo.
// Los patrones, arriba del todo. Un patrón no sustituye a sus hallazgos —siguen cada uno en su test, más abajo—: dice que juntos pesan más.
export function PanelPatrones({ patrones }) {
  if (!patrones?.length) return null;
  return html`<section class="deficits-patrones">
    <h4 class="sec-titulo">Findings that repeat</h4>
    <p class="muted">A finding that shows up in <strong>two different tests</strong> of the same zone, pointing at the same side, or in one of the
      cross-test relations below. Two variables of the same test do not count: they are largely the same measurement. Where a zone has findings on
      both sides that contradict each other, nothing is shown — there is no repeated finding there to act on.</p>
    <ul class="patrones-lista">${patrones.map((p) => html`<li key=${p.clave} class="patron">
      <p class="patron-cab"><span class=${`marca-banda pat-${p.tipo}${p.lado ? ` lado-${p.lado}` : ''}`} aria-hidden="true"></span><strong>${p.titulo}</strong>${p.lado ? html`<span class=${`patron-lado asim-${p.lado.toLowerCase()}`}>${p.lado === 'L' ? 'LEFT SIDE WEAKER' : 'RIGHT SIDE WEAKER'}</span>` : null}<span class="patron-n">${p.nTests} tests</span></p>
      <p class="muted">${p.texto}</p>
      <p class="muted patron-cuales">${[...new Set(p.hallazgos.map((h) => dn(h.test?.name)))].join(' · ')}</p>
    </li>`)}</ul>
  </section>`;
}
