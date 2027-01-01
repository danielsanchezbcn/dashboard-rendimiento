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
import { nivelDe, kDe, CONFIANZA_DEFECTO, MIN_JUGADORES, ROTULO_FIABILIDAD_CORTO } from './asimetria-contexto.js';
import { defBanda } from './cohen.js';
import { GradoCohen } from './asim-ui.js';
import { estiloRef, trazoRef } from './convenio.js';
// El estilo de la Premier en ESTE cuadro, resuelto en un sitio: pedirlo tres veces con la escala escrita a mano es pedir que un día no coincidan.

// La píldora del grado, dibujada en SVG con el mismo aspecto que la de las tablas (`.grado-band`): fondo negro y letra de color. Un SVG no
// puede meter HTML dentro, así que hay dos dibujos del mismo objeto; lo que NO se duplica es la decisión —el texto y el color salen de
// `BANDAS_COHEN`, igual que en las tablas—, que es lo que impide que se separen.
const COLOR_BANDA = { verde: 'var(--b6)', amarillo: 'var(--b4)', rojo: 'var(--b1)', naranja: 'var(--b2)' };
// 26/12/2026 — la píldora dice su grupo y si está confirmada. `conGrupo` escribe «HIGH in La Liga»: es ESTA píldora la que el usuario señaló
// al pedirlo, y aquí sí se escribe en cada fila (no como en las tablas densas) porque la fila mide 52 px y no hay una cabecera de columna de
// la que deducir el grupo. El borde discontinuo es el mismo lenguaje que `.esc-sin-margen` y que `.grado-sin-confirmar`.
// `stroke-dasharray` va como ATRIBUTO y no por CSS a propósito: `copiar.js` no arrastra todas las propiedades al exportar el SVG a PNG —por
// eso el color de cada banda está fijado a mano en la hoja de estilos—, y un borde que se pierde justo en la imagen que se comparte sería un
// dato menos precisamente donde más gente lo lee.
function PildoraGrado({ ev, x, y, ancla = 'start', conGrupo = false, fiab = null }) {
  const d = ev ? defBanda(ev.banda) : null;
  if (!d) return null;
  const texto = conGrupo ? `${d.titulo} in La Liga` : d.titulo;
  const w = texto.length * 7.1 + 18, h = 17;
  const x0 = ancla === 'end' ? x - w : x;
  // 27/12/2026: el trazo discontinuo marca también la banda PROVISIONAL, montada sobre menos jugadores de los que pide el ajuste.
  const sinConfirmar = fiab === 'dentro' || fiab === 'sin-datos' || !!ev.bandas?.provisional;
  return html`<g class=${`grado-svg gs-${d.banda}`}>
    <rect x=${x0} y=${y - h + 4} width=${w} height=${h} rx=${h / 2} stroke-dasharray=${sinConfirmar ? '4 3' : null} />
    <text x=${x0 + w / 2} y=${y - 3} text-anchor="middle">${texto}</text>
  </g>`;
}
import { MIN_PAREJAS } from './ruido.js';
import { dn } from './nombres.js';

const ALTO_FILA = 52;   // una fila más alta: ahora lleva debajo los números de los extremos de su propia banda
const X_ETIQUETA = 212;
// 26/12/2026: de 158 a 176. La píldora pasa a escribir su grupo («MOD HIGH in La Liga», 19 caracteres ≈ 153 px) y con 158 se salía 7 px por
// la derecha. Cuesta 18 px de ancho de banda sobre 450, un 4 % de la escala de cada fila: se prefiere eso a recortar el texto o a encoger la
// letra, que es lo que haría ilegible la píldora en el PNG que se exporta.
const X_ZONA = 176;   // 23/12/2026: ensanchado para que quepa el grado de Cohen escrito al lado del valor
const MARGEN = 16;

