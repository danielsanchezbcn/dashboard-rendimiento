// pages-deficits.js — bloque «Déficits» de la ficha del jugador (12/11/2026, pedido por el usuario): todo aquello en lo que su percentil de La Liga
// queda por debajo (o igual) de un umbral, con 35 por defecto. Recorre todos los tests con datos del jugador y, en cada uno, todas sus variables visibles.
// Usa `columnasNormativas`, la MISMA función que dibuja el cuadro Normative Benchmarking, así que un dato no puede salir aquí distinto que allí.
// No entran las variables sin dirección «mejor/peor» (su percentil indica posición, no rendimiento) ni las que no llegan a la muestra mínima.
import { html, useState } from './libs.js';
import { BASES } from './convenio.js';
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
import { columnasNormativas, ordenIsoHold } from './normativo.js';

import { Banda } from './vista-percentiles.js';
import { BLOQUES_ASIM, agrupaPorSub } from './pages-asimetrias.js';
import { MIN_N_DEFAULT, quantile, bandFor, BANDS } from './percentiles.js';
import { cargarDatosComposite, perfilComposite } from './composite-perfil.js';
import { UMBRALES_DEFAULT } from './composite.js';
// 26/12/2026 — cada hallazgo pasa a decir si una repetición del test lo borraría. El suelo de ruido NO se calcula aquí: `refData` ya trae los dos
// mapas que `useRefData` computa una vez por test (`ruido` por columna y `ruidoAsim` de la asimetría), y el margen sale de la misma función que usa
// el gráfico de asimetrías. Dos definiciones de «se distingue del ruido» en la misma aplicación es justo lo que este proyecto lleva semanas quitando.
import { margenDe } from './asimetria-contexto.js';
import { claveRuido } from './ruido.js';
import { buildHash } from './rutas.js';
import { fmtDay } from './fechas.js';
import { dn, mismoTest } from './nombres.js';
import { patronesDeJugador } from './hallazgos.js';
import { leerBase } from './lectura-base.js';
import { veredictosDeSaltos } from './comparacion-saltos.js';
import { TablaCompensacionCapacidad } from './vista-compensacion.js';
import { MANIFESTACIONES_SALTO } from './catalogo.js';
import { deficitsHip, ultimaValoracion, valoracionPrevia, UMBRAL_ROM, GRADOS_ROM, bandaDeGrado } from './hip.js';
import { testHip, PERFIL_TOBILLO } from './hip-excel.js';
import { deficitsTobillo, textoTramos, redondea as redondeaCm, UMBRAL_TOBILLO, UMBRAL_ASIMETRIA_CM } from './tobillo.js';
import { deficitsAsimetriaNme, textoDiferencia, textoMayor, textoValorLado, TESTS_ASIMETRIA, defDeTest } from './nme-asimetrias.js';
import { defBanda, BANDAS_COHEN, textoSd } from './cohen.js';
// Qué grados de Cohen entran en Déficits. Decisión del usuario (3/12/2026), sabiendo el número: con ~20 asimetrías y 22 jugadores, solo HIGH marca al
// 17 % en cada variable y HIGH + MOD HIGH al 28 %; el criterio anterior (percentil ≤ 35) marcaba al 36 %.
const BANDAS_DEFICIT = ['alta', 'mod-alta'];
import { ratioIso, esHallazgoRatio, tramoDeRatio, ladoDelTramo, textoTramosRatio, variableRelativa, KNEE_ISO, ANKLE_ISO, RATIO_VERDE } from './iso-perimetros.js';

// «Latest» primero y por defecto en todas las pantallas (16/11/2026)
// 23/12/2026: copia local de `nf` sustituida por la compartida de util.js. Había DIECISIETE, con tres decimales por defecto distintos
// (0, 1 y 2) y tres comprobaciones distintas de «esto no es un número»: unas escribían «NaN» en pantalla y otras «—». El nombre y los
// decimales de esta pantalla se conservan; la implementación es una sola.
import { nf2 as nf } from './util.js';
const LADO = { L: 'Left', R: 'Right', S: '' };

