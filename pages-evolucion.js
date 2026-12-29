// pages-evolucion.js — fase 5a: resultados del jugador por bloque, gráfico de evolución (G1), asimetría (G5) y gestión de sesiones.
// 24/12/2026: este fichero tenía 691 líneas y dependía de 54 módulos, el peor número del dashboard. Se ha repartido por responsabilidad en
// `evolucion-formato.js`, `grafico-config.js`, `sesiones-edicion.js` y `alta-manual-ui.js`. Aquí queda lo que de verdad es esta pantalla:
// el cálculo de la serie de una variable, el panel de un test y la ficha del jugador por bloques. Ningún cambio de comportamiento.
import { html, useState, useMemo } from './libs.js';
import { useApp } from './context.js';
import { Card, Desplegable, useLoad, agruparFiltros, SelectorVariable } from './componentes.js';
import { fmtDay } from './fechas.js';
import { LOAD_VARIABLE_NAMES } from './catalogo-definicion.js';
import { admiteAltaManual } from './alta-manual.js';
import { escalaDe, ESCALA_TOBILLO } from './hip.js';
import { GRUPOS_NME } from './catalogo-definicion.js';
import { admiteTexto } from './ely.js';
import { PanelEly, PanelToeTouch } from './pages-ely.js';
import { PanelCadera, PanelTobillo } from './pages-hip.js';
import { listCatalog } from './catalogo.js';
import { AsimetriaMetricas, LeyendaAsimetria } from './asimetria-metricas.js';
import { contextoAsimetria, nivelDe, referenciaDe, MIN_JUGADORES } from './asimetria-contexto.js';
import { asimetriaCohen } from './percentiles.js';
import { findPremier } from './premier.js';
import { estiloRef, rotuloRef } from './convenio.js';
import { puertaPara } from './excentrica.js';
import { replaceQuery, buildHash } from './rutas.js';
import { Migas, KEEP } from './navegacion.js';
import { NotaRelativa } from './vista-plantilla-variable.js';
import { RelacionTest, OrzTest, RatioTest } from './pages-relaciones.js';
import { PanelPerimetros, PanelRatioIso } from './pages-isoperim.js';
import { esIsoConPerimetros } from './iso-perimetros.js';
import { expandRelative, isViewable, hasData, orderVars, isRelative, defaultVar, prefiereRsi, variableDefectoDe } from './relativos.js';
import { PercentilesPanel, useRefData, refContext } from './vista-percentiles.js';
import { positionOnDate } from './posiciones.js';
import { withReferenceWeights } from './relaciones.js';
import { isAsymVariable, esDiferenciaAbsoluta, unidadAsimetria } from './catalogo.js';
import { Deficits } from './pages-deficits.js';
import { PropuestaIntervencion } from './pages-intervencion.js';
import { CompositeProfile } from './pages-composite.js';
import { PerfilPosicionPanel } from './pages-perfil-posicion.js';
import { LoadMonitoring } from './pages-fatiga.js';
import { PanelAsimetrias } from './pages-asimetrias.js';
// 29/12/2026 — pestaña «Testing timeline»: cuándo se midió por última vez cada test de este jugador y cuáles no se le han hecho nunca.
import { HistoricoTests } from './vista-historico-tests.js';
import { BloquesCohenCmj } from './pages-cohen.js';
import { buildSeries, personalAverage, personalBestFor, currentResult, asymmetrySeries, asymmetryValueSeries } from './evolucion.js';
import { playerLabel } from './jugadores.js';
import { findNatera, NATERA_HEX } from './natera.js';
import { PAL, colorLado, modoGraficos } from './colores.js';
import { rangoGlobal, ejeLongitudinal } from './percentiles.js';
import { RadarPanel } from './pages-radar.js';
import { Angulos } from './pages-angulos.js';
import { NormativeBenchmarking } from './pages-normativo.js';
import { NormativoUnificado, parejaNormativa } from './pages-normativo-unificado.js';
import { dn, mismoTest } from './nombres.js';
import { candidatas } from './asimetrias.js';
import { lecturaPiernas } from './cambio.js';
import { esConfundida, cambioTecnica, fraseCambio } from './confusores.js';
import { AltaManualCarga, AltaManualResultado } from './pages-alta-manual.js';
import { varLabel } from './evolucion-formato.js';
import { nf2 as nf } from './util.js';
import { Grafico, asymConfig, lineConfig } from './grafico-config.js';
import { TablaSesiones } from './sesiones-edicion.js';

function CompararPanel({ variable, sides, series, cmp, setCmp, stats }) {
  const side = sides.includes(cmp.side) ? cmp.side : sides[0];
  const pts = series[side].valid;
  const pa = pts.find((p) => p.sessionId === cmp.a), pb = pts.find((p) => p.sessionId === cmp.b);
  const u = variable.unit ? ` ${variable.unit}` : '';
  const lbl = (p) => `${fmtDay(p.date)}${p.time ? ' ' + p.time : ''} · ${nf(p.value)}${u}`;
  const sideName = { L: 'Left', R: 'Right', S: 'Value' };
  let ant = null, pos = null;
  if (pa && pb && pa.sessionId !== pb.sessionId) [ant, pos] = (pa.date + pa.time) <= (pb.date + pb.time) ? [pa, pb] : [pb, pa];
  const sgn = (x) => (x > 0 ? '+' : x < 0 ? '−' : '') + nf(Math.abs(x));
  // Diferencia en valor y en porcentaje sobre la referencia. El porcentaje no se da si la referencia es 0 (sería una división por cero).
  const dif = (ref) => (ref == null || pos == null ? null : { d: pos.value - ref, pct: ref === 0 ? null : ((pos.value - ref) / Math.abs(ref)) * 100 });
  const celda = (x) => (x === null ? '—' : `${sgn(x.d)}${u}${x.pct === null ? '' : ` (${x.pct > 0 ? '+' : x.pct < 0 ? '−' : ''}${nf(Math.abs(x.pct), 1)} %)`}`);
  const st = stats?.[side] ?? null;
  const vPA = st?.pa?.defined ? st.pa.value : null;
  const vPB = st?.pb?.defined ? st.pb.value : null;
  return html`<section class="comparar"><h4 class="sec-titulo">Compare two measurements</h4>
    <${Desplegable} titulo="How to compare two points"><p class="muted">Click two points on the chart (on the same side) or pick them here. The panel shows the difference between the two measurements and, on top of that, the later measurement against this player’s Personal Average and Personal Best in this variable and on this side, computed from the valid sessions of the chosen period and protocol.</p><//>
    <div class="filters">
      ${sides.length === 2 ? html`<label>Lado <select value=${side} onChange=${(e) => setCmp({ side: e.target.value, a: null, b: null })}>${sides.map((sd) => html`<option key=${sd} value=${sd}>${sideName[sd]}</option>`)}</select></label>` : null}
      <label>Measurement A <select value=${cmp.a ?? ''} onChange=${(e) => setCmp({ side, a: e.target.value ? Number(e.target.value) : null, b: cmp.b })}><option value="">Choose…</option>${pts.map((p) => html`<option key=${p.sessionId} value=${p.sessionId}>${lbl(p)}</option>`)}</select></label>
      <label>Measurement B <select value=${cmp.b ?? ''} onChange=${(e) => setCmp({ side, a: cmp.a, b: e.target.value ? Number(e.target.value) : null })}><option value="">Choose…</option>${pts.map((p) => html`<option key=${p.sessionId} value=${p.sessionId}>${lbl(p)}</option>`)}</select></label>
      ${cmp.a != null || cmp.b != null ? html`<button type="button" class="secondary" onClick=${() => setCmp({ side, a: null, b: null })}>Clear selection</button>` : null}
    </div>
    ${pa && pb && pa.sessionId === pb.sessionId ? html`<p class="status warn">Pick two different measurements.</p>` : null}
    ${ant ? html`
      <div class="table-wrap"><table class="comparar-tabla"><caption>${dn(variable.name)}${sides.length === 2 ? ` · ${sideName[side]}` : ''}: ${fmtDay(ant.date)} → ${fmtDay(pos.date)}</caption><tbody>
        <tr><th scope="row">Earlier measurement</th><td>${fmtDay(ant.date)}${ant.time ? ' ' + ant.time : ''}</td><td class="num">${nf(ant.value)}${u}</td></tr>
        <tr><th scope="row">Later measurement</th><td>${fmtDay(pos.date)}${pos.time ? ' ' + pos.time : ''}</td><td class="num">${nf(pos.value)}${u}</td></tr>
        <tr class="grupo-ini"><th scope="row">Difference (${fmtDay(pos.date)}) vs (${fmtDay(ant.date)})</th><td class="muted">later − earlier</td><td class="num">${celda(dif(ant.value))}</td></tr>
        <tr><th scope="row">Difference (${fmtDay(pos.date)}) vs Personal Average</th><td class="muted">${vPA === null ? (st?.pa?.reason ?? 'no Personal Average') : `Personal Average = ${nf(vPA)}${u}`}</td><td class="num">${celda(dif(vPA))}</td></tr>
        <tr><th scope="row">Difference (${fmtDay(pos.date)}) vs Personal Best</th><td class="muted">${vPB === null ? (st?.pb?.reason ?? 'no Personal Best') : `Personal Best = ${nf(vPB)}${u}${st.pb.date ? ` · ${fmtDay(st.pb.date)}` : ''}`}</td><td class="num">${celda(dif(vPB))}</td></tr>
      </tbody></table></div>` : null}
  </section>`;
}


