// pages-cohen.js — lo que se ve del método de Cohen (1/12/2026): los dos bloques que se AÑADEN al final de la página del CMJ, bandas de asimetría por
// fase y mapa de fases del salto.
// 3/12/2026: aquí vivía también una pestaña «Perfil de salto» con la orientación reactividad / producción de fuerza. La quitó el usuario al darse
// cuenta —con razón— de que duplicaba su Composite: sus cualidades «Energy Storage / Reactivity» y «Propulsive / Dynamic Strength» ya son esas mismas
// variables, y ponderadas. La conclusión de Cohen vive ahora dentro del Composite, calculada sobre sus puntuaciones (pages-composite.js).
//
// Nada de esto sustituye a nada: los bloques del CMJ van al final, después de la Timeline, y la orientación vive en una pestaña nueva de la ficha. El
// percentil de asimetría que ya calculaba el dashboard sigue intacto y en su sitio; aquí solo está la banda de Cohen, que es lo que pidió el usuario.
//
// Toda la aritmética vive en cohen.js, con sus pruebas. Aquí solo se buscan los datos y se pintan.
import { html } from './libs.js';
import { Desplegable } from './componentes.js';
import { fmtDay } from './fechas.js';
import { asymText } from './catalogo.js';
import { asimClase } from './asim-ui.js';
import { asimetriaCalculada, entradasAsimetriaCalculada, MIN_N_DEFAULT } from './percentiles.js';
import { PAL, BANDA_HEX } from './colores.js';
import { Copiable } from './copiar.js';
import { dn, mismoTest } from './nombres.js';
import { defBanda, FASES_SALTO, esAsimetriaCmjDeCohen, perfilAsimetriasCmj, RECOMENDACION_COHEN, resumenSinMarca, NOTA_BANDA_COHEN } from './cohen.js';

const nf = (n, d = 1) => (n === null || n === undefined || !Number.isFinite(Number(n)) ? '—' : Number(n).toLocaleString('es-ES', { maximumFractionDigits: d }));
const colorDeBanda = (clave) => BANDA_HEX[defBanda(clave)?.banda] ?? PAL.gris3;
// 3/12/2026: el troceado de las fases es el de la guía de fuerza-plataformas de VALD —que es la que define lo que miden las variables importadas—, y el
// esquema de la curva, el de Cohen y Kennedy, que es el que cita Cohen en sus informes. Se acreditan los dos.
const FUENTE_FASES = 'Fases según la guía de fuerza-plataformas de VALD; esquema de la curva adaptado de Cohen y Kennedy, «Essentials of Sports Science» (NSCA, 2021), citado por Cohen en sus propios informes.';

// Etiqueta de la banda, con su nombre y el rango que representa en el título. El nombre siempre se escribe: el color nunca es el único canal.
const EtiquetaBanda = ({ clave, bandas }) => {
  const d = defBanda(clave);
  if (!d) return html`<span class="muted">—</span>`;
  const limites = bandas?.suficiente ? ` · en esta plantilla: 0,5 SD = ${nf(bandas.limite05)} %, 1 SD = ${nf(bandas.limite1)} %` : '';
  return html`<span class=${'band band-' + d.banda} title=${`${d.titulo} (${d.rango})${limites}`}>${d.titulo}</span>`;
};

// ---------- «CMJ asymmetries by jump phase»: las asimetrías del CMJ por fase, con la magnitud según las bandas de Cohen ----------

// Una entrada por variable de asimetría del CMJ: el valor del jugador en su ÚLTIMA sesión y las asimetrías de la plantilla en esa misma variable.
// La plantilla va por Personal Average, que es la base con la que el dashboard construye todas sus referencias (regla D28); el valor del jugador es el
// de su última medición, que es lo que se mira en la consulta. Es la misma combinación que ya usa el resto de las pantallas («Latest frente al
// Personal Average de los demás»), con una diferencia que se avisa en pantalla: aquí el jugador SÍ entra en la media de la plantilla.
export function entradasCohenCmj({ test, catalog, sessions, refData }) {
  const playersById = Object.fromEntries((refData?.players ?? []).map((p) => [p.id, p]));
  const vars = catalog.variables
    .filter((v) => v.testId === test.id && !v.archived && esAsimetriaCmjDeCohen(v))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.id - b.id);
  return vars.map((v) => {
    const mio = asimetriaCalculada(sessions, v, 'last');
    const ref = refData ? entradasAsimetriaCalculada({ sessions: refData.sessions, variable: v, players: playersById, basis: 'pa' }) : [];
    return { variable: v, pct: mio?.value ?? null, fecha: mio?.date ?? null, valores: ref.map((e) => e.magnitud), nRef: ref.length };
  });
}

