// asim-ui.js — color del texto de asimetría: naranja (Right) si domina la derecha y azul (Left) si domina la izquierda; sin color si es 0.
import { html } from './libs.js';
import { asymText, asymSideLetter } from './catalogo.js';
import { defBanda, textoSd } from './cohen.js';
import { nf } from './util.js';
export const asimClase = (pct) => { const l = asymSideLetter(pct); return l === 'R' ? 'asim-r' : l === 'L' ? 'asim-l' : ''; };
export const AsimTexto = ({ pct, d = 1, texto = null }) => html`<span class=${asimClase(pct) || null}>${texto ?? asymText(pct, d)}</span>`;

// Grado de asimetría de Cohen (3/12/2026): sustituye al percentil de asimetría en todas las pantallas. El nombre de la banda siempre escrito —el
// color nunca es el único canal— y, debajo, a cuántas desviaciones típicas de la media de la plantilla está. Esa distancia es la «magnitud relativa»
// que pidió el usuario: dice cuánto se sale, no solo en qué puesto va.
export const GradoCohen = ({ ev, conSd = true }) => {
  if (!ev) return html`<span class="muted">—</span>`;
  const d = defBanda(ev.banda);
  if (!d) return html`<span class="muted" title=${ev.razon ?? 'No asymmetry measured'}>${ev.magnitud === null ? '—' : 'no grade'}</span>`;
  // 23/12/2026: este rótulo «+1,4 SD» estaba escrito a mano aquí y además existía en cohen.js como `textoSd`. Dos veces el mismo texto.
  const sd = textoSd(ev.sd);
  const titulo = `${d.titulo}: ${d.rango}. In La Liga (N = ${ev.n}) the mean of this asymmetry is ${nf(ev.bandas.media, 1)} and the thresholds are ${nf(ev.bandas.limite05, 1)} and ${nf(ev.bandas.limite1, 1)}.`;
  // 23/12/2026, observación del usuario: el grado se pintaba con `.band`, las MISMAS clases que los percentiles, así que las dos cosas se
  // leían como la misma escala cuando no lo son —el percentil compara al jugador con la liga, el grado compara su asimetría con la de su
  // plantilla—. Ahora es fondo negro y letra de color: misma forma, lectura distinta, imposible confundirlas de un vistazo.
  return html`<span class="grado-cohen" title=${titulo}><span class=${'grado-band g-' + d.banda}>${d.titulo}</span>${conSd && sd ? html`<small>${sd}</small>` : null}</span>`;
};