// Nota sobre el eje: ya no hay un dominio común. Lo hubo —una función `dominioSimetrico` que tomaba el máximo de todas las filas— y era
// justo lo que rompía la lectura: la métrica más dispersa estiraba el eje y aplastaba al resto contra el cero. Se retiró el 23/12/2026 en
// lugar de dejarla apagada: un camino muerto acaba siendo un segundo diseño que nadie mantiene.
// ---------- La leyenda, compartida por los dos cuadros de asimetría ----------
//
// 23/12/2026: ya NO lleva una escala de intensidades de color. La llevó, y el usuario dio con el fallo: el grado estaba a la vez en el tono
// de un círculo y en una palabra, y para leer el tono había que cruzar una leyenda que además dibujaba rectángulos para explicar un círculo.
// Ahora el grado va escrito en su píldora, pegado a su fila, y aquí solo se explica el FONDO: qué son la franja gris y las bandas de color.
const MUESTRA_W = 34, MUESTRA_H = 13;

// Una muestra de la leyenda dibujada DESDE el convenio: mismo color, mismo trazo y mismo remate que la línea real del gráfico.
function MuestraRef({ clave, sufijo = '' }) {
  const e = estiloRef(clave, 2);
  // El trazo entero sale de `trazoRef`; aquí no se listan atributos, para no poder dejarse ninguno. `estiloRef` se queda solo por el rótulo.
  return html`<${Muestra} texto=${`${e.rotulo}${sufijo}`}>
    <line x1=${MUESTRA_W / 2} x2=${MUESTRA_W / 2} y1="0" y2=${MUESTRA_H} ...${trazoRef(clave, 2)} />
  <//>`;
}

function Muestra({ children, texto }) {
  return html`<span class="asim-ley-item"><svg class="asim-ley-sw" viewBox=${`0 0 ${MUESTRA_W} ${MUESTRA_H}`} aria-hidden="true">${children}</svg>${texto}</span>`;
}

// 23/12/2026: el mínimo que se escribe en los textos es el que SE HA USADO, no la constante. Antes decía siempre «10 players» aunque el
// usuario hubiera subido la muestra mínima en Ajustes: el texto y el cálculo se contradecían sin que nada avisara.
// 01/01/2027: vive aquí, fuera de los componentes, porque LOS DOS lo escriben. Estaba declarado dentro de LeyendaAsimetria, así que el pie
// de AsimetriaMetricas se caía con «minJug is not defined» cada vez que se dibujaba sin `nota` propia.
function minimoJugadores({ ctx = null, filas = null } = {}) {
  return ctx?.minN ?? filas?.find((f) => Number.isInteger(f.cohen?.minN))?.cohen?.minN ?? MIN_JUGADORES;
}