function TablaBandasCohen({ perfil }) {
  // 3/12/2026 — la tabla adelgaza. Antes repetía lo que ya dice el dibujo (en qué fase ocurre cada asimetría y qué mide) y eso obligaba a leer dos
  // veces lo mismo. Ahora deja en el dibujo el dónde y el cuánto, y se queda solo con lo que el dibujo no puede dar: contra qué se compara el
  // jugador, que es la media de la plantilla y los dos límites de Cohen, y con cuántos jugadores está hecha esa referencia.
  return html`<div class="table-wrap cohen"><table class="cohen-bandas compacta">
    <thead><tr>
      <th scope="col">Medida</th><th scope="col" class="num">Asimetría</th><th scope="col">Magnitud de la asimetría</th>
      <th scope="col" class="num">Media de la plantilla</th><th scope="col" class="num">+0,5 SD</th><th scope="col" class="num">+1 SD</th><th scope="col" class="num">N</th>
    </tr></thead>
    <tbody>${perfil.filas.map((x) => html`<tr key=${x.variable.id} class=${'fila-cohen' + (x.banda ? ' fila-' + x.banda : '')}>
      <th scope="row"><span class="cohen-fase-n">${x.def.orden}</span> ${x.def.titulo}<small class="muted">${dn(x.variable.name)}</small></th>
      <td class="num">${x.magnitud === null ? html`<span class="muted">sin dato</span>` : html`<strong class=${asimClase(x.pct) || null}>${asymText(x.pct, 1)}</strong>`}</td>
      <td>${x.banda ? html`<${EtiquetaBanda} clave=${x.banda} bandas=${x.bandas} />` : html`<span class="muted" title=${x.bandas.razon ?? 'Sin dato del jugador'}>${x.magnitud === null ? '—' : 'sin banda'}</span>`}</td>
      <td class="num">${x.bandas.media === null ? '—' : nf(x.bandas.media) + ' %'}</td>
      <td class="num">${x.bandas.limite05 === null ? '—' : nf(x.bandas.limite05) + ' %'}</td>
      <td class="num">${x.bandas.limite1 === null ? '—' : nf(x.bandas.limite1) + ' %'}</td>
      <td class="num">${x.bandas.n}</td>
    </tr>`)}</tbody>
  </table></div>`;
}

// ---------- Bloque 2: mapa de fases del salto ----------

// Curva fuerza-tiempo ESQUEMÁTICA de un CMJ, en múltiplos del peso corporal. No son los datos de este salto —el dashboard no guarda la curva, solo los
// valores agregados de cada sesión— y la pantalla lo dice. Sirve para situar en qué momento del salto está cada asimetría, que es lo que hace la
// figura de Cohen y Kennedy. Los puntos van en (t, fuerza) con t de 0 a 100.
// 3/12/2026: redibujada según la guía de VALD que aportó el usuario. Lo que cambia respecto del primer intento: la fuerza alcanza su PICO al final de
// la fase excéntrica —ese pico es el de despegue y marca el inicio de la concéntrica—, y a partir de ahí BAJA a lo largo de P1 y P2 hasta el despegue.
// Antes la curva tenía un segundo pico más alto dentro de la concéntrica, que no es lo que ocurre.
const CURVA = [[0, 1], [6, 0.98], [9, 0.88], [12, 0.72], [16, 0.58], [19, 0.6], [22, 0.78], [25, 1.05], [28, 1.45], [31, 1.85], [34, 2.14], [37, 2.34],
  [40, 2.48], [44, 2.56], [47, 2.45], [50, 2.3], [53, 2.24], [56, 2.3], [58, 2.1], [60, 1.4], [62, 0], [74, 0], [76, 1.5], [78, 3.3], [80, 2.7],
  [84, 1.75], [88, 1.3], [92, 1.06], [100, 1]];