// Todo lo que depende de UNA variable: sus series por lado, las referencias elegidas y el eje vertical. El gráfico grande y cada miniatura de la
// rejilla «All variables» llaman a esta MISMA función (14/12/2026, pedido del usuario), para que una miniatura no pueda decir algo distinto del
// gráfico que se abre al pulsarla. El cuerpo es el que vivía dentro del componente: no cambia ninguna cuenta, solo deja de estar escrita dos veces.
export function calculoVariable({ variable, sessions, f, catalog, test, refData, playerId, positionId, posNombre, chosen }) {
    const sides = variable.sides === 'LR' ? ['L', 'R'] : ['S'];
    const series = Object.fromEntries(sides.map((sd) => [sd, buildSeries(sessions, variable.id, sd, f)]));
    const stats = Object.fromEntries(sides.map((sd) => [sd, { pa: personalAverage(series[sd].valid), pb: personalBestFor(sessions, variable, sd, f) }]));
    // Variable relativa (BW/SW): la Premier League solo publica valores absolutos (N), así que su zona se calcula con el valor absoluto equivalente del jugador.
    const srcVar = isRelative(variable) ? catalog.variables.find((x) => x.id === variable.formula.operands[0]) : null;
    const ctx = refData ? refContext({ refData, test, variable, sides, filters: f, playerId, positionId, srcVar }) : null;
    // Referencias de Natera (solo Peak Force relativo de los Run-Specific Iso-Push): tres marcas opcionales, con los colores de sus bandas.
    const nat = findNatera(test, variable);
    const NAT_OPTS = nat ? [['natNormal', 'Natera Normal', [4, 4], 2, NATERA_HEX.normal, nat.normal], ['natGood', 'Natera Good', [4, 4], 2, NATERA_HEX.good, nat.good], ['natExcellent', 'Natera Excellent', [4, 4], 2, NATERA_HEX.excellent, nat.excellent]] : [];
    // 23/12/2026: color, trazo y jerarquía salen de `convenio.js`. Aquí solo se elige el grosor base de ESTE gráfico. Antes esta lista daba
    // a P75 La Liga el trazo «2 3» y dibujaba la mediana de la Premier CONTINUA, igual que la de La Liga: dos referencias distintas con el
    // mismo dibujo, separadas solo por el color.
    const ESCALA_EVO = 2;
    // 23/12/2026, segunda corrección: el REMATE viaja con el trazo. El punteado del convenio es «0.1 9» CON remate redondo —un trazo de 0,1
    // que el remate convierte en un punto—. Al traer el convenio a este cuadro se trajo el trazo y no el remate, y en lienzo un trazo de 0,1
    // con remate plano no pinta casi nada: el P50 de la Premier y el P50 por posición se volvieron invisibles. Lo vio el usuario, no las pruebas.
    const REF_OPTS = ['p50', 'p50pos', 'p75', 'p75pos', 'premier50', 'premier75']
      .map((k) => { const e = estiloRef(k, ESCALA_EVO); return [k, rotuloRef(k, posNombre), k, e.dash ?? [], e.w, e.color, e.cap]; });
    // 24/12/2026: la línea del PROPIO JUGADOR se quedó fuera de la unificación del 23/12. Las seis referencias de arriba ya sacaban trazo,
    // grosor y remate del convenio, pero su Personal Average seguía con un «[6, 4]» y un grosor «2» escritos aquí a mano, así que la misma
    // serie se dibujaba distinta en este gráfico que en el radar, el COMPOSITE y los percentiles. El rótulo también sale ya del convenio.
    // El COLOR no: en una variable por lados manda la regla de los lados (azul izquierda, naranja derecha), que es anterior y más fuerte.
    const ePa = estiloRef('pa', ESCALA_EVO);
    const paOpts = sides.map((sd) => ['pa' + sd, variable.sides === 'LR' ? `${ePa.rotulo} (${sd})` : ePa.rotulo, ePa.dash ?? [], ePa.w, variable.sides === 'LR' ? colorLado(sd) : PAL.texto, stats[sd].pa.defined ? stats[sd].pa.value : null, ePa.cap]);
    const opts = [...REF_OPTS.map(([k, label, , dash, w, color, cap]) => [k, label, dash, w, color, ctx?.lines[k] ?? null, cap]), ...NAT_OPTS, ...paOpts];
    const refLines = opts.filter(([k, , , , , v]) => chosen.includes(k) && v != null).map(([k, label, dash, w, color, v, cap]) => ({ k, label, value: v, dash, w, color, cap }));
    // Escala del gráfico (26/11/2026, pedido del usuario): el eje abarca el MÍNIMO y el MÁXIMO registrados en toda la base de datos para esta variable,
    // no solo los de este jugador. Con el eje ajustado a sus datos, una subida del 2 % llenaba la pantalla y parecía un cambio enorme. Si la variable no
    // tiene rango global (un solo valor en toda la base), se vuelve al comportamiento anterior. Las referencias dibujadas siempre caben: si alguna se sale
    // del rango global, el eje se amplía hasta ella.
    // 29/11/2026: la cuenta del eje pasa a `ejeLongitudinal` (percentiles.js), con sus pruebas. Aquí solo se le dan los datos; la regla es la misma para
    // TODOS los tests, incluidos los de NME, porque es una sola función y esta pantalla es la única que dibuja este gráfico.
    const all = sides.flatMap((sd) => [...series[sd].valid, ...series[sd].excluded].map((p) => p.value)).concat(refLines.map((r) => r.value));
    const global = refData ? rangoGlobal(refData.sessions, variable, Object.fromEntries(refData.players.map((p) => [p.id, p]))) : { defined: false }; // refData llega un instante después
    const eje = ejeLongitudinal({ global, valores: all });
    // 14/12/2026, pedido del usuario: en una variable de asimetría el eje se centra en el cero. Con el rango global tal cual el cero caía a una
    // altura cualquiera (en la captura del usuario, al 46 %) y un 6 % de la izquierda no ocupaba lo mismo en pantalla que un 6 % de la derecha,
    // que es justo la comparación que el gráfico tiene que permitir. Se toma el extremo más lejano y se espeja: la escala no se encoge, se equilibra.
    const simetrico = isAsymVariable(variable) && Number.isFinite(eje.min) && Number.isFinite(eje.max);
    const medio = simetrico ? Math.max(Math.abs(eje.min), Math.abs(eje.max)) : null;
    const yMin = simetrico ? -medio : eje.min, yMax = simetrico ? medio : eje.max; // mismo eje para ambos lados
  // 16/12/2026, pedido del usuario: margen de medida de ESTA variable, para dibujar la banda de ruido en las asimetrías. Sale del mapa que
  // `useRefData` calcula una vez por test a partir de las parejas de sesiones próximas de toda la plantilla. `null` cuando no hay parejas
  // suficientes: un hueco es honesto, una banda inventada no. Se mide sobre el lado único de la variable, que es como se guarda la asimetría.
  const ruidoVar = refData?.ruido?.get(`${test?.id}.${variable.id}.S`) ?? null;
  const margenRuido = Number.isFinite(ruidoVar?.margen) ? ruidoVar.margen : null;
  return { sides, series, stats, srcVar, ctx, opts, refLines, yMin, yMax, margenRuido, ruidoVar };
}