// Déficits de un jugador: una fila por variable y lado cuyo percentil de rendimiento de La Liga sea ≤ umbral, más las asimetrías con percentil bajo
// (en asimetría, percentil bajo = asimetría grande). Lógica pura sobre lo ya calculado: no vuelve a decidir cómo se calcula un percentil.
// 25/11/2026 (fallo encontrado por el usuario): este bloque compara SIEMPRE contra toda La Liga, nunca contra la posición del jugador. Antes recibía la
// posición principal del jugador y se la pasaba a `columnasNormativas`, que entonces calculaba el percentil solo entre los de su posición. En los tests
// que pocos jugadores han hecho, esa muestra no llega al mínimo y la variable desaparecía de la lista **sin decir nada**, aunque su percentil de La Liga
// fuera 9. Además contradecía lo que dice la propia tarjeta («el mismo percentil que Normative Benchmarking») y la decisión 121. Ya no se pasa posición.
// Tres estados, los mismos del cuadro de asimetrías y con las mismas palabras: el hallazgo supera lo que una repetición podría cambiar, no lo supera,
// o no se sabe porque ese test no tiene datos de fiabilidad. Sin magnitud que juzgar (un hallazgo sin P50 de referencia) tampoco se sabe: no se
// inventa un «confirmado» por no tener con qué compararlo.
function fiabilidadDe(magnitud, ruido, confianza) {
  const margen = margenDe(ruido, confianza);
  if (!Number.isFinite(margen) || !Number.isFinite(magnitud)) return { margen: null, fiabilidad: 'sin-datos' };
  return { margen, fiabilidad: magnitud > margen ? 'fuera' : 'dentro' };
}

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
      // ¿Lo borraría una repetición del test? Para un déficit de percentil la pregunta NO es la de la asimetría: lo que se juzga es la DISTANCIA
      // al P50, porque si esa distancia cabe dentro de lo que una repetición puede mover, una repetición lo deja en el P50 o por encima. Por eso
      // el error típico que se usa es el de ESTA columna (`refData.ruido`), no el de la asimetría, que mide otra cosa. Aplicarle aquí el margen
      // de la asimetría sería repetir el error de concepto del 23/12 (MDC95 donde tocaba el margen de una sola medida).
      const fi = fiabilidadDe(Number.isFinite(p50) ? Math.abs(l.x.value - p50) : null, refData.ruido?.get(claveRuido(test.id, c.v.id, sd)), refData.confianza);
      out.push({ tipo: 'valor', test, variable: c.v, side: sd, value: l.x.value, date: l.x.date, from: l.x.from ?? l.x.date, unit: c.v.unit ?? '', ev, p50, vari: l.vari ?? null, variSd: l.variSd ?? null, variPuntos: null, ...fi });
    }
    // 3/12/2026 (decisión del usuario): la asimetría entra en Déficits por el GRADO DE COHEN —HIGH y MOD HIGH—, no por el percentil de asimetría,
    // que desaparece de todo el dashboard. Los tests de NME con criterio propio en diferencia absoluta (grados, centímetros, puntos) quedan fuera de
    // aquí: ya tienen su bloque propio más abajo, y entrar por los dos sitios sería el mismo hallazgo contado dos veces.
    if (c.evAsim && c.evAsim.suficiente && BANDAS_DEFICIT.includes(c.evAsim.banda) && !defDeTest(test)) {
      const act = asimDe(c, 'act'), ref = base === 'last' ? asimDe(c, 'prev') : c.asim;
      const variPuntos = Number.isFinite(act) && Number.isFinite(ref) ? Math.abs(act) - Math.abs(ref) : null;
      out.push({ tipo: 'asimetria', test, variable: c.v, side: null, value: Math.abs(c.asim), asimSigno: c.asim, L: c.lado.L?.x?.value ?? null, R: c.lado.R?.x?.value ?? null,
        date: c.lado.L?.x?.date ?? null, unit: esDiferenciaAbsoluta(c.v) ? unidadAsimetria(c.v) : '%', ev: c.evAsim, vari: null, variPuntos,
        // Aquí sí: lo que se juzga es el TAMAÑO de la asimetría contra el margen de la propia asimetría, igual que en el cuadro de métricas.
        ...fiabilidadDe(Math.abs(c.asim), refData.ruidoAsim?.get(claveRuido(test.id, c.v.id, 'ASIM')), refData.confianza) });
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
// ---- El COMPOSITE, primer bloque de Déficits (27/12/2026, pedido del usuario) ----
//
// Solo las cualidades POR DEBAJO DEL UMBRAL, con su puntuación: es lo que decidió al elegir entre las tres opciones. Las seis completas siguen en
// su propia pestaña; esta pestaña lista hallazgos, no inventarios, y repetir aquí las seis llenaría de verde la cabecera de una pantalla que se
// abre para ver lo que va mal.
//
// El umbral es el MISMO que el de la tabla de abajo —el que el usuario mueve en la barra—, y la base también. No se inventa un segundo criterio de
// «déficit» para la misma pantalla.
//
// La puntuación NO se recalcula aquí: sale de `perfilComposite`, la misma función que puntúa la pestaña del COMPOSITE desde que se extrajo. Si
// alguna vez el número de esta tabla no coincidiera con el de la ficha, sería un fallo; antes de la extracción ni siquiera habría sido posible
// compararlos, porque la única forma de obtener la puntuación era pintar la otra pantalla.
function PanelCompositeDeficits({ qs, umbral, base }) {
  if (!qs?.length) return null;
  const bajas = qs.filter((q) => q.estado === 'ok' && Number.isFinite(q.score) && q.score <= umbral).sort((a, b) => a.score - b.score);
  const sinDatos = qs.filter((q) => q.estado !== 'ok');
  if (!bajas.length && !sinDatos.length) return null;
  return html`<section class="deficits-composite">
    <h4 class="sec-titulo">COMPOSITE qualities below ${umbral}</h4>
    ${bajas.length
      ? html`<ul class="composite-lista">${bajas.map((q) => html`<li key=${q.id} class="composite-cual">
          <span class=${`band band-${BANDS[bandFor(q.score)].key} nu-ref-liga`} title=${`${BANDS[bandFor(q.score)].name} (P${BANDS[bandFor(q.score)].range})`}>${q.score}</span>
          <strong>${q.nombre}</strong>
          <span class="muted composite-n">${q.usadas} of ${q.total} variables</span>
        </li>`)}</ul>`
      : html`<p class="muted">No quality scores at or below ${umbral} with this basis.</p>`}
    ${sinDatos.length ? html`<p class="muted">Without a score: ${sinDatos.map((q) => q.nombre).join(' · ')}. A quality does not score when one of its critical variables is missing.</p>` : null}
  </section>`;
}

// `PanelVeredictosSalto` vivió aquí unas horas el 27/12/2026 y se retiró a petición del usuario: reempaquetaba en una lista lo que el cuadro
// «Compensation or capacity?» ya dice mejor en una tabla. Ese cuadro es ahora el cierre de Fast Dynamic Strength, más abajo.
// Los patrones, arriba del todo. Un patrón no sustituye a sus hallazgos —siguen cada uno en su test, más abajo—: dice que juntos pesan más.
function PanelPatrones({ patrones }) {
  if (!patrones?.length) return null;
  return html`<section class="deficits-patrones">
    <h4 class="sec-titulo">Findings that repeat</h4>
    <p class="muted">A finding that shows up in more than one place, on the same leg, is worth more attention than any of them on its own. Two
      different tests are enough; two variables of the same test are not, because they are largely the same measurement. Where a test has several
      asymmetries, they have to agree: all to one side, or at least two more to one side than the other. Which side to load first is a separate
      question, answered below.</p>
    <ul class="patrones-lista">${patrones.map((p) => html`<li key=${p.clave} class="patron">
      <p class="patron-cab"><span class=${`marca-banda pat-${p.tipo}${p.lado ? ` lado-${p.lado}` : ''}`} aria-hidden="true"></span><strong>${p.titulo}</strong>${p.lado ? html`<span class=${`patron-lado asim-${p.lado.toLowerCase()}`}>${p.lado === 'L' ? 'LEFT' : 'RIGHT'}</span>` : null}<span class="patron-n">${p.nTests} tests</span></p>
      <p class="muted">${p.texto}</p>
      <p class="muted patron-cuales">${[...new Set(p.hallazgos.map((h) => dn(h.test?.name)))].join(' · ')}</p>
    </li>`)}</ul>
  </section>`;
}

// Por qué lado cargar, zona por zona (28/12/2026).
//
// Esto NO es el panel de patrones con otro nombre, y la diferencia importa. Aquel contestaba «¿hay aquí un problema sistemático?» y para eso había
// que demostrarlo. Este contesta la pregunta práctica del usuario —por qué lado empezar la búlgara, dónde meter una serie más— donde equivocarse
// cuesta una serie. Por eso un solo hallazgo ya orienta, y por eso aparece el estado que faltaba: cuando los hallazgos se contradicen se dice que
// NO hay lado claro, en lugar de sacar dos avisos opuestos como hacía el patrón de zona que esto sustituye.
function PanelLadoPorZona({ lados }) {
  if (!lados?.length) return null;
  const chip = (l) => html`<span class=${`patron-lado asim-${l.lado.toLowerCase()}`}>${l.lado === 'L' ? 'LEFT' : 'RIGHT'}</span>`;
  return html`<section class="deficits-lados">
    <h4 class="sec-titulo">Which side to load first</h4>
    <p class="muted">Training orientation, not a diagnosis: which side to start on, or where to add a set. Getting it wrong costs one set, so a
      single finding is enough to lean on. Where the findings disagree, it says so instead of naming a side. Zones with nothing to say do not appear.</p>
    <ul class="lados-lista">${lados.map((l) => html`<li key=${l.zona} class=${`lado-zona est-${l.estado}`}>
      <p class="lado-cab">
        ${/* Mismo patrón que el panel de patrones: la clase de lado solo se añade cuando HAY lado. Sin lado claro el cuadrito no recibe color,
             y eso es deliberado: pintarlo sugeriría una pierna, que es justo lo que este estado existe para no hacer. El aspecto de ese caso lo
             da `est-mixto`, en el elemento de la lista. */ ''}
        <span class=${`marca-banda${l.lado ? ` lado-${l.lado}` : ''}`} aria-hidden="true"></span>
        <strong>${l.zona}</strong>${l.lado ? chip(l) : html`<span class="patron-lado muted">NO CLEAR SIDE</span>`}
      </p>
      <p class="muted">${l.texto}</p>
      <p class="muted patron-cuales">${[...new Set(l.hallazgos.map((h) => dn(h.test?.name)))].join(' \u00b7 ')}</p>
    </li>`)}</ul>
  </section>`;
}

function TablaDeficits({ filas, base }) {
  return html`<div class="table-wrap asim-test"><table class="deficits">
    <thead><tr><th scope="col" title="La Liga percentile in value rows; asymmetry grade in asymmetry rows. The grade follows Daniel Cohen's reports (NORMAL / MOD HIGH / HIGH against the La Liga mean and SD), not Cohen's d effect size.">Percentile / Grade</th><th scope="col">Variable</th><th scope="col">Side</th><th scope="col">Value</th><th scope="col">Asymmetry</th><th scope="col" title=${TIP_COMP[base]}>${rotuloComp(base)}</th><th scope="col">Date</th></tr></thead>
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
      // 27/12/2026, pedido del usuario: el nombre se escribe en TODAS las filas. Antes solo iba en la primera de cada variable y las demás se
      // leían por contexto; en una tabla con la fila de valor y la de asimetría seguidas, la segunda salía huérfana y había que mirar arriba.
      variable: dn(f.variable.name),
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
      grupoIni: i === 0, variable: 'knee ÷ ankle',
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
export async function cargarDatosDeficits(db, player, crudo = null) {
    // `crudo` es la lectura de base ya hecha por quien llama. Sin ella se lee aquí, igual que siempre: el botón de automatizar de la propuesta de
    // intervención llama sin nada y no se entera de este cambio.
    const { catalog, allSessions, players, records, positions, minN, anth } = crudo ?? await leerBase(db);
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
  // 28/12/2026 — UNA SOLA LECTURA DE LA BASE PARA LAS DOS COSAS. Esta pantalla tenía dos cargadores independientes y cada uno leía la base entera:
  // el suyo y el del bloque COMPOSITE que se añadió el 27/12. Medido con la base real, eso era una pasada de más sobre 3.383 sesiones.
  //
  // Siguen siendo dos cargadores distintos —el del COMPOSITE lee además los perfiles carga-velocidad y su configuración— pero ahora comparten la
  // lectura de las seis tablas comunes y se construyen EN PARALELO, así que esto no serializa nada: se quita trabajo, no se añade espera.
  //
  // `cargarDatosDeficits` conserva su firma de siempre para el botón de automatizar del informe, que llama sin la lectura previa.
  const { data: todo, error } = useLoad(async () => {
    const crudo = await leerBase(db);
    const [d, c] = await Promise.all([cargarDatosDeficits(db, player, crudo), cargarDatosComposite(db, player, null, crudo)]);
    return { d, c };
  }, [db, player.id, version]);
  const data = todo?.d ?? null, dcomp = todo?.c ?? null;
  if (error) return html`<p class="status fail">${error}</p>`;
  if (!data) return html`<p>Computing deficits…</p>`;
  const { catalog, refs, minN, hip, hipSesion, hipPrevia, tob, tobSesion, tobPrevia, asimNme } = data;
  const nAsimNme = (asimNme ?? []).reduce((n, b) => n + b.filas.length, 0);
  const deficits = calcularDeficits(data, { player, base, umbral });
  const { filas, sinMuestra, hipDef, tobDef, umbral: u } = deficits;
  // Las seis cualidades con la MISMA base que el resto de la pestaña. Los umbrales y pesos salen del ajuste del usuario, como en la ficha.
  const comp = dcomp ? perfilComposite({ data: dcomp, umbrales: { ...UMBRALES_DEFAULT, ...(dcomp.cfg?.umbrales ?? {}) }, pesos: dcomp.cfg?.pesos ?? {}, base }) : null;
  // Los veredictos del cuadro CMJ vs SL CMJ (27/12/2026). No se recalculan aquí: la función vive en `comparacion-saltos.js` y la usan también el
  // panel del CMJ y el informe, así que un veredicto no puede cambiar según la pantalla desde la que se mire. Solo se enseñan los cinco que el
  // usuario quiso ver fuera del cuadro (los tres amarillos y los dos rojos): el verde dice que no hay nada y «No SL CMJ» es una ausencia.
  const saltos = veredictosDeSaltos({ catalog, refs, playerId: player.id, minN });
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
  // 27/12/2026 — UNA SOLA PUERTA. Los patrones y la concordancia fuerza/perímetro salen juntos de `hallazgos.js`, que es también quien se los da a
  // la propuesta de intervención. Mientras cada pantalla se los montaba por su cuenta, Déficits leía tres fuentes de hallazgos e Intervención
  // una: las dos decían «sistemático» queriendo decir cosas distintas, y nada fallaba. La concordancia se calcula aquí una vez y se usa dos —el
  // aviso de arriba y la frase bajo la tabla—, así que no pueden discrepar.
  const { patrones, concordancias, lados } = patronesDeJugador({ data, deficits, playerId: player.id, base });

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
    ${/* 27/12/2026 — LO PRIMERO QUE SE LEE: los patrones. Petición del usuario: «que se identifiquen déficits que se repitan de forma sistemática
         y por tanto pasen a merecer mucha más atención que un déficit en concreto por separado». Va ARRIBA, antes de la lista, porque leer primero
         sesenta hallazgos sueltos y después descubrir que tres de ellos eran el mismo problema es el orden equivocado. No recalcula nada: lee las
         mismas `filas` que pinta la tabla. */ ''}
    <${PanelCompositeDeficits} qs=${comp?.qs ?? []} umbral=${u} base=${base} />
    <${PanelPatrones} patrones=${patrones} />
    <${PanelLadoPorZona} lados=${lados} />
    ${!bloques.length && !nNme
      ? html`<p class="muted">No variable of this player has a La Liga percentile at or below ${u} with this base, and there are no NME findings by clinical criterion or by between-leg difference. Only variables with a better/worse direction and with at least ${minN} players in the reference are considered.</p>`
      : bloques.map((b) => html`<${Plegable} key=${b.key} nivel="bloque" clase="asim-h-bloque" titulo=${b.nombre} extra=${`${b.grupos.reduce((n, g) => n + g.tests.length, 0)} test(s)`}>
        ${b.grupos.map((g) => html`<${Plegable} key=${g.g ?? '-'} nivel="sub" clase="asim-h-sub" titulo=${g.g ?? 'No manifestation'}>
          ${/* 27/12/2026 — EL BLOQUE «Compensation or capacity?» VA AQUÍ, al final de Fast Dynamic Strength, exactamente igual que en Asimetrías.
             Sustituye al panel «Bilateral vs single-leg jump» que se montó esta tarde: el usuario lo rechazó con razón —«la forma como se muestra
             la información no aporta respecto a la original»—, porque reempaquetaba en una lista lo que el cuadro ya dice mejor en una tabla.
             Es el MISMO componente que usa Asimetrías, no una copia: un veredicto no puede depender de en qué pantalla se mire. */ ''}
        ${g.tests.map((x) => html`<${Plegable} key=${x.test.id} nivel="test" clase="asim-h-test"
            titulo=${html`<strong>${dn(x.test.name)}</strong>${zName(x.test) ? html` <span class="muted">· ${zName(x.test)}</span>` : null}`}
            extra=${html`<a href=${x.href ?? href({ test: x.test, variable: x.grupos[0][0].variable })} onClick=${(e) => e.stopPropagation()}>ver test</a>`}>
            <${TablaDeficits} filas=${x.ratio ?? filasPercentil(x.grupos)} base=${base} />
            ${/* 30/11/2026, pedido del usuario: si la pierna menos fuerte es también la de menor perímetro en la mayoría de los perímetros del
                 segmento, se dice aquí, bajo la tabla de perímetros. Es una coincidencia de lado, no una causa: un perímetro no es masa muscular. */ ''}
            ${concordancias.filter((c) => c.testId === x.test.id).map((c) => html`<p key=${c.clave} class="deficit-concordancia">${c.texto}</p>`)}
          <//>`)}
        ${MANIFESTACIONES_SALTO[0] === g.g && saltos?.perfil ? html`<section class="asim-cierre">
          <h4 class="sec-titulo">Compensation or capacity?</h4>
          <p class="muted">The same measure in the bilateral jump and in the single-leg jump. The bilateral jump cannot separate the two possible
            causes of an asymmetry; the unilateral one supplies the other half.</p>
          <${TablaCompensacionCapacidad} player=${player} perfil=${saltos.perfil} minN=${minN} />
        </section>` : null}
        <//>`)}<//>`)}
    ${bloqueNme}
    ${/* 30/11/2026, pedido del usuario: «es un bloque únicamente de déficits, lo que está bien no se menciona». Lo que se exploró y salió bien se
         cuenta en el desplegable del final, no en el cuerpo de la lista. */ ''}
    <${Desplegable} titulo="What goes into this list and what does not">
      ${/* 30/11/2026, pedido del usuario: los criterios, todos juntos aquí y no repetidos encima de cada tabla. */ ''}
      <p class="muted"><strong>Criteria applied:</strong></p>
      <ul class="deficit-criterios">
        <li>By <strong>La Liga percentile</strong> equal to or below ${u} (the value in the box above), in every variable with a «better/worse» direction.</li>
        <li>By <strong>Daniel Cohen’s asymmetry grade</strong>: <strong>HIGH</strong> asymmetries (above the La Liga mean + 1 SD in that same variable) and <strong>MOD HIGH</strong> ones (between mean + 0,5 SD and mean + 1 SD) are included. It replaces the asymmetry percentile, which is no longer computed on any screen: measured on simulated teams, the two rules gave the same verdict in 96 % of players, and Cohen’s band puts the cut-off where it is useful (it flags 28 % of the team in each variable, against 36 % for percentile ≤ 35). The player being assessed is part of that mean, as in Cohen’s reports.</li>
        ${asimNme?.filter((b) => b.fecha).map((b) => html`<li key=${b.test.id}>By <strong>difference between legs</strong> in ${dn(b.test.name)} · assessment of ${fmtDay(b.fecha)}: ${b.def.umbral} ${b.def.unidad} or more, as an absolute difference and not as a percentage.</li>`)}
        ${hip && hipSesion ? html`<li>By <strong>clinical criterion</strong> · assessment of ${fmtDay(hipDef.fecha)}: positive impingement and a joint range of ${UMBRAL_ROM} or more.${hipDef.filas.length ? '' : ` There were none this time: ${hipDef.explorado} measurement(s) examined, all below the criterion.`}</li>` : null}
        ${tob && tobSesion ? html`<li><strong>Weight-bearing ankle dorsiflexion</strong> · assessment of ${fmtDay(tobDef.fecha)}: below ${UMBRAL_TOBILLO} cm.${tobDef.filas.length ? '' : ` There were none this time: both legs at ${UMBRAL_TOBILLO} cm or more.`}</li>` : null}
        ${ratio ? html`<li><strong>Ratio knee ÷ ankle</strong> (Personal Average of both tests): legs in orange or red are included. ${textoTramosRatio()}. These are your own reading cut-offs, not published normative values.${hallazgosRatio.length ? '' : ' No leg falls outside the zone this time.'}</li>` : null}
      </ul>
      ${hip && hipSesion && !hipDef.filas.length && hipDef.nota ? html`<p class="hip-nota"><strong>Note from the hip assessment:</strong> ${hipDef.nota}</p>` : null}
      ${tob && tobSesion && !tobDef.filas.length && tobDef.nota ? html`<p class="hip-nota"><strong>Note from the ankle assessment:</strong> ${tobDef.nota}</p>` : null}
      ${sinMuestra.length ? html`<p class="muted">${sinMuestra.length} variable(s) could not be assessed because the sample is too small and are not on the list: ${sinMuestra.map((x) => `${dn(x.test.name)} · ${dn(x.variable.name)}${x.side === 'S' ? '' : ` (${LADO[x.side]})`} (N = ${x.n}, minimum ${x.minN})`).join(' · ')}.</p>` : null}
      <p class="muted">Every test with data for the player is walked through, and every one of its visible variables, with the value of the chosen basis (Latest, Personal Average or Personal Best) and the same La Liga percentile the «Normative Benchmarking» panel of that test shows: it is the same calculation function, not a copy.</p>
      <p class="muted">The «${rotuloComp(base)}» column is the same comparison the «Normative Benchmarking» panel shows: the value of the latest session against the chosen basis and, with «Latest», against the previous valid session. In asymmetry rows the change is in points of that asymmetry’s unit, not as a percentage of variation.</p>
      <p class="muted">The list is organised by <strong>blocks</strong>, just like «Asimetrías»: block → subcategory → test, and within each test the variables follow the catalogue order, with left, right and the asymmetry one after another. That way you see at a glance where the deficits concentrate, instead of mixing ankle with hip in percentile order. Variables are listed by side (each leg separately) and, on top of that, the asymmetries: in those, the Cohen grade says how far that difference between legs falls outside what is normal in your team.</p>
      <p class="muted"><strong>Every table has the same seven columns</strong> (30/11/2026): percentile, variable, side, value, asymmetry, ${rotuloComp(base)} and date. What changes between criteria is which columns have content, not where each thing sits. In the <strong>percentile</strong> the circle carries its number; in the <strong>asymmetries</strong> it carries the grade written out (MOD HIGH or HIGH) and, in the tooltip, how many standard deviations from the La Liga mean it sits; in findings by <strong>clinical criterion</strong> (hip and weight-bearing ankle dorsiflexion) there is no percentile to put, so the circle carries only the criterion’s colour and the grade or the measurement is read in «Value»; in findings by <strong>difference between legs</strong> there is neither percentile nor colour, and the column is left with a dash. The <strong>asymmetry goes in its own row</strong>, with the word «Asymmetry» in the side column and in the colour of the <strong>better</strong> side: in strength, the stronger one; in mobility, the one with better mobility, which is the one with the lower number.</p>
      <p class="muted"><strong>NME goes in a single block</strong>, with its two groups (Flexibility and Range of Motion) and <strong>each test only once</strong>. One and the same test can produce a finding by more than one criterion at a time —the Jurdan, for instance, by low percentile and by difference between legs— and since 30/11/2026 they all go <strong>one after another in a single table</strong>, not one table per criterion. What tells each row apart is its circle: with a number when there is a La Liga percentile, colour only when the finding comes by clinical criterion or by the ratio, and with a dash when it comes by difference between legs.</p>
      <p class="muted">What was examined and produced <strong>no</strong> finding is not listed: this is a list of deficits. If a hip or ankle assessment came out clean, it is said above, in the criteria, and it takes no room in the table.</p>
      <p class="muted">In tests whose measurement is an <strong>external load</strong> —the iso-holds and all the RM ones— only the <strong>%BW</strong> is listed: kilos cannot be compared between players of different size, and the MVIC iso-push, the %PIMA and the estimated 1RM are all computed from that same load, so they would be the same deficit counted several times. The test’s asymmetry still appears: it comes from the %BW and is the same as the one from the kilos.</p>
      <p class="muted">The <strong>hip examination</strong> (NME) is assessed separately and by clinical criterion, not by percentile: <strong>positive impingements</strong> are included, and any <strong>joint range equal to or above ${UMBRAL_ROM}</strong> on your own scale (${GRADOS_ROM.map((g) => `${g.valor} = ${g.etiqueta.toLowerCase()}`).join(', ')}). In the <strong>rotations</strong> the origin of the deficit is noted according to the posture it was examined in: supine, joint involvement; prone, muscular origin. Hip flexion and the Bent Knee Over carry no origin note. The <strong>latest assessment</strong> is always the one looked at, with its date, regardless of the Latest / Personal Average / Personal Best selector: a clinical grade is one day’s snapshot, not a mean.</p>
      <p class="muted"><strong>Weight-bearing ankle dorsiflexion</strong> (NME) also goes by criterion: each leg <strong>below ${UMBRAL_TOBILLO} cm</strong> is included, and the <strong>asymmetry from ${UMBRAL_ASIMETRIA_CM} cm</strong> of difference between the two (in centimetres, not as a percentage). Colour: ${textoTramos()}.</p>
      <p class="muted">The <strong>NME asymmetries</strong> go as an absolute difference, not as a percentage: ${TESTS_ASIMETRIA.filter((d) => d.umbral !== null).map((d) => `${d.titulo}, ${d.umbral} ${d.unidad} or more`).join('; ')}. The Toe-Touch does not enter (it has no two legs) and the hip is shown in the Asimetrías section but governs nothing here: there is no agreed threshold.</p>
      <p class="muted">Left out: variables with no «better/worse» direction (there the percentile only says where it falls in La Liga, not whether it is good or bad), those that do not reach the minimum of ${minN} players in the reference, values the player does not have on that basis, and archived tests, variables marked as excluded in the Catálogo (by default the Nordic’s Torque and Force/RFD at 100 ms) and the absolute measure when its weight-relative counterpart exists with data (only the relative one is listed). The reference never includes the player themselves or synthetic data.</p>
    <//>
  <//>`;
}
