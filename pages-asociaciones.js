// pages-asociaciones.js — fase 6c: vista exploratoria de relaciones entre variables. Criterio estadístico PROVISIONAL (pendiente de confirmar).
import { Copiable } from './copiar.js';
import { evolucionGrupo, lecturaFila, NOTA_SIN_CONTROL, NOTA_FDR } from './grupo.js';
import { html } from './libs.js';
import { useApp } from './context.js';
import { Card, Desplegable, useLoad, SelectorJugadores } from './componentes.js';
import { VistaTest } from './vista-plantilla-variable.js';
import { getSetting } from './db.js';
import { fmtDay } from './fechas.js';
import { listCatalog } from './catalogo.js';
import { listPositions } from './posiciones.js';
import { replaceQuery } from './rutas.js';
import { MIN_N_DEFAULT, BANDS } from './percentiles.js';
import { expandRelative } from './relativos.js';
import { withReferenceWeights } from './relaciones.js';
import { variableOptions, crossSectional, withinPlayer, BASES_TW, etiquetaVariable } from './asociaciones.js';
import { columnasDeTest, tablaPlantilla, rankingVariable, matrizCorrelaciones, columnasAsimetria, asimetriasPlantilla, barrasGemelas, seriesPorColumna, ordenarMatriz, escalonCorrelacion } from './teamwide.js';
import { ruidoPorColumna } from './ruido.js';
import { PerfilPosicionPanel } from './pages-perfil-posicion.js';
import { TEMPORADAS_FILTRO, esFiltroTemporada, correspondenciaAnonima } from './poblacion.js';
import { playerLabel, ordenDorsal } from './jugadores.js';
import { dn } from './nombres.js';
import { BANDA_HEX, PAL } from './colores.js';
import { asymText } from './catalogo.js';
import { defBanda, BANDAS_COHEN, NOTA_BANDA_COHEN, TEXTO_DISCORDANCIA } from './cohen.js';
import { nf as nfBase } from './util.js';

// 23/12/2026: copia local de `nf` sustituida por la compartida de util.js. Había DIECISIETE, con tres decimales por defecto distintos
// (0, 1 y 2) y tres comprobaciones distintas de «esto no es un número»: unas escribían «NaN» en pantalla y otras «—». El nombre y los
// decimales de esta pantalla se conservan; la implementación es una sola.
const nf = (n, d = 2) => nfBase(n, d);
const BANDAS = BANDS.map((b) => b.key); // las claves de color salen de percentiles.js: una sola definición
const ci = (c) => (c ? `[${nf(c[0])} ; ${nf(c[1])}]` : 'no calculable (correlación perfecta o muy pocos datos)');

function niceTicks(min, max, n = 5) {
  const span = max - min || Math.abs(max) || 1, pad = span * 0.06;
  const lo = min - pad, hi = max + pad;
  return Array.from({ length: n }, (_, i) => lo + ((hi - lo) * i) / (n - 1));
}

// 17/12/2026, pedido del usuario a partir de un cuadro de otro departamento: la nube se parte por las dos MEDIANAS y cada esquina dice cuántos
// jugadores caen en ella. Lo que esa idea no traía, y aquí sí, es el MARGEN DE MEDIDA: un jugador a 31,4 y otro a 31,6 no son tipos opuestos, son
// el mismo jugador medido dos veces. Por eso la cruz no es una línea sino una banda de ±margen, y quien cae dentro se aparta en lugar de
// clasificarse: los porcentajes se calculan sobre los clasificables y debajo se dice cuántos quedaron fuera (decisión del usuario).
// El tinte de las esquinas DISCORDANTES —por encima de la mediana en una métrica y por debajo en la otra— es gris, no de color: el azul y el
// naranja son la izquierda y la derecha, el amarillo es La Liga y el morado la Premier, y meter un quinto significado de color aquí estropearía
// los otros cuatro. «Discordante» es además el concepto que las barras gemelas ya nombran, así que no se inventa vocabulario nuevo.
export function cuadrantes(obs, xo, yo, margenX, margenY) {
  const med = (xs) => { const o = [...xs].sort((a, b) => a - b); return o.length ? (o.length % 2 ? o[(o.length - 1) / 2] : (o[o.length / 2 - 1] + o[o.length / 2]) / 2) : null; };
  const mx = med(obs.map((o) => o.x)), my = med(obs.map((o) => o.y));
  if (mx === null || my === null) return null;
  const dudoso = (o) => (Number.isFinite(margenX) && Math.abs(o.x - mx) < margenX) || (Number.isFinite(margenY) && Math.abs(o.y - my) < margenY);
  const clasificables = obs.filter((o) => !dudoso(o));
  const cuenta = { aa: 0, ab: 0, ba: 0, bb: 0 };          // a = por encima de la mediana, b = por debajo
  for (const o of clasificables) cuenta[`${o.x > mx ? 'a' : 'b'}${o.y > my ? 'a' : 'b'}`]++;
  // Discordante solo tiene sentido si las dos variables tienen dirección en el catálogo: sin ella, «por encima» no quiere decir «mejor».
  const dirX = xo?.variable?.direction ?? null, dirY = yo?.variable?.direction ?? null;
  const hayDir = !!dirX && !!dirY;
  const mejor = (dir, arriba) => (dir === 'lower' ? !arriba : arriba);
  const esDis = (ex, ey) => hayDir && mejor(dirX, ex === 'a') !== mejor(dirY, ey === 'a');
  return { mx, my, cuenta, n: clasificables.length, apartados: obs.length - clasificables.length, dudoso, hayDir, esDis };
}

// El margen de una columna sale del mapa calculado en el cargador. La media de las dos piernas («M») no tiene entrada propia —el mapa guarda los
// lados tal como se miden— y devuelve null: sin margen no se dibuja banda y no se aparta a nadie, que es preferible a inventar uno.
const margenDe = (ruido, o) => {
  const e = o && o.side !== 'M' ? ruido?.get(`${o.test.id}.${o.variable.id}.${o.side}`) : null;
  return Number.isFinite(e?.margen) ? e.margen : null;
};

function Dispersion({ res, xo, yo, margenX = null, margenY = null }) {
  const W = 640, H = 400, L = 64, R = 16, T = 12;
  const B = res.mode === 'cross' ? 68 : 52; // con cuadrantes hay una línea de leyenda debajo del rótulo del eje
  const xs = res.obs.map((o) => o.x), ys = res.obs.map((o) => o.y);
  const xt = niceTicks(Math.min(...xs), Math.max(...xs)), yt = niceTicks(Math.min(...ys), Math.max(...ys));
  // 21/12/2026: en una variable donde MENOS es mejor, el eje va al revés, de modo que «mejor» queda siempre arriba y a la derecha. Las marcas del eje
  // siguen llevando el valor real, solo cambia hacia dónde crece. Sin esto, el coeficiente (que sí aplica el criterio de dirección) contradiría a la
  // nube: una nube bajando con un signo positivo al lado.
  const invX = !!res.invX, invY = !!res.invY;
  const prop = (v, t) => (v - t[0]) / (t.at(-1) - t[0]);
  const X = (v) => L + (invX ? 1 - prop(v, xt) : prop(v, xt)) * (W - L - R), Y = (v) => H - B - (invY ? 1 - prop(v, yt) : prop(v, yt)) * (H - B - T);
  const lines = res.mode === 'within' ? [...Map.groupBy(res.obs, (o) => o.id).values()].map((g) => g.sort((a, b) => a.x - b.x)) : [];
  // Qué observaciones llevan el alias escrito: todas en «entre jugadores»; en «dentro del jugador», la última de cada jugador.
  const etiquetado = new Set(res.mode === 'cross' ? res.obs.map((_, i) => i) : [...Map.groupBy(res.obs.map((o, i) => ({ o, i })), (r) => r.o.id).values()].map((g) => g.at(-1).i));
  const q = res.mode === 'cross' ? cuadrantes(res.obs, xo, yo, margenX, margenY) : null;
  const sufijoInv = ' · menos es mejor, eje invertido';
  const xl = etiquetaVariable(xo) + (invX ? sufijoInv : '');
  const yl = etiquetaVariable(yo) + (invY ? sufijoInv : '');
  return html`<${Copiable} nombre="dispersion"><svg class="scatter" viewBox=${`0 0 ${W} ${H}`} width="100%" role="img" aria-label=${`Dispersión: ${xl} (horizontal) frente a ${yl} (vertical), ${res.n} observaciones`}>
    ${q ? html`<g>
      ${[['b', 'b', L, Y(q.my), X(q.mx) - L, H - B - Y(q.my)], ['a', 'b', X(q.mx), Y(q.my), W - R - X(q.mx), H - B - Y(q.my)],
         ['b', 'a', L, T, X(q.mx) - L, Y(q.my) - T], ['a', 'a', X(q.mx), T, W - R - X(q.mx), Y(q.my) - T]]
        .filter(([ex, ey]) => q.esDis(ex, ey))
        .map(([ex, ey, x, y, w, h]) => html`<rect key=${ex + ey} x=${x} y=${y} width=${Math.max(0, w)} height=${Math.max(0, h)} fill=${PAL.cuadrante} />`)}
      ${Number.isFinite(margenX) ? html`<rect x=${X(q.mx - margenX)} y=${T} width=${Math.max(0, X(q.mx + margenX) - X(q.mx - margenX))} height=${H - B - T} fill=${PAL.ruido} />` : null}
      ${Number.isFinite(margenY) ? html`<rect x=${L} y=${Y(q.my + margenY)} width=${W - R - L} height=${Math.max(0, Y(q.my - margenY) - Y(q.my + margenY))} fill=${PAL.ruido} />` : null}
      <line x1=${X(q.mx)} x2=${X(q.mx)} y1=${T} y2=${H - B} stroke=${PAL.texto} stroke-width="1.5" stroke-opacity="0.85" />
      <line x1=${L} x2=${W - R} y1=${Y(q.my)} y2=${Y(q.my)} stroke=${PAL.texto} stroke-width="1.5" stroke-opacity="0.85" />
    </g>` : null}
    ${xt.map((t) => html`<g key=${'x' + t}><line x1=${X(t)} x2=${X(t)} y1=${T} y2=${H - B} class="gridline" /><text x=${X(t)} y=${H - B + 16} text-anchor="middle">${nf(t, 1)}</text></g>`)}
    ${yt.map((t) => html`<g key=${'y' + t}><line x1=${L} x2=${W - R} y1=${Y(t)} y2=${Y(t)} class="gridline" /><text x=${L - 6} y=${Y(t) + 4} text-anchor="end">${nf(t, 1)}</text></g>`)}
    <line x1=${L} x2=${W - R} y1=${H - B} y2=${H - B} class="axis" /><line x1=${L} x2=${L} y1=${T} y2=${H - B} class="axis" />
    ${lines.map((g, i) => html`<polyline key=${i} points=${g.map((o) => `${X(o.x)},${Y(o.y)}`).join(' ')} fill="none" stroke="var(--muted)" stroke-width="1" opacity="0.6" />`)}
    ${/* 26/11/2026 (pedido del usuario): en lugar de un punto se escribe el ALIAS del jugador, para que la imagen se pueda copiar y leer directamente.
         En el análisis intra-jugador cada jugador aporta varios días unidos por una línea: ahí solo se rotula el último punto de cada línea, y los
         demás siguen siendo un punto pequeño, porque repetir el alias en cada día taparía el gráfico. */ ''}
    ${res.obs.map((o, i) => (etiquetado.has(i)
      ? html`<text key=${i} x=${X(o.x)} y=${Y(o.y) + 3} text-anchor="middle" class=${q && q.dudoso(o) ? 'scatter-alias dudoso' : 'scatter-alias'}>${o.alias}<title>${o.name}${o.date ? ` · ${fmtDay(o.date)}` : ''}: ${nf(o.x)} ; ${nf(o.y)}${o.synthetic ? ' (sintético)' : ''}</title></text>`
      : html`<circle key=${i} cx=${X(o.x)} cy=${Y(o.y)} r="2.5" class=${q && q.dudoso(o) ? 'scatter-pt dudoso' : 'scatter-pt'}><title>${o.name}${o.date ? ` · ${fmtDay(o.date)}` : ''}: ${nf(o.x)} ; ${nf(o.y)}${o.synthetic ? ' (sintético)' : ''}</title></circle>`))}
    ${q ? html`<g>${[['aa', W - R - 8, T + 15, 'end'], ['ba', L + 8, T + 15, 'start'], ['ab', W - R - 8, H - B - 9, 'end'], ['bb', L + 8, H - B - 9, 'start']]
      .map(([k, x, y, an]) => html`<text key=${k} x=${x} y=${y} text-anchor=${an} class="g-eje" fill=${PAL.texto} fill-opacity="0.85"
        paint-order="stroke" stroke=${PAL.fondo} stroke-width="3.5" stroke-linejoin="round"
        >${q.cuenta[k]} · ${q.n ? Math.round((q.cuenta[k] / q.n) * 100) : 0} %</text>`)}</g>` : null}
    ${q ? html`<text x=${L} y=${H - 6} class="g-eje" fill=${PAL.texto} fill-opacity="0.7"
      >Cruz: las dos medianas${Number.isFinite(margenX) || Number.isFinite(margenY) ? '; banda: margen de medida' : '; sin margen de medida para estas variables'}${q.hayDir ? '; fondo gris: por encima de la mediana en una y por debajo en la otra' : '; sin dirección en el catálogo, no se marcan esquinas'}${q.apartados ? `; ${q.apartados} sin clasificar dentro del margen` : ''}</text>` : null}
    <text x=${(L + W - R) / 2} y=${q ? H - 22 : H - 8} text-anchor="middle" class="axlabel">${xl}</text>
    <text transform=${`translate(14 ${(T + H - B) / 2}) rotate(-90)`} text-anchor="middle" class="axlabel">${yl}</text>
  </svg><//>`;
}


