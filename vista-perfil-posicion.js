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

// 23/12/2026: copia local de `nf` sustituida por la compartida de util.js. Había DIECISIETE, con tres decimales por defecto distintos
// (0, 1 y 2) y tres comprobaciones distintas de «esto no es un número»: unas escribían «NaN» en pantalla y otras «—». El nombre y los
// decimales de esta pantalla se conservan; la implementación es una sola.
import { nf0 as nf } from './util.js';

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

// ---------- Radar por posición (27/12/2026) ----------
//
// POR QUÉ MÚLTIPLOS PEQUEÑOS Y NO UN RADAR CON CINCO POLÍGONOS. Es la pregunta que decidió esta vista. Cinco polígonos sobre seis ejes se cruzan
// entre sí y hay que ir y volver a la leyenda para saber cuál es cuál; además, al no poder usar color —azul y naranja son izquierda y derecha,
// amarillo La Liga y morado la Premier—, habría que distinguirlos por trazo, que es justo lo que peor se lee cuando las líneas se superponen.
// Un radar por posición, todos con la misma escala y la misma referencia, se compara de un vistazo y se imprime en blanco y negro.
//
// LOS EJES NO LLEVAN NOMBRE DENTRO DEL DIBUJO. «Energy Storage / Reactivity» no cabe seis veces alrededor de un radar de 56 px sin pisarse. Llevan
// un número, y el número se traduce UNA vez en la leyenda de abajo. Numerar es más legible que abreviar los nombres, que además obligaría a
// inventar abreviaturas que no existen en ningún otro sitio del dashboard.
//
// LAS MARCAS. En cada vértice:
//   · punto relleno = el intervalo de la mediana de esa posición NO contiene la mediana de la plantilla. Ahí hay una diferencia que aguanta.
//   · aro hueco = no hay intervalo (menos de `minimoIc` jugadores en esa fila): NO SE SABE. No es lo mismo que «no hay diferencia», y por eso se
//     dibuja distinto de no dibujar nada. Confundir «no se sabe» con «no pasa nada» es el error que esta pantalla existe para no cometer.
//   · nada = hay intervalo y contiene la mediana de la plantilla: con estos datos, esa posición no se distingue en esa cualidad.
//
// LA BANDA VA APAGADA POR DEFECTO, y no por timidez: medida sobre la base del usuario ocupa de media 54 de los 100 puntos de la escala, y en las
// posiciones de nueve jugadores llega a 84. Encendida siempre, tapa el dibujo en los cinco paneles. Se dibuja como BIGOTE RADIAL por eje y no como
// anillo entre dos polígonos porque así un eje sin intervalo simplemente no tiene bigote, en lugar de romper el anillo o, peor, cerrarlo por un
// sitio por donde no hay dato.
const RW = 640, RCOL = 3, RCELDA = RW / RCOL, RR = 56, RCAP = 34;
const rAng = (i, n) => ((-90 + (i * 360) / n) * Math.PI) / 180;
const rPt = (cx, cy, i, n, v) => [cx + Math.cos(rAng(i, n)) * (Math.max(0, Math.min(100, v)) / 100) * RR,
  cy + Math.sin(rAng(i, n)) * (Math.max(0, Math.min(100, v)) / 100) * RR];
const rPoly = (cx, cy, n, vals) => vals.map((v, i) => rPt(cx, cy, i, n, v).map((x) => x.toFixed(1)).join(',')).join(' ');

