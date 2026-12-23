// vista-perfil-posicion.js — dibujo del «Perfil por posición» (17/12/2026). Lo comparten la pantalla de grupo (Team-Wide Analysis) y la ficha del
// jugador, para que el mismo perfil no pueda verse de dos maneras distintas según por dónde se entre.
//
// Una tira horizontal por posición, un punto por jugador y la mediana del grupo marcada. Escala 0–100: es el percentil de La Liga que el COMPOSITE
// ya calcula, no una escala nueva (ver perfil-posicion.js). El 50 va remarcado porque es el centro de esa escala.
//
// COLOR: los puntos llevan la banda de percentil que el dashboard usa en todas partes (`bandFor` + clases `band-*`). No se inventa un color por
// posición: azul y naranja son izquierda y derecha, amarillo La Liga y morado la Premier, y las posiciones van nombradas en texto, que es lo que
// permite además imprimirlas sin gastar tinta. El jugador destacado se distingue por FORMA —punto mayor con anillo—, no por color.
import { html } from './libs.js';
import { Copiable } from './copiar.js';
import { BANDS, bandFor } from './percentiles.js';
import { nf as nfBase } from './util.js';

// 23/12/2026: copia local de `nf` sustituida por la compartida de util.js. Había DIECISIETE, con tres decimales por defecto distintos
// (0, 1 y 2) y tres comprobaciones distintas de «esto no es un número»: unas escribían «NaN» en pantalla y otras «—». El nombre y los
// decimales de esta pantalla se conservan; la implementación es una sola.
const nf = (n, d = 0) => nfBase(n, d);

const W = 640, L = 132, R = 24, T = 26, B = 10, FILA = 26, SANGRIA = 10;
const X = (v) => L + SANGRIA + (Math.max(0, Math.min(100, v)) / 100) * (W - L - R - SANGRIA);

// Una tira por grupo. `destacado` es el id del jugador que se marca (la ficha pasa el suyo; la pantalla de grupo, el que se elija en el menú).
export function TiraPerfil({ fila, destacado = null, etiqueta = '' }) {
  const grupos = fila?.grupos ?? [];
  if (!grupos.length) return html`<p class="muted">No player has data for ${etiqueta || 'this row'}.</p>`;
  const H = T + grupos.length * FILA + B;
  return html`<${Copiable} nombre="perfil-posicion"><svg class="scatter perfil-pos" viewBox=${`0 0 ${W} ${H}`} width="100%" role="img"
    aria-label=${`Profile by position for ${etiqueta}: ${grupos.length} groups, percentile from 0 to 100`}>
    ${[0, 25, 50, 75, 100].map((t) => html`<g key=${t}>
      <line x1=${X(t)} x2=${X(t)} y1=${T - 6} y2=${H - B} class=${t === 50 ? 'gridline perfil-centro' : 'gridline'} />
      <text x=${X(t)} y=${T - 12} text-anchor="middle" class="g-eje">${t}</text></g>`)}
    ${grupos.map((g, i) => {
      const y = T + i * FILA + FILA / 2;
      return html`<g key=${g.positionId ?? 'sin'} class=${g.suficiente ? 'perfil-grupo' : 'perfil-grupo corto'}>
        <text x=${L - 8} y=${y + 4} text-anchor="end" class="ranking-nm">${g.nombre}</text>
        <text x=${L - 8} y=${y + 15} text-anchor="end" class="g-eje perfil-n">n = ${g.n}${g.suficiente ? '' : ' · few'}</text>
        <line x1=${X(0)} x2=${X(100)} y1=${y} y2=${y} class="perfil-eje" />
        ${/* La mediana solo se dibuja si el grupo llega al mínimo: con tres jugadores no es el perfil de la posición, es el del jugador del medio. */ ''}
        ${g.suficiente && Number.isFinite(g.mediana) ? html`<line x1=${X(g.mediana)} x2=${X(g.mediana)} y1=${y - 9} y2=${y + 9} class="perfil-mediana">
          <title>${g.nombre} median: ${nf(g.mediana)} (quartiles ${nf(g.q1)}–${nf(g.q3)}, n = ${g.n})</title></line>` : null}
        ${g.puntos.map((p) => {
          const b = BANDS[bandFor(p.valor)];
          const esEl = destacado !== null && p.playerId === destacado;
          return html`<circle key=${p.playerId} cx=${X(p.valor)} cy=${y} r=${esEl ? 7 : 4.5}
            class=${`perfil-pt band-${b.key}${esEl ? ' destacado' : ''}`}><title>${p.name}: ${nf(p.valor)} · ${b.name}</title></circle>`;
        })}
        ${g.puntos.filter((p) => destacado !== null && p.playerId === destacado).map((p) => html`<text key=${'t' + p.playerId}
          x=${X(p.valor)} y=${y - 12} text-anchor="middle" class="g-eje perfil-destacado-t">${p.alias}</text>`)}
      </g>`;
    })}
  </svg><//>`;
}

// Pie común: qué se está mirando y qué se ha quedado fuera. Va en texto, no en el dibujo, para que se lea también al imprimir.
export function PiePerfil({ perfil }) {
  const cortas = perfil.cortas ?? [];
  return html`<p class="muted perfil-pie">
    Scale: <strong>La Liga percentile</strong>, the same one the COMPOSITE uses — 50 is the centre. One dot per player; the vertical mark is that
    position's P50 La Liga. A position with fewer than ${perfil.minJugadores} players is drawn but <strong>gets no median</strong>.
    ${cortas.length ? html` Positions below the minimum: ${cortas.map((p) => `${p.nombre} (${p.n})`).join(', ')}.` : null}
    ${perfil.sinPosicion ? html` ${perfil.sinPosicion} player${perfil.sinPosicion === 1 ? '' : 's'} with no position assigned.` : null}
  </p>`;
}