// El marcador de lado que acompaña al nombre de la variable (L, R o M). UNA sola escritura para toda la página: el 4/12/2026 había tres copias
// y cada una se había desviado por su lado. Una se quedó sin el espacio de delante («…PER LIMBL» en mayúsculas) y otra, escrita cuando solo
// existían L y R, mandaba cualquier lado que no fuese L a la clase de la derecha: al aparecer la media de las dos piernas la habría pintado de
// naranja, el color reservado a la pierna derecha. Lleva el espacio DENTRO, que es donde no se puede olvidar.
export const CLASE_LADO = { L: 'asim-l', R: 'asim-r', M: 'asim-m' };
export const marcaLado = (side) => (side && side !== 'S' && CLASE_LADO[side]
  ? html` <small class=${CLASE_LADO[side]}>${side}</small>`
  : null);

// ---- Mapa de calor de percentiles (26/11/2026): una fila por jugador, una columna por variable y lado. El color es la banda del percentil de La
// Liga y el número de dentro, el valor en sus unidades: el color nunca es el único canal de información.
function MapaCalor({ tabla, unidadDe, sinPct = false }) {
  if (!tabla.filas.length) return html`<p class="muted">Ningún jugador de esta población tiene datos de este test.</p>`;
  return html`<${Copiable} nombre="mapa-calor">${/* 5/12/2026 — `alto-limitado` da a la caja su propio alto y su propio desplazamiento, que es
    LO QUE PERMITE que la fila de variables se quede fija al bajar. Sin alto limitado la caja nunca se desplaza por dentro, y una cabecera
    «sticky» no se engancha a nada: se va con la página igual que antes. */ ''}
    <div class="table-wrap alto-limitado"><table class="calor">
    <thead><tr><th scope="col">Jugador</th>${tabla.cols.map((c) => html`<th key=${c.key} scope="col"><span class="rot-v"><span class="calor-var">${dn(c.variable.name)}</span>${marcaLado(c.side)}${unidadDe(c) ? html`<small>${unidadDe(c)}</small>` : null}</span></th>`)}<th scope="col" class="num"><span class="rot-v">Percentil medio</span></th><th scope="col" class="num" title=${TEXTO_DISCORDANCIA}><span class="rot-v">Quintiles</span></th></tr></thead>
    <tbody>${tabla.filas.map((f) => html`<tr key=${f.id} class=${f.disc.discordante ? 'fila-discordante' : null}><th scope="row" title=${f.name}>${f.alias}${f.synthetic ? html` <span class="muted">(sintético)</span>` : null}</th>
      ${f.celdas.map((x) => html`<td key=${x.key} class=${'calor-c' + (x.ev && x.ev.band !== null ? ' band-' + BANDAS[x.ev.band] : '')} title=${x.value === null ? (x.razon ?? 'Sin dato') : x.ev && !x.ev.sufficient ? `Muestra insuficiente: ${x.ev.n} de ${x.ev.minN}` : ''}>
        ${x.value === null ? html`<span class="muted">—</span>` : html`<span class="calor-v">${nf(x.value)}</span>${sinPct ? null : x.ev && x.ev.sufficient && x.ev.percentilePerf !== null ? html`<small class="calor-p">p${nf(x.ev.percentilePerf, 0)}</small>` : html`<small class="calor-p muted">n&lt;${x.ev?.minN ?? ''}</small>`}`}</td>`)}
      <td class="num">${f.medio === null ? html`<span class="muted">—</span>` : nf(f.medio, 0)}</td>
      ${/* 3/12/2026 (Cohen): el recorrido de quintiles del jugador. Q1–Q5 en la misma fila es justo lo que el percentil medio no deja ver. */ ''}
      <td class="num">${sinPct || f.disc.min === null ? html`<span class="muted">—</span>`
        : f.disc.discordante ? html`<strong class="disc-si" title=${TEXTO_DISCORDANCIA}>Q${f.disc.min}–Q${f.disc.max}</strong>`
          : html`<span class="muted">Q${f.disc.min}${f.disc.max !== f.disc.min ? `–Q${f.disc.max}` : ''}</span>`}</td></tr>`)}</tbody></table></div><//>`;
}