// Rejilla «All variables» (14/12/2026, pedido del usuario): una miniatura por variable CON DATO, todas con los mismos filtros y las mismas
// referencias que el gráfico grande, porque las tres cosas salen de `calculoVariable`. Al pulsar el nombre de una, esa variable pasa a ser la
// de la pantalla y se vuelve al gráfico grande, que es el detalle que ya existía. En miniatura se quitan leyenda y rótulos de los ejes: con 21
// paneles esa tinta solo estorba. El eje vertical SÍ se conserva tal cual (rango global de la base), que es lo que hace comparables las formas.
function RejillaVariables({ vars, sessions, f, catalog, test, refData, playerId, positionId, posNombre, chosen, claveBase, elegir }) {
  return html`<div class="rejilla-variables">
    ${vars.map((v) => {
      const c = calculoVariable({ variable: v, sessions, f, catalog, test, refData, playerId, positionId, posNombre, chosen });
      const hay = c.sides.some((sd) => c.series[sd].valid.length);
      return html`<div class="mini" key=${v.id}>
        <button type="button" class="mini-abrir" onClick=${() => elegir(v.id)} title=${`Open ${varLabel(v)} in detail`}>${varLabel(v)}</button>
        ${hay
          ? html`<${Grafico} deps=${[claveBase, 'mini', v.id, c.refLines.map((r) => r.k + r.value).join()]} nombre=${`evolucion-${v.name}`}
              label=${`Evolución de ${dn(v.name)}: ${c.sides.map((sd) => `${c.series[sd].valid.length} sesiones`).join(', ')}`}
              build=${(col) => { const cfg = lineConfig(col, { sides: c.sides, series: c.series, unit: v.unit, yMin: c.yMin, yMax: c.yMax, refLines: c.refLines, asimetria: isAsymVariable(v), margenRuido: c.margenRuido });
                cfg.options.plugins.legend.display = false; cfg.options.scales.x.ticks.display = false; cfg.options.scales.y.ticks.display = false;
                if (cfg.options.scales.y.title) cfg.options.scales.y.title.display = false;
                return cfg; }} />`
          : html`<p class="muted">No valid sessions in the period.</p>`}
      </div>`;
    })}
  </div>`;
}

