// pages-deficits.js — bloque «Déficits» de la ficha del jugador (12/11/2026, pedido por el usuario): todo aquello en lo que su percentil de La Liga
// queda por debajo (o igual) de un umbral, con 35 por defecto. Recorre todos los tests con datos del jugador y, en cada uno, todas sus variables visibles.
// Usa `columnasNormativas`, la MISMA función que dibuja el cuadro Normative Benchmarking, así que un dato no puede salir aquí distinto que allí.
// No entran las variables sin dirección «mejor/peor» (su percentil indica posición, no rendimiento) ni las que no llegan a la muestra mínima.
import { html, useState } from './libs.js';
import { useApp } from './context.js';
import { useLoad, Card, Desplegable, Plegable, BarraFija } from './componentes.js';
import { playerLabel } from './jugadores.js';
import { listCatalog } from './catalogo.js';
import { listPositions } from './posiciones.js';
import { getSetting } from './db.js';
import { expandRelative, orderVars, isViewable, hasData, isRelative } from './relativos.js';
import { withReferenceWeights } from './relaciones.js';
import { pairContext, esTestDeCarga, esPorcentajeBW } from './isohold.js';
import { isAsymVariable, variableExcluidaDeDeficits, asimetriaLR, esDiferenciaAbsoluta, unidadAsimetria } from './catalogo.js';
import { fmtVar, fmtPuntos, rotuloComp, TIP_COMP, valorBase } from './evolucion.js';
import { AsimTexto, asimClase } from './asim-ui.js';
import { pctDominancia, dominanciaInvertida, NOTA_DOMINANCIA } from './dominancia.js';
import { columnasNormativas, ordenIsoHold } from './pages-normativo.js';
import { Banda } from './vista-percentiles.js';
import { BLOQUES_ASIM, agrupaPorSub } from './pages-asimetrias.js';
import { MIN_N_DEFAULT, quantile } from './percentiles.js';
import { buildHash } from './rutas.js';
import { fmtDay } from './fechas.js';
import { dn, mismoTest } from './nombres.js';
import { deficitsHip, ultimaValoracion, valoracionPrevia, UMBRAL_ROM, GRADOS_ROM, bandaDeGrado } from './hip.js';
import { testHip, PERFIL_TOBILLO } from './hip-excel.js';
import { deficitsTobillo, textoTramos, redondea as redondeaCm, UMBRAL_TOBILLO, UMBRAL_ASIMETRIA_CM } from './tobillo.js';
import { deficitsAsimetriaNme, textoDiferencia, textoMayor, textoValorLado, TESTS_ASIMETRIA, defDeTest } from './nme-asimetrias.js';
import { defBanda, BANDAS_COHEN, textoSd } from './cohen.js';
// Qué grados de Cohen entran en Déficits. Decisión del usuario (3/12/2026), sabiendo el número: con ~20 asimetrías y 22 jugadores, solo HIGH marca al
// 17 % en cada variable y HIGH + MOD HIGH al 28 %; el criterio anterior (percentil ≤ 35) marcaba al 36 %.
const BANDAS_DEFICIT = ['alta', 'mod-alta'];
import { ratioIso, esHallazgoRatio, tramoDeRatio, ladoDelTramo, textoTramosRatio, concordanciaSegmento, textoConcordancia, variableRelativa, perimetrosDe, KNEE_ISO, ANKLE_ISO, RATIO_VERDE } from './iso-perimetros.js';
import { nf as nfBase } from './util.js';

const BASES = [['last', 'Latest'], ['pa', 'Personal Average'], ['pb', 'Personal Best']]; // «Latest» primero y por defecto en todas las pantallas (16/11/2026)
// 23/12/2026: copia local de `nf` sustituida por la compartida de util.js. Había DIECISIETE, con tres decimales por defecto distintos
// (0, 1 y 2) y tres comprobaciones distintas de «esto no es un número»: unas escribían «NaN» en pantalla y otras «—». El nombre y los
// decimales de esta pantalla se conservan; la implementación es una sola.
const nf = (n, d = 2) => nfBase(n, d);
const LADO = { L: 'Left', R: 'Right', S: '' };