// ---- Ranking de la plantilla en una variable: una barra por jugador, mejor arriba, con el P50 y el P75 de la referencia marcados.
function Ranking({ res, etiqueta, sinPct = false }) {
  if (!res.filas.length) return html`<p class="muted">Ningún jugador de esta población tiene datos de esta variable.</p>`;
  const vals = res.filas.flatMap((f) => [f.value, f.lados?.L?.value, f.lados?.R?.value]).filter((v) => v !== null && v !== undefined)
    .concat([res.p50, res.p75].filter((x) => x !== null));
  const min = Math.min(0, ...vals), max = Math.max(...vals) * 1.02 || 1;
  const W = 640, filaH = 22, T = 30, B = 28, L = 86, R = 58;
  const H = T + res.filas.length * filaH + B;
  const X = (v) => L + ((v - min) / (max - min || 1)) * (W - L - R);
  return html`<${Copiable} nombre="ranking"><svg class="scatter ranking" viewBox=${`0 0 ${W} ${H}`} width="100%" role="img" aria-label=${`Ranking de la plantilla en ${etiqueta}: ${res.n} jugadores`}>
    ${/* Las dos referencias pueden caer casi encima: la del P75 se escribe una línea más abajo para que no se solapen. */ ''}
    ${(sinPct ? [] : [['p50', res.p50, 'P50', T - 15], ['p75', res.p75, 'P75', T - 4]]).filter(([, v]) => v !== null).map(([k, v, t, yt]) => html`<g key=${k}>
      <line x1=${X(v)} x2=${X(v)} y1=${T - 1} y2=${H - B} class="gridline ranking-ref" /><text x=${X(v)} y=${yt} text-anchor="middle" class="ranking-reft">${t} ${nf(v, 2)}</text></g>`)}
    ${/* 21/12/2026, decisión del usuario: con una variable de dos lados, cada jugador es una MANCUERNA —punto azul la izquierda, naranja la derecha,
         unidos por una línea— y el puesto lo marca la media, dibujada como una marca fina entre los dos. La longitud de la línea es su asimetría,
         así que el mismo gráfico contesta quién rinde más y quién está descompensado. Sin lados, la barra de siempre. */ ''}
    ${res.filas.map((f, i) => { const y = T + i * filaH; const banda = !sinPct && f.ev && f.ev.band !== null ? BANDAS[f.ev.band] : null;
      const cy = y + (filaH - 4) / 2;
      const pct = !sinPct && f.ev && f.ev.sufficient && f.ev.percentilePerf !== null ? ` · p${nf(f.ev.percentilePerf, 0)}` : '';
      if (res.dosLados) {
        const L1 = f.lados.L?.value ?? null, R1 = f.lados.R?.value ?? null;
        const hay = [L1, R1].filter((v) => v !== null);
        return html`<g key=${f.id}>
          <text x=${L - 6} y=${y + 13} text-anchor="end" class="ranking-nm">${f.alias}</text>
          <title>${f.name}: media ${nf(f.value)}${pct}${L1 !== null ? ` · izquierda ${nf(L1)}` : ''}${R1 !== null ? ` · derecha ${nf(R1)}` : ''}</title>
          ${hay.length === 2 ? html`<line x1=${X(L1)} x2=${X(R1)} y1=${cy} y2=${cy} class="rank-union" />` : null}
          ${L1 !== null ? html`<circle cx=${X(L1)} cy=${cy} r="5" class="rank-l" />` : null}
          ${R1 !== null ? html`<circle cx=${X(R1)} cy=${cy} r="5" class="rank-r" />` : null}
          <line x1=${X(f.value)} x2=${X(f.value)} y1=${cy - 7} y2=${cy + 7} class=${'rank-media' + (banda ? ' band-' + banda : '')} />
          <text x=${Math.max(X(f.value), ...hay.map(X)) + 8} y=${y + 13} class="ranking-v">${nf(f.value)}${pct}</text></g>`;
      }
      return html`<g key=${f.id}>
      <text x=${L - 6} y=${y + 13} text-anchor="end" class="ranking-nm">${f.alias}</text>
      <rect x=${L} y=${y + 4} width=${Math.max(1, X(f.value) - L)} height=${filaH - 9} class=${'ranking-b' + (banda ? ' band-' + banda : '')}><title>${f.name}: ${nf(f.value)}${pct}</title></rect>
      <text x=${X(f.value) + 5} y=${y + 13} class="ranking-v">${nf(f.value)}${pct}</text></g>`; })}
    <line x1=${L} x2=${L} y1=${T - 4} y2=${H - B + 2} class="axis" />
    <text x=${(L + W - R) / 2} y=${H - 8} text-anchor="middle" class="axlabel">${etiqueta}</text>
  </svg><//>`;
}

// ---- Barras gemelas: dos métricas de la plantilla, una al lado de la otra, con los discordantes marcados (3/12/2026, método de Cohen).
// Los dos paneles comparten el orden de las filas —el de la segunda métrica—, que es lo que permite ver el cruce de un vistazo: una barra larga a la
// izquierda con una corta a la derecha, en la misma fila, es un jugador que destaca en una cosa y no en la otra.
function BarrasGemelas({ res, etiqA, etiqB }) {
  if (!res.filas.length) return html`<p class="muted">Ningún jugador de esta población tiene datos de las dos métricas.</p>`;
  const W = 680, filaH = 21, T = 46, B = 26, L = 78, GAP = 26;
  const H = T + res.filas.length * filaH + B;
  const anchoPanel = (W - L - GAP - 14) / 2;
  const maxA = Math.max(...res.filas.map((f) => f.a), 0) * 1.02 || 1;
  const maxB = Math.max(...res.filas.map((f) => f.b), 0) * 1.02 || 1;
  const panel = (i) => L + i * (anchoPanel + GAP);
  const ancho = (v, max) => Math.max(1.5, (Math.max(0, v) / max) * anchoPanel);
  return html`<${Copiable} nombre="barras-gemelas"><div class="doc-panel">
    <svg class="gcuadro" viewBox=${`0 0 ${W} ${H}`} width="100%" role="img" style="display:block"
      aria-label=${`${etiqA} frente a ${etiqB} en ${res.n} jugadores, ordenados por ${etiqB}. Discordantes (por encima de la mediana en una y por debajo en la otra): ${res.discordantes}.`}>
      <rect width=${W} height=${H} fill=${PAL.fondo} />
      ${[[0, etiqA, res.medianaA, maxA], [1, etiqB, res.medianaB, maxB]].map(([i, etiq, med, max]) => html`<g key=${'p' + i}>
        <text x=${panel(i)} y=${T - 26} class="g-rot" font-weight="700" fill=${PAL.texto}>${etiq}</text>
        ${med !== null ? html`<line x1=${panel(i) + ancho(med, max)} x2=${panel(i) + ancho(med, max)} y1=${T - 14} y2=${H - B + 4} stroke=${PAL.texto} stroke-opacity="0.8" stroke-dasharray="4 3" />
          <text x=${panel(i) + ancho(med, max) + 4} y=${T - 16} class="g-eje" fill=${PAL.texto} fill-opacity="0.8">mediana</text>` : null}
        <line x1=${panel(i)} x2=${panel(i)} y1=${T - 10} y2=${H - B + 4} stroke=${PAL.texto} stroke-opacity="0.5" />
      </g>`)}
      ${res.filas.map((f, j) => { const y = T + j * filaH; return html`<g key=${f.id}>
        ${f.discordante ? html`<rect x="2" y=${y + 1} width=${W - 4} height=${filaH - 3} fill="none" stroke=${BANDA_HEX.naranja} stroke-width="1.4" rx="3" />` : null}
        <text x=${L - 8} y=${y + 14} text-anchor="end" class="g-etq" fill=${PAL.texto}>${f.alias}</text>
        ${[[0, f.a, maxA, f.altoA], [1, f.b, maxB, f.altoB]].map(([i, v, max, alto]) => html`<g key=${'b' + i}>
          <rect x=${panel(i)} y=${y + 4} width=${ancho(v, max)} height=${filaH - 9} fill=${alto === null ? PAL.gris3 : alto ? BANDA_HEX.verde : BANDA_HEX.naranja} stroke=${PAL.texto} stroke-opacity="0.3" stroke-width="0.6">
            <title>${f.name} · ${i ? etiqB : etiqA}: ${nf(v)}${alto === null ? ' (sin dirección en el catálogo)' : alto ? ' · por encima de la mediana' : ' · por debajo de la mediana'}</title></rect>
          <text x=${panel(i) + ancho(v, max) + 4} y=${y + 14} class="g-val" fill=${PAL.texto} fill-opacity="0.85" paint-order="stroke" stroke=${PAL.fondo} stroke-width="3" stroke-linejoin="round">${nf(v)}</text>
        </g>`)}
      </g>`; })}
      <text x="2" y=${H - 8} class="g-eje" fill=${PAL.texto} fill-opacity="0.75">Recuadro naranja: por encima de la mediana en una métrica y por debajo en la otra. Barra verde: por encima de su mediana.</text>
    </svg>
  </div><//>`;
}

// ---- Asimetrías de toda la plantilla con las bandas de Cohen (1/12/2026): una fila por jugador, barra hacia su pierna, color de su banda, y las
// líneas verticales de media + 0,5 SD y media + 1 SD a los DOS lados. Es la vista con la que Cohen decide a quién mirar de cerca.
// El color va en hex explícito y no con var(--b1): el SVG se rasteriza fuera del documento al copiarlo al portapapeles.
function AsimetriasPlantilla({ res, etiqueta }) {
  if (!res.filas.length) return html`<p class="muted">Ningún jugador de esta población tiene esta asimetría medida.</p>`;
  const { bandas } = res;
  const tope = Math.max(...res.filas.map((f) => f.magnitud), bandas.suficiente ? bandas.limite1 : 0, 1) * 1.18;
  const W = 680, filaH = 22, T = 34, B = 34, L = 92, R = 16;
  const H = T + res.filas.length * filaH + B;
  const X = (v) => L + ((v + tope) / (2 * tope)) * (W - L - R);
  const cero = X(0);
  const lineas = bandas.suficiente
    ? [['05', bandas.limite05, '0,5 SD'], ['1', bandas.limite1, '1 SD']].flatMap(([k, v, t]) => [[k + 'r', v, t], [k + 'l', -v, t]])
    : [];
  return html`<${Copiable} nombre="asimetrias-plantilla"><div class="doc-panel">
    <svg class="gcuadro" viewBox=${`0 0 ${W} ${H}`} width="100%" role="img" style="display:block"
      aria-label=${`Asimetría de ${etiqueta} en ${res.n} jugadores, de la mayor a la menor: ${res.filas.map((f) => `${f.alias} ${nf(f.magnitud, 1)} % ${f.lado}`).join('; ')}`}>
      <rect width=${W} height=${H} fill=${PAL.fondo} />
      ${lineas.map(([k, v, t]) => html`<g key=${k}>
        <line x1=${X(v)} x2=${X(v)} y1=${T - 2} y2=${H - B + 2} stroke=${k.startsWith('1') ? BANDA_HEX.rojo : BANDA_HEX.amarillo} stroke-width="1.6" stroke-dasharray=${k.startsWith('1') ? '6 3' : '3 3'} />
        <text x=${X(v)} y=${T - 8} text-anchor="middle" class="g-eje" font-weight="700" fill=${k.startsWith('1') ? BANDA_HEX.rojo : BANDA_HEX.amarillo}>${t}</text></g>`)}
      <line x1=${cero} x2=${cero} y1=${T - 2} y2=${H - B + 2} stroke=${PAL.texto} stroke-opacity="0.8" stroke-width="1.5" />
      ${res.filas.map((f, i) => { const y = T + i * filaH; const x1 = X(f.pintar); const izq = x1 < cero; return html`<g key=${f.id}>
        <text x=${L - 8} y=${y + 14} text-anchor="end" class="g-etq" fill=${PAL.texto}>${f.alias}</text>
        <rect x=${Math.min(cero, x1)} y=${y + 4} width=${Math.max(1.5, Math.abs(x1 - cero))} height=${filaH - 9} fill=${f.banda ? BANDA_HEX[defBanda(f.banda).banda] : PAL.gris3} stroke=${PAL.texto} stroke-opacity="0.35" stroke-width="0.6">
          <title>${f.name}: ${asymText(f.pct, 1)}${f.banda ? ` · ${defBanda(f.banda).titulo}` : ''}${f.fecha ? ` · ${fmtDay(f.fecha)}` : ''}${f.synthetic ? ' (sintético)' : ''}</title></rect>
        ${/* Halo del color del fondo detrás del número: la línea de 0,5 SD cruza justo por donde cae la etiqueta de los jugadores con poca asimetría. */ ''}
        <text x=${x1 + (izq ? -5 : 5)} y=${y + 14} text-anchor=${izq ? 'end' : 'start'} class="g-val" font-weight="700" paint-order="stroke" stroke=${PAL.fondo} stroke-width="3.5" stroke-linejoin="round" fill=${f.lado === 'L' ? PAL.izq : f.lado === 'R' ? PAL.der : PAL.texto}>${nf(f.magnitud, 1)} % ${f.lado}</text></g>`; })}
      <text x=${L} y=${H - 10} class="g-eje" fill=${PAL.texto} fill-opacity="0.75">◄ izquierda</text>
      <text x=${W - R} y=${H - 10} text-anchor="end" class="g-eje" fill=${PAL.texto} fill-opacity="0.75">derecha ►</text>
      <text x=${cero} y=${H - 10} text-anchor="middle" class="g-eje" fill=${PAL.texto} fill-opacity="0.75">0 %</text>
    </svg>
  </div><//>`;
}