function PanelTest({ player, test, catalog, sessions, todas = [], omitted = {}, reload, q, setQ, positions = [], positionId = null }) {
  const refData = useRefData(test);
  // 6/12/2026 (pedido del usuario): CMJ y SL CMJ comparten UN SOLO cuadro Normative Benchmarking, el mismo en los dos tests. Hace falta también la
  // referencia del test compañero; el hook se llama SIEMPRE (con null en el resto de tests, donde no carga nada) porque no puede ir dentro de un `if`.
  const pareja = parejaNormativa(test, catalog);
  const refDataOtro = useRefData(pareja?.otro ?? null);
  const [cmp, setCmp] = useState({ varId: null, side: null, a: null, b: null });
  const protocols = catalog.protocols.filter((p) => p.testId === test.id);
  const vars = orderVars(catalog.variables.filter((v) => v.testId === test.id && isViewable(v) && hasData(v, sessions)));
  const proto = q.p ?? 'all';
  const from = q.from ?? '', to = q.to ?? '';
  const variable = vars.find((v) => String(v.id) === String(q.v)) ?? defaultVar(vars, sessions, prefiereRsi(test, catalog), variableDefectoDe(test));
  if (!variable) return html`<p class="muted">This test has no variables with data.</p>`;
  const varOpts = vars.map((v) => ({ id: v.id, label: varLabel(v) }));
  const protocolId = proto === 'all' ? undefined : proto === 'none' ? null : Number(proto);
  const f = { from: from || null, to: to || null, protocolId };
  const posNombre = positions.find((p) => p.id === positionId)?.name;
  // Por defecto: P50 La Liga y P50 Premier League. «none» = ninguna marcada.
  // 13/12/2026, petición del usuario: de partida solo P50 La Liga. La Premier sigue estando, pero hay que marcarla.
  const chosen = q.rl === undefined ? ['p50'] : String(q.rl).split(',').filter((x) => x && x !== 'none');
  const rejilla = q.rejilla === '1'; // 14/12/2026: ver todas las variables a la vez, con estos mismos filtros
  // El cálculo de la variable seleccionada sale de `calculoVariable`, la misma función con la que se dibuja cada miniatura de la rejilla.
  const { sides, series, stats, srcVar, ctx, opts, refLines, yMin, yMax, margenRuido } = calculoVariable({ variable, sessions, f, catalog, test, refData, playerId: player.id, positionId, posNombre, chosen });
  const abs = srcVar ? (() => { const ser = Object.fromEntries(sides.map((sd) => [sd, buildSeries(sessions, srcVar.id, sd, f)])); return { variable: srcVar, stats: Object.fromEntries(sides.map((sd) => [sd, { pa: personalAverage(ser[sd].valid), pb: personalBestFor(sessions, srcVar, sd, f) }])), current: Object.fromEntries(sides.map((sd) => [sd, currentResult(ser[sd].valid)])) }; })() : null;
  // 24/12/2026 — ¿ESTE CAMBIO ES DEL JUGADOR O DE CÓMO SALTÓ? Cohen y cols. (Aspetar), textual: «consider EPV and CMD trends when
  // interpreting trends in EDRFD». En las variables EXCÉNTRICAS, la profundidad del contramovimiento y la velocidad de bajada mueven el
  // número por su cuenta: en la base del usuario la profundidad correlaciona con la EDRFD a rho = −0,48, y al descontar las parejas en las
  // que la técnica cambió, el suelo de ruido de la EDRFD cae de 97,9 a 55,3 N/s/kg. Casi la mitad del «ruido» era técnica.
  // Este es el sitio porque es donde se lee la tendencia: el gráfico ya dibuja la banda de ruido, y esta frase dice cuándo esa banda no
  // basta para creerse el cambio. Sale SOLO entre las dos últimas sesiones del gráfico y SOLO si un confusor se movió más que su propio
  // margen de medición; cuando no, no se escribe nada, porque una frase que aparece siempre deja de leerse. Los márgenes se calculan una
  // vez por test en `useRefData` y aquí solo se leen. Toda la lógica y las frases viven en confusores.js, con sus pruebas.
  const avisoConfusor = (() => {
    if (!esConfundida(variable) || !refData?.confusores?.length) return null;
    const puntos = sides.flatMap((sd) => series[sd]?.valid ?? []).sort((a, b) => (a.date + (a.time ?? '')).localeCompare(b.date + (b.time ?? '')));
    const ids = [...new Set(puntos.map((p) => p.sessionId))];
    if (ids.length < 2) return null;
    const porId = new Map((sessions ?? []).map((s) => [s.id, s]));
    const antes = porId.get(ids[ids.length - 2]), despues = porId.get(ids[ids.length - 1]);
    if (!antes || !despues) return null;
    return fraseCambio(variable, cambioTecnica(antes, despues, refData.confusores, refData.margenesConf ?? {}));
  })();
  // Asimetrías del test (13/11/2026, pedido por el usuario): entran tanto las variables por lados (asimetría calculada) como las variables de asimetría
  // que VALD ya trae calculadas (CMJ, Hop, Drop Jump: un valor con signo). Se eligen con un selector propio, independiente de la variable de la página.
  // 24/12/2026: esta lista se construía por su cuenta y NO miraba `excluirAsimetrias`, la casilla del Catálogo que la pantalla de Asimetrías sí
  // respeta desde siempre. Dos listas para la misma pregunta: al retirar la asimetría cruda del aterrizaje del SL CMJ, desapareció de una pantalla
  // y siguió apareciendo en la otra, con su grado. Ahora las dos salen de `candidatas`, que es donde está escrito qué variable tiene asimetría.
  const asimVars = orderVars(candidatas(test, catalog).filter((v) => isViewable(v) && hasData(v, sessions)));
  const asimSerie = (v) => (v.sides === 'LR' ? asymmetrySeries(sessions, v.id, { ...f, diff: esDiferenciaAbsoluta(v) }) : asymmetryValueSeries(sessions, v.id, f));
  const asimCon = asimVars.map((v) => ({ v, serie: asimSerie(v) })).filter((x) => x.serie.length);
  // Por defecto, la asimetría de la variable seleccionada arriba (si la tiene); si no, la primera del test. Una vez elegida una en el selector, manda ella.
  const asimSel = asimCon.find((x) => String(x.v.id) === String(q.va)) ?? asimCon.find((x) => x.v.id === variable.id) ?? asimCon[0] ?? null;
  // La lectura pierna a pierna de la ÚLTIMA comparación de la asimetría que se está mirando. Necesita los dos lados, así que no existe para las
  // variables de asimetría que VALD ya trae calculadas: ahí el fichero da el porcentaje y no los valores de cada pierna.
  const lecturaPiernasAsim = (() => {
    const v = asimSel?.v, serie = asimSel?.serie ?? [];
    if (!v || isAsymVariable(v) || serie.length < 2) return null;
    const r = refData?.ruidoAsim?.get(`${test.id}.${v.id}.ASIM`) ?? null;
    return lecturaPiernas({ antes: serie[serie.length - 2], despues: serie[serie.length - 1], direction: v.direction ?? null,
      unidad: v.unit ?? '', mdc: Number.isFinite(r?.mdc95) ? r.mdc95 : null, nombreTest: `The ${dn(test.name)}` });
  })();
  // 23/12/2026 — EL CONTEXTO DE LAS ASIMETRÍAS. Dos capas detrás de la barra del jugador: el suelo de ruido (¿se distingue del error de
  // medición?) y la distribución de la plantilla (¿es grande entre mis jugadores?). Las dos salen de `asimetria-contexto.js`, que es el
  // único sitio donde se definen, y la segunda se gradúa con la MISMA banda de Cohen que usan las tablas.
  const ctxAsimOf = (v) => {
    if (!v || !refData) return null;
    const puerta = puertaPara(test, catalog.variables, refData.umbralesExc ?? {});
    return contextoAsimetria({ sessions: refData.sessions, variable: v, players: Object.fromEntries((refData.players ?? []).map((pl) => [pl.id, pl])),
      basis: 'pa', protocolId: f?.protocolId, puerta, minN: refData.minN ?? MIN_JUGADORES,
      ruido: refData.ruidoAsim?.get(`${test.id}.${v.id}.ASIM`) ?? null, confianza: refData.confianza });
  };
  const conReferencia = (ctx, v, serie = null) => {
    if (!ctx) return null;
    const pr = findPremier(test, v);
    // 23/12/2026, pedido del usuario: el grado de Cohen también ESCRITO, no solo en la intensidad del color. Aquí se gradúa la última
    // medición contra las bandas de la plantilla, que es el mismo cálculo y las mismas palabras que usan las tablas.
    const ult = serie?.length ? serie[serie.length - 1] : null;
    let actual = null;
    if (ult && Number.isFinite(ult.pct) && refData) {
      const puerta = puertaPara(test, catalog.variables, refData.umbralesExc ?? {});
      const cohen = asimetriaCohen({ sessions: refData.sessions, variable: v, players: Object.fromEntries((refData.players ?? []).map((pl) => [pl.id, pl])),
        basis: 'pa', minN: refData.minN ?? MIN_JUGADORES, magnitud: ult.pct, puerta });
      actual = { pct: ult.pct, fecha: ult.date ? fmtDay(ult.date) : null, cohen, nivel: nivelDe(ult.pct, { ruido: ctx.ruido, cohen, confianza: ctx.confianza }) };
    }
    return { ...ctx, actual, ref: referenciaDe(ctx.plantilla, pr && pr.signed ? pr.cuts : null), premier: pr && pr.signed ? pr.cuts : null };
  };
  const ctxAsim = useMemo(() => conReferencia(ctxAsimOf(asimSel?.v ?? null), asimSel?.v ?? null, asimSel?.serie ?? null), [refData, asimSel?.v?.id ?? null, test.id]);
  // Las filas del cuadro métrica a métrica: solo las asimetrías en PORCENTAJE. Las de diferencia absoluta (grados del Jurdan, centímetros
  // del tobillo, puntos de la escala de cadera) no pueden compartir eje con un porcentaje, así que se quedan fuera y se dice cuáles son.
  const filasMetricas = useMemo(() => {
    if (!refData) return { filas: [], fuera: [] };
    const players = Object.fromEntries((refData.players ?? []).map((pl) => [pl.id, pl]));
    const puerta = puertaPara(test, catalog.variables, refData.umbralesExc ?? {});
    const filas = [], fuera = [];
    for (const { v, serie } of asimCon) {
      if (esDiferenciaAbsoluta(v)) { fuera.push(v); continue; }
      const ult = serie[serie.length - 1];
      if (!ult || !Number.isFinite(ult.pct)) continue;
      const ctx = contextoAsimetria({ sessions: refData.sessions, variable: v, players, basis: 'pa', protocolId: f?.protocolId, puerta,
        minN: refData.minN ?? MIN_JUGADORES, ruido: refData.ruidoAsim?.get(`${test.id}.${v.id}.ASIM`) ?? null, confianza: refData.confianza });
      const cohen = asimetriaCohen({ sessions: refData.sessions, variable: v, players, basis: 'pa', minN: refData.minN ?? MIN_JUGADORES, magnitud: ult.pct, puerta });
      const pr = findPremier(test, v);
      const r = referenciaDe(ctx.plantilla, pr && pr.signed ? pr.cuts : null);
      filas.push({ v, pct: ult.pct, fecha: ult.date, unidad: '%', fuente: r.fuente, n: r.n,
        // La mediana de la plantilla es lo ÚNICO que se conserva del dibujo por percentiles: las zonas de Cohen son simétricas por
        // definición y no pueden enseñar que el grupo entero esté escorado a una pierna.
        mediana: r.cortes ? r.cortes[2] : null,
        razon: r.razon ?? null, ruido: ctx.ruido, margen: ctx.margen, confianza: ctx.confianza, cohen,
        // La mediana de la Premier se marca encima solo cuando la banda ES de la plantilla: si la banda ya es la Premier, marcar su propia
        // mediana otra vez no añade nada.
        premier: r.fuente === 'plantilla' && pr && pr.signed ? pr.cuts : null });
    }
    return { filas, fuera };
  }, [refData, test.id, asimCon.map((x) => x.v.id).join()]);
  const asym = asimSel?.serie ?? null;
  const asimVar = asimSel?.v ?? null;
  const sideName = { L: 'Left', R: 'Right', S: 'Value' };
  const cmpV = cmp.varId === variable.id ? cmp : { varId: variable.id, side: null, a: null, b: null };
  const setCmpV = (c) => setCmp({ ...c, varId: variable.id });
  const onPoint = (side, p) => setCmp(() => { const c = cmpV; if (c.side !== side) return { varId: variable.id, side, a: p.sessionId, b: null }; if (c.a === p.sessionId) return { ...c, a: c.b, b: null }; if (c.b === p.sessionId) return { ...c, b: null }; if (c.a == null) return { ...c, a: p.sessionId }; if (c.b == null) return { ...c, b: p.sessionId }; return { varId: variable.id, side, a: p.sessionId, b: null }; });
  const selSide = sides.includes(cmpV.side) ? cmpV.side : sides[0];
  const selIds = [cmpV.a, cmpV.b].filter((x) => x != null).map((id) => selSide + ':' + id);
  const key = [player.id, test.id, variable.id, proto, from, to, sessions.map((s) => s.id + s.status).join()].join('|');
  const cmj = mismoTest(test.name, 'CMJ'), relArriba = ['Squat Jump', 'SL CMJ'].some((n) => mismoTest(n, test.name)); // Squat Jump (EUR) y SL CMJ (DSI): su cuadrante va arriba del todo // CMJ y Perímetros: cuadro con todas las variables arriba del todo; en CMJ, justo debajo el radar y el cuadrante EUR
  const radarEl = html`<${RadarPanel} key=${'radar' + test.id + player.id} player=${player} testName=${test.name} />`;
  const relEl = html`<${RelacionTest} key=${'rel' + test.id + player.id} player=${player} test=${test} />`;
  // 28/11/2026 (pedido del usuario): en NME → Hip, la tabla de la valoración va la PRIMERA, y no se dibujan «Interlimb Asymmetry Over Time» ni
  // «Benchmark-Contextualized Positioning»: la asimetría entre dos grados clínicos no es un porcentaje, y la escala de percentiles no aplica aquí.
  const esCadera = catalog.variables.some((v) => v.testId === test.id && escalaDe(v));
  // 28/11/2026: Ely's y Toe-Touch enseñan arriba su valoración con la medida del Jurdan que les corresponde al lado, para correlacionarlas.
  const esEly = catalog.variables.some((v) => v.testId === test.id && admiteTexto(v));
  const esToe = catalog.variables.some((v) => v.testId === test.id && /toe-touch/i.test(v.name));
  return html`<div class="evo">
    ${esEly ? html`<${PanelEly} key=${'ely' + test.id + player.id} test=${test} catalog=${catalog} sessions=${sessions} todas=${todas} playerId=${player.id} />` : null}
    ${esToe ? html`<${PanelToeTouch} key=${'toe' + test.id + player.id} test=${test} catalog=${catalog} sessions=${sessions} todas=${todas} playerId=${player.id} />` : null}
    ${esCadera ? (catalog.variables.some((v) => v.testId === test.id && escalaDe(v) === ESCALA_TOBILLO)
      ? html`<${PanelTobillo} key=${'tob' + test.id + player.id} test=${test} catalog=${catalog} sessions=${sessions} />`
      : html`<${PanelCadera} key=${'hip' + test.id + player.id} test=${test} catalog=${catalog} sessions=${sessions} />`) : null}
    <${OrzTest} key=${'orz' + test.id + player.id} player=${player} test=${test} />
    ${relArriba ? relEl : null}
    ${pareja
      ? html`<${NormativoUnificado} key=${'nu' + test.id + player.id} player=${player} catalog=${catalog} pareja=${pareja} testActual=${test}
          sesionesBil=${pareja.esBil ? sessions : todas.filter((s) => s.testId === pareja.bil.id)}
          sesionesUni=${pareja.esBil ? todas.filter((s) => s.testId === pareja.uni.id) : sessions}
          refDataBil=${pareja.esBil ? refData : refDataOtro} refDataUni=${pareja.esBil ? refDataOtro : refData}
          q=${q} setQ=${setQ} selectedId=${variable.id} posJugador=${positionId} />`
      : html`<${NormativeBenchmarking} key=${'nb' + test.id + player.id} player=${player} test=${test} catalog=${catalog} sessions=${sessions} refData=${refData} q=${q} setQ=${setQ} selectedId=${variable.id} abs=${abs} posJugador=${positionId} />`}
    ${cmj ? html`${radarEl}${relEl}` : null}
    ${/* 26/11/2026 (pedido del usuario): fuera el selector de «Variable» y el rango «Desde/Hasta». La variable se elige en los cuadros de
         referencias, que es donde se decide lo que mira toda la pantalla, y el rango de fechas no se usa: se mira siempre el historial completo.
         Solo se conserva el protocolo, en los tests que lo tienen. */ ''}
    ${protocols.length ? html`<div id="detalle-variable" class="filters">
      <label>Protocol <select value=${proto} onChange=${(e) => setQ({ p: e.target.value })}><option value="all">All</option><option value="none">No protocol</option>${protocols.map((p) => html`<option key=${p.id} value=${p.id}>${p.name}</option>`)}</select></label>
    </div>` : null}
    <${NotaRelativa} variable=${variable} omitted=${omitted} catalog=${catalog} />
    <fieldset class="modes filas"><legend class="sec-titulo">Longitudinal Performance Relative to Benchmarks</legend>
      ${varOpts.length > 1 ? html`<${SelectorVariable} vars=${varOpts} value=${variable.id} onChange=${(v) => setQ({ v })} ancla="longitudinal" />` : null}
      ${/* En la exploración de cadera no se ofrecen referencias de La Liga ni de la Premier: un percentil sobre un grado clínico no significa nada.
           Se conserva el gráfico, que sí sirve para ver cómo evoluciona el grado entre valoraciones (28/11/2026). */ ''}
      ${esCadera ? null : agruparFiltros(opts, (o) => o[0]).map((fila, i) => html`<div class="ref-fila" key=${'f' + i}>${fila.map(([k, label, , , , v]) => { const off = v == null; return html`<label class="check" key=${k} title=${off ? (k.startsWith('pa') ? 'No valid sessions in the period.' : k.endsWith('pos') && positionId == null ? 'The player has no main position.' : k.startsWith('premier') ? 'This variable is not in the Premier League tables.' : `Too few players (minimum ${ctx?.minN ?? MIN_JUGADORES}).`) : ''}><input type="checkbox" disabled=${off} checked=${!off && chosen.includes(k)} onChange=${(e) => setQ({ rl: (e.target.checked ? [...chosen, k] : chosen.filter((x) => x !== k)).join(',') || 'none' })} /> ${label}</label>`; })}</div>`)}
      ${/* 14/12/2026 (pedido del usuario): el conmutador de la rejilla va DETRÁS de las filas de referencias, pegado al gráfico que gobierna. Si va
           delante, pasa a ser el primer `label.check` del bloque y la letra reducida de las filas deja de medirse donde toca. */ ''}
      ${varOpts.length > 1 ? html`<div class="fila-rejilla"><label class="check" title="One small chart per variable, all with the references chosen here"><input type="checkbox" checked=${rejilla} onChange=${(e) => setQ({ rejilla: e.target.checked ? '1' : '0' })} /> All variables at once</label></div>` : null}</fieldset>
    ${rejilla
      ? html`<${RejillaVariables} vars=${vars} sessions=${sessions} f=${f} catalog=${catalog} test=${test} refData=${refData} playerId=${player.id}
          positionId=${positionId} posNombre=${posNombre} chosen=${chosen} claveBase=${key} elegir=${(id) => setQ({ v: id, rejilla: '0' })} />`
      : sides.some((sd) => series[sd].valid.length)
      ? html`<${Grafico} onPoint=${onPoint} deps=${[key, 'lineas', refLines.map((r) => r.k + r.value).join(), !!ctx, selIds.join()]} nombre=${`evolucion-${variable.name}`} label=${`Evolución de ${dn(variable.name)}: ${sides.map((sd) => `${sideName[sd]} ${series[sd].valid.length} sesiones`).join(', ')}`} build=${(c) => lineConfig(c, { sides, series, unit: variable.unit, yMin, yMax, refLines, asimetria: isAsymVariable(variable), margenRuido, info: ctx ? (v) => ctx.info(v, 'last') : null, sel: selIds })} />`
      : html`<p class="muted">No valid sessions in the period.</p>`}
    ${/* 24/12/2026: va pegado al gráfico, que es lo que la frase corrige. En la rejilla no sale: una frase bajo cada miniatura sería ruido. */ ''}
    ${!rejilla && avisoConfusor ? html`<p class="status warn" role="note">${avisoConfusor}</p>` : null}
    ${sides.some((sd) => series[sd].valid.length >= 2) ? html`<${CompararPanel} key=${'cmp' + variable.id} variable=${variable} sides=${sides} series=${series} cmp=${cmpV} setCmp=${setCmpV} stats=${stats} />` : null}
    ${!esCadera && asym && asym.length ? html`<section><h4 class="sec-titulo">Interlimb Asymmetry Over Time</h4>
      ${asimCon.length > 1 ? html`<${SelectorVariable} vars=${asimCon.map(({ v }) => ({ id: v.id, label: varLabel(v) + (isAsymVariable(v) ? ' · ya calculada (VALD)' : '') }))} value=${asimVar.id} onChange=${(va) => setQ({ va })} etiqueta="Asimetría de" ancla="asimetria" />` : null}
      <details class="notas"><summary>How the asymmetry is computed</summary>
      ${isAsymVariable(asimVar)
        ? html`<p class="muted">This variable is an asymmetry already computed in the VALD file («12 R», «5.9 L»): it is stored as a single signed value (right positive) and drawn as it is, without recomputing it. Blue bar to the left if the left side dominates, orange to the right if the right side does.</p>`
        : html`<p class="muted">${esDiferenciaAbsoluta(asimVar) ? `This variable is measured as an absolute difference: right − left, in ${unidadAsimetria(asimVar)}; positive = higher value on the right side. ` : null}|R − L| ÷ max × 100 (in variables that are not degrees) and the letter of the side with the higher value (L left, R right). As in VALD: a blue bar to the left of the axis if the left side is higher, orange to the right if the right side is.</p>`}
      </details>
      <${Grafico} key=${'asim' + asimVar.id} deps=${[key, 'asim', asimVar.id, asym.map((a) => a.date + a.pct).join(), modoGraficos(), ctxAsim?.plantilla?.n ?? 0, ctxAsim?.margen ?? 0]} nombre=${`asimetria-${asimVar.name}`} alto=${`${Math.max(9, 3.2 + asym.length * 2.2)}rem`} label=${`Asymmetry of ${dn(asimVar.name)}: ${asym.length} sessions`} build=${(c) => asymConfig(c, asym, asimVar, esDiferenciaAbsoluta(asimVar), ctxAsim)} />
      ${/* 24/12/2026 — «Monitoring trends in asymmetry percentage only is a blunt instrument» (Cohen y cols., Aspetar). La asimetría sola no
           distingue una brecha que se abre porque una pierna gana de otra que se abre porque la otra pierde. Sale solo cuando las dos piernas
           se mueven en el mismo sentido y la asimetría se mueve con ellas: en los demás casos el porcentaje ya cuenta bien lo que pasa. */ ''}
      ${/* 26/12/2026 — ORDEN: la leyenda va pegada al gráfico y el texto DESPUÉS. Petición del usuario: «quiero que debajo del gráfico siempre
           aparezca su leyenda, y después el texto que pueda pertocar». Antes esta lectura de piernas se colaba entre los dos, de modo que para
           saber qué era cada color había que saltarse un párrafo. La leyenda es lo que hace legible el dibujo, así que no puede ir detrás de un
           texto que solo se entiende una vez leída la leyenda. */ ''}
      ${/* 26/12/2026 — los chips LEFT/RIGHT estaban ENCIMA del gráfico. Decisión del usuario al preguntárselo: «bajarla, la regla es la regla»,
           para que no haya una excepción que recordar. Van aquí, inmediatamente debajo del dibujo y delante del resto de la leyenda, de modo que
           debajo del gráfico se lee primero qué es cada color y luego todo lo demás. */ ''}
      <p class="leyenda" aria-label="Leyenda"><span class="leyenda-chip" style=${`background:${PAL.izq}`}>LEFT</span> <span class="leyenda-chip" style=${`background:${PAL.der}`}>RIGHT</span></p>
      <${LeyendaAsimetria} ctx=${ctxAsim} />
      ${lecturaPiernasAsim ? html`<p class="muted" role="note">${lecturaPiernasAsim}</p>` : null}
      ${filasMetricas.filas.length ? html`<h4 class="sec-titulo">Asymmetry by metric</h4>
        <${AsimetriaMetricas} filas=${filasMetricas.filas} nota=${html`<${LeyendaAsimetria} filas=${filasMetricas.filas} />`} />
        ${filasMetricas.fuera.length ? html`<p class="muted">Left out of this chart, because their asymmetry is not a percentage and cannot share an axis with one: ${filasMetricas.fuera.map((v) => dn(v.name)).join(', ')}.</p>` : null}` : null}</section>` : null}
    ${/* 3/12/2026 (pedido del usuario): «CMJ asymmetries by jump phase» va JUSTO DESPUÉS de «Interlimb Asymmetry Over Time». Antes estaba al final
         del CMJ, detrás de la Timeline. Esto empuja «Benchmark-Contextualized Positioning» una posición hacia abajo: el 26/11 el usuario pidió que
         ese fuera el que siguiera a las asimetrías, y la petición nueva es posterior. En el resto de los tests no se dibuja nada. */ ''}
    ${cmj ? html`<${BloquesCohenCmj} key=${'cohen' + test.id + player.id} player=${player} test=${test} catalog=${catalog} sessions=${sessions} refData=${refData} />` : null}
    ${/* 26/11/2026: «Benchmark-Contextualized Positioning» va justo después de las asimetrías (pedido del usuario). */ ''}
    ${esCadera ? null : html`<${PercentilesPanel} key=${variable.id} player=${player} test=${test} variable=${variable} vars=${varOpts} mine=${sessions} q=${q} setQ=${setQ} filters=${f} refData=${refData} abs=${abs} stats=${stats} current=${Object.fromEntries(sides.map((sd) => [sd, currentResult(series[sd].valid)]))} parte="escala" posJugador=${positionId} />`}
    ${/* 29/11/2026 (pedido del usuario): en Knee y Ankle Iso-Push, el percentil de cada pierna junto al de los perímetros de su segmento. Va entre
         «Benchmark-Contextualized Positioning» y «Timeline». En el resto de los tests no se dibuja nada. */ ''}
    ${esIsoConPerimetros(test) ? html`<${PanelPerimetros} key=${'perim' + test.id + player.id} player=${player} test=${test} q=${q} />` : null}
    ${cmj || relArriba ? null : relEl}
    <${RatioTest} key=${'rat' + test.id + player.id} player=${player} test=${test} />
    ${cmj ? null : radarEl}
    ${/* El ratio knee ÷ ankle va JUSTO ANTES de «Timeline», en las dos pantallas (29/11/2026, pedido del usuario). */ ''}
    ${esIsoConPerimetros(test) ? html`<${PanelRatioIso} key=${'ratio' + test.id + player.id} player=${player} test=${test} />` : null}
    <${TablaSesiones} sessions=${sessions.filter((s) => s.values?.[variable.id] && (protocolId === undefined || (s.protocolId ?? null) === protocolId) && (!f.from || s.date >= f.from) && (!f.to || s.date <= f.to))} variable=${variable} player=${player} test=${test} reload=${reload} />
    <details class="notas"><summary>Notes on the chart and table data</summary>
    <p class="muted">Each point is a session’s Average (the mean of its repetitions). Excluded sessions count towards neither the Personal Best, nor the Personal Average, nor any analysis. The best single repetition is not available: the imported data brings one mean per session.</p>
    </details>
  </div>`;
}