// Déficits de un jugador: una fila por variable y lado cuyo percentil de rendimiento de La Liga sea ≤ umbral, más las asimetrías con percentil bajo
// (en asimetría, percentil bajo = asimetría grande). Lógica pura sobre lo ya calculado: no vuelve a decidir cómo se calcula un percentil.
// 25/11/2026 (fallo encontrado por el usuario): este bloque compara SIEMPRE contra toda La Liga, nunca contra la posición del jugador. Antes recibía la
// posición principal del jugador y se la pasaba a `columnasNormativas`, que entonces calculaba el percentil solo entre los de su posición. En los tests
// que pocos jugadores han hecho, esa muestra no llega al mínimo y la variable desaparecía de la lista **sin decir nada**, aunque su percentil de La Liga
// fuera 9. Además contradecía lo que dice la propia tarjeta («el mismo percentil que Normative Benchmarking») y la decisión 121. Ya no se pasa posición.
export function deficitsDeTest({ player, test, catalog, refData, base, umbral }) {
  const mias = refData.sessions.filter((s) => s.playerId === player.id);
  if (!mias.length) return { filas: [], sinMuestra: [] };
  const visibles = catalog.variables.filter((v) => v.testId === test.id && isViewable(v) && hasData(v, mias) && !isAsymVariable(v) && !variableExcluidaDeDeficits(v));
  // Tests de carga (iso-hold y todos los RM): solo el %BW (25/11/2026, petición del usuario). Los kilos no son comparables entre jugadores, y el MVIC
  // iso-push, el %PIMA y el 1RM estimado se calculan desde esa misma carga: listarlos sería el mismo déficit contado tres o cuatro veces. La asimetría
  // del test sigue apareciendo, calculada sobre el %BW, que es la misma que la de los kilos.
  const candidatas = esTestDeCarga(test.id, catalog.variables) ? visibles.filter(esPorcentajeBW) : visibles;
  // Si una variable tiene su versión relativa al peso con datos (Peak Force → Peak Force relativo, Max Force → Max Force relativo), se lista solo la
  // relativa: es la que permite comparar entre jugadores, y las dos juntas serían el mismo déficit contado dos veces (12/11/2026).
  const conRelativa = new Set(candidatas.filter((v) => isRelative(v)).map((v) => v.formula.operands[0]));
  const vars = ordenIsoHold(orderVars(candidatas.filter((v) => !conRelativa.has(v.id))));
  if (!vars.length) return { filas: [], sinMuestra: [] };
  const cols = columnasNormativas({ player, test, catalog, sessions: mias, refData, vars, base, f: {}, positionId: null });
  const out = []; const sinMuestra = [];
  // Asimetría de la última sesión y de la anterior, para poder compararlas (la asimetría ya es un %, así que su cambio se da en PUNTOS porcentuales).
  const asimDe = (c, campo) => { const L = c.lado.L?.[campo], R = c.lado.R?.[campo]; return L && R ? asimetriaLR(c.v, L.value, R.value) : null; };
  for (const c of cols) {
    for (const sd of c.sides) {
      const l = c.lado[sd], ev = l?.ev;
      // Sin dirección «mejor/peor» el percentil solo dice dónde cae en La Liga, no si es un déficit: esas variables no entran.
      if (!l?.x || !ev) continue;
      // Lo que no se puede evaluar se anota para decirlo en pantalla, en vez de desaparecer sin más (25/11/2026).
      if (!ev.sufficient) { sinMuestra.push({ test, variable: c.v, side: sd, n: ev.n, minN: ev.minN, razon: ev.reason ?? '' }); continue; }
      if (ev.band === null || ev.positional || ev.percentilePerf > umbral) continue;
      // La misma comparación que muestra Normative Benchmarking para esa base: viene ya calculada en `columnasNormativas`, no se recalcula aquí.
      // 15/12/2026 (pedido del usuario): además del percentil se guarda el valor que marca el P50 de la referencia, para poder enseñarlo como
      // objetivo en Specific Intervention Proposal. Se calcula con las MISMAS entradas con las que se ha evaluado la fila y sin el propio
      // jugador dentro (regla D28a), que es como ya lo hace el cambio en SD de esta misma pantalla.
      const refs50 = c.ctx.entries(base, null).filter((e) => e.playerId !== player.id).map((e) => e.value).filter((x) => Number.isFinite(x));
      const p50 = refs50.length ? quantile(refs50, 0.5) : null;
      out.push({ tipo: 'valor', test, variable: c.v, side: sd, value: l.x.value, date: l.x.date, from: l.x.from ?? l.x.date, unit: c.v.unit ?? '', ev, p50, vari: l.vari ?? null, variSd: l.variSd ?? null, variPuntos: null });
    }
    // 3/12/2026 (decisión del usuario): la asimetría entra en Déficits por el GRADO DE COHEN —HIGH y MOD HIGH—, no por el percentil de asimetría,
    // que desaparece de todo el dashboard. Los tests de NME con criterio propio en diferencia absoluta (grados, centímetros, puntos) quedan fuera de
    // aquí: ya tienen su bloque propio más abajo, y entrar por los dos sitios sería el mismo hallazgo contado dos veces.
    if (c.evAsim && c.evAsim.suficiente && BANDAS_DEFICIT.includes(c.evAsim.banda) && !defDeTest(test)) {
      const act = asimDe(c, 'act'), ref = base === 'last' ? asimDe(c, 'prev') : c.asim;
      const variPuntos = Number.isFinite(act) && Number.isFinite(ref) ? Math.abs(act) - Math.abs(ref) : null;
      out.push({ tipo: 'asimetria', test, variable: c.v, side: null, value: Math.abs(c.asim), asimSigno: c.asim, L: c.lado.L?.x?.value ?? null, R: c.lado.R?.x?.value ?? null,
        date: c.lado.L?.x?.date ?? null, unit: esDiferenciaAbsoluta(c.v) ? unidadAsimetria(c.v) : '%', ev: c.evAsim, vari: null, variPuntos });
    }
  }
  return { filas: out, sinMuestra };
}

// --- Una sola tabla para todos los criterios (30/11/2026, pedido del usuario) ----------------------------------------------------------------------
// Antes había cuatro tablas con columnas distintas (percentil, cadera, tobillo y asimetrías de NME) y el lector tenía que reaprender dónde está cada
// cosa en cada bloque. Ahora todas tienen las MISMAS siete columnas: percentil, variable, lado, valor, asimetría, variación y fecha. Lo que cambia de
// un criterio a otro es qué columnas tienen contenido, no dónde está cada cosa:
//   · Percentil: círculo CON número cuando hay percentil de La Liga; círculo SOLO de color cuando el hallazgo va por criterio clínico (cadera,
//     tobillo), que no tiene percentil; raya cuando el criterio es una diferencia entre piernas y no hay ni percentil ni color.
//   · Lado: «Izquierda», «Derecha», «Bilateral» o «Asimetría», y en las filas de asimetría va con el color del lado MEJOR (decisión del usuario).
//   · Valor: la medida o el grado clínico («2 · Limitación moderada articular», «Impingement positivo», «8,5 cm»).
//   · Asimetría: la diferencia entre piernas, en su propia fila (no repetida en las filas de cada pierna: decisión del usuario del 30/11/2026).
const Circulo = ({ ev = null, banda = null, titulo = null, texto = null }) => (ev
  ? html`<${Banda} ev=${ev} forma="nu-ref-liga" />`
  : banda
    ? html`<span class=${'band band-' + banda + (texto ? '' : ' band-solo')} title=${titulo ?? ''} role="img" aria-label=${titulo ?? 'hallazgo'}>${texto ?? '\u00a0'}</span>`
    : html`<span class="muted" title=${titulo ?? 'Sin percentil: este hallazgo va por criterio, no por comparación con La Liga.'}>—</span>`);

