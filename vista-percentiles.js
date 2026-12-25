// vista-percentiles.js — las piezas con las que se enseña un percentil: la insignia de banda, la celda y el panel de referencias.
// 22/12/2026: se llamaba «pages-percentiles.js» y NO era una pantalla —no tiene ruta—, así que ocho módulos importaban una «pantalla» para
// quedarse con un componente. El nombre mentía, y mientras mintiera no había regla que pudiera comprobarse. Ahora está en la capa de vistas.
// vista-percentiles.js — fase 5c: percentiles frente a «La Liga», escala de referencia (G4 completo) y barras normativas (G2).
import './fuentes.js';
import { html, useRef, useEffect, Chart } from './libs.js';
import { useApp } from './context.js';
import { useLoad, agruparFiltros, SelectorVariable } from './componentes.js';
import { fmtDay } from './fechas.js';
import { asimetriaDeSesion, AJUSTE_CONFIANZA, CONFIANZA_DEFECTO } from './asimetria-contexto.js';
import { estiloRef, rotuloRef, BASES as BASES_CONVENIO, rotuloBase } from './convenio.js';
import { getSetting } from './db.js';
import { expandRelative } from './relativos.js';
import { pairContext } from './isohold.js';
import { withReferenceWeights } from './relaciones.js';
import { findPremier, estimateRelative, placeAgainstPremier } from './premier.js';
import { findNatera } from './natera.js';
import { listPositions } from './posiciones.js';
import { asymmetryPct, asymText, asimetriaLR } from './catalogo.js';
import { asimClase } from './asim-ui.js';
import { BANDS, MIN_N_DEFAULT, referenciaPlantilla, evaluate, playerValue, perfQuantile } from './percentiles.js';
import { ruidoPorColumna, ruidoDerivado } from './ruido.js';
import { PAL, colorLado, BANDA_HEX } from './colores.js';
import { umbralesPuerta } from './excentrica.js';
import { isRelative, relFactor } from './relativos.js';
import { Copiable } from './copiar.js';
import { ICONO_LALIGA, ICONO_PREMIER, ICONO_NATERA } from './iconos.js';
import { dn } from './nombres.js';

import { confusoresDe, margenesConfusores, filtroParejas } from './confusores.js';

// 23/12/2026: copia local de `nf` sustituida por la compartida de util.js. Había DIECISIETE, con tres decimales por defecto distintos
// (0, 1 y 2) y tres comprobaciones distintas de «esto no es un número»: unas escribían «NaN» en pantalla y otras «—». El nombre y los
// decimales de esta pantalla se conservan; la implementación es una sola.
import { nf, nf2 as nfv } from './util.js';

const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const SIDE = { L: 'Left', R: 'Right', S: 'Value' };
const BASIS = { pa: rotuloBase('pa'), last: rotuloBase('last') };

// LA insignia de percentil del dashboard: el número que enseña es SIEMPRE `percentilePerf`, el percentil ya corregido por la dirección de la
// variable. 20/12/2026 (decisión del usuario): «Relaciones» y «DSI / EUR» dibujaban su propia insignia, con el mismo aspecto pero con el percentil
// EN BRUTO; hoy los dos números coinciden en esas pantallas, pero el día que llegue a ellas una variable donde menos es mejor, la insignia saldría
// con el color de «bueno» y el número de «malo». `detalle` deja que cada pantalla añada su explicación al texto emergente sin tener que rehacer la
// insignia, que era la razón por la que existían las copias.
// `forma` (22/12/2026, muestra): clase extra que dice CONTRA QUÉ REFERENCIA es este percentil, para que la hoja de estilos pueda
// darle forma. No cambia ningún número ni ningún color: solo añade una clase.
export function Banda({ ev, detalle = null, forma = null }) {
  if (!ev || ev.band === null) return null;
  const b = BANDS[ev.band];
  const tip = `${detalle ? detalle + ' · ' : ''}${b.name} (P${b.range})${ev.positional ? ' · colour from the position in La Liga: the variable has no better/worse direction' : ''}`;
  return html`<span class=${'band band-' + b.key + (forma ? ' ' + forma : '')} title=${tip} aria-label=${tip}>${nf(ev.percentilePerf, 0)}</span>`;
}

