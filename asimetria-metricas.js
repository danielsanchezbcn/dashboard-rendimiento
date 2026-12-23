// asimetria-metricas.js (23/12/2026) — ASIMETRÍA DEL JUGADOR, MÉTRICA A MÉTRICA, SOBRE LA ANCHURA NORMAL DE UNA REFERENCIA.
//
// De dónde sale la idea. El informe 2025/26 de la Premier League (página 14) dibuja la asimetría de cada métrica como una banda de
// percentiles a izquierda y derecha del cero, y concluye: «jump asymmetry is metric- and phase-dependent and should not be classified
// using a single universal threshold. A 10% asymmetry may be highly abnormal for one metric yet unremarkable for another». Un 10 % no
// significa lo mismo en el impulso concéntrico —donde la Premier entera cabe en ±13 %— que en la fuerza de aterrizaje, que se reparte
// en ±29 %. Decirlo con un solo umbral es decirlo mal.
//
// Qué cambió el 23/12/2026 (decisión del usuario). El cuadro deja de depender de que la Premier tenga tabla publicada de esa métrica y
// pasa a dibujarse con LA BASE DE DATOS DEL USUARIO, que es la única referencia que existe para todos sus tests y que además se recalcula
// sola cada vez que importa. La Premier no se va: cuando esa métrica tiene tabla, su mediana se marca encima como referencia externa.
// Las dos tienen que estar porque contestan preguntas distintas, y una de ellas tiene un punto ciego: si la plantilla ENTERA está
// asimétrica, una referencia hecha con la plantilla llama normal a eso, porque la vara de medir está hecha con el problema.
//
// El signo. Negativo = dominancia izquierda, positivo = derecha (regla D25, y la que declara el informe de la Premier en el pie de esa
// misma figura). Azul a la izquierda y naranja a la derecha, los colores reservados de siempre.
//
// El color del jugador. Lado + intensidad, y la intensidad es la banda de Cohen que el dashboard ya calcula (ver `asimetria-contexto.js`),
// con un escalón más por debajo cuando la asimetría no se distingue del suelo de ruido. No hay ningún umbral nuevo inventado aquí.
import { html } from './libs.js';
import { PAL, modoGraficos } from './colores.js';
import { nf } from './util.js';
import { PREMIER_SEASON } from './premier.js';
import { nivelDe, claseNivel, MIN_JUGADORES } from './asimetria-contexto.js';
import { dn } from './nombres.js';

const ALTO_FILA = 44;
const X_ETIQUETA = 212;
const X_ZONA = 92;
const MARGEN = 16;

// Dominio simétrico: el cero SIEMPRE en el centro. Si el eje no fuera simétrico, una asimetría de 20 a la derecha y otra de 20 a la
// izquierda se dibujarían a distancias distintas del cero y el cuadro mentiría.
export function dominioSimetrico(filas) {
  let m = 0;
  for (const f of filas) {
    for (const c of f.cortes ?? []) m = Math.max(m, Math.abs(c));
    for (const c of f.premier ?? []) m = Math.max(m, Math.abs(c));
    if (Number.isFinite(f.pct)) m = Math.max(m, Math.abs(f.pct));
    if (f.ruido && Number.isFinite(f.ruido.mdc95)) m = Math.max(m, f.ruido.mdc95);
  }
  return Math.max(10, Math.ceil(m / 10) * 10);
}