// Alta manual (opción A, 8/11/2026): la carga de Iso-Hold y RM no viene de VALD; se escribe aquí y crea una sesión con la variable de carga del test.


// 3/12/2026: se retira «PERFIL DE SALTO», que estuvo aquí dos días. Duplicaba el Composite (sus cualidades reactiva y propulsiva son las mismas
// variables, y ponderadas), así que la conclusión de Cohen se ha movido dentro del propio Composite.
// 24/12/2026 — EL NOMBRE DE UN BLOQUE VIVÍA EN DOS SITIOS. Tres de estas pestañas («fuerza», «perimetros», «nme») SON bloques del catálogo y
// tienen su nombre guardado en la base de datos, que es lo que enseña el editor de catálogo. Aquí estaban además escritos a mano, así que si
// Dani renombraba un bloque en el catálogo la pestaña NO le seguía: dos nombres para el mismo dato. Ahora el nombre lo pone el catálogo.
// Las otras seis no son bloques del catálogo, son secciones del dashboard: su nombre sí es texto de la aplicación y vive aquí.
const BLOQUES_ORDEN = ['edicion', 'historico', 'fuerza', 'perimetros', 'nme', 'asimetrias', 'deficits', 'composite', 'carga', 'intervencion'];
const BLOQUES_PROPIOS = { edicion: 'Edición', historico: 'Testing timeline', asimetrias: 'Asimetrías', deficits: 'Déficits', composite: 'COMPOSITE PROFILE SCORE', carga: 'LOAD MONITORING', intervencion: 'Specific Intervention Proposal' };
// El catálogo manda sobre el nombre de sus tres bloques; si uno faltara (base recién creada), la pestaña se queda con su clave antes que
// desaparecer, porque es la vía de navegación del perfil.
const bloquesDe = (blocks = []) => BLOQUES_ORDEN.map((k) => [k, BLOQUES_PROPIOS[k] ?? blocks.find((b) => b.key === k)?.name ?? k]);