// Resultado de un percentil para una celda: número siempre visible (el color nunca es el único canal).
export function CeldaPercentil({ ev }) {
  if (!ev) return '—';
  if (!ev.sufficient || ev.percentileStat === null) return html`<span class="muted">${ev.reason}</span>`;
  return html`<span>${ev.band !== null ? html`<${Banda} ev=${ev} forma="nu-ref-liga" />` : html`<span class="muted" title=${ev.reason}>P${nf(ev.percentileStat, 0)} statistical (no colour)</span>`}</span>`;
}

// G4 completo (aspecto de los informes del usuario: fondo oscuro, azul = izquierda, naranja = derecha): escala MIN–MAX de la referencia de La Liga con las marcas
// de referencia elegidas (icono de La Liga o de la Premier y «P50»/«P75», también por posición) y, por cada base elegida del jugador
// (Latest, Personal Best, Personal Average), una fila de marcadores con su valor; en tests por lado, un corchete con la asimetría D25.
// Si algo cae fuera del rango se amplía la escala y se avisa (provisional, D24).
function EscalaG4({ filas, refs, unit }) {
  const rows0 = filas[0].rows;
  const vals = filas.flatMap((f) => f.rows.flatMap((r) => [r.ev.min, r.ev.max, r.value, r.ev.p50])).concat(refs.map((m) => m.v)).filter((v) => v != null);
  const min = Math.min(...vals), max = Math.max(...vals), span = max - min || 1;
  const hayEtiq = filas.length > 1 || filas[0].base !== 'pa'; // etiquetas Personal Average / Personal Best / fecha a la izquierda, a la altura del valor
  // El margen izquierdo se ajusta al rótulo más largo: desde el 26/11/2026 pone «Personal Average» y «Personal Best» completos, que no caben en los
  // 100 px de antes y se montaban sobre la escala.
  const anchoEtiq = Math.round(Math.max(0, ...filas.map((f) => String(f.etiqueta ?? '').length)) * 7 + 22);
  const W = 640, L = hayEtiq ? Math.max(100, anchoEtiq) : 40, R = 40;
  const x = (v) => L + ((v - min) / span) * (W - L - R);
  const T = PAL.texto;
  const lo = L - 6, hi = W - R + 6;
  const dibujar = filas.map((f) => {
    const cx = f.rows.map((r) => x(r.value));
    if (f.rows.length === 2 && Math.abs(cx[0] - cx[1]) < 28) { const m = (cx[0] + cx[1]) / 2, d = cx[0] <= cx[1] ? 14 : -14; cx[0] = m - d; cx[1] = m + d; }
    const close = f.rows.length === 2 && Math.abs(cx[0] - cx[1]) < 40;
    for (let k = 0; k < cx.length; k++) cx[k] = Math.min(hi, Math.max(lo, cx[k]));
    return { ...f, cx, close };
  });
  const rangoLaLiga = rows0.map((r) => [r.ev.min, r.ev.max]).filter(([a]) => a != null);
  const out = filas.some((f) => f.rows.some((r) => r.ev.min != null && (r.value < r.ev.min || r.value > r.ev.max))) || (rangoLaLiga.length > 0 && refs.some((m) => m.premier && (m.v < Math.min(...rangoLaLiga.map((r) => r[0])) || m.v > Math.max(...rangoLaLiga.map((r) => r[1])))));
  // marcas por encima de la línea; si dos quedan a menos de 64 px, la segunda sube un nivel
  const marks = [...refs].sort((a, b) => a.v - b.v);
  // Cada marca ocupa (icono + texto) un tramo horizontal. De derecha a izquierda, cada una sube por encima de las que se le solapan: así la línea de una marca nunca atraviesa el texto de otra.
  const tramo = (m) => [x(m.v) - 15, x(m.v) + 20 + (m.txt ? m.txt.length * 7.5 : 0)];
  [...marks].sort((a, b) => b.v - a.v).forEach((m, i, arr) => { const [l, r] = tramo(m); const lv = arr.slice(0, i).filter((o) => { const [ol, or] = tramo(o); return l < or && ol < r; }).map((o) => o.level + 1); m.level = lv.length ? Math.max(...lv) : 0; });
  const levels = Math.max(0, ...marks.map((m) => m.level));
  const y0 = 84 + levels * 36;
  const unaFila = dibujar.length === 1;
  const conEtiqueta = (f) => !unaFila || f.base !== 'pa';
  const alto = (f) => (f.asym != null && f.rows.length === 2 ? 100 : 62);
  let yy = y0; const pos = dibujar.map((f) => { const y = yy; yy += alto(f) + (unaFila ? 0 : 6); return y; });
  const Hs = yy + 34;
  const marker = (m) => html`<g key=${m.key}><title>${m.label}</title>
    <line x1=${x(m.v)} x2=${x(m.v)} y1=${y0 - 24 - m.level * 36} y2=${y0} stroke=${m.color} stroke-width="2" ${m.dash ? 'stroke-dasharray="4 3"' : ''} />
    <image href=${m.icon} x=${x(m.v) - 13} y=${y0 - 56 - m.level * 36} width="26" height="30" preserveAspectRatio="xMidYMid meet" />
    ${m.txt ? html`<text x=${x(m.v) + 16} y=${y0 - 36 - m.level * 36} font-size="12" font-weight="700" fill=${m.color}>${m.txt}</text>` : null}</g>`;
  return html`<${Copiable} nombre="percentiles-escala"><div class="doc-panel"><svg viewBox=${`0 0 ${W} ${Hs}`} width="100%" role="img" style="display:block" aria-label=${`Scale from ${nfv(min)} to ${nfv(max)} ${unit ?? ''}: chosen references and the player's values`}>
    <rect width=${W} height=${Hs} fill=${PAL.fondo} />
    <line x1=${L} x2=${W - R} y1=${y0} y2=${y0} stroke=${T} stroke-opacity="0.5" stroke-width="3" />
    ${marks.map(marker)}
    ${dibujar.map((f, fi) => { const yb = pos[fi]; return html`<g key=${'f' + f.base}>
      ${conEtiqueta(f) ? html`<text x="8" y=${yb + 32} font-size="12" font-weight="700" fill=${T} fill-opacity="0.85">${f.etiqueta}</text>` : null}
      <g>${f.rows.map((r, i) => html`<g key=${'p' + r.side}><title>${f.etiqueta}, ${SIDE[r.side]}: ${nfv(r.value)} ${unit ?? ''}${r.info ? ` — ${r.info}` : ''}</title>
        <circle cx=${f.cx[i]} cy=${yb + 28} r="11" fill=${colorLado(r.side)} />
        ${r.side === 'S' ? null : html`<text x=${f.cx[i]} y=${yb + 32} text-anchor="middle" font-size="12" font-weight="700" fill=${PAL.fondo}>${r.side}</text>`}
        <text x=${f.cx[i] + (f.close ? (f.cx[i] === Math.min(...f.cx) ? 4 : -4) : 0)} y=${yb + 56} text-anchor=${f.close ? (f.cx[i] === Math.min(...f.cx) ? 'end' : 'start') : 'middle'} font-size="12" fill=${T}>${nfv(r.value)}</text></g>`)}
      ${f.asym != null && f.rows.length === 2 ? html`<g><path d=${`M ${f.cx[0]} ${yb + 72} v 6 H ${f.cx[1]} v -6`} fill="none" stroke=${T} stroke-opacity="0.6" /><text x=${Math.min(W - 90, Math.max(90, (f.cx[0] + f.cx[1]) / 2))} y=${yb + 94} text-anchor="middle" font-size="12" fill=${T}>Asymmetry <tspan class=${asimClase(f.asym) || null}>${asymText(f.asym)}</tspan></text></g>` : null}</g></g>`; })}
    <text x=${L} y=${Hs - 6} text-anchor="start" font-size="11" fill=${T}>${nfv(min)} ${unit ?? ''}</text><text x=${W - R} y=${Hs - 6} text-anchor="end" font-size="11" fill=${T}>${nfv(max)} ${unit ?? ''}</text>
  </svg></div><//>${out ? html`<p class="muted">Some value falls outside the range of the La Liga reference: the scale has been widened to show it.</p>` : null}`;
}