export function AsimetriaMetricas({ filas, titulo = null, nota = null }) {
  const fs = (filas ?? []).filter((f) => f?.v && Number.isFinite(f.pct));
  if (!fs.length) return null;
  const W = 760;
  const H = MARGEN + fs.length * ALTO_FILA + 40;
  const x0 = X_ETIQUETA, x1 = W - X_ZONA;
  const dom = dominioSimetrico(fs);
  const X = (v) => x0 + ((x1 - x0) * (v + dom)) / (2 * dom);
  const cero = X(0);
  const dentro = (v) => Math.max(-dom, Math.min(dom, v));
  const premierUsada = fs.some((f) => f.fuente === 'premier');

  // Una banda se parte en dos mitades: lo que cae a la izquierda del cero va en azul y lo que cae a la derecha, en naranja, para que el
  // color siga significando lado y nada más. Sobre negro una banda translúcida se ve enseguida; sobre blanco se lava, así que la opacidad
  // cambia con el modo para que las dos versiones digan lo mismo.
  const claro = modoGraficos() === 'blanco';
  const OP_FUERA = claro ? 0.3 : 0.16, OP_DENTRO = claro ? 0.6 : 0.34;
  const mitades = (a, b, y, alto, op) => {
    const lo = Math.min(a, b), hi = Math.max(a, b);
    const trozos = [];
    if (lo < 0) trozos.push({ d: X(lo), h: X(Math.min(hi, 0)), c: PAL.izq });
    if (hi > 0) trozos.push({ d: X(Math.max(lo, 0)), h: X(hi), c: PAL.der });
    return trozos.map((t, k) => html`<rect key=${k} x=${t.d} y=${y} width=${Math.max(0, t.h - t.d)} height=${alto} fill=${t.c} opacity=${op} />`);
  };

  return html`<div class="chart-box asim-pl-caja">
    <svg class="asim-pl" viewBox=${`0 0 ${W} ${H}`} role="img" aria-label=${titulo ?? 'Asimetría de cada métrica frente a la plantilla'}>
      <rect width=${W} height=${H} fill=${PAL.fondo} />
      <line x1=${cero} x2=${cero} y1=${MARGEN - 4} y2=${H - 34} stroke=${PAL.rejilla} stroke-width="1" />
      ${fs.map((f, i) => {
    const y = MARGEN + i * ALTO_FILA;
    const yB = y + 8, alto = 20;
    const c = f.cortes;
    const n = nivelDe(f.pct, { ruido: f.ruido, cohen: f.cohen });
    return html`<g key=${f.v.id}>
        ${/* El suelo de ruido va el primero, debajo de todo: es la franja en la que la cifra no se distingue del error de medición. */ ''}
        ${f.ruido && Number.isFinite(f.ruido.mdc95)
      ? html`<g><rect x=${X(-f.ruido.mdc95)} y=${yB - 3} width=${Math.max(0, X(f.ruido.mdc95) - X(-f.ruido.mdc95))} height=${alto + 6} fill=${PAL.ruido} />
          ${/* Los bordes marcados: sin ellos la franja se confunde con una banda más en cuanto hay color detrás. */ ''}
          ${[-f.ruido.mdc95, f.ruido.mdc95].map((v, k) => html`<line key=${k} x1=${X(v)} x2=${X(v)} y1=${yB - 5} y2=${yB + alto + 5} stroke=${PAL.muted} stroke-width="1" stroke-dasharray="2 2" opacity=".75" />`)}
        </g>` : null}
        ${c ? mitades(c[0], c[4], yB + 4, alto - 8, OP_FUERA) : null}
        ${c ? mitades(c[1], c[3], yB, alto, OP_DENTRO) : null}
        ${c ? html`<line x1=${X(c[2])} x2=${X(c[2])} y1=${yB - 3} y2=${yB + alto + 3} stroke=${PAL.texto} stroke-width="1.4" opacity=".55" />` : null}
        ${!c ? html`<text class="apl-eje" x=${cero} y=${yB + alto / 2 + 4} text-anchor="middle" fill=${PAL.muted}>${f.razon ?? 'sin referencia de plantilla'}</text>` : null}
        ${/* Mediana de la Premier, cuando esa métrica tiene tabla: la única referencia que no depende de esta plantilla. */ ''}
        ${f.premier ? html`<line x1=${X(dentro(f.premier[2]))} x2=${X(dentro(f.premier[2]))} y1=${yB - 6} y2=${yB + alto + 6} stroke=${PAL.laLiga} stroke-width="1.6" stroke-dasharray="3 3" opacity=".9" />` : null}
        <circle class=${claseNivel(n)} cx=${X(dentro(f.pct))} cy=${yB + alto / 2} r="5.5" stroke=${PAL.fondo} stroke-width="1.5">
          <title>${`${nf(Math.abs(f.pct), 1)} ${f.unidad ?? '%'} ${f.pct > 0 ? 'derecha' : 'izquierda'}${n ? ' · ' + n.razon : ''}`}</title>
        </circle>
        <text class="apl-nombre" x=${X_ETIQUETA - 12} y=${yB + alto / 2 + 4} text-anchor="end" fill=${PAL.texto}>${dn(f.v.name)}${f.fuente === 'premier' ? ' · PL' : ''}</text>
        <text class="apl-valor" x=${x1 + 10} y=${yB + alto / 2 + 4} fill=${f.pct > 0 ? PAL.der : PAL.izq}>${nf(Math.abs(f.pct), 1)} ${f.unidad ?? '%'} ${f.pct > 0 ? 'R' : 'L'}</text>
      </g>`;
  })}
      ${[-dom, -dom / 2, 0, dom / 2, dom].map((v) => html`<g key=${'t' + v}>
        <text class="apl-eje" x=${X(v)} y=${H - 18} text-anchor="middle" fill=${PAL.muted}>${v === 0 ? '0' : nf(Math.abs(v), 0)}</text>
      </g>`)}
      <text class="apl-eje" x=${x0} y=${H - 4} text-anchor="start" fill=${PAL.izq}>Left</text>
      <text class="apl-eje" x=${x1} y=${H - 4} text-anchor="end" fill=${PAL.der}>Right</text>
      <text class="apl-eje" x=${cero} y=${H - 4} text-anchor="middle" fill=${PAL.muted}>Asymmetry (%)</text>
    </svg>
    ${nota ?? html`<p class="muted">Every row has its own normal width: the shaded bands are the distribution of that asymmetry, the inner one
      P25–P75 and the outer one P5–P95, with the median marked. They come from <strong>your own database</strong> wherever it reaches
      ${MIN_JUGADORES} players${premierUsada ? html` and from the <strong>Premier League</strong> tables (${PREMIER_SEASON}) where it does not — those rows are marked` : null}.
      The grey strip in the middle is the noise floor: inside it the asymmetry cannot be told apart from measurement error. The dashed yellow
      line, where it appears, is the Premier League median, kept as an outside anchor. A given percentage does not mean the same thing in
      every metric, so there is no single threshold here.</p>`}
  </div>`;
}