// Tramos del ciclo, en el orden en que ocurren. Los que no tienen asimetría medida —reposo, descarga, frenado y vuelo— se dibujan igual, porque el
// salto los tiene, y se rotulan más apagados.
const TRAMOS = [
  { desde: 0, hasta: 8, titulo: 'Rest', fase: null },
  { desde: 8, hasta: 22, titulo: 'Unloading', fase: null },
  { desde: 22, hasta: 34, titulo: 'Braking', fase: null },
  { desde: 34, hasta: 44, titulo: 'Deceleration', fase: 'deceleracion' },
  { desde: 44, hasta: 53, titulo: 'P1 (100 ms)', fase: 'concentrico-temprano' },
  { desde: 53, hasta: 62, titulo: 'P2', fase: 'concentrico' },
  { desde: 62, hasta: 74, titulo: 'Flight', fase: null },
  { desde: 74, hasta: 100, titulo: 'Landing', fase: 'aterrizaje' },
];
// Los dos grandes bloques, rotulados por encima de los tramos: la excéntrica agrupa descarga, frenado y deceleración; la concéntrica, P1 y P2.
const BLOQUES = [{ desde: 8, hasta: 44, titulo: 'ECCENTRIC PHASE' }, { desde: 44, hasta: 62, titulo: 'CONCENTRIC PHASE' }];
// Dónde se marca cada asimetría sobre la curva.
const MARCAS = { 'ecc-decel-rfd': 36.5, 'ecc-decel-impulso': 42, 'con-impulso-100': 48, 'con-impulso': 57, 'fuerza-aterrizaje': 78 };
// El pico de fuerza de despegue: frontera entre las dos fases, y debe coincidir con velocidad = 0.
const PICO_DESPEGUE = 44;