// Datos de la referencia (todos los jugadores del test), cargados una vez por test y compartidos por el gráfico y el cuadro.
// 6/12/2026: admite `test` nulo y devuelve null. Lo necesita el cuadro unificado de CMJ + SL CMJ, que carga también la referencia del test COMPAÑERO:
// un hook no se puede llamar dentro de un `if`, así que se llama siempre y es esta función la que decide si hay algo que cargar.
export function useRefData(test) {
  const { db, version } = useApp();
  const { data } = useLoad(async () => {
    if (!test) return null;
    // `umbralesExc`: el umbral de la puerta de la fase excéntrica, leído aquí junto a los demás ajustes para que ninguna pantalla
    // escriba su clave a mano. Mientras el usuario no lo encienda vale 0 y no hace nada.
    const [raw, players, records, positions, minN, variables, anthropometry, umbralesExc, confRaw] = await Promise.all([db.sessions.where('testId').equals(test.id).toArray(), db.players.toArray(), db.playerPositions.toArray(), listPositions(db), getSetting(db, 'percentileMinN'), db.variables.toArray(), db.anthropometry.toArray(), umbralesPuerta(db, getSetting), getSetting(db, AJUSTE_CONFIANZA)]);
    const sessions = expandRelative(variables, test.id, raw, withReferenceWeights(anthropometry, players), await pairContext(db, await db.tests.toArray(), test)).sessions;
    // 16/12/2026, pedido del usuario: el suelo de ruido se calcula AQUÍ, una sola vez por test, y no dentro de cada variable: `ruidoPorColumna`
    // recorre todas las sesiones de la plantilla y con 21 variables en la rejilla se repetiría veintiuna veces. El margen sale de las parejas de
    // sesiones próximas en el tiempo de TODOS los jugadores (no solo del que se mira): con una mediana de 3 sesiones por jugador, un margen propio
    // casi nunca llegaría al mínimo de parejas. La clave del mapa es `testId.variableId.lado`.
    // 24/12/2026: las variables EXCÉNTRICAS construyen su suelo de ruido solo con parejas en las que el jugador se movió igual. En el CMJ del
    // usuario, la EDRFD exigía un cambio de 97,9 N/s/kg para llamarlo real, con una mediana de plantilla de 124: el gráfico no podía detectar nada.
    // Filtrando las parejas en las que la profundidad o la velocidad de bajada cambiaron de verdad, el umbral baja a 55,3. Ver confusores.js.
    const confusores = confusoresDe(test.id, variables);
    const margenesConf = margenesConfusores(sessions, confusores, { testId: test.id });
    const porId = new Map(variables.map((v) => [v.id, v]));
    const admiteColumna = confusores.length
      ? (vid, antes, despues) => { const f = filtroParejas(porId.get(vid), confusores, margenesConf); return f ? f(antes, despues) : null; }
      : null;
    const ruido = ruidoPorColumna(sessions, { admiteColumna });
    // El ruido de una ASIMETRÍA no es el de un lado: hay que medirlo sobre la propia asimetría, sesión a sesión. Mapa aparte, con la misma clave
    // más el sufijo `.ASIM`, calculado solo para las variables que tienen las dos piernas.
    const ruidoAsim = new Map();
    for (const v of variables.filter((x) => x.testId === test.id && !x.archived)) {
      // 23/12/2026: la definición de «asimetría de una sesión» vive en `asimetria-contexto.js` y no aquí. Antes esta línea era una SEGUNDA
      // definición y además se dejaba fuera a las cinco ASYM que VALD trae ya calculadas, que guardan su valor en el lado 'S'.
      const r = ruidoDerivado(sessions, { testId: test.id, valorDe: (s) => asimetriaDeSesion(v, s) });
      if (r) ruidoAsim.set(`${test.id}.${v.id}.ASIM`, r);
    }
    return { sessions, players, records, positions, ruido, ruidoAsim, confusores, margenesConf, umbralesExc, confianza: Number(confRaw) === 90 ? 90 : CONFIANZA_DEFECTO, minN: Number.isInteger(minN) && minN >= 1 ? minN : MIN_N_DEFAULT };
  }, [db, test?.id ?? null, version]);
  return data;
}

