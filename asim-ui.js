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
// 26/12/2026 — `conGrupo` y `fiab`. Dos añadidos, cada uno por un fallo distinto:
//   · `conGrupo` escribe «HIGH in La Liga» en lugar de «HIGH». Decisión del usuario: la insignia debe decir contra quién compara. Va APAGADO
//     por defecto, y eso no es timidez: en una tabla la columna ya lleva el grupo en su cabecera y su tooltip, así que repetir «in La Liga»
//     en las catorce filas de abajo es ruido en catorce sitios para un dato que ya está escrito una vez. Se enciende donde la insignia va
//     SOLA y nada más la acompaña —la leyenda del cuadro de métricas, la carta—, que es donde el lector no tiene de dónde deducirlo.
//   · `fiab` marca el borde cuando el grado no está confirmado por la repetibilidad del test. El grado sigue siendo el que es: lo que dice el
//     borde discontinuo es que ese número podría salir distinto si repites el test. Es el mismo trazo que `.esc-sin-margen` usa desde el 23/12
//     en la escala del jugador para decir justo eso, y no un dibujo nuevo: una cosa, un lenguaje.
export const GradoCohen = ({ ev, conSd = true, conGrupo = false, fiab = null }) => {
  if (!ev) return html`<span class="muted">—</span>`;
  const d = defBanda(ev.banda);
  if (!d) return html`<span class="muted" title=${ev.razon ?? 'No asymmetry measured'}>${ev.magnitud === null ? '—' : conGrupo ? 'no La Liga grade' : 'no grade'}</span>`;
  // 23/12/2026: este rótulo «+1,4 SD» estaba escrito a mano aquí y además existía en cohen.js como `textoSd`. Dos veces el mismo texto.
  const sd = textoSd(ev.sd);
  const prov = ev.bandas?.provisional ? ` ${ev.bandas.razonProvisional}` : '';
  const titulo = `${d.titulo}: ${d.rango}. In La Liga (N = ${ev.n}) the mean of this asymmetry is ${nf(ev.bandas.media, 1)} and the thresholds are ${nf(ev.bandas.limite05, 1)} and ${nf(ev.bandas.limite1, 1)}.${prov}`;
  // 23/12/2026, observación del usuario: el grado se pintaba con `.band`, las MISMAS clases que los percentiles, así que las dos cosas se
  // leían como la misma escala cuando no lo son —el percentil compara al jugador con la liga, el grado compara su asimetría con la de su
  // plantilla—. Ahora es fondo negro y letra de color: misma forma, lectura distinta, imposible confundirlas de un vistazo.
  // 27/12/2026: una banda PROVISIONAL —montada sobre menos jugadores de los que pide el ajuste— se dibuja igual que una asimetría sin confirmar.
  // Las dos cosas significan «no te apoyes en esto todavía», aunque por motivos distintos: una porque una repetición podría borrar la asimetría,
  // la otra porque el listón que la juzga descansa sobre poca gente. El `title` dice cuál de las dos es, que es donde la diferencia importa.
  const sinConfirmar = fiab === 'dentro' || fiab === 'sin-datos' || !!ev.bandas?.provisional;
  const clase = `grado-band g-${d.banda}${sinConfirmar ? ' grado-sin-confirmar' : ''}`;
  return html`<span class="grado-cohen" title=${titulo}><span class=${clase}>${conGrupo ? `${d.titulo} in La Liga` : d.titulo}</span>${conSd && sd ? html`<small>${sd}</small>` : null}</span>`;
};