function MapaFases({ perfil }) {
  // La leyenda va a una entrada por línea y no a dos columnas: en dos columnas, «Ritmo de producción de fuerza en el frenado: 20 % R · HIGH» se comía
  // la entrada de al lado. El alto del dibujo crece con el número de medidas, para que el pie no se monte encima de la última línea.
  const W = 680, L = 44, R = 20, T = 62;   // T creció el 3/12/2026 para que quepan las etiquetas de valor encima de las marcas
  const FMAX = 3.6;
  const yBase = T + 194;                                   // suelo del dibujo; la leyenda empieza por debajo
  const filas = perfil.filas.filter((x) => MARCAS[x.def.clave] !== undefined);
  const leyendaY = yBase + 62, paso = 20;                  // los rótulos de los tramos van en dos alturas, así que hace falta más hueco
  const H = leyendaY + filas.length * paso + 22;           // crece con el número de medidas: el pie nunca se monta en la última línea
  const X = (t) => L + (t / 100) * (W - L - R);
  const Y = (f) => yBase - (f / FMAX) * (yBase - T);
  const curva = CURVA.map(([t, f]) => `${X(t)},${Y(f)}`).join(' ');
  return html`<${Copiable} nombre="mapa-fases-cmj"><div class="doc-panel">
    <svg viewBox=${`0 0 ${W} ${H}`} width="100%" role="img" style="display:block"
      aria-label=${`Esquema de la curva fuerza-tiempo del CMJ con las ${filas.length} asimetrías situadas en su fase: ${filas.map((x) => `${x.def.titulo}, ${x.magnitud === null ? 'sin dato' : asymText(x.pct, 1)}`).join('; ')}`}>
      <rect width=${W} height=${H} fill=${PAL.fondo} />
      ${/* Los dos grandes bloques del salto, por encima de todo: la excéntrica (descarga, frenado y deceleración) y la concéntrica (P1 y P2). */ ''}
      ${BLOQUES.map((b) => html`<g key=${b.titulo}>
        <line x1=${X(b.desde)} x2=${X(b.hasta)} y1=${T - 9} y2=${T - 9} stroke=${PAL.texto} stroke-opacity="0.45" />
        <text x=${(X(b.desde) + X(b.hasta)) / 2} y=${T - 14} text-anchor="middle" font-size="9.5" font-weight="700" letter-spacing="0.6" fill=${PAL.texto} fill-opacity="0.8">${b.titulo}</text>
      </g>`)}
      ${/* Franjas de los tramos, alternas, y su rótulo. Los rótulos van en dos alturas: «Deceleración» y «P1 (100 ms)» no caben en el ancho de su
           propio tramo y se pisarían con los de al lado si fueran todos en la misma línea. */ ''}
      ${TRAMOS.map((tr, i) => html`<g key=${tr.titulo}>
        <rect x=${X(tr.desde)} y=${T} width=${X(tr.hasta) - X(tr.desde)} height=${yBase - T} fill=${i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.015)'} />
        <line x1=${X(tr.desde)} x2=${X(tr.desde)} y1=${T} y2=${yBase} stroke=${PAL.rejilla} stroke-width="1" />
        <line x1=${(X(tr.desde) + X(tr.hasta)) / 2} x2=${(X(tr.desde) + X(tr.hasta)) / 2} y1=${yBase} y2=${yBase + (i % 2 ? 22 : 9)} stroke=${PAL.texto} stroke-opacity="0.3" />
        <text x=${(X(tr.desde) + X(tr.hasta)) / 2} y=${yBase + (i % 2 ? 33 : 20)} text-anchor="middle" font-size="9.5" font-weight="700" fill=${PAL.texto} fill-opacity=${tr.fase ? '0.95' : '0.5'}>${tr.titulo}</text>
      </g>`)}
      ${/* El pico de fuerza de despegue: la frontera entre las dos fases, que debe coincidir con velocidad = 0. */ ''}
      <line x1=${X(PICO_DESPEGUE)} x2=${X(PICO_DESPEGUE)} y1=${T} y2=${yBase} stroke=${PAL.texto} stroke-opacity="0.75" stroke-width="1.6" stroke-dasharray="4 3" />
      <text x=${X(PICO_DESPEGUE) + 5} y=${T + 12} font-size="9.5" fill=${PAL.texto} fill-opacity="0.85">Peak takeoff force (velocity 0)</text>
      ${/* Peso corporal: la referencia que hace legible la curva. */ ''}
      <line x1=${L} x2=${W - R} y1=${Y(1)} y2=${Y(1)} stroke=${PAL.texto} stroke-opacity="0.45" stroke-dasharray="5 4" />
      <text x=${L - 6} y=${Y(1) + 4} text-anchor="end" font-size="10" fill=${PAL.texto} fill-opacity="0.7">1 BW</text>
      <text x=${L - 6} y=${Y(3) + 4} text-anchor="end" font-size="10" fill=${PAL.texto} fill-opacity="0.7">3 BW</text>
      <line x1=${L} x2=${W - R} y1=${yBase} y2=${yBase} stroke=${PAL.texto} stroke-opacity="0.6" stroke-width="2" />
      <polyline points=${curva} fill="none" stroke=${PAL.texto} stroke-width="2.4" stroke-linejoin="round" />
      ${/* Cada asimetría, en el instante del salto al que corresponde: un círculo del color de su banda con su número. */ ''}
      ${/* 3/12/2026: cada marca lleva ahora, encima del círculo, su VALOR y su pierna. Antes eso solo estaba en la leyenda y en la tabla, y el usuario
           pedía que el dibujo se entendiera solo. Las etiquetas van a dos alturas alternas porque las marcas 1 y 2 (deceleración) y 3 y 4 (empuje)
           caen muy juntas en el eje del tiempo y a la misma altura se pisarían. El halo (`paint-order`) las separa de la curva. */ ''}
      ${filas.map((x, i) => { const t = MARCAS[x.def.clave]; const f = CURVA.reduce((a, p) => (Math.abs(p[0] - t) < Math.abs(a[0] - t) ? p : a))[1]; const cy = Y(f) - 16; const ety = cy - (i % 2 ? 27 : 14); return html`<g key=${x.variable.id}>
        <line x1=${X(t)} x2=${X(t)} y1=${cy + 11} y2=${Y(f)} stroke=${PAL.texto} stroke-opacity="0.65" />
        ${i % 2 ? html`<line x1=${X(t)} x2=${X(t)} y1=${ety + 4} y2=${cy - 10} stroke=${PAL.texto} stroke-opacity="0.4" />` : null}
        <circle cx=${X(t)} cy=${cy} r="10" fill=${x.banda ? colorDeBanda(x.banda) : PAL.fondo} stroke=${PAL.texto} stroke-width="1.6" />
        <text x=${X(t)} y=${cy + 4} text-anchor="middle" font-size="11" font-weight="700" fill=${x.banda === 'mod-alta' ? '#1a202c' : PAL.texto}>${x.def.orden}</text>
        <text class="marca-valor" x=${X(t)} y=${ety} text-anchor="middle" font-size="10.5" font-weight="700" fill=${x.banda ? colorDeBanda(x.banda) : PAL.texto}
          paint-order="stroke" stroke=${PAL.fondo} stroke-width="3" stroke-linejoin="round">${x.magnitud === null ? 'sin dato' : asymText(x.pct, 1)}</text>
        <title>${x.def.titulo}: ${x.magnitud === null ? 'sin dato' : asymText(x.pct, 1)}${x.banda ? ` · ${defBanda(x.banda).titulo}` : ''}</title>
      </g>`; })}
      ${/* Leyenda: número, qué mide y la asimetría medida. Va dentro del dibujo para que la imagen copiada se entienda sola. */ ''}
      ${filas.map((x, i) => { const py = leyendaY + i * paso; return html`<g key=${'lg' + x.variable.id}>
        <circle cx=${L + 8} cy=${py - 4} r="7" fill=${x.banda ? colorDeBanda(x.banda) : PAL.fondo} stroke=${PAL.texto} stroke-width="1.2" />
        <text x=${L + 8} y=${py - 1} text-anchor="middle" font-size="9" font-weight="700" fill=${x.banda === 'mod-alta' ? '#1a202c' : PAL.texto}>${x.def.orden}</text>
        <text x=${L + 22} y=${py} font-size="11" fill=${PAL.texto}>${x.def.titulo}: <tspan font-weight="700">${x.magnitud === null ? 'sin dato' : asymText(x.pct, 1)}</tspan>${x.banda ? ` · ${defBanda(x.banda).titulo}` : ''}</text>
      </g>`; })}
      <text x=${L} y=${H - 7} font-size="9.5" fill=${PAL.texto} fill-opacity="0.6">Curva esquemática, no la de este salto. Fases según la guía de fuerza-plataformas de VALD y Cohen y Kennedy (NSCA, 2021).</text>
    </svg>
  </div><//>`;
}