// Contexto de percentiles de un jugador y una variable: referencia agrupada (ambos lados juntos), líneas P50/P75 de La Liga (todas las posiciones y por posición),
// P50 de la Premier y texto de percentil/zona para cualquier valor (se usa en los cursores de los gráficos).
export function refContext({ refData, test, variable, sides, filters, playerId, positionId, srcVar = null }) {
  const { sessions, players, records, minN } = refData;
  const playersById = Object.fromEntries(players.map((p) => [p.id, p]));
  const histories = {}; for (const r of records) (histories[r.playerId] ??= []).push(r);
  // El resultado actual se compara con el Personal Average de los demás jugadores (9/11/2026); el Personal Best con sus Personal Best. Ambas piernas juntas.
  const entries = (basis, posId = null) => referenciaPlantilla({ sessions, variable, sides, players: playersById, histories, basis, positionId: posId, from: filters.from, to: filters.to, protocolId: filters.protocolId, minN }).ref;
  // La estimación de la referencia Premier convierte newtons a múltiplos del peso: no vale para una carga en kilos relativa al peso (LOAD_BW), que además
  // no tiene referencia Premier. Se deja en null explícitamente para que un futuro cambio en `findPremier` no produzca una referencia inventada.
  const plRef = isRelative(variable)
    ? (variable.formula.op === 'LOAD_BW' || !srcVar ? null : estimateRelative(findPremier(test, srcVar), relFactor(variable)))
    : findPremier(test, variable);
  const cache = {};
  const ent = (basis, posId) => (cache[basis + ':' + posId] ??= entries(basis, posId));
  const vals = (basis, posId) => ent(basis, posId).filter((e) => e.playerId !== playerId).map((e) => e.value);
  const line = (p, posId) => { const v = vals('pa', posId); return v.length >= minN ? perfQuantile(v, p, variable.direction) : null; };
  const lines = { p50: line(0.5, null), p75: line(0.75, null), p50pos: positionId != null ? line(0.5, positionId) : null, p75pos: positionId != null ? line(0.75, positionId) : null, premier50: plRef ? plRef.cuts[2] : null, premier75: plRef && !plRef.signed ? plRef.cuts[3] : null };
  // ÚNICA evaluación de un valor frente a La Liga (referencia con ambos lados juntos): la usan la tabla Normative Benchmarking, las marcas de la escala y los cursores de los gráficos,
  // así que un mismo valor y base dan siempre el mismo percentil en todas partes.
  const evalValor = (value, basis = 'last', posId = null) => evaluate(ent(basis, posId), { playerId, value, direction: variable.direction, minN });
  const info = (value, basis = 'last') => {
    if (!Number.isFinite(value)) return [];
    const ev = evalValor(value, basis, null);
    const ll = !ev.sufficient ? `insufficient sample (N = ${ev.n}, min ${ev.minN})` : ev.percentilePerf != null ? `${nf(ev.percentilePerf, 0)}` : `P${nf(ev.percentileStat, 0)} (statistical, no colour)`;
    const pl = plRef ? placeAgainstPremier(plRef, value) : null;
    return [`La Liga percentile: ${ll}`, `Premier League: ${plRef ? (pl?.placed ? pl.text + (plRef.estimated ? ' (estimated)' : '') : 'not placed') : 'no reference'}`];
  };
  return { entries: ent, plRef, lines, info, evalValor, minN, histories, playersById };
}