// Cada FILA lleva la clase de su criterio (fila-crit-percentil, -hip, -tobillo, -asim, -ratio). Antes la llevaba la tabla, pero desde el 30/11/2026
// (segunda vuelta, pedido del usuario: «en Ely's test aparecen 2 cuadros, cuando debería aparecer todo seguido») un test enseña TODOS sus hallazgos
// en una sola tabla, vengan del criterio que vengan. El criterio de cada fila se lee en su círculo y en el desplegable del final.
function TablaDeficits({ filas, base }) {
  return html`<div class="table-wrap asim-test"><table class="deficits">
    <thead><tr><th scope="col" title="La Liga percentile in value rows; Cohen asymmetry grade in asymmetry rows.">Percentile / Grade</th><th scope="col">Variable</th><th scope="col">Side</th><th scope="col">Value</th><th scope="col">Asymmetry</th><th scope="col" title=${TIP_COMP[base]}>${rotuloComp(base)}</th><th scope="col">Date</th></tr></thead>
    <tbody>${filas.map((f) => html`<tr key=${f.key} class=${`fila-crit-${f.crit ?? 'percentil'}${f.grupoIni ? ' grupo-ini' : ''}`}>
      <td><${Circulo} ev=${f.ev ?? null} banda=${f.banda ?? null} titulo=${f.tituloBanda ?? null} texto=${f.textoBanda ?? null} /></td>
      <td>${f.variable ?? null}</td>
      <td class=${f.ladoClase ?? ''}>${f.lado ?? '—'}</td>
      <td class=${f.valorClase ?? ''} title=${f.tituloValor ?? undefined}>${f.valor ?? '—'}</td>
      <td class=${f.asimClase ?? ''} title=${f.tituloAsim ?? undefined}>${f.asimetria ?? '—'}</td>
      <td class="num muted" title=${f.tituloVari ?? TIP_COMP[base]}>${f.vari ?? '—'}</td>
      <td class="num muted">${f.fecha ?? '—'}</td>
    </tr>`)}</tbody></table></div>`;
}

const fechaTexto = (f) => (f.date ? (f.from && f.from !== f.date ? `${fmtDay(f.from)} – ${fmtDay(f.date)}` : fmtDay(f.date)) : '—');
const claseLado = (sd) => (sd === 'L' ? 'asim-l' : sd === 'R' ? 'asim-r' : '');

// Filas que vienen del percentil de La Liga (fuerza, antropometría y los tests de NME que sí entran en percentiles).
function filasPercentil(grupos) {
  return grupos.flatMap((gv) => gv.map((f, i) => {
    const asim = f.tipo === 'asimetria';
    const dom = asim ? pctDominancia(f.variable, f.asimSigno) : null;
    return {
      key: `${f.test.id}-${f.variable.id}-${f.tipo}-${f.side ?? ''}`, grupoIni: i === 0,
      // En las filas de asimetría la primera columna lleva el GRADO DE COHEN, con su nombre escrito; en las de valor sigue el percentil de La Liga.
      ev: asim ? null : f.ev,
      banda: asim ? defBanda(f.ev?.banda)?.banda ?? null : null,
      textoBanda: asim ? defBanda(f.ev?.banda)?.titulo ?? null : null,
      tituloBanda: asim && f.ev?.suficiente
        ? `${defBanda(f.ev.banda).titulo}: ${defBanda(f.ev.banda).rango}. In La Liga (N = ${f.ev.n}) the mean of this asymmetry is ${nf(f.ev.bandas.media, 1)} and the thresholds are ${nf(f.ev.bandas.limite05, 1)} and ${nf(f.ev.bandas.limite1, 1)}. This asymmetry is ${nf(f.ev.sd, 1)} SD from the mean.`
        : undefined,
      variable: i === 0 ? dn(f.variable.name) : null,
      crit: 'percentil',
      lado: asim ? 'Asymmetry' : (LADO[f.side] || '—'),
      ladoClase: asim ? '' : claseLado(f.side),
      valorClase: asim ? '' : claseLado(f.side),
      valor: asim
        ? (Number.isFinite(f.L) && Number.isFinite(f.R)
          ? html`<span class="asim-l">L ${nf(f.L)}</span> · <span class="asim-r">R ${nf(f.R)}</span>${f.variable.unit ? ' ' + f.variable.unit : ''}`
          : '—')
        : `${nf(f.value)}${f.unit ? ` ${f.unit}` : ''}`,
      asimetria: asim ? html`<${AsimTexto} pct=${dom} />` : null,
      tituloAsim: asim ? (dominanciaInvertida(f.variable) ? NOTA_DOMINANCIA : 'The letter and the colour are those of the dominant side.') : undefined,
      vari: asim ? fmtPuntos(f.variPuntos) : html`${fmtVar(f.vari) ?? '—'}${textoSd(f.variSd) ? html`<small class="var-sd">${textoSd(f.variSd)}</small>` : null}`,
      tituloVari: asim ? 'The change of an asymmetry is given in points of its own unit, not as a percentage change.' : undefined,
      fecha: fechaTexto(f),
    };
  }));
}

// Exploración de cadera: grado clínico, sin percentil. El color va en el círculo y el texto del grado en «Valor».
function filasHip({ def, fecha }) {
  return def.filas.map((f) => {
    const banda = bandaDeGrado(f.escala, f.valor);
    const dif = Number.isFinite(f.previo) ? f.valor - f.previo : null;
    return {
      key: `hip-${f.variable.id}-${f.side}`, banda, crit: 'hip',
      tituloBanda: `${f.tipo === 'impingement' ? 'Positive impingement' : f.etiqueta}${f.origen ? ` · ${f.origen}` : ''} · finding by clinical criterion, no La Liga percentile`,
      variable: dn(f.variable.name),
      lado: LADO[f.side] || 'Bilateral', ladoClase: claseLado(f.side), valorClase: claseLado(f.side),
      valor: f.tipo === 'impingement' ? 'Positive impingement' : f.etiqueta,
      tituloValor: f.origen ?? undefined,
      asimetria: null,
      vari: dif === null ? null : `${dif > 0 ? '+' : dif < 0 ? '−' : ''}${Math.abs(dif)} ${Math.abs(dif) === 1 ? 'punto' : 'puntos'}`,
      tituloVari: dif === null ? 'There is no previous assessment with this measure.' : 'Grade difference against the previous assessment (higher grade = more restriction).',
      fecha: fecha ? fmtDay(fecha) : '—',
    };
  });
}

// Dorsiflexión de tobillo en carga: criterio en centímetros, con sus cortes de color.
function filasTobillo({ def, fecha, variable }) {
  return def.filas.map((f) => {
    const dif = Number.isFinite(f.previo) ? f.cm - f.previo : null;
    return {
      key: `tob-${f.tipo}-${f.side}`, crit: 'tobillo', banda: f.banda, tituloBanda: `${f.detalle} · finding by criterion, no La Liga percentile`,
      variable: variable ? dn(variable.name) : 'Weight Bearing Ankle Dorsiflexion',
      lado: LADO[f.side] || '—', ladoClase: claseLado(f.side), valorClase: claseLado(f.side),
      valor: f.etiqueta, tituloValor: f.detalle,
      asimetria: null,
      vari: dif === null ? null : `${dif > 0 ? '+' : '−'}${redondeaCm(Math.abs(dif))} cm`,
      tituloVari: dif === null ? 'There is no previous assessment with this measure.' : 'Difference in centimetres against the previous assessment.',
      fecha: fecha ? fmtDay(fecha) : '—',
    };
  });
}