// ---- Matriz de correlaciones: Spearman entre cada variable de A y cada una de B, con una observación por jugador.
// 4/12/2026 — rediseño pedido por el usuario, a partir de un mapa de calor que le enviaron. Lo que cambia y por qué:
//   · ANTES el fondo sombreaba `|r|` en tres escalones, así que un −0,9 y un +0,9 se pintaban IGUAL y había que leer el número para saber el signo.
//     AHORA la escala es divergente y con signo: ROJO las positivas, AZUL las negativas, trece escalones. Es el convenio universal, y el usuario
//     pidió expresamente respetarlo aunque el azul esté reservado a «izquierda» en el resto del dashboard: aquí no hay piernas que confundir y la
//     tarjeta lleva su propia leyenda.
//   · El NÚMERO se queda. En la referencia no hay números porque todas sus celdas tienen la misma n (miles de frames); aquí cada celda puede ir con
//     12 jugadores o con 84, y un color no lleva esa diferencia. Cuando la matriz se hace grande el número estorba más que ayuda y se va al tooltip.
//   · Las celdas con MUESTRA CORTA (menos del doble del mínimo) van con borde discontinuo: el color sigue diciendo r y el borde avisa de que ese r
//     se apoya en pocos jugadores. No se atenúa el color, que haría creer que la correlación es menor de lo que es.
//   · «Agrupar por similitud» reordena filas y columnas para que los bloques salgan juntos. Es LO QUE HACE LEGIBLE la referencia: con el orden del
//     catálogo, la misma matriz es confeti.
function Matriz({ res, agrupar, setAgrupar, minN }) {
  const orden = agrupar ? ordenarMatriz(res) : null;
  const iFilas = orden ? orden.filas : res.filas.map((_, i) => i);
  const iCols = orden ? orden.columnas : res.columnas.map((_, j) => j);
  const grande = res.columnas.length > 12 || res.filas.length > 12;
  const clase = (x) => {
    if (x.misma) return ' m-misma';
    if (!Number.isFinite(x.r)) return '';
    const e = escalonCorrelacion(x.r);
    return ` m-e${e < 0 ? 'n' : 'p'}${Math.abs(e)}${x.n < minN * 2 ? ' m-pocos' : ''}`;
  };
  const tit = (x) => (x.misma ? 'La misma variable'
    : x.sufficient ? `ρ = ${nf(x.r)} · ${x.n} jugadores${x.ci ? ` · IC 95 % ${nf(x.ci[0])} a ${nf(x.ci[1])}` : ''}${x.n < minN * 2 ? ' · muestra corta' : ''}`
      : `Muestra insuficiente: ${x.n} de ${x.minN}`);
  // La MISMA etiqueta para la fila y para la columna. La prueba de navegador compara los dos juegos, que con el mismo test arriba y a la
  // izquierda tienen que coincidir carácter a carácter: así no vuelve a pasar que una de las dos se desvíe sin que nadie lo vea.
  const rot = (c) => html`<span class="calor-var">${dn(c.variable.name)}</span>${marcaLado(c.side)}`;
  return html`<div>
    <div class="filters">
      <label class="check"><input type="checkbox" checked=${agrupar} onChange=${(e) => setAgrupar(e.target.checked)} /> Agrupar por similitud</label>
      <${LeyendaCorr} />
    </div>
    <${AvisoSigno} res=${res} />
    <${Copiable} nombre="matriz"><div class="table-wrap"><table class=${'matriz' + (grande ? ' matriz-grande' : '')}>
      ${/* 5/12/2026 — Cabeceras EN VERTICAL, como la referencia que trajo. No es estética: con 17 variables en horizontal la tabla se sale de la
           pantalla y hay que desplazarla, con lo que nunca se ve el mapa entero, que es justo para lo que sirve. En vertical el ancho de la
           columna lo marca la celda (18 px) y no la etiqueta, y la matriz completa cabe de una vez. */ ''}
      <thead><tr><th></th>${iCols.map((j) => html`<th key=${res.columnas[j].key} scope="col"><span class="rot-v">${rot(res.columnas[j])}</span></th>`)}</tr></thead>
      <tbody>${iFilas.map((i) => html`<tr key=${res.filas[i].key}><th scope="row">${rot(res.filas[i])}</th>
        ${iCols.map((j) => { const x = res.celdas[i][j]; return html`<td key=${res.columnas[j].key} class=${'matriz-c' + clase(x)} title=${tit(x)}>
          ${x.misma ? html`<span class="muted">—</span>` : !Number.isFinite(x.r) ? html`<span class="muted">${x.sufficient ? 'n/d' : `n=${x.n}`}</span>` : grande ? '' : nf(x.r)}</td>`; })}</tr>`)}</tbody></table></div><//>
  </div>`;
}

// La leyenda de la escala. Sin ella, un mapa de calor con signo no se puede leer.
function AvisoSigno({ res }) {
  const sinDir = new Set();
  for (const fila of res.celdas) for (const c of fila) if (c.sinDireccion && !c.misma) { sinDir.add(c.a); sinDir.add(c.b); }
  const nombres = [...res.filas, ...res.columnas].filter((c) => sinDir.has(c.key)).map((c) => c.variable.name);
  return html`<p class="muted">El signo está en términos de <strong>rendimiento</strong>: rojo quiere decir que quien está bien en una suele estarlo
    en la otra, y azul que lo uno va con lo otro al revés. En las variables donde <em>menos es mejor</em> (tiempo de contracción, duraciones) se
    invierte el signo del valor bruto, que es lo mismo que correlacionar percentiles.
    ${nombres.length ? html` Sin dirección definida, y por tanto leídas como valores: <strong>${[...new Set(nombres)].join(', ')}</strong>.` : null}</p>`;
}

function LeyendaCorr() {
  const pasos = [-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6];
  return html`<div class="corr-leyenda" aria-hidden="true"><span class="muted">−1</span>
    ${pasos.map((e) => html`<i key=${e} class=${`m-e${e < 0 ? 'n' : 'p'}${Math.abs(e)}`}></i>`)}
    <span class="muted">+1</span></div>`;
}

// ---------- Evolución del grupo (3/12/2026) ----------

// Recrea los dos primeros apartados del informe «Evolució del CMJ» que trajo el usuario: primer registro contra último, y tendencia con todas las
// fechas. Toda la estadística está en contrastes.js (comprobada contra SciPy) y la lógica en grupo.js; aquí solo se pinta.
function TablaEvolucion({ res, modo }) {
  const sig = (q) => (Number.isFinite(q) && q < 0.05 ? 'evo-si' : null);
  const np = (x) => (x === null || x === undefined || !Number.isFinite(x) ? '—' : x < 0.001 ? '<0,001' : nf(x, 3));
  const mas = (x, d = 2) => (Number.isFinite(x) ? `${x > 0 ? '+' : x < 0 ? '−' : ''}${nf(Math.abs(x), d)}` : '—');
  return html`<div class="table-wrap"><table class="evo-tabla">
    <thead><tr>
      <th scope="col">Variable</th><th scope="col" class="num">N</th>
      ${modo === 'pu' ? html`<th scope="col" class="num">Inicial</th><th scope="col" class="num">Final</th>` : null}
      <th scope="col" class="num">${modo === 'pu' ? 'Cambio medio [IC 95 %]' : 'Pendiente anual media [IC 95 %]'}</th>
      <th scope="col" class="num">p</th><th scope="col" class="num" title=${NOTA_FDR}>q (FDR)</th>
      <th scope="col" class="num">${modo === 'pu' ? 'Suben' : 'Positivas'}</th>
    </tr></thead>
    <tbody>${res.filas.map((f) => { const r = modo === 'pu' ? f.pu : f.pe; const ok = modo === 'pu' ? f.suficientePu : f.suficientePe; return html`<tr key=${f.clave} class=${sig(r.q)}>
      <th scope="row">${f.etiqueta}${f.unidad ? html`<small class="muted">${f.unidad}</small>` : null}</th>
      <td class="num">${r.n}</td>
      ${modo === 'pu' ? html`<td class="num">${nf(f.pu.inicial, 2)}</td><td class="num">${nf(f.pu.final, 2)}</td>` : null}
      <td class="num">${!ok || r.cambio === null ? html`<span class="muted">—</span>` : html`<strong>${mas(r.cambio)}</strong>${r.ic ? html`<small>[${mas(r.ic[0])}; ${mas(r.ic[1])}]</small>` : null}`}</td>
      <td class="num">${ok ? np(r.p) : html`<span class="muted">—</span>`}</td>
      <td class="num">${ok ? html`<strong>${np(r.q)}</strong>` : html`<span class="muted">—</span>`}</td>
      <td class="num">${ok ? `${modo === 'pu' ? r.suben : r.positivas}/${r.n}` : html`<span class="muted">—</span>`}</td>
    </tr>`; })}</tbody>
  </table></div>`;
}