export function RadarPosiciones({ radar, perfil, banda = false }) {
  const ejes = radar?.ejes ?? [], pos = radar?.posiciones ?? [];
  if (!ejes.length || !pos.length) return html`<p class="muted">No position reaches the minimum to draw a radar.</p>`;
  const n = ejes.length;
  const filas = Math.ceil(pos.length / RCOL);
  const ALTO = filas * (RR * 2 + RCAP + 30) + 12;
  const refVals = ejes.map((e) => (Number.isFinite(e.referencia) ? e.referencia : 50));
  return html`<${Copiable} nombre="perfil-posicion-radar"><svg class="scatter perfil-radar" viewBox=${`0 0 ${RW} ${ALTO}`} width="100%" role="img"
    aria-label=${`Radar of the ${n} COMPOSITE qualities for each position, percentile 0 to 100, against the P50 La Liga`}>
    ${pos.map((p, k) => {
      const cx = (k % RCOL) * RCELDA + RCELDA / 2, cy = Math.floor(k / RCOL) * (RR * 2 + RCAP + 30) + RR + 22;
      const vals = p.ejes.map((e) => e.mediana);
      const completo = vals.every((v) => Number.isFinite(v));
      return html`<g key=${p.positionId} class="pr-celda">
        ${[25, 50, 75, 100].map((f) => html`<polygon key=${f} points=${rPoly(cx, cy, n, ejes.map(() => f))} class="pr-grid" />`)}
        ${ejes.map((e, i) => { const [x, y] = rPt(cx, cy, i, n, 100);
          return html`<line key=${'r' + i} x1=${cx} y1=${cy} x2=${x.toFixed(1)} y2=${y.toFixed(1)} class="pr-grid" />`; })}
        ${/* La plantilla, de trazo discontinuo: es la referencia, igual que en el resto del dashboard la referencia nunca es la línea sólida. */ ''}
        <polygon points=${rPoly(cx, cy, n, refVals)} class="pr-ref"><title>P50 La Liga</title></polygon>
        ${banda ? p.ejes.map((e, i) => {
          if (!e.ic || !Number.isFinite(e.ic.lo)) return null;
          const [x1, y1] = rPt(cx, cy, i, n, e.ic.lo), [x2, y2] = rPt(cx, cy, i, n, e.ic.hi);
          return html`<line key=${'b' + i} x1=${x1.toFixed(1)} y1=${y1.toFixed(1)} x2=${x2.toFixed(1)} y2=${y2.toFixed(1)} class="pr-bigote">
            <title>${e.cualidad}: median ${nf(e.mediana)}, ${Math.round(e.ic.nivel * 100)} % interval ${nf(e.ic.lo)}–${nf(e.ic.hi)} (n = ${e.n})</title></line>`;
        }) : null}
        ${completo
          ? html`<polygon points=${rPoly(cx, cy, n, vals)} class="pr-pol" />`
          : /* Un eje sin mediana deja HUECO: nunca se dibuja como 0, igual que en el radar del COMPOSITE. */
            vals.map((v, i) => (Number.isFinite(v) && Number.isFinite(vals[(i + 1) % n])
              ? html`<line key=${'s' + i} x1=${rPt(cx, cy, i, n, v)[0].toFixed(1)} y1=${rPt(cx, cy, i, n, v)[1].toFixed(1)}
                  x2=${rPt(cx, cy, (i + 1) % n, n, vals[(i + 1) % n])[0].toFixed(1)} y2=${rPt(cx, cy, (i + 1) % n, n, vals[(i + 1) % n])[1].toFixed(1)} class="pr-pol-abierto" />`
              : null))}
        ${p.ejes.map((e, i) => {
          if (!Number.isFinite(e.mediana)) return null;
          const [x, y] = rPt(cx, cy, i, n, e.mediana);
          const t = `${e.cualidad}: ${nf(e.mediana)} against ${nf(e.referencia)} for La Liga · n = ${e.n}${
            e.distinto === true ? ` · outside the P50 La Liga, ${Math.round(e.ic.nivel * 100)} % interval ${nf(e.ic.lo)}–${nf(e.ic.hi)}`
              : e.distinto === null ? ` · no interval: ${e.n} players, ${perfil.minimoIc} needed` : ' · the interval still contains the P50 La Liga'}`;
          if (e.distinto === true) return html`<circle key=${'m' + i} cx=${x.toFixed(1)} cy=${y.toFixed(1)} r="4.5" class="pr-marca"><title>${t}</title></circle>`;
          if (e.distinto === null) return html`<circle key=${'m' + i} cx=${x.toFixed(1)} cy=${y.toFixed(1)} r="4" class="pr-dudoso"><title>${t}</title></circle>`;
          return html`<circle key=${'m' + i} cx=${x.toFixed(1)} cy=${y.toFixed(1)} r="3" class="pr-liso"><title>${t}</title></circle>`;
        })}
        ${ejes.map((e, i) => { const [x, y] = rPt(cx, cy, i, n, 100 * (1 + 15 / RR));
          return html`<text key=${'n' + i} x=${x.toFixed(1)} y=${(y + 4).toFixed(1)} text-anchor="middle" class="g-eje pr-num">${i + 1}</text>`; })}
        <text x=${cx} y=${cy + RR + 30} text-anchor="middle" class="ranking-nm">${p.nombre}</text>
        <text x=${cx} y=${cy + RR + 44} text-anchor="middle" class="g-eje perfil-n">n = ${p.nMin === p.nMax ? p.nMin : `${p.nMin}–${p.nMax}`}</text>
      </g>`;
    })}
  </svg><//>`;
}

// La traducción de los números de los ejes, una sola vez y en TEXTO, no dentro del dibujo: así se lee al imprimir y no hay que ampliar el SVG.
export function LeyendaRadar({ radar }) {
  const ejes = radar?.ejes ?? [];
  if (!ejes.length) return null;
  return html`<p class="muted perfil-radar-leyenda">${ejes.map((e, i) => html`<span key=${e.id} class="pr-ley"><strong>${i + 1}</strong> ${e.nombre}</span>`)}</p>`;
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