export function LeyendaAsimetria({ ctx = null, filas = null }) {
  const minJug = minimoJugadores({ ctx, filas });
  const claro = modoGraficos() === 'blanco';
  const OP_FUERA = claro ? 0.3 : 0.16, OP_DENTRO = claro ? 0.6 : 0.34;
  const fuentes = filas ? [...new Set(filas.map((f) => f.fuente).filter(Boolean))] : (ctx?.ref?.fuente ? [ctx.ref.fuente] : []);
  const nJug = ctx?.plantilla?.n ?? filas?.find((f) => f.fuente === 'plantilla')?.n ?? null;
  const ruido = ctx?.ruido ?? null;
  const margen = Number.isFinite(ctx?.margen) ? ctx.margen : (filas?.map((f) => f.margen).find((x) => Number.isFinite(x)) ?? null);
  const conf = ctx?.confianza ?? filas?.find((f) => f.confianza)?.confianza ?? CONFIANZA_DEFECTO;
  const mitad = (op) => html`<g><rect x="0" y="0" width=${MUESTRA_W / 2} height=${MUESTRA_H} fill=${PAL.izq} opacity=${op} /><rect x=${MUESTRA_W / 2} y="0" width=${MUESTRA_W / 2} height=${MUESTRA_H} fill=${PAL.der} opacity=${op} /></g>`;
  // 26/12/2026 — DENTRO de la leyenda, las muestras PRIMERO. El usuario, señalando el cuadro de «Asymmetry by metric»: «la leyenda de los rangos
  // de High y tal aparece después de un texto». Tenía razón, y es el mismo fallo de orden que el de fuera pero una capa más adentro: la valla que se
  // puso ese mismo día solo miraba los HERMANOS del bloque de leyenda, así que no veía que DENTRO las muestras fueran las terceras, detrás de la
  // referencia y de la última medida. Las muestras son lo que hace legible el dibujo; la referencia, la última medida y la nota son texto que solo
  // se entiende una vez sabes qué es cada color. De ahí el orden: muestras, luego los tres textos en el orden en que ya estaban.
  return html`<div class="asim-leyenda">
    <div class="asim-ley-fila">
      <${Muestra} texto="NORMAL · up to the La Liga mean + ½ SD"><rect class="z-verde" x="0" y="0" width=${MUESTRA_W} height=${MUESTRA_H} /><//>
      <${Muestra} texto="MOD HIGH · up to mean + 1 SD"><rect class="z-amarillo" x="0" y="0" width=${MUESTRA_W} height=${MUESTRA_H} /><//>
      <${Muestra} texto="HIGH · beyond that"><rect class="z-rojo" x="0" y="0" width=${MUESTRA_W} height=${MUESTRA_H} /><//>
      <${Muestra} texto=${`Repeat range${Number.isFinite(margen) ? ` ±${nf(margen, 1)}` : ''}`}>
        ${[1, MUESTRA_W - 1].map((x, j) => html`<line key=${j} x1=${x} x2=${x} y1="0" y2=${MUESTRA_H} stroke=${PAL.muted} stroke-width="1.2" stroke-dasharray="3 2" />`)}
      <//>
      <${Muestra} texto="P50 La Liga"><line x1=${MUESTRA_W / 2} x2=${MUESTRA_W / 2} y1="0" y2=${MUESTRA_H} ...${trazoRef('p50', 2)} /><//>
      <${MuestraRef} clave="premier50" sufijo=${` · ${PREMIER_SEASON}`} />
    </div>
    <p class="asim-ley-fuente">${fuentes.includes('premier') && !fuentes.includes('plantilla')
    ? html`<strong>Reference: Premier League ${PREMIER_SEASON}</strong> — La Liga does not reach ${minJug} players in this test.`
    : fuentes.includes('premier')
      ? html`<strong>Reference: La Liga${nJug ? ` (${nJug} players)` : ''}</strong>, and the Premier League ${PREMIER_SEASON} tables on the rows marked «· PL», where La Liga does not reach ${minJug} players.`
      : fuentes.length
        ? html`<strong>Reference: your database${nJug ? ` (${nJug} players)` : ''}</strong>, recalculated every time you import.`
        : html`<strong>No reference zones:</strong> neither La Liga nor the Premier League tables can set them for this metric.`}</p>
    ${ctx?.actual ? html`<p class="asim-ley-actual"><strong>Latest measurement:</strong> ${nf(Math.abs(ctx.actual.pct), 1)} % ${ctx.actual.pct > 0 ? 'right' : 'left'}${ctx.actual.fecha ? ` (${ctx.actual.fecha})` : ''} <${GradoCohen} ev=${ctx.actual.cohen} conGrupo=${true} fiab=${ctx.actual.nivel?.fiabilidad ?? null} />${ctx.actual.nivel?.rotuloFiab ? html` <span class="muted">— ${ctx.actual.nivel.rotuloFiab}</span>` : null}</p>` : null}
    ${Number.isFinite(margen) ? html`<p class="asim-ley-nota">A bar or dot that does not reach past the grey strip is inside what a repeat of this test could change on its own: repeat it the same afternoon and it could come out towards the other leg. The strip is ±${nf(kDe(conf), 3)} × the typical error of this metric (${conf} % confidence, set in Settings), measured on ${ruido?.n ?? '—'} pairs of sessions a few days apart. To call a <em>change between two dates</em> real, the gap has to be bigger still: ${nf(ruido?.mdc95 ?? NaN, 1)}.</p>`
    : html`<p class="asim-ley-nota"><strong>No reliability data for this test:</strong> it needs ${MIN_PAREJAS} pairs of sessions from the same player a few days apart and this test does not have them, so the chart cannot tell you whether a small asymmetry is real. One reliability session fixes it: repeat the test on about ten healthy players three or four days apart, once.</p>`}
  </div>`;
}