// Asimetrías de NME en diferencia absoluta (Jurdan, Passive Ely’s, dorsiflexión): una fila por variable, con las dos piernas en «Valor».
function filasAsimNme(b) {
  return b.filas.map((f) => {
    const signo = Number.isFinite(f.L) && Number.isFinite(f.R) ? f.R - f.L : null;
    const dom = signo === null ? null : pctDominancia(f.variable, signo);
    const letra = dom === null || Math.abs(dom) < 0.0005 ? '' : dom > 0 ? ' R' : ' L';
    const uni = b.def.unidad === 'puntos' ? ' puntos' : ` ${b.def.unidad}`;
    return {
      key: `asimnme-${f.variable.id}`, banda: null, crit: 'asim',
      tituloBanda: `Finding by between-leg difference (${b.def.umbral} ${b.def.unidad} or more): no La Liga percentile.`,
      variable: dn(f.variable.name),
      lado: 'Asymmetry', ladoClase: '',
      valor: html`<span class="asim-l">L ${textoValorLado(f.L)}</span> · <span class="asim-r">R ${textoValorLado(f.R)}</span>${b.def.unidad === 'puntos' ? '' : ` ${b.def.unidad}`}`,
      tituloValor: f.motivo ?? undefined,
      asimetria: html`<span class=${asimClase(dom) || null}>${textoDiferencia(f)}${letra}</span>`,
      tituloAsim: `${textoMayor(f)}. ${dominanciaInvertida(f.variable) ? NOTA_DOMINANCIA : 'The letter and the colour are those of the dominant side.'}`,
      vari: !Number.isFinite(f.variacion) ? null : `${f.variacion > 0 ? '+' : f.variacion < 0 ? '−' : ''}${redondeaCm(Math.abs(f.variacion))}${uni}`,
      tituloVari: !Number.isFinite(f.variacion) ? 'There is no previous assessment with both legs measured.' : 'Change in the MAGNITUDE of the difference against the previous assessment: positive = more asymmetry.',
      fecha: b.fecha ? fmtDay(b.fecha) : '—',
    };
  });
}

// Ratio knee ÷ ankle: solo las piernas en naranja o rojo, que son las que su criterio marca como hallazgo. No tiene percentil de La Liga —es un
// cociente entre dos tests—, así que el círculo va solo con el color del tramo, sin número.
function filasRatio({ ratio, fecha }) {
  return ['L', 'R'].filter((sd) => ratio[sd]?.defined && esHallazgoRatio(ratio[sd].value)).map((sd, i) => {
    const x = ratio[sd], t = tramoDeRatio(x.value);
    const lado = ladoDelTramo(x.value);
    return {
      key: `ratio-${sd}`, crit: 'ratio', banda: t?.banda ?? null,
      tituloBanda: `Ratio ${nf(x.value)} · ${t ? t.texto : ''} (${t?.banda ?? ''}) · user criterion, not a published normative value`,
      grupoIni: i === 0, variable: i === 0 ? 'knee ÷ ankle' : null,
      lado: LADO[sd], ladoClase: claseLado(sd), valorClase: claseLado(sd),
      valor: html`${nf(x.value)}<small class="muted"> · knee ${nf(x.knee)} ÷ ankle ${nf(x.ankle)} BW</small>`,
      tituloValor: `Relative (BW) measure of each test, with its Personal Average. Balance zone: ${nf(RATIO_VERDE.min)}–${nf(RATIO_VERDE.max)}.`,
      asimetria: null,
      vari: lado === 'bajo' ? 'below the zone' : lado === 'alto' ? 'above the zone' : null,
      tituloVari: 'The ratio is not compared with the previous session: it is computed from the Personal Average of both tests.',
      fecha: fecha ? fmtDay(fecha) : '—',
    };
  });
}

const Criterio = ({ texto }) => html`<p class="deficit-criterio muted">${texto}</p>`;


// Carga y cálculo de los déficits de un jugador. Vivía dentro del componente; desde el 15/12/2026 vive aquí porque lo usan DOS pantallas: esta y el
// botón de automatizar de Specific Intervention Proposal. Escrito dos veces, acabarían siendo dos criterios distintos de «déficit», que es justo lo
// que el proyecto ya ha pagado otras veces. Ni una cuenta cambia: el cuerpo es el que estaba.
export async function cargarDatosDeficits(db, player) {
    const catalog = await listCatalog(db);
    const [allSessions, players, records, positions, mn, anthropometry] = await Promise.all([
      db.sessions.toArray(), db.players.toArray(), db.playerPositions.toArray(), listPositions(db), getSetting(db, 'percentileMinN'), db.anthropometry.toArray(),
    ]);
    const minN = Number.isInteger(mn) && mn >= 1 ? mn : MIN_N_DEFAULT;
    const anth = withReferenceWeights(anthropometry, players);
    const conDatos = new Set(allSessions.filter((s) => s.playerId === player.id).map((s) => s.testId));
    const porTest = new Map();
    for (const s of allSessions) (porTest.get(s.testId) ?? porTest.set(s.testId, []).get(s.testId)).push(s);
    const tests = catalog.tests.filter((t) => conDatos.has(t.id) && !t.archived);
    const refs = [];
    for (const t of tests) {
      const { sessions } = expandRelative(catalog.variables, t.id, porTest.get(t.id) ?? [], anth, { tests: catalog.tests, allSessions });
      refs.push([t, { sessions, players, records, positions, minN }]);
    }
    // Exploración de cadera (27/11/2026): no va por percentil, sino por criterio clínico, así que no pasa por `refs`. Se coge la ÚLTIMA valoración
    // válida del jugador: un grado clínico no se promedia ni se escoge «el mejor», y por eso este bloque no depende del selector Latest / PA / PB.
    const hip = testHip(catalog);
    const misSesiones = allSessions.filter((s) => s.playerId === player.id);
    const hipSesion = hip ? ultimaValoracion(misSesiones, hip.test.id) : null;
    const hipPrevia = hip ? valoracionPrevia(misSesiones, hip.test.id) : null;
    // Lo mismo con el dorsiflexión de tobillo en carga (28/11/2026): criterio clínico, no percentil. Por debajo de 9 cm y asimetría de 2 cm o más.
    const tob = testHip(catalog, PERFIL_TOBILLO);
    const tobSesion = tob ? ultimaValoracion(misSesiones, tob.test.id) : null;
    const tobPrevia = tob ? valoracionPrevia(misSesiones, tob.test.id) : null;
    // Asimetrías de NME en diferencia absoluta, con el umbral de cada test (29/11/2026). Viven en su propio bloque, no mezcladas con las de porcentaje.
    const asimNme = deficitsAsimetriaNme({ catalog, sessions: allSessions.filter((s) => s.playerId === player.id) });
    return { catalog, refs, minN, hip, hipSesion, hipPrevia, tob, tobSesion, tobPrevia, asimNme };
}


