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
import { Desplegable, useLoad } from './componentes.js';
import { useApp } from './context.js';
import { fmtDay } from './fechas.js';
import { asymText, asymmetryPct, listCatalog } from './catalogo.js';
import { asimClase } from './asim-ui.js';
import { asimetriaCalculada, entradasAsimetriaCalculada, entradasAsimetria, buildReference, MIN_N_DEFAULT } from './percentiles.js';
import { PAL, BANDA_HEX } from './colores.js';
import { Copiable } from './copiar.js';
import { dn, mismoTest } from './nombres.js';
import { defBanda, bandasDe, FASES_SALTO, esAsimetriaCmjDeCohen, perfilAsimetriasCmj, RECOMENDACION_COHEN, resumenSinMarca, NOTA_BANDA_COHEN } from './cohen.js';
import {
  bandaSl, compararSaltos, emparejarConCmj, parejaSlDe, resumenComparacion, variableSlDe,
  DIAS_AVISO, FUENTES_COMPARACION, NOTA_COMPARACION, UMBRAL_NIVEL_SD,
  fraseAterrizaje,
} from './comparacion-saltos.js';

import { withReferenceWeights } from './relaciones.js';
import { expandRelative } from './relativos.js';
import { puertaDe, epvDe } from './excentrica.js';
import { fraseBajadaLenta } from './confusores.js';

// 23/12/2026: copia local de `nf` sustituida por la compartida de util.js. Había DIECISIETE, con tres decimales por defecto distintos
// (0, 1 y 2) y tres comprobaciones distintas de «esto no es un número»: unas escribían «NaN» en pantalla y otras «—». El nombre y los
// decimales de esta pantalla se conservan; la implementación es una sola.
import { nf } from './util.js';
const colorDeBanda = (clave) => BANDA_HEX[defBanda(clave)?.banda] ?? PAL.gris3;
// 3/12/2026: el troceado de las fases es el de la guía de fuerza-plataformas de VALD —que es la que define lo que miden las variables importadas—, y el
// esquema de la curva, el de Cohen y Kennedy, que es el que cita Cohen en sus informes. Se acreditan los dos.
const FUENTE_FASES = 'Phases from VALD’s force-plate guide; curve schematic adapted from Cohen and Kennedy, “Essentials of Sports Science” (NSCA, 2021), cited by Cohen in his own reports.';