// Edición y Datos antropométricos llegan ya hechos desde la ficha (`edicion`, `antrop`); el perfil carga-velocidad (`fv`) solo se muestra en los tests de perfil F–V.
export function ResultadosJugador({ player, query = {}, edicion = null, antrop = null, fv = null }) {
  const { db, version } = useApp();
  const [tick, setTick] = useState(0);
  const reload = () => setTick((t) => t + 1);
  const { data, error } = useLoad(async () => {
    const catalog = await listCatalog(db);
    const raw = await db.sessions.where('playerId').equals(player.id).toArray();
    const anthropometry = withReferenceWeights(await db.anthropometry.where('playerId').equals(player.id).toArray(), [await db.players.get(player.id)]);
    let sessions = []; const omitted = {};
    for (const t of catalog.tests) { const e = expandRelative(catalog.variables, t.id, raw.filter((s) => s.testId === t.id), anthropometry, { tests: catalog.tests, allSessions: raw }); sessions = sessions.concat(e.sessions); Object.assign(omitted, e.omitted); }
    const [positions, hist, fvProfiles] = await Promise.all([db.positions.toArray(), db.playerPositions.where('playerId').equals(player.id).toArray(), db.fvProfiles.where('playerId').equals(player.id).toArray()]);
    return { catalog, sessions, omitted, positions, fvProfiles, positionId: positionOnDate(hist).principal?.positionId ?? null };
  }, [db, player.id, version, tick]);
  const block = BLOQUES_ORDEN.includes(query.b) ? query.b : 'composite'; // 15/11/2026: al escoger jugador se abre COMPOSITE PROFILE SCORE (decisión del usuario)
  const testId = query.t ? Number(query.t) : null;
  const setQ = (patch) => replaceQuery(`jugador-${player.id}`, { ...query, ...patch });
  // Al elegir un test, la pantalla baja sola hasta «Normative Benchmarking» (15/11/2026, pedido del usuario): es lo primero que se mira del test.
  // Se espera a que el cuadro del test nuevo esté dibujado y se busca por su marca, no por una referencia al nodo, porque se vuelve a crear entero.
  const elegirTest = (id) => {
    setQ({ t: id, v: undefined, va: undefined });
    if (typeof document === 'undefined') return;
    let intentos = 0;
    const baja = () => {
      const nodo = document.querySelector('[data-ancla="normativo"]');
      if (nodo) nodo.scrollIntoView({ behavior: 'smooth', block: 'start' });
      else if (++intentos < 12) setTimeout(baja, 120);
    };
    setTimeout(baja, 120);
  };
  if (error) return html`<p class="status fail">${error}</p>`;
  if (!data) return html`<p>Cargando…</p>`;
  const { catalog, sessions, omitted, positions, fvProfiles, positionId } = data;
  const hasSessions = (t) => sessions.some((s) => s.testId === t.id);
  // Los perfiles carga-velocidad no se guardan como sesiones: el test tiene datos si hay un perfil SUYO (uno sin test asignado no cuenta: no se sabe de qué test es).
  const hasFv = (t) => vbtTest(t) && fvProfiles.some((p) => (p.testId ?? null) === t.id);
  const sinAsignar = (t) => vbtTest(t) && !fvProfiles.some((p) => (p.testId ?? null) === t.id) && fvProfiles.some((p) => (p.testId ?? null) === null);
  const loadTest = (t) => catalog.variables.some((v) => v.testId === t.id && !v.archived && v.kind !== 'derived' && LOAD_VARIABLE_NAMES.includes(v.name)); // Iso-Hold y RM: la carga se escribe a mano
  const vbtTest = (t) => /velocity profile/i.test(t.name); // perfiles fuerza–velocidad: el perfil carga-velocidad se introduce aquí
  const angTest = (t) => t.name === 'Jurdan Test'; // test de ángulos: se mide a partir de fotografías (herramienta integrada)
  const conDatos = (t) => hasSessions(t) || hasFv(t);
  const selectable = (t) => hasSessions(t) || loadTest(t) || vbtTest(t) || angTest(t) || admiteAltaManual(t); // los de alta manual se abren aunque aún no tengan nada
  const allOf = (b) => catalog.tests.filter((t) => (t.blockKey ?? 'fuerza') === b && !t.archived);
  const tests = allOf(block);
  const test = tests.find((t) => t.id === testId && selectable(t)) ?? tests.find(hasSessions) ?? null;
  const mName = (t) => catalog.manifestations.find((m) => m.id === t.manifestationId)?.name ?? 'Sin manifestación';
  const zName = (t) => catalog.zones.find((z) => z.id === t.zoneId)?.name ?? null;
  // 28/11/2026 (pedido del usuario): en NME los sub-apartados van en DOS columnas, Flexibility y Range of Motion, en lugar de una por sub-apartado.
  const nrm = (x) => String(x ?? '').trim().toLowerCase();
  const grupoNme = (t) => GRUPOS_NME.find(([, ms]) => ms.some((m) => nrm(m) === nrm(mName(t))))?.[0] ?? null;
  const grupoDe = block === 'nme' ? (t) => grupoNme(t) ?? mName(t) : mName;
  const orden = block === 'nme' ? GRUPOS_NME.map(([g]) => g) : null;
  const groups = [...new Set(tests.map(grupoDe))].sort((a, b) => (orden ? (orden.indexOf(a) + 1 || 99) - (orden.indexOf(b) + 1 || 99) : 0));
  const rank = (t) => { const z = (zName(t) ?? '').toLowerCase(); return z.startsWith('ankle') ? 0 : z.startsWith('knee') ? 1 : z.startsWith('hip') ? 2 : z.startsWith('groin') ? 3 : 4; }; // Ankle, Knee, Hip, Groin; sin zona al final
  const ordered = (g) => tests.filter((t) => grupoDe(t) === g).map((t, i) => [t, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map(([t]) => t);
  const cuerpoTest = () => !test ? html`<p class="muted">Pick a test from the list.</p>` : html`
      <div class="test-sticky"><span class="muted">${playerLabel(player)} ·</span> <h3>${dn(test.name)}</h3>${hasSessions(test) ? html`<a class="button sticky-link" href=${buildHash(`test-${test.id}`, { ...KEEP(query), m: query.m ?? 'last', j: player.id })}>See all players in this test</a>` : null}</div>
      ${hasSessions(test) ? html`<${PanelTest} key=${test.id} player=${player} test=${test} catalog=${catalog} sessions=${sessions.filter((s) => s.testId === test.id)} todas=${sessions} omitted=${omitted} reload=${reload} q=${query} setQ=${setQ} positions=${positions} positionId=${positionId} />` : vbtTest(test) ? null : html`<p class="muted">This player has no sessions for this test yet.</p>`}
      ${loadTest(test) ? html`<${AltaManualCarga} key=${'am' + test.id} player=${player} catalog=${catalog} reload=${reload} fixedTest=${test} />` : null}
      ${vbtTest(test) ? (typeof fv === 'function' ? fv(test) : fv) : null}
      ${angTest(test) ? html`<${Card} titulo="Measure angles from photographs"><p class="muted">Load the two photos, check the points and save: the measures are added to this player.</p><${Angulos} key=${'ang' + player.id} jugadorId=${player.id} /><//>` : null}
      ${admiteAltaManual(test) ? html`<${AltaManualResultado} key=${'amr' + test.id} player=${player} test=${test} catalog=${catalog} reload=${reload} />` : null}`;
  const listaTests = () => !tests.length ? html`<p class="muted">Block with no tests defined.</p>` : html`
      <div class=${`test-list cols-${Math.min(5, groups.length)}`}>${groups.map((g) => html`<div key=${g}>${g === 'Sin manifestación' ? null : html`<h3>${g}</h3>`}<div class="test-items">${ordered(g).map((t) => { const ok = selectable(t); return html`<button type="button" key=${t.id} disabled=${!ok} title=${!ok ? 'No sessions for this test' : sinAsignar(t) ? 'It has a profile with no test assigned: open it and assign one' : conDatos(t) ? t.name : 'No data yet: click to add it'} class=${(test && t.id === test.id ? 'test-item on' : 'test-item') + (!conDatos(t) && ok ? ' vacio' : '')} aria-pressed=${!!test && t.id === test.id} onClick=${() => elegirTest(t.id)}>${zName(t) ? zName(t) + ' · ' : ''}${dn(t.name)}${!conDatos(t) && ok ? html` <span class="sin-datos">· no data yet</span>` : null}</button>`; })}</div></div>`)}</div>
      ${cuerpoTest()}`;
  return html`<${Card} titulo="Results by block">
    ${test ? html`<${Migas} items=${[{ label: 'Players', href: '#jugadores' }, { label: playerLabel(player) }, { label: dn(test.name) }]} />` : null}
    <div role="tablist" aria-label="Blocks" class="tabs">${bloquesDe(data?.catalog?.blocks).map(([k, n]) => html`<button type="button" role="tab" key=${k} aria-selected=${block === k} class=${block === k ? 'tab on' : 'tab'} onClick=${() => setQ({ b: k, t: undefined, v: undefined, va: undefined })}>${n}${['edicion', 'asimetrias', 'deficits', 'composite', 'carga', 'intervencion'].includes(k) ? '' : html` <span class="muted">(${allOf(k).filter(hasSessions).length})</span>`}</button>`)}</div>
    ${block === 'edicion' ? edicion : block === 'historico' ? html`<${HistoricoTests} catalog=${catalog} sessions=${sessions} />` : block === 'intervencion' ? html`<${PropuestaIntervencion} player=${player} />` : block === 'composite' ? html`<${CompositeProfile} player=${player} positionId=${positionId} /><${PerfilPosicionPanel} playerId=${player.id} titulo="Against his position" />` : block === 'carga' ? html`<${LoadMonitoring} player=${player} q=${query} setQ=${setQ} />` : block === 'deficits' ? html`<${Deficits} player=${player} />` : block === 'asimetrias' ? html`<${PanelAsimetrias} catalog=${catalog} sessions=${sessions} q=${query} setQ=${setQ} jugador=${playerLabel(player)} player=${player} />` : block === 'perimetros' ? html`${listaTests()}${antrop}` : listaTests()}
  <//>`;
}