// Las filas de déficit a partir de esos datos, con la base y el umbral elegidos. Separado del componente por lo mismo que `cargarDatosDeficits`:
// el botón de automatizar de Specific Intervention Proposal tiene que aplicar EXACTAMENTE estos criterios, no una segunda versión parecida.
export function calcularDeficits(data, { player, base = 'last', umbral = 35 } = {}) {
  const { catalog, refs, hip, hipSesion, hipPrevia, tob, tobSesion, tobPrevia, asimNme } = data;
  const tobDef = tob?.porClave?.tobillo ? deficitsTobillo({ variable: tob.porClave.tobillo, sesion: tobSesion, previa: tobPrevia }) : { fecha: null, nota: '', filas: [], asimetria: { defined: false } };
  const hipDef = hip ? deficitsHip({ variables: catalog.variables, testId: hip.test.id, sesion: hipSesion, previa: hipPrevia }) : { fecha: null, nota: '', filas: [], explorado: 0 };
  const u = Number.isFinite(Number(umbral)) ? Math.min(99, Math.max(1, Number(umbral))) : 35;
  const porTest = refs.map(([test, refData]) => deficitsDeTest({ player, test, catalog, refData, base, umbral: u }));
  const filas = porTest.flatMap((x) => x.filas);
  const sinMuestra = porTest.flatMap((x) => x.sinMuestra);
  return { filas, sinMuestra, hipDef, tobDef, asimNme, umbral: u };
}