// ---------- Los dos bloques juntos, tal como se añaden al final del CMJ ----------

export function BloquesCohenCmj({ player, test, catalog, sessions, refData }) {
  if (!mismoTest(test?.name, 'CMJ')) return null;
  const entradas = entradasCohenCmj({ test, catalog, sessions, refData });
  if (!entradas.length) return null;
  const minN = refData?.minN ?? MIN_N_DEFAULT;
  const perfil = perfilAsimetriasCmj({ entradas, minN });
  if (!perfil.filas.length) return null;
  const fechas = [...new Set(perfil.filas.map((x) => x.fecha).filter(Boolean))].sort();
  const conBanda = perfil.filas.filter((x) => x.banda !== null).length;
  const sinMuestra = perfil.filas.find((x) => !x.bandas.suficiente)?.bandas ?? null;
  // Enlaces a los tests que distinguen déficit de capacidad de estrategia compensatoria: el salto unilateral y la fuerza por pierna. No se comprueba
  // aquí si el jugador tiene sesiones de cada uno: en esta pantalla solo están las del CMJ, y la página de destino ya avisa si no hay datos.
  const enlaces = catalog.tests
    .filter((t) => !t.archived && ['SL CMJ', 'SL Hop Test', 'SL Drop Jump 30 cm', 'Run-Specific Knee Iso-Push', 'Run-Specific Ankle Iso-Push'].some((n) => mismoTest(n, t.name)));
  return html`
    ${/* 3/12/2026 — UN SOLO BLOQUE. Antes esto eran dos secciones: una tabla grande y, debajo, el mapa de fases. El usuario señaló que la tabla no
         aportaba gran cosa más allá de las columnas de SD, porque la fase y el significado de cada medida ya estaban en el dibujo. Ahora manda la
         curva —lleva el valor, la pierna y el color de banda de cada asimetría, así que la imagen copiada se entiende sola— y debajo queda una
         tabla compacta solo con la referencia contra la que se compara: media de la plantilla, los dos límites y con cuántos jugadores.
         Dentro de la página de un test las secciones son <section> con un h4, no tarjetas con h2: así no canta como un injerto al final del CMJ. */ ''}
    <section id="cohen-asimetrias"><h4 class="sec-titulo">CMJ asymmetries by jump phase</h4>
      <p class="muted">Las asimetrías que ya trae el fichero de VALD, situadas en el momento del salto en el que ocurren y clasificadas
        por su <strong>magnitud</strong> con las bandas de Daniel Cohen: <strong>NORMAL</strong> de 0 a la media + 0,5 SD de la plantilla,
        <strong>MOD HIGH</strong> entre 0,5 y 1 SD, y <strong>HIGH</strong> por encima de 1 SD. Más asimetría es peor, en las tres.
        Una asimetría en la deceleración y otra en el empuje no significan lo mismo: la primera es cuánta carga absorbe cada pierna para frenar la
        bajada, la segunda cuánta produce para subir. El valor del jugador es el de su última medición${fechas.length ? ` (${fechas.map(fmtDay).join(', ')})` : ''};
        la media y la desviación típica se calculan con el Personal Average de la plantilla.</p>
      ${sinMuestra ? html`<p class="status warn">${sinMuestra.razon} Sin bandas no se clasifica nada: ${conBanda} de ${perfil.filas.length} asimetrías tienen banda.</p>` : null}
      <${MapaFases} perfil=${perfil} />
      ${perfil.marcado
        ? html`<div class="cohen-marca" role="status">
            <p><strong>Jugador marcado por el criterio de Cohen.</strong></p>
            <ul class="deficit-criterios">${perfil.motivos.map((m) => html`<li key=${m.clave}>${m.texto}</li>`)}</ul>
            <p>${RECOMENDACION_COHEN}</p>
            ${enlaces.length ? html`<p class="muted">Tests de este jugador para esa comprobación: ${enlaces
              .map((t) => html`<a key=${t.id} href=${`#jugador-${player.id}?b=fuerza&t=${t.id}`}>${dn(t.name)}</a>`)
              .flatMap((x, i) => (i ? [' · ', x] : [x]))}.</p>` : null}
          </div>`
        : conBanda
          ? html`<p class="status ok" role="status">${resumenSinMarca(perfil)}</p>`
          : null}
      <${TablaBandasCohen} perfil=${perfil} />
      <${Desplegable} titulo="Las fases del salto y qué se decide en cada una">
        <p class="muted">La <strong>fase excéntrica</strong> va de la descarga al pico de fuerza de despegue, pasando por el frenado y la
          deceleración; ese pico, que debe coincidir con velocidad cero, abre la <strong>fase concéntrica</strong> (P1 y P2). La curva del dibujo es
          un <strong>esquema</strong>, no la de este salto: el dashboard guarda los valores agregados de cada sesión, no la curva fuerza-tiempo.</p>
        <ul class="deficit-criterios">${FASES_SALTO.map((f) => html`<li key=${f.clave}><strong>${f.titulo}:</strong> ${f.descripcion}</li>`)}
          <li class="muted">${FUENTE_FASES}</li></ul>
      <//>
      <${Desplegable} titulo="Criterios y límites de este bloque">
        <ul class="deficit-criterios">
          <li><strong>Las bandas miden la MAGNITUD de la asimetría, no al jugador.</strong> NORMAL es poca asimetría y HIGH es mucha, así que verde → amarillo → rojo va de mejor a peor. «HIGH» no significa «alto» en el sentido de bueno.</li>
          <li><strong>Banda NORMAL:</strong> de 0 a la media + 0,5 SD de la plantilla, inclusive. El valor que cae exactamente en el límite se queda en la banda mejor.</li>
          <li><strong>Banda MOD HIGH:</strong> por encima de la media + 0,5 SD y hasta la media + 1 SD, inclusive.</li>
          <li><strong>Banda HIGH:</strong> por encima de la media + 1 SD.</li>
          <li><strong>Se marca al jugador</strong> si tiene al menos una asimetría HIGH, o si dos fases con asimetría apreciable (MOD HIGH o más) apuntan a piernas distintas. Dos asimetrías pequeñas de signo opuesto no marcan: son ruido.</li>
          <li><strong>Desviación típica con n − 1</strong> (la de la función STDEV de Excel). Con n − 1 la SD es algo mayor, la banda queda algo más alta y se marca a menos gente.</li>
          <li><strong>Muestra mínima:</strong> la misma que los percentiles (${minN} jugadores, configurable en Configuración). Por debajo no se trazan bandas en lugar de inventar un límite.</li>
          <li><strong>Magnitud, no lado:</strong> la banda clasifica cuánta asimetría hay. El lado (L o R) se escribe al lado del número, con el color de su pierna.</li>
          <li>${NOTA_BANDA_COHEN}</li>
          <li>Este bloque <strong>no sustituye</strong> al percentil de asimetría del dashboard, que sigue en «Interlimb Asymmetry Over Time» y en «Benchmark-Contextualized Positioning». Son dos lecturas distintas de la misma asimetría.</li>
        </ul>
      <//>
    </section>`;
}