export function Relaciones({ query = {} }) {
  const { db, version } = useApp();
  const { data } = useLoad(async () => {
    const catalog = await listCatalog(db);
    const [raw, anthropometry, players, records, positions, mn] = await Promise.all([db.sessions.toArray(), db.anthropometry.toArray(), db.players.toArray(), db.playerPositions.toArray(), listPositions(db), getSetting(db, 'percentileMinN')]);
    let sessions = [];
    const anthro = withReferenceWeights(anthropometry, players);
    for (const t of catalog.tests) sessions = sessions.concat(expandRelative(catalog.variables, t.id, raw.filter((s) => s.testId === t.id), anthro, { tests: catalog.tests, allSessions: raw }).sessions);
    const limpias = sessions.filter((s) => s.status !== 'excluded');
    // Margen de medida por columna, para la banda de la dispersión. Se calcula una vez aquí: recorre todas las sesiones y no tiene sentido
    // repetirlo cada vez que se mueve un menú.
    return { catalog, sessions: limpias, players, records, positions, ruido: ruidoPorColumna(limpias, {}), minN: Number.isInteger(mn) && mn >= 1 ? mn : MIN_N_DEFAULT };
  }, [db, version]);
  if (!data) return html`<p>Cargando…</p>`;
  const set = (patch) => replaceQuery('relaciones', { ...query, ...patch });
  const opts = variableOptions(data.catalog, data.sessions);
  const xo = opts.find((o) => o.key === query.x), yo = opts.find((o) => o.key === query.y);
  const mode = query.m === 'within' ? 'within' : 'cross';
  const posQ = query.pos ?? 'all', syn = query.syn === '1';
  // 17/12/2026, pedido del usuario: qué jugadores salen y con qué nombre. La lista explícita (`js`) MANDA sobre posición y temporada —elegir seis
  // jugadores y que salgan dos porque quedaba un filtro puesto sería desconcertante—, y por eso los otros dos menús se deshabilitan mientras hay lista.
  const temp = esFiltroTemporada(query.temp) ? query.temp : 'all';
  const ids = String(query.js ?? '').split(',').map(Number).filter((n) => Number.isFinite(n) && n > 0);
  const hayLista = ids.length > 0;
  const anonimo = query.an === '1';
  const sinPct = query.np === '1';
  const pobl = { posQ: hayLista ? 'all' : posQ, season: hayLista ? 'all' : temp, ids: hayLista ? ids : null, anonimo };
  // Base de toda la sección (26/11/2026): con qué valor de cada jugador se trabaja. En «dentro del jugador» no se aplica: ahí cada observación es
  // un día concreto, no un resumen del jugador.
  const basis = BASES_TW.some(([k]) => k === query.tb) ? query.tb : 'pa';
  const playersById = Object.fromEntries(data.players.map((p) => [p.id, p]));
  // La lista del menú va con el NOMBRE REAL aunque se estén ocultando en los gráficos: hay que poder elegir a alguien. Lo que no lleva nombres es
  // el dibujo, que es lo que sale de la pantalla al exportarlo.
  const jugadoresPosibles = data.players.filter((p) => syn || !p.synthetic).slice()
    .sort((a, b) => ordenDorsal(a, b) || a.id - b.id)
    .map((p) => ({ id: p.id, etiqueta: `${Number.isFinite(p.dorsal) ? `${p.dorsal} · ` : ''}${playerLabel(p)}${p.synthetic ? ' (sintético)' : ''}` }));
  const quienEsQuien = correspondenciaAnonima(playersById, anonimo);
  const histories = {}; for (const r of data.records) (histories[r.playerId] ??= []).push(r);
  let res = null, problem = null;
  if (xo && yo) {
    if (xo.key === yo.key) problem = 'Elige dos variables distintas.';
    else {
      const args = { sessions: data.sessions, players: playersById, histories, x: xo, y: yo, from: query.from, to: query.to, ...pobl, includeSynthetic: syn, minN: data.minN, basis };
      res = mode === 'cross' ? crossSectional(args) : withinPlayer(args);
    }
  }
  // Cuadros nuevos (26/11/2026): comparten base, población, periodo y datos sintéticos con la selección de arriba.
  const comun = { sessions: data.sessions, players: playersById, histories, basis, ...pobl, includeSynthetic: syn, minN: data.minN, from: query.from || null, to: query.to || null };
  const testsConDatos = data.catalog.tests.filter((t) => !t.archived && data.sessions.some((s) => s.testId === t.id));
  const selTest = (name, val) => html`<select value=${val ?? ''} onChange=${(e) => set({ [name]: e.target.value })}><option value="">— Elige un test —</option>${testsConDatos.map((t) => html`<option key=${t.id} value=${t.id}>${dn(t.name)}</option>`)}</select>`;
  const testCalor = query.tc ?? '';
  const colsCalor = testCalor ? columnasDeTest(data.catalog, data.sessions, testCalor) : [];
  const tablaCalor = colsCalor.length ? tablaPlantilla({ ...comun, cols: colsCalor }) : null;
  const optsRank = testsConDatos.flatMap((t) => columnasDeTest(data.catalog, data.sessions, t.id).map((c) => ({ ...c, label: etiquetaVariable({ ...c, test: t }) })));
  const colRank = optsRank.find((o) => o.key === query.rk) ?? null;
  const resRank = colRank ? rankingVariable({ ...comun, col: colRank }) : null;
  const testA = query.ma ?? '', testB = query.mb ?? '';
  // Evolución del grupo (3/12/2026): series completas por jugador, sin aplicar la base, y los dos contrastes del informe.
  const testEvo = query.te ?? '';
  const colsEvo = testEvo ? columnasDeTest(data.catalog, data.sessions, testEvo) : [];
  const resEvo = colsEvo.length
    ? evolucionGrupo(seriesPorColumna({ sessions: data.sessions, players: playersById, histories, cols: colsEvo, ...pobl, includeSynthetic: syn, from: query.from || null, to: query.to || null }))
    : null;
  const colsA = testA ? columnasDeTest(data.catalog, data.sessions, testA) : [];
  const colsB = testB ? columnasDeTest(data.catalog, data.sessions, testB) : [];
  const resMatriz = colsA.length && colsB.length ? matrizCorrelaciones({ ...comun, filas: colsA, columnas: colsB }) : null;
  // Asimetrías de toda la plantilla (1/12/2026): una asimetría cada vez, elegida de entre las de VALD y las que calcula el dashboard en porcentaje.
  const optsAsim = columnasAsimetria(data.catalog, data.sessions).map((c) => ({ ...c, label: `${dn(c.test.name)} · ${dn(c.variable.name)}${c.calculada ? ' (calculada)' : ''}` }));
  // Barras gemelas (3/12/2026): dos métricas cualesquiera de la base, enfrentadas. Las opciones son las mismas del ranking, que ya trae una por test,
  // variable y lado.
  const colGA = optsRank.find((o) => o.key === query.ga) ?? null, colGB = optsRank.find((o) => o.key === query.gb) ?? null;
  const resGem = colGA && colGB && colGA.key !== colGB.key ? barrasGemelas({ ...comun, colA: colGA, colB: colGB }) : null;
  const colAsim = optsAsim.find((o) => o.key === query.as) ?? null;
  const resAsim = colAsim ? asimetriasPlantilla({ ...comun, col: colAsim }) : null;
  const select = (name, val) => html`<select value=${val ?? ''} onChange=${(e) => set({ [name]: e.target.value })}><option value="">— Elige una variable —</option>${opts.map((o) => html`<option key=${o.key} value=${o.key}>${o.label}</option>`)}</select>`;
  // ---- Variable de partida (4/12/2026, pedido del usuario): se elige UNA arriba del todo y se abren con ella todos los cuadros de la pantalla.
  // Los menús de cada cuadro siguen ahí y mandan sobre esto: escoger arriba solo los rellena de golpe, no los bloquea.
  // En los cuadros de DOS variables se rellena la PRIMERA y la segunda queda a la espera, que es lo que pidió.
  // 20/12/2026, a petición del usuario: DOS variables de partida. La primera abre todos los cuadros de una variable; la segunda, el hueco que dejan
  // los cuadros que relacionan dos. Antes la segunda quedaba siempre a la espera y había que elegirla cuadro por cuadro, que es la fricción que
  // hacía que estos cuadros parecieran de otra pantalla.
  const aplicarPartida = (key, cual = 1) => {
    if (cual === 2) {
      const c2 = optsRank.find((o) => o.key === key) ?? null;
      set({ p2: key || undefined, y: key || undefined, gb: key || undefined, ...(c2 ? { mb: String(c2.test.id) } : {}) });
      return;
    }
    const c = optsRank.find((o) => o.key === key);
    if (!c) { set({ p: undefined }); return; }
    const t = String(c.test.id);
    const seg = optsRank.find((o) => o.key === query.p2) ?? null;
    // La asimetría no tiene lado ni existe para todas las variables: solo se cambia si ese test tiene una asimetría de esta misma medida; si no, el
    // cuadro se queda como estaba en lugar de vaciarse.
    const baja = (s) => String(s ?? '').toLowerCase();
    const asim = optsAsim.find((o) => o.test.id === c.test.id && baja(o.variable.name).startsWith(baja(c.variable.name)));
    set({
      p: key,
      x: key, y: query.p2 || undefined,   // dispersión: variable 1 en X, variable 2 en Y
      rk: key,                            // ranking
      ga: key, gb: query.p2 || undefined, // barras gemelas: variable 1 y variable 2
      tc: t,                              // mapa de calor (va por el test de la variable 1)
      ma: t, mb: seg ? String(seg.test.id) : undefined, // matriz: filas del test de la 1, columnas del de la 2
      te: t,                              // evolución del grupo (va por test)
      ...(asim ? { as: asim.key } : {}),
    });
  };
  const partida = optsRank.find((o) => o.key === query.p) ?? null;
  const partida2 = optsRank.find((o) => o.key === query.p2) ?? null;

  return html`<h2 class="page-title">Team-Wide Analysis</h2>
    <${Card} titulo="Variables de partida">
      <p class="muted">La <strong>variable 1</strong> abre todos los cuadros que analizan una sola variable. La <strong>variable 2</strong> ocupa el
        segundo hueco de los que relacionan dos. Cada cuadro mantiene su propio menú: lo que elijas ahí manda sobre esto.</p>
      <div class="filters filtros-partida">
        <label>Variable 1 <select value=${query.p ?? ''} onChange=${(e) => aplicarPartida(e.target.value, 1)}>
          <option value="">— Elige una variable —</option>
          ${optsRank.map((o) => html`<option key=${o.key} value=${o.key}>${o.label}</option>`)}
        </select></label>
        <label>Variable 2 <select value=${query.p2 ?? ''} onChange=${(e) => aplicarPartida(e.target.value, 2)}>
          <option value="">— Elige una variable —</option>
          ${optsRank.filter((o) => o.key !== query.p).map((o) => html`<option key=${o.key} value=${o.key}>${o.label}</option>`)}
        </select></label>
      </div>
      ${partida ? html`<p class="muted">Abierto con <strong>${partida.label}</strong>${partida2 ? html` y <strong>${partida2.label}</strong>` : null}.${partida.side === 'M' ? ' La media son las dos piernas de la MISMA sesión; una sesión con un solo lado no cuenta.' : ''}</p>` : null}
    <//>
    <${Card} titulo="Selección">
      <details class="notas"><summary>Aviso metodológico</summary><p class="muted"><strong>Exploratorio y descriptivo:</strong> muestra asociaciones, no causas, y no sugiere decisiones de entrenamiento ni médicas. Elige explícitamente las dos variables, el periodo y la población. Las sesiones excluidas no cuentan. Las variables en distintas unidades no se normalizan: cada eje lleva su unidad.</p></details>
      <div class="filters">
        <label>Posición <select value=${posQ} disabled=${hayLista} onChange=${(e) => set({ pos: e.target.value })}><option value="all">Todas</option><option value="none">Sin posición</option>${data.positions.map((p) => html`<option key=${p.id} value=${p.id}>${p.name}</option>`)}</select></label>
        <label>Temporada <select value=${temp} disabled=${hayLista} onChange=${(e) => set({ temp: e.target.value === 'all' ? undefined : e.target.value })}>
          ${TEMPORADAS_FILTRO.map(([k, n]) => html`<option key=${k} value=${k}>${n === 'All' ? 'Todas' : n === 'Current' ? 'Actual' : 'Anterior'}</option>`)}
        </select></label>
        <label>Desde <input type="date" value=${query.from ?? ''} onInput=${(e) => set({ from: e.target.value })} /></label>
        <label>Hasta <input type="date" value=${query.to ?? ''} onInput=${(e) => set({ to: e.target.value })} /></label>
      </div>
      ${/* 20/12/2026: la base ya NO se apaga cuando el gráfico de dispersión está «dentro del jugador». Ese modo es de un solo cuadro, y la base la
           usan el mapa de calor, el ranking, las asimetrías y los demás: apagar un mando que gobierna media pantalla desde otro cuadro confundía más
           de lo que protegía. Es el propio gráfico de dispersión el que avisa de que en ese modo no usa la base. */ ''}
      <fieldset class="modes"><legend>Valor de cada jugador</legend>
        ${BASES_TW.map(([k, n]) => html`<label class="check" key=${k}><input type="radio" name="tw-base" checked=${basis === k} onChange=${() => set({ tb: k })} /> ${n}</label>`)}</fieldset>
      ${/* 17/12/2026: la lista explícita de jugadores. Manda sobre posición y temporada, y mientras tenga a alguien esos dos menús salen apagados. */ ''}
      <div class="filters filtros-jugadores">
        <${SelectorJugadores} jugadores=${jugadoresPosibles} ids=${ids}
          onChange=${(sel) => set({ js: sel.length ? sel.join(',') : undefined })} />
        <div class="col-jugadores">
          <p class="muted">${hayLista ? `${ids.length} jugador${ids.length === 1 ? '' : 'es'} elegidos: mandan sobre posición y temporada.` : 'Sin nadie elegido mandan los menús de posición y temporada. Con control (o cmd) se eligen varios.'}</p>
          ${hayLista ? html`<p><button type="button" class="btn" onClick=${() => set({ js: undefined })}>Quitar la selección</button></p>` : null}
          <label class="check"><input type="checkbox" checked=${anonimo} onChange=${(e) => set({ an: e.target.checked ? '1' : undefined })} /> Ocultar los nombres en los gráficos (J1, J2…)</label>
          <label class="check"><input type="checkbox" checked=${sinPct} onChange=${(e) => set({ np: e.target.checked ? '1' : undefined })} /> Ocultar los percentiles</label>
        </div>
      </div>
      <label class="check"><input type="checkbox" checked=${syn} onChange=${(e) => set({ syn: e.target.checked ? '1' : undefined })} /> Incluir datos sintéticos (solo para probar)</label>
      ${anonimo ? html`<${Desplegable} titulo=${`Quién es quién (${quienEsQuien.length})`}>
        <p class="muted">Esta correspondencia está <strong>fuera</strong> de los gráficos: lo que se copia o se exporta de cada cuadro sigue sin nombres.
          Los números se reparten por dorsal sobre toda la base, no sobre los jugadores filtrados, para que J4 sea siempre el mismo en todos los cuadros.</p>
        <div class="table-wrap"><table><thead><tr><th>Etiqueta</th><th>Dorsal</th><th>Jugador</th></tr></thead>
          <tbody>${quienEsQuien.map((q) => html`<tr key=${q.id}><th scope="row">${q.etiqueta}</th><td class="num">${q.dorsal ?? '—'}</td><td>${q.nombre}${q.synthetic ? ' (sintético)' : ''}</td></tr>`)}</tbody>
        </table></div>
      <//>` : null}
    <//>

    ${/* 20/12/2026, a petición del usuario: el orden de la pantalla va de menos a más variables. Primero los cuadros que analizan UNA sola
         variable (la «variable 1» de arriba), y después los que relacionan DOS (que toman además la «variable 2»). */ ''}
    ${/* 21/12/2026, orden pedido por el usuario: primero lo que mira UNA variable, despues lo que relaciona dos, y al final el cambio en el tiempo. */ ''}
    <${Card} titulo="Squad ranking (one variable)">
      <p class="muted">Una barra por jugador en una variable, con el mejor arriba según la dirección de la variable, el valor y su percentil escritos, y las líneas del P50 y el P75 de la referencia de La Liga.</p>
      <div class="filters"><label>Variable ${html`<select value=${query.rk ?? ''} onChange=${(e) => set({ rk: e.target.value })}><option value="">— Elige una variable —</option>${optsRank.map((o) => html`<option key=${o.key} value=${o.key}>${o.label}</option>`)}</select>`}</label></div>
      ${!colRank ? html`<p class="muted">Elige una variable.</p>` : html`<${Ranking} res=${resRank} etiqueta=${colRank.label} sinPct=${sinPct} />`}
      ${colRank && resRank.direccion === null ? html`<p class="status warn">Esta variable no tiene dirección «mejor/peor» en el catálogo: el orden es de mayor a menor y el color del percentil solo indica su posición en La Liga.</p>` : null}
    <//>

    ${/* 26/11/2026: tres cuadros que abarcan toda la base de datos, con la misma base (Latest / PA / PB), población y periodo de arriba. */ ''}
    ${/* 21/12/2026, a peticion del usuario: la tabla de toda la plantilla y el dot plot vienen de «see all players in this test», dibujados por el
         MISMO componente (pages-test.js, modo «teamwide») en vez de copiarlos aqui. Reciben la variable 1 y la seleccion de esta pantalla:
         posicion, temporada, fechas, base, lista de jugadores y nombres ocultos. */ ''}
    ${partida ? html`<${VistaTest} id=${partida.test.id} modo="teamwide" ids=${ids.length ? ids : null} anonimo=${anonimo} sinPct=${sinPct}
      query=${{ v: String(partida.variable.id), pos: hayLista ? 'all' : posQ, temp: hayLista ? 'all' : temp, from: query.from, to: query.to, m: basis }} />`
    : html`<${Card} titulo="Squad dot plot (one variable)"><p class="muted">Elige la variable 1 arriba para ver a toda la plantilla en ella.</p><//>`}

    <${Card} titulo="Percentile heat map (one test)">
      <p class="muted">Una fila por jugador y una columna por variable y pierna: el número es el valor en sus unidades y el color, la banda del percentil de La Liga. Los jugadores van del percentil medio más bajo al más alto, para ver primero dónde hay que mirar. No se usa la media de las dos piernas: la referencia junta izquierda y derecha, así que cada pierna lleva su columna. La última columna da el <strong>recorrido de quintiles</strong> del jugador: cuando va de Q1 a Q4 o más, queda <strong>marcado como discordante</strong>, porque destaca en unas variables y falla en otras y su percentil medio no lo deja ver.</p>
      <div class="filters"><label>Test ${selTest('tc', testCalor)}</label></div>
      ${!colsCalor.length ? html`<p class="muted">Elige un test con datos.</p>` : html`<${MapaCalor} tabla=${tablaCalor} unidadDe=${(c) => c.unit} sinPct=${sinPct} />`}
    <//>

    ${/* 1/12/2026: primera vista grupal del método de Cohen, elegida por el usuario. Se añade AL FINAL para que ninguno de los cuadros anteriores
         cambie de sitio. */ ''}
    <${Card} titulo="Squad interlimb asymmetry (one variable)" id="cohen-plantilla">
      <p class="muted">Una fila por jugador en una sola asimetría, con la barra hacia la pierna dominante y el color de su banda de Cohen. Las líneas
        verticales son la <strong>media + 0,5 SD</strong> y la <strong>media + 1 SD</strong> de la población que se está viendo, a los dos lados. Es la
        vista con la que Cohen decide a quién mirar de cerca: lo que importa es quién se sale de su propia plantilla, no el valor absoluto.</p>
      <div class="filters"><label>Asimetría ${html`<select value=${query.as ?? ''} onChange=${(e) => set({ as: e.target.value })}><option value="">— Elige una asimetría —</option>${optsAsim.map((o) => html`<option key=${o.key} value=${o.key}>${o.label}</option>`)}</select>`}</label></div>
      ${!colAsim ? html`<p class="muted">Elige una asimetría. Están las que VALD ya trae calculadas y las de cualquier variable medida por lados, siempre que la asimetría se exprese en porcentaje.</p>` : html`
        <p><strong>Jugadores:</strong> ${resAsim.n}. <strong>HIGH:</strong> ${resAsim.altas}. <strong>MOD HIGH:</strong> ${resAsim.modAltas}.${resAsim.bandas.suficiente
          ? html` <strong>Media de la plantilla:</strong> ${nf(resAsim.bandas.media)} %; 0,5 SD = ${nf(resAsim.bandas.limite05)} %; 1 SD = ${nf(resAsim.bandas.limite1)} %.` : ''}</p>
        ${!resAsim.bandas.suficiente && resAsim.n ? html`<p class="status warn">${resAsim.bandas.razon} Sin bandas, las barras se dibujan sin color de banda.</p>` : null}
        <${AsimetriasPlantilla} res=${resAsim} etiqueta=${colAsim.label} />
        ${resAsim.invertida ? html`<p class="status warn">En esta variable el número más alto es el lado PEOR, así que la barra apunta a la pierna con mejor resultado, igual que en el resto del dashboard.</p>` : null}
        ${colAsim.calculada ? html`<p class="muted">Asimetría calculada por el dashboard a partir de las dos piernas: |R − L| ÷ el mayor de los dos × 100.</p>`
          : html`<p class="muted">Asimetría tal como la trae el fichero de VALD, sin recalcular.</p>`}
        <${Desplegable} titulo="Criterios de este cuadro">
          <ul class="deficit-criterios">
            ${BANDAS_COHEN.map((b) => html`<li key=${b.clave}><strong>${b.titulo}:</strong> ${b.rango}. El valor que cae exactamente en un límite se queda en la banda mejor.</li>`)}
            <li>Las bandas se calculan sobre <strong>la misma población que se dibuja</strong>. Con la plantilla entera y el Personal Average —que es lo que sale por defecto— son exactamente las mismas que en el bloque del CMJ de cada jugador. Si se filtra por posición o se cambia la base, se recalculan sobre eso: una línea que significara una cosa aquí y otra en la ficha sería peor que no tenerla.</li>
            <li>En la ficha de cada jugador el valor comparado es el de su <strong>última medición</strong>; aquí es el que esté elegido arriba (${BASES_TW.find(([k]) => k === basis)[1]}). Con «Latest» las dos pantallas enseñan el mismo número.</li>
            <li>Desviación típica con n − 1, y muestra mínima la misma que los percentiles (${data.minN}).</li>
            <li>${colAsim.calculada
              ? 'Esta asimetría se calcula entre las dos piernas, así que con Personal Average se promedia cada pierna y la asimetría sale de esas dos medias.'
              : 'En una asimetría ya calculada por el fichero se promedia la MAGNITUD (Personal Average) o se coge la menor (Personal Best, porque en una asimetría menos es mejor), y la pierna es la de la última medición. El valor con signo no se promedia: un 10 % a la derecha un día y un 10 % a la izquierda el siguiente darían 0, y ese jugador no es simétrico, es inconsistente.'}</li>
            <li>${NOTA_BANDA_COHEN}</li>
            <li>Quedan fuera del desplegable las asimetrías que se miden en <strong>diferencia absoluta</strong> (grados del Jurdan, centímetros de Ely's y del tobillo, puntos de la escala de cadera): ahí un porcentaje no significa nada, y tienen su propio bloque en Déficits.</li>
          </ul>
        <//>`}
    <//>

    ${/* 20/12/2026, a petición del usuario: los mandos que son SOLO de este cuadro (las dos variables y el tipo de análisis) viven aquí y no en
         «Selección», que gobierna todos los cuadros de la pantalla. La tarjeta se dibuja siempre; lo que espera a que elijas las dos variables es
         el resultado. */ ''}
    <${Card} titulo="Scatter plot & correlation (two variables)">
      <div class="filters filtros-dispersion">
        <label>Variable horizontal (X) ${select('x', query.x)}</label>
        <label>Variable vertical (Y) ${select('y', query.y)}</label>
      </div>
      <fieldset class="modes"><legend>Tipo de análisis</legend>
        <label class="check"><input type="radio" name="am" checked=${mode === 'cross'} onChange=${() => set({ m: 'cross' })} /> Entre jugadores (una observación por jugador, con el valor de «Selección»)</label>
        <label class="check"><input type="radio" name="am" checked=${mode === 'within'} onChange=${() => set({ m: 'within' })} /> Dentro del jugador (pares del mismo jugador y el mismo día; correlación de medidas repetidas)</label>
      </fieldset>
      ${mode === 'within' ? html`<p class="muted">En este modo cada observación es un día, no un resumen del jugador: el valor elegido en «Selección» (${BASES_TW.find(([k]) => k === basis)?.[1]}) no se aplica a este cuadro.</p>` : null}
      ${!opts.length ? html`<p class="muted">Aún no hay variables con datos.</p>` : !xo || !yo ? html`<p class="muted">Elige las dos variables para ver la relación. No hay selección por defecto.</p>` : problem ? html`<p class="status warn">${problem}</p>` : html`
      ${res.hasSynthetic ? html`<p class="status warn">Este gráfico incluye datos sintéticos de demostración.</p>` : null}
      <p><strong>Población y periodo:</strong> ${hayLista ? `${ids.length} jugador${ids.length === 1 ? '' : 'es'} elegidos a mano` : `${posQ === 'all' ? 'todos los jugadores' : posQ === 'none' ? 'jugadores sin posición' : `posición ${data.positions.find((p) => String(p.id) === posQ)?.name ?? '—'}`}${temp === 'all' ? '' : temp === 'actual' ? ', temporada actual' : ', temporada anterior'}`}${syn ? '' : ' (sin datos sintéticos)'}; ${query.from || query.to ? `${query.from ? fmtDay(query.from) : 'inicio'} a ${query.to ? fmtDay(query.to) : 'hoy'}` : 'toda la historia'}. <strong>Observaciones:</strong> ${res.n}${res.mode === 'within' ? ` pares de ${res.players} jugadores` : ` jugadores`}.${res.mode === 'cross' ? html` <strong>Valor de cada jugador:</strong> ${BASES_TW.find(([k]) => k === basis)[1]}.` : ''}</p>
      ${!res.sufficient ? html`<p class="status warn">Muestra insuficiente: hay ${res.n} observaciones y el mínimo configurado es ${res.minN} (Configuración → «Muestra mínima»). No se calcula ningún coeficiente.${mode === 'within' ? ' En el análisis intra-jugador solo cuentan los jugadores con al menos 2 días en los que ambas variables se midieron.' : ''}</p>` : null}
      ${res.n >= 2 ? html`<${Dispersion} res=${res} xo=${xo} yo=${yo} margenX=${margenDe(data.ruido, xo)} margenY=${margenDe(data.ruido, yo)} />` : null}
      ${res.sufficient && mode === 'cross' && (res.invX || res.invY) ? html`<p class="muted">Signo en términos de <strong>rendimiento</strong>, el mismo criterio que la matriz de correlaciones: ${[res.invX ? 'el eje horizontal' : null, res.invY ? 'el eje vertical' : null].filter(Boolean).join(' y ')} ${res.invX && res.invY ? 'son de variables' : 'es de una variable'} donde menos es mejor, así que ${res.invX && res.invY ? 'van' : 'va'} con el eje invertido y «mejor» queda arriba y a la derecha.</p>` : null}
      ${res.sufficient && mode === 'cross' ? html`<div class="table-wrap"><table><thead><tr><th>Método</th><th class="num">Coeficiente</th><th>IC 95 %</th><th class="num">n</th></tr></thead><tbody>
        <tr><th scope="row">Spearman ρ (principal)</th><td class="num">${res.spearman.defined ? nf(res.spearman.r) : '—'}</td><td>${res.spearman.defined ? ci(res.spearman.ci) : res.spearman.reason}</td><td class="num">${res.n}</td></tr>
        <tr><th scope="row">Pearson r (complementario)</th><td class="num">${res.pearson.defined ? nf(res.pearson.r) : '—'}</td><td>${res.pearson.defined ? ci(res.pearson.ci) : res.pearson.reason}</td><td class="num">${res.n}</td></tr></tbody></table></div>
        ${res.spearman.defined && !res.spearman.ciReliable ? html`<p class="status warn">|ρ| ≥ 0,95: el intervalo de confianza no es fiable.</p>` : null}
        <details class="notas"><summary>Cómo se interpreta</summary><p class="muted">Spearman (rangos) es robusta a valores extremos y a relaciones monótonas no lineales; Pearson mide solo la parte lineal. IC por transformación de Fisher (Spearman con el error típico de Bonett y Wright, 2000). No se calculan valores p: interpreta el tamaño y la amplitud del intervalo. Con pocos jugadores el intervalo es muy ancho.</p></details>` : null}
      ${res.sufficient && mode === 'within' ? html`${res.rm.defined ? html`<div class="table-wrap"><table><thead><tr><th>Método</th><th class="num">r intra-jugador</th><th>IC 95 %</th><th class="num">Pares</th><th class="num">Jugadores</th><th class="num">gl</th></tr></thead><tbody>
        <tr><th scope="row">Correlación de medidas repetidas</th><td class="num">${nf(res.rm.r)}</td><td>${ci(res.rm.ci)}</td><td class="num">${res.rm.N}</td><td class="num">${res.rm.k}</td><td class="num">${res.rm.df}</td></tr></tbody></table></div>
        <details class="notas"><summary>Cómo se calcula</summary><p class="muted">Correlación de medidas repetidas (Bakdash y Marusich, 2017): cada jugador tiene su propio nivel y comparte una pendiente común; mide si, cuando una variable sube en un jugador, la otra tiende a subir o bajar <em>en ese mismo jugador</em>. Las líneas del gráfico unen los días de cada jugador. Es distinta de la relación entre jugadores y puede tener signo opuesto.</p></details>` : html`<p class="status warn">${res.rm.reason}</p>`}` : null}
      ${res.n ? html`<details><summary>Tabla de observaciones (${res.n})</summary><div class="table-wrap"><table><thead><tr><th>Jugador</th>${mode === 'within' ? html`<th>Fecha</th>` : html`<th>Periodo</th>`}<th class="num">${dn(xo.variable.name)}${xo.unit ? ` (${xo.unit})` : ''}</th><th class="num">${dn(yo.variable.name)}${yo.unit ? ` (${yo.unit})` : ''}</th></tr></thead>
        <tbody>${res.obs.map((o, i) => html`<tr key=${i}><th scope="row">${o.name}${o.synthetic ? ' (sintético)' : ''}</th><td>${mode === 'within' ? fmtDay(o.date) : `${fmtDay(o.from)} a ${fmtDay(o.to)}`}</td><td class="num">${nf(o.x)}</td><td class="num">${nf(o.y)}</td></tr>`)}</tbody></table></div></details>` : null}
      <${Desplegable} titulo="Criterio estadístico (provisional)"><p class="muted">Criterio estadístico <strong>provisional</strong>: pendiente de tu confirmación. Descripción de asociaciones; no implica causalidad.</p><//>
    `}
    <//>

    ${/* 3/12/2026: barras gemelas de Cohen. Se añade antes de las asimetrías de plantilla, que entró el 1/12 y se queda la última. */ ''}
    <${Card} titulo="Paired bars (two variables)" id="cohen-gemelas">
      <p class="muted">Dos paneles de la plantilla, uno al lado del otro y con <strong>las filas en el mismo orden</strong>, el de la segunda métrica.
        Sirve para encontrar a los <strong>discordantes</strong>: los que están por encima de la mediana en una de las dos y por debajo en la otra. Cohen
        enfrenta así la altura de salto con la eficiencia del salto —en élite esas dos apenas correlacionan (r = 0,3)—, pero vale para cualquier par.</p>
      <div class="filters">
        <label>Métrica A ${html`<select value=${query.ga ?? ''} onChange=${(e) => set({ ga: e.target.value })}><option value="">— Elige una variable —</option>${optsRank.map((o) => html`<option key=${o.key} value=${o.key}>${o.label}</option>`)}</select>`}</label>
        <label>Métrica B (ordena) ${html`<select value=${query.gb ?? ''} onChange=${(e) => set({ gb: e.target.value })}><option value="">— Elige una variable —</option>${optsRank.map((o) => html`<option key=${o.key} value=${o.key}>${o.label}</option>`)}</select>`}</label>
      </div>
      ${!colGA || !colGB ? html`<p class="muted">Elige dos variables. Para reproducir la lectura de Cohen: altura de salto en A y RSI en B.</p>`
        : colGA.key === colGB.key ? html`<p class="status warn">Elige dos variables distintas.</p>` : html`
        <p><strong>Jugadores:</strong> ${resGem.n}. <strong>Discordantes:</strong> ${resGem.discordantes}.</p>
        ${resGem.sinDireccion.length ? html`<p class="status warn">${resGem.sinDireccion.map((v) => dn(v.name)).join(' y ')} no tiene dirección «mejor/peor» en el catálogo, así que no se puede decir si está por encima o por debajo de la mediana: esos jugadores se dibujan en gris y no cuentan como discordantes.</p>` : null}
        <${BarrasGemelas} res=${resGem} etiqA=${colGA.label} etiqB=${colGB.label} />
        <${Desplegable} titulo="Criterios de este cuadro">
          <ul class="deficit-criterios">
            <li><strong>Discordante:</strong> por encima de la mediana de la plantilla en una métrica y por debajo en la otra. «Por encima» es percentil 50 o más, y el percentil 50 exacto cuenta como por encima.</li>
            <li>El orden de las filas lo manda la <strong>métrica B</strong>, en las dos. Si compartieran escala pero no orden, el cruce no se vería.</li>
            <li>Cada panel tiene <strong>su propia escala</strong>: son variables con unidades distintas y no se normalizan. Lo que se compara entre paneles es la posición respecto a la mediana, no la longitud de la barra.</li>
            <li>La mediana es la de los jugadores dibujados, no la de toda la base: cambia si filtras por posición o por periodo.</li>
          </ul>
        <//>`}
    <//>

    ${/* 3/12/2026, pedido del usuario a partir de un informe de un compañero suyo: cómo ha cambiado el grupo entre su primera y su última medición. */ ''}
    <${PerfilPosicionPanel} anonimo=${anonimo} />

    <${Card} titulo="Correlation matrix (two tests)">
      <p class="muted">Spearman ρ entre cada variable del primer test y cada una del segundo, con una observación por jugador (el valor elegido arriba). Si eliges el mismo test en los dos, sale la matriz del test consigo mismo. Las celdas con menos jugadores que la muestra mínima no se calculan.</p>
      <div class="filters"><label>Test (filas) ${selTest('ma', testA)}</label><label>Test (columnas) ${selTest('mb', testB)}</label></div>
      ${!colsA.length || !colsB.length ? html`<p class="muted">Elige dos tests con datos.</p>` : html`<${Matriz} res=${resMatriz} minN=${data.minN} agrupar=${query.mg === '1'} setAgrupar=${(v) => set({ mg: v ? '1' : undefined })} />`}
    <//>

    <${Card} titulo="Group change over time (one test)" id="evolucion-grupo">
      <p class="muted">Cómo ha cambiado la plantilla entre su <strong>primer</strong> y su <strong>último</strong> registro de un test, y si hay una
        tendencia sostenida con todas las fechas. Cada jugador es su propio control, así que las diferencias de nivel entre jugadores no estorban.
        Comparte población, periodo y jugadores sintéticos con el resto de la página; la base (Latest, Personal Average…) no se aplica aquí, porque
        este cuadro necesita todas las fechas de cada jugador y no un valor por jugador.</p>
      <div class="filters"><label>Test ${selTest('te', query.te)}</label></div>
      ${!resEvo ? html`<p class="muted">Elige un test. Se analizan de golpe todas sus variables, y la corrección por comparaciones múltiples se aplica entre ellas.</p>` : html`
        <p><strong>${resEvo.jugadores}</strong> jugadores · <strong>${resEvo.sesiones}</strong> sesiones · <strong>${resEvo.filas.length}</strong> variables analizadas.
          ${resEvo.seguimiento.mediana !== null ? html` Seguimiento: mediana de <strong>${nf(resEvo.seguimiento.mediana, 0)}</strong> días, de ${nf(resEvo.seguimiento.min, 0)} a ${nf(resEvo.seguimiento.max, 0)}.` : null}</p>
        ${resEvo.jugadores < resEvo.minJugadores ? html`<p class="status warn">Con ${resEvo.jugadores} jugadores no se puede contrastar nada: el mínimo es ${resEvo.minJugadores}.</p>` : null}

        <h3 class="sec-titulo">Primer registro contra último</h3>
        <p class="muted">Solo entran los jugadores con al menos dos fechas. El contraste es apareado y el intervalo de confianza es del 95 %.</p>
        <${TablaEvolucion} res=${resEvo} modo="pu" />

        <h3 class="sec-titulo">Tendencia con todas las fechas</h3>
        <p class="muted">Una recta por jugador sobre todas sus fechas, con el tiempo en años. Solo entran los jugadores con ${resEvo.minFechas} o más
          fechas y ${resEvo.minDias} días de seguimiento: con menos, una «pendiente» es la recta que une dos puntos, no una tendencia.</p>
        <${TablaEvolucion} res=${resEvo} modo="pe" />

        <p class="status warn"><strong>Lo que esto no dice.</strong> ${NOTA_SIN_CONTROL}</p>

        <${Desplegable} titulo="Cómo leer cada variable">
          <ul class="deficit-criterios">${resEvo.filas.map((f) => html`<li key=${f.clave}><strong>${f.etiqueta}:</strong> ${lecturaFila(f)}</li>`)}</ul>
        <//>
        <${Desplegable} titulo="Criterios de este cuadro">
          <ul class="deficit-criterios">
            <li><strong>Contraste apareado:</strong> se compara cada jugador consigo mismo, así que un jugador que entra o sale de la plantilla no desplaza el resultado. Quien tenga una sola medición queda fuera y se cuenta en la N.</li>
            <li><strong>${NOTA_FDR}</strong> Se aplica por separado a los cambios y a las pendientes: son dos preguntas distintas, no el doble de contrastes de lo mismo.</li>
            <li><strong>Las dos preguntas no son la misma.</strong> Un grupo puede acabar mejor de lo que empezó sin ninguna tendencia: dos fotos no distinguen una mejora sostenida de una buena mañana. Por eso están las dos tablas.</li>
            <li><strong>Mínimos:</strong> ${resEvo.minJugadores} jugadores para contrastar, y ${resEvo.minFechas} fechas con ${resEvo.minDias} días de seguimiento para calcular una pendiente.</li>
            <li><strong>Desviación típica con n − 1</strong> y la t de Student, como en el resto del dashboard. La aritmética está comprobada contra SciPy.</li>
            <li><strong>No se ajusta por el momento de temporada, por MD-1 ni por la carga de entrenamiento.</strong> Esos ajustes necesitan modelos mixtos, que no se improvisan aquí; si hacen falta, lo honesto es exportar los datos y correrlos en R o Python.</li>
            <li>La columna de cambio <strong>no dice «mejora»</strong>: dice si sube o si baja. Si subir es bueno o malo depende de la variable, y eso está en el Catálogo.</li>
          </ul>
        <//>`}

    <//>`;
}