export function AsimetriaMetricas({ filas, titulo = null, nota = null }) {
  const minJug = minimoJugadores({ filas });
  const fs = (filas ?? []).filter((f) => f?.v && Number.isFinite(f.pct));
  if (!fs.length) return null;
  const W = 820;
  const H = MARGEN + fs.length * ALTO_FILA + 34;
  const x0 = X_ETIQUETA, x1 = W - X_ZONA;
  // 23/12/2026 — ESCALA POR FILA, y no un eje común. El usuario: «asimetrías en 2 zonas diferentes aparecen ambas como NORMAL».
  // Tenía razón en que no se entendía, y la causa era el eje compartido: una métrica muy dispersa (rfd at 100 ms, cuya plantilla se reparte
  // en ±70 %) estiraba el eje y aplastaba a las demás contra el cero, de modo que dos puntos en sitios visualmente opuestos podían ser los
  // dos NORMAL. Ahora cada fila se escala con SU PROPIA referencia: el P5–P95 de cada métrica ocupa siempre el mismo ancho. Así la posición
  // del punto significa lo mismo en todas las filas, que es precisamente lo que el pie del cuadro lleva diciendo desde el principio
  // («un mismo porcentaje no significa lo mismo en cada métrica»). El valor en % sigue escrito a la derecha, y cada fila lleva sus propios
  // números en los extremos de la banda, para no perder el anclaje cuantitativo.
  const cero = (x0 + x1) / 2;
  const SEMI = (x1 - x0) / 2 * 0.78;        // el P5–P95 ocupa el 78 % del semiancho: deja sitio a los puntos que se salen de la referencia
  const premierUsada = fs.some((f) => f.fuente === 'premier');

  // Una banda se parte en dos mitades: lo que cae a la izquierda del cero va en azul y lo que cae a la derecha, en naranja, para que el
  // color siga significando lado y nada más. Sobre negro una banda translúcida se ve enseguida; sobre blanco se lava, así que la opacidad
  // cambia con el modo para que las dos versiones digan lo mismo.

  return html`<div class="chart-box asim-pl-caja">
    <svg class="asim-pl" viewBox=${`0 0 ${W} ${H}`} role="img" aria-label=${titulo ?? 'Asymmetry of each metric against the reference'}>
      <rect width=${W} height=${H} fill=${PAL.fondo} />
      <line x1=${cero} x2=${cero} y1=${MARGEN - 4} y2=${H - 34} stroke=${PAL.rejilla} stroke-width="1" />
  ${fs.map((f, i) => {
    const y = MARGEN + i * ALTO_FILA;
    const yB = y + 8, alto = 20;
    // ---- LAS ZONAS SON LAS DE COHEN (23/12/2026, decisión del usuario: «quiero la coherencia de Cohen»).
    // Antes el fondo eran percentiles de la plantilla y la etiqueta era Cohen: dos resúmenes distintos de los mismos jugadores en el mismo
    // cuadro. No se contradecían —medido sobre sus 84: MOD HIGH cae entre P74 y P79, y HIGH entre P86 y P88 en las cuatro variables— pero
    // obligaban a leer la palabra para saber el grado, porque la posición no lo decía. Ahora la zona donde cae el punto ES su grado.
    const bz = f.cohen?.bandas;
    const l05 = Number.isFinite(bz?.limite05) ? bz.limite05 : null;
    const l1 = Number.isFinite(bz?.limite1) ? bz.limite1 : null;
    const tope = l1 ? l1 * 1.3 : Math.max(10, Math.abs(f.pct) * 1.3, f.margen ?? 0);
    const k = SEMI / tope;
    const X = (v) => cero + v * k;
    const limite = (x1 - x0) / 2;
    const dentro = (v) => Math.max(-limite / k, Math.min(limite / k, v));
    const n = nivelDe(f.pct, { ruido: f.ruido, cohen: f.cohen, confianza: f.confianza });
    // Dos formas de teñir las zonas, a elegir: por GRADO (verde/amarillo/rojo, el mismo color que la píldora) o por LADO (azul/naranja).
    const zonaCol = (desde, hasta, cl) => {
      const d = X(desde), h = X(hasta);
      return html`<rect class=${cl} x=${Math.min(d, h)} y=${yB} width=${Math.abs(h - d)} height=${alto} />`;
    };
    // Verde hasta ½ SD, amarillo hasta 1 SD, rojo más allá: los mismos colores que la píldora, de modo que la zona donde cae el punto se lee
    // como su grado sin tener que leer nada.
    const zonas = l05 && l1
      ? [zonaCol(-tope, -l1, 'z-rojo'), zonaCol(-l1, -l05, 'z-amarillo'), zonaCol(-l05, l05, 'z-verde'), zonaCol(l05, l1, 'z-amarillo'), zonaCol(l1, tope, 'z-rojo')]
      : null;
    return html`<g key=${f.v.id}>
        ${zonas}
        ${/* Los dos cortes de Cohen, marcados: es donde cambia el grado. */ ''}
        ${l05 && l1 ? [[-l1, '1 SD'], [-l05, '½ SD'], [l05, '½ SD'], [l1, '1 SD']].map(([v, t], j) => html`<g key=${j}>
          <line x1=${X(v)} x2=${X(v)} y1=${yB - 2} y2=${yB + alto + 2} stroke=${PAL.texto} stroke-width="1" opacity=".45" />
          <text class="apl-extremo" x=${X(v)} y=${yB + alto + 13} text-anchor="middle" fill=${PAL.muted}>${nf(Math.abs(v), 1)}</text>
        </g>`) : null}
        ${/* El P50 de La Liga: lo único que se conserva del dibujo anterior, y no por nostalgia. Es lo que enseña si el GRUPO entero está
             escorado a una pierna —en peak landing force asym, los 84 jugadores aterrizan con un 6,7 % más de fuerza en la derecha— y las
             zonas de Cohen, que son simétricas por definición, no pueden enseñarlo.
             23/12/2026: se llamaba «squad», que es un nombre que no existe en el dashboard. La referencia construida con todos los jugadores
             de la base se llama «La Liga» en todas las demás pantallas, y su mediana, «P50 La Liga». Un nombre nuevo para algo que ya tiene
             el suyo es el mismo fallo que el usuario viene corrigiendo todo el día. */ ''}
        ${Number.isFinite(f.mediana) ? html`<line x1=${X(dentro(f.mediana))} x2=${X(dentro(f.mediana))} y1=${yB - 6} y2=${yB + alto + 6} ...${trazoRef('p50', 2)} /><text class="apl-extremo" x=${X(dentro(f.mediana))} y=${yB - 9} text-anchor="middle" fill=${PAL.muted}>P50 La Liga</text>` : null}
        ${Number.isFinite(f.margen)
      ? html`<g>${/* Solo los bordes: el relleno gris se comía el color de las zonas, y aquí el color ES la información. */ ''}
          ${[-f.margen, f.margen].map((v, j) => html`<line key=${j} x1=${X(v)} x2=${X(v)} y1=${yB - 6} y2=${yB + alto + 6} stroke=${PAL.muted} stroke-width="1.2" stroke-dasharray="3 2" opacity=".9" />`)}
        </g>` : null}
        ${f.premier ? html`<line x1=${X(dentro(f.premier[2]))} x2=${X(dentro(f.premier[2]))} y1=${yB - 6} y2=${yB + alto + 6} ...${trazoRef('premier50', 2)} />` : null}
        ${!l05 ? html`<text class="apl-eje" x=${cero} y=${yB + alto / 2 + 4} text-anchor="middle" fill=${PAL.muted}>${f.razon ?? 'no reference for this metric'}</text>` : null}
        ${/* El punto es el dato del jugador. En TODOS los demás gráficos el jugador va en blanco (`PAL.jugador`), pero en una asimetría la
             pierna manda sobre esa regla: azul izquierda, naranja derecha, que son los colores reservados desde el principio. El aro blanco
             alrededor lo ata al convenio general sin perder el lado. */ ''}
        <circle class=${f.pct < 0 ? 'asim-punto-izq' : 'asim-punto-der'} cx=${X(dentro(f.pct))} cy=${yB + alto / 2} r="6" stroke=${PAL.jugador} stroke-width="1.6">
          <title>${`${nf(Math.abs(f.pct), 1)} ${f.unidad ?? '%'} ${f.pct > 0 ? 'right' : 'left'}${n ? ` · ${n.rotulo} · ${n.razon}` : ''}`}</title>
        </circle>
        <text class="apl-nombre" x=${X_ETIQUETA - 12} y=${yB + alto / 2 + 4} text-anchor="end" fill=${PAL.texto}>${dn(f.v.name)}${f.fuente === 'premier' ? ' · PL' : ''}</text>
        <text class="apl-valor" x=${x1 + 12} y=${yB + alto / 2} fill=${f.pct > 0 ? PAL.der : PAL.izq}>${nf(Math.abs(f.pct), 1)} ${f.unidad ?? '%'} ${f.pct > 0 ? 'R' : 'L'}</text>
        <${PildoraGrado} ev=${f.cohen} x=${x1 + 12} y=${yB + alto / 2 + 18} conGrupo=${true} fiab=${n?.fiabilidad ?? null} />
        ${n && ROTULO_FIABILIDAD_CORTO[n.fiabilidad] ? html`<text class="apl-margen" x=${x1 + 12} y=${yB + alto / 2 + 32} fill=${PAL.muted}>${ROTULO_FIABILIDAD_CORTO[n.fiabilidad]}</text>` : null}
      </g>`;
  })}
      ${/* Sin eje común: cada fila tiene su escala, así que abajo solo va la dirección. Los números de cada métrica están en los extremos
           de su propia banda y en el valor escrito a la derecha. */ ''}
      <text class="apl-eje" x=${cero - 16} y=${H - 10} text-anchor="end" fill=${PAL.izq}>◄ Left</text>
      <text class="apl-eje" x=${cero + 16} y=${H - 10} text-anchor="start" fill=${PAL.der}>Right ►</text>
      <text class="apl-eje" x=${cero} y=${H - 10} text-anchor="middle" fill=${PAL.muted}>0</text>
    </svg>
    ${nota ?? html`<p class="muted">Every row has its own normal width: the shaded bands are the distribution of that asymmetry, the inner one
      P25–P75 and the outer one P5–P95, with the median marked. They come from <strong>your own database</strong> wherever it reaches ${minJug} players${premierUsada ? html` and from the <strong>Premier League</strong> tables (${PREMIER_SEASON}) where it does not — those rows are marked` : null}.
      The grey strip in the middle is the repeat range: inside it, a repeat of the test could erase the asymmetry. A grade written with a
      dashed outline is not confirmed — either the asymmetry falls inside that range, or the test has no reliability data. The dashed yellow
      line, where it appears, is the Premier League median, kept as an outside anchor. A given percentage does not mean the same thing in
      every metric, so there is no single threshold here.</p>`}
  </div>`;
}