const BASES = BASES_CONVENIO;

// Escala «Benchmark-Contextualized Positioning» de la variable seleccionada. (El cuadro de percentiles es ahora «Normative Benchmarking», en pages-normativo.js.)
// Con dos lados, la referencia de La Liga es UNA sola (los valores de ambos lados de todos los jugadores juntos), así que hay un único P50.
export function PercentilesPanel({ player, test, variable, mine, q, setQ, filters, stats, current, refData, abs = null, posJugador = null, vars = [] }) {
  if (!refData) return null;
  const { sessions: _s, positions, minN } = refData;
  const rp = q.rp ?? 'all';
  const positionId = rp === 'all' ? null : Number(rp);
  const sides = variable.sides === 'LR' ? ['L', 'R'] : ['S'];
  const ctx = refContext({ refData, test, variable, sides, filters, playerId: player.id, positionId: null, srcVar: abs?.variable ?? null });
  const plRef = ctx.plRef; // en medida relativa es una estimación (estimateRelative)
  const unit = variable.unit;
  const u = unit ? ` ${unit}` : '';
  // valor propio por fila y lado (mismos valores que el gráfico) y detalle para el cursor
  const own = (basis, sd) => {
    if (basis === 'last') { const c = current?.[sd]; return c ? { value: c.value, tip: fmtDay(c.date) } : null; }
    if (basis === 'pb') { const b = stats?.[sd]?.pb; return b?.defined ? { value: b.value, tip: `${b.viaCriterion ? `Session with the best ${b.criterionName} · ` : ''}${fmtDay(b.date)}${b.tied ? (b.sameDayTie ? ', tie on the same day' : ', tie: the most recent one is shown') : ''}` } : { value: null, tip: b?.reason ?? '' }; }
    const a = stats?.[sd]?.pa; return a?.defined ? { value: a.value, tip: `${fmtDay(a.from)} to ${fmtDay(a.to)}, ${a.sessions} session(s)${a.reps !== null ? `, ${a.reps} reps` : ', some session has no reps: it weighs 1'}` } : null;
  };
  // referencia agrupada por base (ambos lados juntos) y evaluación
  const pooled = {};
  for (const [b] of BASES) pooled[b] = ctx.entries(b, positionId);
  const cell = {};
  for (const [b] of BASES) for (const sd of sides) {
    const o = own(b, sd);
    cell[b + sd] = o && o.value != null ? { ...o, ev: evaluate(pooled[b], { playerId: player.id, value: o.value, direction: variable.direction, minN }), pl: plRef ? placeAgainstPremier(plRef, o.value) : null } : { ...(o ?? {}), value: null };
  }
  if (!BASES.some(([b]) => sides.some((sd) => cell[b + sd].value != null))) return html`<p class="muted">No valid sessions to compute percentiles in this period.</p>`;
  // Escala: bases del jugador (Latest, Personal Best, Personal Average) y marcas de referencia, todas opcionales. Por defecto: Latest, P50 La Liga y P50 Premier League (16/11/2026: «Latest» es la base por defecto en todo el dashboard).
  const nat = findNatera(test, variable); // referencias de Natera (solo Iso-Push): tres marcas opcionales y una columna en el cuadro
  const diasActual = [...new Set(sides.map((sd) => current?.[sd]?.date).filter(Boolean))];
  const etiquetaActual = diasActual.length ? diasActual.map(fmtDay).join(' / ') : 'Latest result'; // la fecha del test, como en el cuadro
  const baseRows = (b) => sides.map((sd) => (cell[b + sd].value != null ? { side: sd, value: cell[b + sd].value, ev: cell[b + sd].ev, info: ctx.info(cell[b + sd].value, b).join(' · ') } : null)).filter(Boolean);
  const ctxPos = posJugador != null ? refContext({ refData, test, variable, sides, filters, playerId: player.id, positionId: posJugador, srcVar: abs?.variable ?? null }) : null;
  const posNom = positions.find((p) => p.id === posJugador)?.name ?? 'position';
  // 23/12/2026: rótulo, color e icono salen de `convenio.js`, el mismo sitio del que beben el radar, el COMPOSITE y Evolución.
  const refDe = (k, linea) => { const e = estiloRef(k); return [k, rotuloRef(k, posNom), linea, e.color, e.icono, e.corto, e.fuente === 'premier']; };
  const REFS = [refDe('p50', ctx.lines.p50), refDe('p75', ctx.lines.p75),
    refDe('p50pos', ctxPos?.lines.p50pos ?? null), refDe('p75pos', ctxPos?.lines.p75pos ?? null),
    refDe('premier50', ctx.lines.premier50), refDe('premier75', ctx.lines.premier75),
    ...(nat ? [refDe('natN', nat.normal), refDe('natG', nat.good), refDe('natE', nat.excellent)] : [])];
  // 13/12/2026, petición del usuario: de partida solo el valor del jugador y P50 La Liga; la Premier se marca a mano.
  const chosenSm = q.sm === undefined ? ['last', 'p50'] : String(q.sm).split(',').filter((k) => k && k !== 'none');
  const baseOff = (b) => baseRows(b).length === 0;
  const refOff = (k) => REFS.find((r) => r[0] === k)[2] == null;
  const toggleSm = (k, on) => setQ({ sm: (on ? [...chosenSm, k] : chosenSm.filter((x) => x !== k)).join(',') || 'none' });
  const filas = [BASES[2], BASES[1], BASES[0]].filter(([b]) => chosenSm.includes(b) && !baseOff(b)).map(([b, n]) => { const rows = baseRows(b); return { base: b, etiqueta: b === 'pa' || b === 'pb' ? rotuloBase(b) : etiquetaActual, base: b, rows, asym: sides.length === 2 && rows.length === 2 ? asymmetryPct(rows[0].value, rows[1].value) : null }; });
  const refsSel = REFS.filter(([k]) => chosenSm.includes(k) && !refOff(k)).map(([k, n, v, color, icon, txt, premier]) => ({ key: k, v, icon, color, txt, premier, dash: false, label: `${n}: ${nfv(v)} ${unit ?? ''}` }));
  const insuf = filas.some((f) => f.rows.some((r) => r.ev.n && !r.ev.sufficient));
  // Filtros en cuatro filas (13/11/2026): medidas del jugador, La Liga, Premier League y Natera. El orden y el reparto los decide `agruparFiltros`, compartido con el radar y el gráfico longitudinal.
  const filtros = [
    ...BASES.map(([b, n]) => ({ key: b, label: b === 'last' ? etiquetaActual : n, off: baseOff(b), why: baseOff(b) ? 'No valid sessions in the period.' : '' })),
    ...REFS.map(([k, n]) => ({ key: k, label: n, off: refOff(k), why: refOff(k) ? (k.startsWith('premier') ? 'This variable is not in the Premier League tables.' : k.endsWith('pos') && posJugador == null ? 'The player has no main position.' : `Insufficient sample (minimum ${minN} players).`) : '' })),
  ];
  const escala = html`<section class="refs"><fieldset class="modes filas"><legend class="sec-titulo">Benchmark-Contextualized Positioning</legend>
      ${vars.length > 1 ? html`<${SelectorVariable} vars=${vars} value=${variable.id} onChange=${(v) => setQ({ v })} ancla="escala" />` : null}
      ${agruparFiltros(filtros).map((fila, i) => html`<div class="ref-fila" key=${'f' + i}>${fila.map((o) => html`<label class="check" key=${o.key} title=${o.why}><input type="checkbox" disabled=${o.off} checked=${!o.off && chosenSm.includes(o.key)} onChange=${(e) => toggleSm(o.key, e.target.checked)} /> ${o.label}</label>`)}</div>`)}</fieldset>
    ${filas.length ? html`<${EscalaG4} filas=${filas} refs=${refsSel} unit=${unit} />` : html`<p class="muted">Check at least one player marker (Latest, Personal Best or Personal Average) to see the scale.</p>`}
    ${insuf ? html`<p class="status warn">Insufficient sample to classify: no median is drawn and no colour is applied (N below ${minN}).</p>` : null}</section>`;
  return escala;
}