export function Deficits({ player }) {
  const { db, version } = useApp();
  const [base, setBase] = useState('last');
  const [umbral, setUmbral] = useState(35);
  const { data, error } = useLoad(async () => {
    return cargarDatosDeficits(db, player);
  }, [db, player.id, version]);
  if (error) return html`<p class="status fail">${error}</p>`;
  if (!data) return html`<p>Computing deficits…</p>`;
  const { catalog, refs, minN, hip, hipSesion, hipPrevia, tob, tobSesion, tobPrevia, asimNme } = data;
  const nAsimNme = (asimNme ?? []).reduce((n, b) => n + b.filas.length, 0);
  const { filas, sinMuestra, hipDef, tobDef, umbral: u } = calcularDeficits(data, { player, base, umbral });
  // 26/11/2026 (pedido del usuario): la lista se organiza POR BLOQUES, igual que «Asimetrías» —bloque → subcategoría (manifestación) → test—, en vez de
  // ir del percentil más bajo al más alto. Con muchos déficits, una lista ordenada por percentil mezcla tobillo con cadera y salto con fuerza isométrica,
  // y cuesta leer de qué va el problema; por categorías se ve de un vistazo dónde se concentra. La información de cada fila no cambia: el nombre del test
  // pasa al título de su tabla (sigue siendo el mismo enlace a su pantalla), que es como lo presenta Asimetrías.
  // --- Ratio knee ÷ ankle y concordancia fuerza/perímetro (30/11/2026, pedido del usuario) ----------------------------------------------------------
  // Las dos cosas salen de `refs`, que ya trae las sesiones de cada test con las variables relativas calculadas: no se vuelve a consultar la base.
  const sesionesDe = (t) => (t ? refs.find(([x]) => x.id === t.id)?.[1]?.sessions ?? [] : []);
  const testPorNombre = (nombre) => catalog.tests.find((t) => mismoTest(t.name, nombre) && !t.archived) ?? null;
  const porLado = (t, v, b) => (!t || !v ? null : Object.fromEntries(['L', 'R'].map((sd) => [sd, valorBase(sesionesDe(t).filter((x) => x.playerId === player.id), v, sd, b, {})])));
  const kneeTest = testPorNombre(KNEE_ISO), ankleTest = testPorNombre(ANKLE_ISO);
  const kneeVar = kneeTest ? variableRelativa(catalog.variables, kneeTest.id) : null;
  const ankleVar = ankleTest ? variableRelativa(catalog.variables, ankleTest.id) : null;
  // El ratio se calcula SIEMPRE con el Personal Average de cada test, igual que en su cuadro: cruza dos tests que casi nunca se miden el mismo día.
  const paKnee = porLado(kneeTest, kneeVar, 'pa'), paAnkle = porLado(ankleTest, ankleVar, 'pa');
  const valoresDe = (m) => (m ? { L: m.L?.value ?? null, R: m.R?.value ?? null } : { L: null, R: null });
  const ratio = paKnee && paAnkle ? ratioIso(valoresDe(paKnee), valoresDe(paAnkle)) : null;
  const fechaRatio = [paKnee?.L?.date, paKnee?.R?.date, paAnkle?.L?.date, paAnkle?.R?.date].filter(Boolean).sort().at(-1) ?? null;
  const hallazgosRatio = ratio ? filasRatio({ ratio, fecha: fechaRatio }) : [];
  // Concordancia por segmento: se mira con la MISMA base que el resto de la tabla, porque explica las filas que hay encima.
  const concordancias = ['knee', 'ankle'].map((clave) => {
    const isoTest = clave === 'knee' ? kneeTest : ankleTest, isoVar = clave === 'knee' ? kneeVar : ankleVar;
    const perim = perimetrosDe(catalog, clave);
    if (!isoTest || !isoVar || !perim?.test || !perim.variables?.length) return null;
    const fza = porLado(isoTest, isoVar, base);
    const perimetros = perim.variables.map((v) => { const m = porLado(perim.test, v, base); return { etiqueta: dn(v.name), L: { valor: m?.L?.value ?? null }, R: { valor: m?.R?.value ?? null } }; });
    const c = concordanciaSegmento({ fuerza: { L: { valor: fza?.L?.value ?? null }, R: { valor: fza?.R?.value ?? null } }, perimetros });
    const texto = textoConcordancia(c, clave === 'knee' ? 'thigh' : 'calf');
    return texto ? { clave, testId: perim.test.id, texto } : null;
  }).filter(Boolean);

  const ordenLado = (f) => (f.tipo === 'asimetria' ? 2 : f.side === 'L' ? 0 : f.side === 'R' ? 1 : 3);
  const mName = (t) => catalog.manifestations.find((m) => m.id === t.manifestationId)?.name ?? null;
  const zName = (t) => catalog.zones.find((z) => z.id === t.zoneId)?.name ?? null;
  const rank = (t) => { const z = (zName(t) ?? '').toLowerCase(); return z.startsWith('ankle') ? 0 : z.startsWith('knee') ? 1 : z.startsWith('hip') ? 2 : z.startsWith('groin') ? 3 : 4; };
  // Dentro de cada test, las variables conservan el orden del catálogo (el mismo que usa Normative Benchmarking) y las filas de una variable van juntas:
  // izquierda, derecha y asimetría, en ese orden.
  const testsConFilas = (() => {
    const m = new Map();
    for (const f of filas) {
      if (!m.has(f.test.id)) m.set(f.test.id, { test: f.test, vars: new Map() });
      const g = m.get(f.test.id).vars;
      if (!g.has(f.variable.id)) g.set(f.variable.id, []);
      g.get(f.variable.id).push(f);
    }
    for (const x of m.values()) for (const g of x.vars.values()) g.sort((a, b) => ordenLado(a) - ordenLado(b));
    return [...m.values()].map((x) => ({ test: x.test, grupos: [...x.vars.values()] }));
  })();
  // Los bloques por percentil son los de fuerza y antropometría: NME se monta aparte, más abajo, porque allí conviven tres criterios distintos.
  // 30/11/2026: el ratio knee ÷ ankle se cuela aquí como un «test» más, con la manifestación del knee iso-push (para caer en su mismo grupo, el de
  // max iso strength) y SIN zona, que es lo que hace que `agrupaPorSub` lo ordene detrás de los iso-push de verdad.
  const testRatio = hallazgosRatio.length && kneeTest
    ? { id: 'ratio-knee-ankle', name: 'Ratio knee ÷ ankle', blockKey: kneeTest.blockKey ?? 'fuerza', manifestationId: kneeTest.manifestationId, zoneId: null }
    : null;
  // El enlace «view test» del ratio lleva al knee iso-push, que es la pantalla donde vive su cuadro con la orientación.
  const conRatio = testRatio ? [...testsConFilas, { test: testRatio, grupos: [], ratio: hallazgosRatio, href: buildHash(`jugador-${player.id}`, { b: kneeTest.blockKey ?? 'fuerza', t: kneeTest.id }) }] : testsConFilas;
  const bloques = BLOQUES_ASIM.filter(([key]) => key !== 'nme').map(([key, nombre]) => {
    const tests = conRatio.filter((x) => (x.test.blockKey ?? 'fuerza') === key);
    return { key, nombre, grupos: agrupaPorSub(tests, (x) => x.test, { key, mName, rank }) };
  }).filter((b) => b.grupos.length);

  // --- NME en un solo bloque (29/11/2026, pedido del usuario) --------------------------------------------------------------------------------------
  // Antes había cuatro bloques —«NME», «NME · Exploración de cadera», «NME · Dorsiflexión de tobillo» y «NME · Asimetrías»— y un mismo test podía
  // aparecer en dos: el Jurdan salía arriba por percentil bajo y otra vez abajo por asimetría. Ahora cada test de NME sale UNA vez, con todos sus
  // hallazgos debajo, y los subapartados son los dos grupos del usuario (Flexibility y Range of Motion), en su orden.
  const seccionesNme = (() => {
    const m = new Map();
    const dame = (test) => { if (!m.has(test.id)) m.set(test.id, { test, percentil: null, hip: null, tob: null, asim: null }); return m.get(test.id); };
    for (const x of testsConFilas.filter((x) => (x.test.blockKey ?? 'fuerza') === 'nme')) dame(x.test).percentil = x.grupos;
    if (hip && hipDef.filas.length) dame(hip.test).hip = hipDef;
    if (tob && tobDef.filas.length) dame(tob.test).tob = tobDef;
    for (const b of asimNme ?? []) if (b.filas.length) dame(b.test).asim = b;
    for (const s of m.values()) s.n = (s.percentil?.reduce((n, g) => n + g.length, 0) ?? 0) + (s.hip?.filas.length ?? 0) + (s.tob?.filas.length ?? 0) + (s.asim?.filas.length ?? 0);
    return [...m.values()];
  })();
  const gruposNme = agrupaPorSub(seccionesNme, (s) => s.test, { key: 'nme', mName, rank });
  const nNme = seccionesNme.reduce((n, s) => n + s.n, 0);
  const href = (f) => buildHash(`jugador-${player.id}`, { b: f.test.blockKey ?? 'fuerza', t: f.test.id, v: f.variable.id, pn: base });
  const hrefTest = (t) => buildHash(`jugador-${player.id}`, { b: t.blockKey ?? 'nme', t: t.id });
  const bloqueNme = !nNme ? null : html`<${Plegable} key="nme" nivel="bloque" clase="asim-h-bloque" titulo="NME" extra=${`${nNme} finding(s)`}>
    ${gruposNme.map((g) => html`<${Plegable} key=${g.g ?? '-'} nivel="sub" clase="asim-h-sub" titulo=${g.g ?? 'No group'}>
      ${g.tests.map((s) => html`<${Plegable} key=${s.test.id} nivel="test" clase="asim-h-test"
        titulo=${html`<strong>${dn(s.test.name)}</strong><span class="muted"> · ${s.n} finding(s)</span>`}
        extra=${html`<a href=${hrefTest(s.test)} onClick=${(e) => e.stopPropagation()}>ver test</a>`}>
        ${/* 30/11/2026, pedido del usuario: todos los hallazgos del test seguidos, en UNA tabla. Los criterios dejaron de escribirse encima de cada
             tabla —ensuciaban la lectura— y se listan juntos en el desplegable del final. */ ''}
        <${TablaDeficits} base=${base} filas=${[
          ...(s.percentil ? filasPercentil(s.percentil) : []),
          ...(s.hip ? filasHip({ def: s.hip, fecha: s.hip.fecha }) : []),
          ...(s.tob ? filasTobillo({ def: s.tob, fecha: s.tob.fecha, variable: tob?.porClave?.tobillo ?? null }) : []),
          ...(s.asim ? filasAsimNme(s.asim) : []),
        ]} />
        ${s.hip?.nota ? html`<p class="hip-nota"><strong>Assessment note:</strong> ${s.hip.nota}</p>` : null}
        ${s.tob?.nota ? html`<p class="hip-nota"><strong>Assessment note:</strong> ${s.tob.nota}</p>` : null}
      <//>`)}
    <//>`)}
  <//>`;
  return html`<${Card} titulo=${`Deficits (${filas.length + hipDef.filas.length + tobDef.filas.length + nAsimNme})`}>
    <${BarraFija} jugador=${playerLabel(player)}>
      <fieldset class="modes"><legend>Value used</legend>${BASES.map(([k, n]) => html`<label class="check" key=${k}><input type="radio" name="def-base" checked=${base === k} onChange=${() => setBase(k)} /> ${n}</label>`)}</fieldset>
      <label>La Liga percentile at or below <input type="number" min="1" max="99" step="1" value=${umbral} onInput=${(e) => setUmbral(e.target.value)} /></label>
    <//>
    ${!bloques.length && !nNme
      ? html`<p class="muted">No variable of this player has a La Liga percentile at or below ${u} with this base, and there are no NME findings by clinical criterion or by between-leg difference. Only variables with a better/worse direction and with at least ${minN} players in the reference are considered.</p>`
      : bloques.map((b) => html`<${Plegable} key=${b.key} nivel="bloque" clase="asim-h-bloque" titulo=${b.nombre} extra=${`${b.grupos.reduce((n, g) => n + g.tests.length, 0)} test(s)`}>
        ${b.grupos.map((g) => html`<${Plegable} key=${g.g ?? '-'} nivel="sub" clase="asim-h-sub" titulo=${g.g ?? 'No manifestation'}>
          ${g.tests.map((x) => html`<${Plegable} key=${x.test.id} nivel="test" clase="asim-h-test"
            titulo=${html`<strong>${dn(x.test.name)}</strong>${zName(x.test) ? html` <span class="muted">· ${zName(x.test)}</span>` : null}`}
            extra=${html`<a href=${x.href ?? href({ test: x.test, variable: x.grupos[0][0].variable })} onClick=${(e) => e.stopPropagation()}>ver test</a>`}>
            <${TablaDeficits} filas=${x.ratio ?? filasPercentil(x.grupos)} base=${base} />
            ${/* 30/11/2026, pedido del usuario: si la pierna menos fuerte es también la de menor perímetro en la mayoría de los perímetros del
                 segmento, se dice aquí, bajo la tabla de perímetros. Es una coincidencia de lado, no una causa: un perímetro no es masa muscular. */ ''}
            ${concordancias.filter((c) => c.testId === x.test.id).map((c) => html`<p key=${c.clave} class="deficit-concordancia">${c.texto}</p>`)}
          <//>`)}
        <//>`)}<//>`)}
    ${bloqueNme}
    ${/* 30/11/2026, pedido del usuario: «es un bloque únicamente de déficits, lo que está bien no se menciona». Lo que se exploró y salió bien se
         cuenta en el desplegable del final, no en el cuerpo de la lista. */ ''}
    <${Desplegable} titulo="What goes into this list and what does not">
      ${/* 30/11/2026, pedido del usuario: los criterios, todos juntos aquí y no repetidos encima de cada tabla. */ ''}
      <p class="muted"><strong>Criterios que se aplican:</strong></p>
      <ul class="deficit-criterios">
        <li>Por <strong>percentil de La Liga</strong> igual o inferior a ${u} (el valor del recuadro de arriba), en todas las variables con dirección «mejor/peor».</li>
        <li>Por <strong>grado de asimetría de Daniel Cohen</strong>: entran las asimetrías <strong>HIGH</strong> (por encima de la media + 1 SD de la plantilla en esa misma variable) y <strong>MOD HIGH</strong> (entre media + 0,5 SD y media + 1 SD). Sustituye al percentil de asimetría, que ya no se calcula en ninguna pantalla: medido sobre plantillas simuladas, las dos reglas daban el mismo veredicto en el 96 % de los jugadores, y la banda de Cohen pone el corte donde interesa (marca al 28 % de la plantilla en cada variable, frente al 36 % del percentil ≤ 35). El jugador evaluado entra en esa media, igual que en los informes de Cohen.</li>
        ${asimNme?.filter((b) => b.fecha).map((b) => html`<li key=${b.test.id}>Por <strong>diferencia entre piernas</strong> en ${dn(b.test.name)} · valoración del ${fmtDay(b.fecha)}: ${b.def.umbral} ${b.def.unidad} o más, en diferencia absoluta y no en porcentaje.</li>`)}
        ${hip && hipSesion ? html`<li>Por <strong>criterio clínico</strong> · valoración del ${fmtDay(hipDef.fecha)}: impingement positivo y rango articular de ${UMBRAL_ROM} o más.${hipDef.filas.length ? '' : ` Esta vez no hubo ninguno: ${hipDef.explorado} medida(s) exploradas, todas por debajo del criterio.`}</li>` : null}
        ${tob && tobSesion ? html`<li><strong>Dorsiflexión de tobillo en carga</strong> · valoración del ${fmtDay(tobDef.fecha)}: por debajo de ${UMBRAL_TOBILLO} cm.${tobDef.filas.length ? '' : ` Esta vez no hubo ninguna: las dos piernas en ${UMBRAL_TOBILLO} cm o más.`}</li>` : null}
        ${ratio ? html`<li><strong>Ratio knee ÷ ankle</strong> (Personal Average de los dos tests): entran las piernas en naranja o rojo. ${textoTramosRatio()}. Son los cortes de lectura del usuario, no valores normativos publicados.${hallazgosRatio.length ? '' : ' Esta vez ninguna pierna sale de la zona.'}</li>` : null}
      </ul>
      ${hip && hipSesion && !hipDef.filas.length && hipDef.nota ? html`<p class="hip-nota"><strong>Anotación de la valoración de cadera:</strong> ${hipDef.nota}</p>` : null}
      ${tob && tobSesion && !tobDef.filas.length && tobDef.nota ? html`<p class="hip-nota"><strong>Anotación de la valoración de tobillo:</strong> ${tobDef.nota}</p>` : null}
      ${sinMuestra.length ? html`<p class="muted">${sinMuestra.length} variable(s) no se han podido evaluar por muestra insuficiente y no entran en la lista: ${sinMuestra.map((x) => `${dn(x.test.name)} · ${dn(x.variable.name)}${x.side === 'S' ? '' : ` (${LADO[x.side]})`} (N = ${x.n}, mínimo ${x.minN})`).join(' · ')}.</p>` : null}
      <p class="muted">Se recorre cada test con datos del jugador y cada una de sus variables visibles, con el valor de la base elegida (Latest, Personal Average o Personal Best) y el mismo percentil de La Liga que muestra el cuadro «Normative Benchmarking» de ese test: es la misma función de cálculo, no una copia.</p>
      <p class="muted">La columna «${rotuloComp(base)}» es la misma comparación que muestra el cuadro «Normative Benchmarking»: el valor de la última sesión frente a la base elegida y, con «Latest», frente a la sesión válida anterior. En las filas de asimetría el cambio va en puntos de la unidad de esa asimetría, no en porcentaje de variación.</p>
      <p class="muted">La lista se organiza por <strong>bloques</strong>, igual que «Asimetrías»: bloque → subcategoría → test, y dentro de cada test las variables van en el orden del catálogo, con la izquierda, la derecha y la asimetría seguidas. Así se ve de un vistazo dónde se concentran los déficits, en lugar de mezclar tobillo con cadera por orden de percentil. Se listan las variables por lado (cada pierna por separado) y, además, las asimetrías: en ellas el grado de Cohen dice cuánto se sale esa diferencia entre piernas de lo que es normal en tu plantilla.</p>
      <p class="muted"><strong>Todas las tablas tienen las mismas siete columnas</strong> (30/11/2026): percentil, variable, lado, valor, asimetría, ${rotuloComp(base)} y fecha. Lo que cambia entre criterios es qué columnas tienen contenido, no dónde está cada cosa. En el <strong>percentil</strong> el círculo lleva su número; en las <strong>asimetrías</strong> lleva el grado escrito (MOD HIGH o HIGH) y, en el título emergente, a cuántas desviaciones típicas de la media de la plantilla está; en los hallazgos por <strong>criterio clínico</strong> (cadera y dorsiflexión de tobillo) no hay percentil que poner, así que el círculo va solo con el color del criterio y el grado o la medida se leen en «Valor»; en los hallazgos por <strong>diferencia entre piernas</strong> no hay ni percentil ni color, y la columna queda con una raya. La <strong>asimetría va en su propia fila</strong>, con la palabra «Asimetría» en la columna del lado y con el color del lado <strong>mejor</strong>: en fuerza, el más fuerte; en movilidad, el de mejor movilidad, que es el del número más bajo.</p>
      <p class="muted"><strong>NME va en un solo bloque</strong>, con sus dos grupos (Flexibility y Range of Motion) y <strong>cada test una sola vez</strong>. Un mismo test puede dar hallazgo por más de un criterio a la vez —el Jurdan, por ejemplo, por percentil bajo y por diferencia entre piernas—, y desde el 30/11/2026 todos van <strong>seguidos en una sola tabla</strong>, no en una tabla por criterio. Lo que distingue a cada fila es su círculo: con número cuando hay percentil de La Liga, solo de color cuando el hallazgo va por criterio clínico o por el ratio, y con una raya cuando va por diferencia entre piernas.</p>
      <p class="muted">Lo que se exploró y <strong>no</strong> dio hallazgo no se lista: esto es una lista de déficits. Si una valoración de cadera o de tobillo salió limpia, se dice arriba, en los criterios, y no ocupa sitio en la tabla.</p>
      <p class="muted">En los tests cuya medida es una <strong>carga externa</strong> —los iso-hold y todos los de RM— solo se lista el <strong>%BW</strong>: los kilos no se pueden comparar entre jugadores de distinto tamaño, y el MVIC iso-push, el %PIMA y el 1RM estimado se calculan a partir de esa misma carga, así que serían el mismo déficit contado varias veces. La asimetría del test sigue apareciendo: sale del %BW y es la misma que la de los kilos.</p>
      <p class="muted">La <strong>exploración de cadera</strong> (NME) se evalúa aparte y por criterio clínico, no por percentil: entran los <strong>impingement positivos</strong> y todo <strong>rango articular igual o superior a ${UMBRAL_ROM}</strong> en la escala del usuario (${GRADOS_ROM.map((g) => `${g.valor} = ${g.etiqueta.toLowerCase()}`).join(', ')}). En las <strong>rotaciones</strong> se anota el origen del déficit según la postura en la que se exploró: en decúbito supino, compromiso articular; en decúbito prono, origen muscular. La flexión de cadera y el Bent Knee Over no llevan anotación de origen. Se mira siempre la <strong>última valoración</strong>, con su fecha, al margen del selector Latest / Personal Average / Personal Best: un grado clínico es la foto de un día, no una media.</p>
      <p class="muted">El <strong>dorsiflexión de tobillo en carga</strong> (NME) también va por criterio: entra cada pierna <strong>por debajo de ${UMBRAL_TOBILLO} cm</strong> y la <strong>asimetría a partir de ${UMBRAL_ASIMETRIA_CM} cm</strong> de diferencia entre las dos (en centímetros, no en porcentaje). Color: ${textoTramos()}.</p>
      <p class="muted">Las <strong>asimetrías de NME</strong> van en diferencia absoluta, no en porcentaje: ${TESTS_ASIMETRIA.filter((d) => d.umbral !== null).map((d) => `${d.titulo}, ${d.umbral} ${d.unidad} o más`).join('; ')}. El Toe-Touch no entra (no tiene dos piernas) y la cadera se enseña en la sección de Asimetrías pero no manda nada aquí: no hay umbral acordado.</p>
      <p class="muted">No entran: las variables sin dirección «mejor/peor» (ahí el percentil solo dice dónde cae en La Liga, no si es bueno o malo), las que no llegan al mínimo de ${minN} jugadores en la referencia, los valores que el jugador no tiene con esa base, y los tests archivados, las variables marcadas como excluidas en el Catálogo (por defecto Torque del Nordic y Force/RFD at 100 ms) y la medida absoluta cuando existe su relativa al peso con datos (se lista solo la relativa). La referencia nunca incluye al propio jugador ni datos sintéticos.</p>
    <//>
  <//>`;
}