// Etiqueta de la banda, con su nombre y el rango que representa en el título. El nombre siempre se escribe: el color nunca es el único canal.
const EtiquetaBanda = ({ clave, bandas }) => {
  const d = defBanda(clave);
  if (!d) return html`<span class="muted">—</span>`;
  const limites = bandas?.suficiente ? ` · in La Liga: 0,5 SD = ${nf(bandas.limite05)} %, 1 SD = ${nf(bandas.limite1)} %` : '';
  // 23/12/2026: el grado de asimetría comparte aspecto en TODAS las pantallas —fondo negro, letra de color— y ya no se parece a un
  // percentil. El usuario lo vio así: «las etiquetas de asimetrías aparecen distintas en cada lugar».
  return html`<span class=${'grado-band g-' + d.banda} title=${`${d.titulo} (${d.rango})${limites}`}>${d.titulo}</span>`;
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

// ---------- «Compensation or capacity?»: la misma asimetría en el CMJ y en el SL CMJ ----------

// 4/12/2026 — SUSTITUYE a la tabla de bandas que había aquí. El usuario señaló que esa tabla ya no aportaba: la magnitud de cada asimetría está en el
// dibujo (con su valor, su pierna y su color) y en el bloque de asimetrías de la ficha, así que repetirla era leer tres veces lo mismo. En su lugar
// pidió lo que el CMJ por sí solo NO puede dar: comparar cada parámetro con el SL CMJ para distinguir compensación de capacidad.
// Las medias y los dos límites de la plantilla no se pierden: siguen en el título de cada etiqueta de banda, que es donde se consultan cuando hacen
// falta, en lugar de ocupar cuatro columnas permanentes.
//
// Carga sus propios datos. En la página de un test, `refData` solo trae las sesiones DE ESE TEST (useRefData consulta por testId), así que el SL CMJ
// no está disponible aquí: hay que pedirlo aparte, como ya hace Load Monitoring con las sesiones de toda la plantilla.
export function TablaCompensacionCapacidad({ player, perfil, minN }) {
  const { db, version } = useApp();
  const { data } = useLoad(async () => {
    const catalog = await listCatalog(db);
    const test = catalog.tests.find((t) => !t.archived && mismoTest(t.name, 'SL CMJ'));
    if (!test) return { test: null };
    const [crudas, players, anthropometry] = await Promise.all([db.sessions.where('testId').equals(test.id).toArray(), db.players.toArray(), db.anthropometry.toArray()]);
    // 24/12/2026: las sesiones se EXPANDEN antes de usarlas. Este componente leía la tabla `sessions` en crudo, y las variables calculadas al vuelo
    // —ahora, el índice de aterrizaje del SL CMJ— no están ahí: se construyen al leer. Sin esto, la fila del aterrizaje decía «No SL CMJ» teniendo
    // el dato delante. Lo encontró la prueba de navegador al cambiar la variable de esa fila, no se vio escribiendo el código.
    const { sessions: sesiones } = expandRelative(catalog.variables, test.id, crudas, withReferenceWeights(anthropometry, players), { tests: catalog.tests, allSessions: crudas });
    return { test, sesiones, variables: catalog.variables.filter((v) => v.testId === test.id), players };
  }, [db, player.id, version]);
  if (!data) return html`<p class="muted">Loading the SL CMJ…</p>`;
  if (!data.test) return html`<p class="status warn">There is no “SL CMJ” test in the catalogue, so the bilateral jump cannot be compared with the unilateral one.</p>`;

  const playersById = Object.fromEntries((data.players ?? []).filter((p) => !p.synthetic).map((p) => [p.id, p]));
  const mias = (data.sesiones ?? []).filter((s) => s.playerId === player.id);
  const fechaCmj = [...new Set(perfil.filas.map((x) => x.fecha).filter(Boolean))].sort().pop() ?? null;
  const par = emparejarConCmj({ fechaCmj, sesionesSl: mias });

  // La asimetría de altura del salto unilateral: hace falta para explicar la fila del aterrizaje, que desde el 24/12/2026 va por centímetro saltado.
  const vAltura = (data.variables ?? []).find((v) => !v.archived && /^jh\s*\(imp-mom\)$/i.test(String(v.name ?? '').trim())) ?? null;
  const asimAltura = vAltura && par.sesion ? asymmetryPct(par.sesion.values?.[vAltura.id]?.L, par.sesion.values?.[vAltura.id]?.R) : null;

  const filas = perfil.filas.map((x) => {
    const vSl = variableSlDe(x.def.clave, data.variables);
    const L = vSl && par.sesion ? par.sesion.values?.[vSl.id]?.L : null;
    const R = vSl && par.sesion ? par.sesion.values?.[vSl.id]?.R : null;
    const pctSl = asymmetryPct(L, R);
    // Bandas del SL CMJ: la MISMA regla de Cohen, pero con la plantilla del SL CMJ. Una asimetría del 10 % no significa lo mismo en las dos pruebas
    // —en los datos del usuario la media del SL CMJ es mayor que la del CMJ en 4 de las 5 medidas—, así que cada prueba se juzga con la suya.
    const nota = fraseAterrizaje({ clave: x.def.clave, variableSl: vSl, asimAltura });
    const refAsim = vSl ? entradasAsimetria({ sessions: data.sesiones, variable: vSl, players: playersById, basis: 'pa' }) : [];
    const bandasSl = bandasDe({ valores: refAsim.map((e) => e.value), minN });
    // Referencia POR PIERNA para situar la pierna baja: el Personal Average de cada jugador en cada pierna. Cada jugador aporta sus dos piernas,
    // porque lo que se pregunta es dónde cae UNA pierna entre las piernas de esta plantilla.
    const porPierna = vSl
      ? ['L', 'R'].flatMap((lado) => buildReference({ sessions: data.sesiones, variable: vSl, side: lado, players: playersById, basis: 'pa' }).map((e) => e.value))
      : [];
    return {
      clave: x.def.clave, def: x.def, variable: x.variable, variableSl: vSl, direccion: vSl?.direction ?? null, nota,
      cmj: { pct: x.pct, banda: x.banda, lado: x.lado, bandas: x.bandas },
      sl: { L, R, pct: pctSl, banda: bandaSl(pctSl, bandasSl), lado: !Number.isFinite(pctSl) || Math.abs(pctSl) < 0.05 ? '' : pctSl > 0 ? 'R' : 'L', bandas: bandasSl, n: refAsim.length },
      valoresPlantillaSl: porPierna,
    };
  });
  const r = compararSaltos({ filas });

  const Nivel = ({ n }) => {
    if (!n?.clave) return html`<span class="muted" title=${n?.razon ?? 'Sin dato'}>—</span>`;
    const t = { bajo: 'Below', medio: 'At the mean', alto: 'Above' }[n.clave];
    const banda = { bajo: 'rojo', medio: 'amarillo', alto: 'verde' }[n.clave];
    // El título dice también QUÉ DIRECCIÓN se ha usado para decidir cuál es la pierna baja: con «más alto es mejor» la baja es la del número
    // menor, y al revés. Sin eso, la celda no se puede auditar, y la dirección sale del catálogo, donde el usuario puede cambiarla.
    const dir = n.direccion === 'lower' ? 'lower is better for this variable, so the low leg is the one with the higher number' : 'higher is better for this variable, so the low leg is the one with the lower number';
    // 23/12/2026: esta píldora NO es un percentil, y hasta hoy tenía exactamente el aspecto de uno (relleno de color, forma redonda). El usuario
    // pidió el 23/12 que lo que el dashboard CONCLUYE se distinga de una posición en una distribución: fondo negro y la letra en color
    // (`grado-band`), el mismo tratamiento que ya llevaban los grados de Cohen.
    return html`<span class=${'grado-band g-' + banda} title=${`${n.lado === 'L' ? 'Left' : 'Right'} leg: ${nf(n.valor, 1)}. La Liga: mean ${nf(n.media, 1)}, SD ${nf(n.sd, 1)} over ${n.n} legs. That is ${nf(Math.abs(n.z), 1)} SD ${n.z < 0 ? 'below' : 'above'}. Per the catalogue, ${dir}.`}>${t}</span>`;
  };
  const Asim = ({ d }) => (!Number.isFinite(d.pct)
    ? html`<span class="muted">no data</span>`
    : html`<strong class=${asimClase(d.pct) || null}>${asymText(d.pct, 1)}</strong> ${d.banda ? html`<${EtiquetaBanda} clave=${d.banda} bandas=${d.bandas} />` : html`<span class="muted" title=${d.bandas?.razon ?? ''}>no band</span>`}`);

  return html`<div class="comparacion">
    <p class="muted">${par.sesion
      ? html`CMJ of ${fmtDay(fechaCmj)} vs SL CMJ of ${fmtDay(par.sesion.date)}${par.dias ? html` · <strong>${par.dias} day${par.dias === 1 ? '' : 's'}</strong> apart` : ' · same day'}.`
      : html`<span class="status warn">${par.razon}</span>`}</p>
    ${par.aviso ? html`<p class="status warn">${par.aviso}</p>` : null}
    <div class="table-wrap cohen"><table class="cohen-comparacion compacta">
      <thead><tr>
        <th scope="col">Measure</th><th scope="col">CMJ (bilateral)</th><th scope="col">SL CMJ (unilateral)</th>
        <th scope="col">Low leg vs La Liga</th><th scope="col">Reading</th>
      </tr></thead>
      <tbody>${r.filas.map((x) => html`<tr key=${x.variable.id} class=${'fila-cohen fila-v-' + x.clave}>
        <th scope="row"><span class="cohen-fase-n">${x.def.orden}</span> ${dn(x.variable.name)}<small class="muted">${x.def.titulo}</small></th>
        <td><${Asim} d=${x.cmj} /></td>
        <td>${x.variableSl ? html`<${Asim} d=${x.sl} />` : html`<span class="muted" title=${`“${parejaSlDe(x.clave)?.nombre ?? '—'}” is not imported in the SL CMJ`}>not imported</span>`}</td>
        <td><${Nivel} n=${x.nivel} /></td>
        <td><span class=${x.def_veredicto?.banda ? 'grado-band g-' + x.def_veredicto.banda : 'muted'}>${x.def_veredicto?.titulo ?? '—'}</span><small class="muted">${x.lectura}${x.nota ? ` ${x.nota}` : ''}</small></td>
      </tr>`)}</tbody>
    </table></div>
    <p class="status" role="status">${resumenComparacion(r)}</p>
  </div>`;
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
      aria-label=${`Schematic of the CMJ force–time curve with the ${filas.length} asymmetries placed in their phase: ${filas.map((x) => `${dn(x.variable.name)}, ${x.magnitud === null ? 'no data' : asymText(x.pct, 1)}`).join('; ')}`}>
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
        <text x=${X(t)} y=${cy + 4} text-anchor="middle" font-size="11" font-weight="700" fill=${x.banda === 'mod-alta' ? PAL.sobreBanda : PAL.texto}>${x.def.orden}</text>
        <text class="marca-valor" x=${X(t)} y=${ety} text-anchor="middle" font-size="10.5" font-weight="700" fill=${x.banda ? colorDeBanda(x.banda) : PAL.texto}
          paint-order="stroke" stroke=${PAL.fondo} stroke-width="3" stroke-linejoin="round">${x.magnitud === null ? 'no data' : asymText(x.pct, 1)}</text>
        <title>${dn(x.variable.name)} · ${x.def.titulo}: ${x.magnitud === null ? 'no data' : asymText(x.pct, 1)}${x.banda ? ` · ${defBanda(x.banda).titulo}` : ''}</title>
      </g>`; })}
      ${/* Leyenda: número, qué mide y la asimetría medida. Va dentro del dibujo para que la imagen copiada se entienda sola.
           3/12/2026 (petición del usuario): la leyenda nombra cada medida con el NOMBRE DE LA VARIABLE de VALD —«ecc decel rfd asym»—, el mismo que
           aparece en su catálogo y en los ficheros que importa, y no con la descripción en castellano. El dibujo se copia a informes que van en
           inglés, y el resto del dibujo ya está en inglés. La descripción en castellano no se pierde: sigue en el tooltip de cada marca y en el
           desplegable de las fases. `dn()` es una función de JavaScript, no `text-transform` de CSS: si fuera CSS, la minúscula no sobreviviría a la
           copia de imagen, porque el exportador solo clona las propiedades de PROPS. */ ''}
      ${filas.map((x, i) => { const py = leyendaY + i * paso; return html`<g key=${'lg' + x.variable.id}>
        <circle cx=${L + 8} cy=${py - 4} r="7" fill=${x.banda ? colorDeBanda(x.banda) : PAL.fondo} stroke=${PAL.texto} stroke-width="1.2" />
        <text x=${L + 8} y=${py - 1} text-anchor="middle" font-size="9" font-weight="700" fill=${x.banda === 'mod-alta' ? PAL.sobreBanda : PAL.texto}>${x.def.orden}</text>
        <text x=${L + 22} y=${py} font-size="11" fill=${PAL.texto}>${dn(x.variable.name)}: <tspan font-weight="700">${x.magnitud === null ? 'no data' : asymText(x.pct, 1)}</tspan>${x.banda ? ` · ${defBanda(x.banda).titulo}` : ''}</text>
      </g>`; })}
      <text x=${L} y=${H - 7} font-size="9.5" fill=${PAL.texto} fill-opacity="0.6">Schematic curve, not this jump's. Phases from VALD's force-plate guide and Cohen and Kennedy (NSCA, 2021).</text>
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
  // 24/12/2026 — ¿El salto que se está clasificando llegó a exigir la fase excéntrica? Si bajó despacio, las cinco asimetrías de arriba están
  // medidas sobre una repetición que no frenó, y en la base del usuario las sesiones por debajo del objetivo del artículo tienen aproximadamente
  // el doble de asimetría en las cuatro medidas. El objetivo es el que el artículo propone para esta prueba (1,2 m/s en el bilateral) y se avisa
  // aunque la puerta esté apagada en Ajustes: apagarla decide si esas lecturas entran en los cálculos, no si se puede avisar de ellas.
  const avisoBajada = (() => {
    const cfg = puertaDe(test);
    if (!cfg) return null;
    const vVel = (catalog?.variables ?? []).find((v) => v.testId === test.id && !v.archived && v.name.trim().toUpperCase() === cfg.velocidad);
    if (!vVel) return null;
    const ultima = (sessions ?? []).filter((x) => x.playerId === player.id && (!x.status || x.status === 'valid'))
      .sort((a, b) => String(a.date).localeCompare(String(b.date))).pop();
    return fraseBajadaLenta(epvDe(ultima, vVel, 'S'), cfg.sugeridoVel, { prueba: 'two-leg jump' });
  })();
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
      <p class="muted">The asymmetries the VALD file already provides, placed at the moment of the jump where they occur and classified
        by <strong>magnitude</strong> with Daniel Cohen's bands: <strong>NORMAL</strong> from 0 to the La Liga mean + 0,5 SD, <strong>MOD HIGH</strong> between 0,5 and 1 SD,
        and <strong>HIGH</strong> above 1 SD. More asymmetry is worse, in all three.
        An asymmetry in deceleration and one in the push are not the same thing: the first is how much load each leg absorbs to brake the
        descent, the second how much it produces to rise. The player's value is the one from their latest measurement${fechas.length ? ` (${fechas.map(fmtDay).join(', ')})` : ''};
        the mean and the standard deviation are computed from the Personal Average of every player in La Liga.</p>
      ${avisoBajada ? html`<p class="status warn" role="status">${avisoBajada}</p>` : null}
      ${sinMuestra ? html`<p class="status warn">${sinMuestra.razon} Without bands nothing is classified: ${conBanda} of ${perfil.filas.length} asymmetries have a band.</p>` : null}
      <${MapaFases} perfil=${perfil} />
      ${perfil.marcado
        ? html`<div class="cohen-marca" role="status">
            <p><strong>Player flagged by the Cohen criterion.</strong></p>
            <ul class="deficit-criterios">${perfil.motivos.map((m) => html`<li key=${m.clave}>${m.texto}</li>`)}</ul>
            <p>${RECOMENDACION_COHEN}</p>
            ${enlaces.length ? html`<p class="muted">Tests of this player for that check: ${enlaces
              .map((t) => html`<a key=${t.id} href=${`#jugador-${player.id}?b=fuerza&t=${t.id}`}>${dn(t.name)}</a>`)
              .flatMap((x, i) => (i ? [' · ', x] : [x]))}.</p>` : null}
          </div>`
        : conBanda
          ? html`<p class="status ok" role="status">${resumenSinMarca(perfil)}</p>`
          : null}
      ${/* 24/12/2026: sale marque o no marque el criterio de Cohen. Es una observación sobre las dos medidas del frenado, no sobre el jugador. */ ''}
      ${perfil.notaFrenado ? html`<p class="muted" role="note">${perfil.notaFrenado}</p>` : null}
      <h5 class="sec-sub">Compensation or capacity?</h5>
      <p class="muted">The same measure, in the two-leg jump and in the single-leg jump. The bilateral jump cannot separate the two possible causes
        of an asymmetry; the unilateral one supplies the other half. ${NOTA_COMPARACION}</p>
      ${/* 24/12/2026: el aterrizaje ya no compara lo mismo a los dos lados, y callarlo sería peor que decirlo. */ ''}
      <p class="muted">Landing is the one row where the two sides are not the same variable. In the single-leg jump it is
        the <strong>landing force per cm jumped</strong>, because a leg that jumps higher falls from higher and takes more force for that reason alone.
        In the two-leg jump the export gives no force or height per limb, so there it is still the raw asymmetry.</p>
      <${TablaCompensacionCapacidad} player=${player} perfil=${perfil} minN=${minN} />
      <${Desplegable} titulo="How each reading is decided, and what it does not prove">
        <ul class="deficit-criterios">
          <li><strong>Appreciable = above the La Liga mean + 0,5 SD</strong> (MOD HIGH or HIGH), in each test against ITS own La Liga distribution. Below that, the asymmetry cannot be told apart from what a repeat of that test could change, which in these tests runs from 3,7 % to 13,7 % of CV.</li>
          <li><strong>Possible compensation:</strong> appreciable in the CMJ and not in the SL CMJ. The leg does produce when measured on its own, but it is not used the same way in the two-legged jump.</li>
          <li><strong>Possible capacity deficit:</strong> appreciable in the SL CMJ and not in the CMJ, <em>and on top of that</em> the weaker leg is below the team. The bilateral jump masks it because the other leg compensates.</li>
          <li><strong>Dominance, with no deficit:</strong> the same, but the weaker leg is NOT below the team. It is a difference between legs, not a weak leg: a player can have 15 % asymmetry with both legs above the mean.</li>
          <li><strong>Consistent asymmetry:</strong> appreciable in both tests and towards the same leg. It is the strongest of the five patterns.</li>
          <li><strong>Discrepant:</strong> appreciable in both but towards different legs. It is not interpreted; both measurements are worth repeating.</li>
          <li><strong>The «weaker leg»</strong> is the worse one according to the variable’s direction in the catalogue, not the one with the smaller number, and it is compared against the Personal Average of each leg across the team. The threshold is ${nf(UMBRAL_NIVEL_SD, 1)} SD, the same granularity as Cohen’s bands.</li>
          <li><strong>The two sessions</strong> are paired by proximity: the SL CMJ closest in time to the CMJ being shown, with the number of days in between written out. <strong>There is no cap</strong>: if there is an SL CMJ, it is compared, however far away. From ${DIAS_AVISO} days on, a warning with the distance is added, and whether that invalidates the reading is your call, because you know what happened between the two dates.</li>
          <li><strong>This is not a diagnosis.</strong> The verdicts are phrased conditionally because the pattern is compatible with that reading, it does not prove it. With no control group, no training dose and one aggregated value per session, there is no cause to attribute.</li>
          ${FUENTES_COMPARACION.map((f) => html`<li key=${f.doi} class="muted">${f.texto} <a href=${`https://doi.org/${f.doi}`} target="_blank" rel="noreferrer noopener">doi:${f.doi}</a></li>`)}
        </ul>
      <//>
      <${Desplegable} titulo="The jump phases and what each one decides">
        <p class="muted">The <strong>eccentric phase</strong> runs from the unweighting to the peak take-off force, by way of the braking and the
          deceleration; that peak, which should coincide with zero velocity, opens the <strong>concentric phase</strong> (P1 and P2). The curve in the
          drawing is a <strong>schematic</strong>, not this jump’s: the dashboard stores each session’s aggregated values, not the force-time curve.</p>
        <ul class="deficit-criterios">${FASES_SALTO.map((f) => html`<li key=${f.clave}><strong>${f.titulo}:</strong> ${f.descripcion}</li>`)}
          <li class="muted">${FUENTE_FASES}</li></ul>
      <//>
      <${Desplegable} titulo="Criteria and limits of this block">
        <ul class="deficit-criterios">
          <li><strong>The bands measure the MAGNITUDE of the asymmetry, not the player.</strong> NORMAL is little asymmetry and HIGH is a lot, so green → yellow → red runs from better to worse. «HIGH» does not mean «high» in the sense of good.</li>
          <li><strong>NORMAL band:</strong> from 0 to the La Liga mean + 0,5 SD, inclusive. A value landing exactly on the boundary stays in the better band.</li>
          <li><strong>MOD HIGH band:</strong> above the mean + 0,5 SD and up to the mean + 1 SD, inclusive.</li>
          <li><strong>HIGH band:</strong> above the mean + 1 SD.</li>
          <li><strong>A player is flagged</strong> if they have at least one HIGH asymmetry, or if two phases with an appreciable asymmetry (MOD HIGH or more) point to different legs. Two small asymmetries of opposite sign do not flag: they are noise.</li>
          <li><strong>Standard deviation with n − 1</strong> (the one in Excel’s STDEV function). With n − 1 the SD is slightly larger, the band sits slightly higher and fewer people are flagged.</li>
          <li><strong>Minimum sample:</strong> the same as the percentiles (${minN} players, configurable in Settings). Below that, no bands are drawn rather than inventing a boundary.</li>
          <li><strong>Magnitude, not side:</strong> the band classifies how much asymmetry there is. The side (L or R) is written beside the number, in its leg’s colour.</li>
          <li>${NOTA_BANDA_COHEN}</li>
          <li>This block <strong>does not replace</strong> the dashboard’s asymmetry percentile, which is still in «Interlimb Asymmetry Over Time» and in «Benchmark-Contextualized Positioning». They are two different readings of the same asymmetry.</li>
        </ul>
      <//>
    </section>`;
}
