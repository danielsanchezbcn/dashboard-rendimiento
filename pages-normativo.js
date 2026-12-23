// pages-normativo.js — «Normative Benchmarking»: UN SOLO cuadro por test (sustituye a la antigua tabla «todas las variables» y al cuadro por variable). Una columna por variable
// (con dos piernas, L a la izquierda y R a la derecha, cada una con su propio percentil) y, para la base elegida (Personal Average · Personal Best · Actual), las filas:
//   Valor (% variación) · Valor (percentil La Liga) · Valor (percentil Premier League) · Valor (Natera, solo Iso-Push) · Asimetría · Asimetría (percentil La Liga).
// Todos los percentiles salen de `refContext(...).evalValor`, la misma función que usan la escala y los cursores de los gráficos: un valor y una base dan el mismo percentil en todas partes.
// Pulsar el nombre de una variable la selecciona: el gráfico longitudinal y el resto de análisis pasan a ser de esa variable.
import { html, useState, useEffect, useRef } from './libs.js';
import { orderVars, isViewable, hasData, isRelative } from './relativos.js';
import { isIsoDerived, LOAD_VARIABLE_NAMES } from './isohold.js';
import { isAsymVariable, asymText, asymSideLetter, esDiferenciaAbsoluta, unidadAsimetria, usaPanelColumnas } from './catalogo.js';
import { MarcaCambio } from './ruido-ui.js';
import { ruidoPorColumna, cambioReal } from './ruido.js';
import { valorBase, valorPrevio, variacionPct, personalBestFor, fmtVar, rotuloComp, TIP_COMP, asimetriaDeBases } from './evolucion.js';
import { refContext, Banda } from './vista-percentiles.js';
import { evaluate, asimetriaCohen } from './percentiles.js';
import { cambioEnSd, textoSd } from './cohen.js';
import { placeAgainstPremier, PREMIER_SEASON } from './premier.js';
import { puertaPara } from './excentrica.js';
import { findNatera, classifyNatera, NATERA_SOURCE } from './natera.js';
import { fmtDay } from './fechas.js';
import { AsimTexto, asimClase, GradoCohen } from './asim-ui.js';
import { pctDominancia, dominanciaInvertida, NOTA_DOMINANCIA } from './dominancia.js';
import { Desplegable, Card } from './componentes.js';
import { dn } from './nombres.js';
import { BotonesImagen } from './copiar.js';
import { playerLabel } from './jugadores.js';
import { escalaDe } from './hip.js';
import { nf as nfBase } from './util.js';

// 23/12/2026: copia local de `nf` sustituida por la compartida de util.js. Había DIECISIETE, con tres decimales por defecto distintos
// (0, 1 y 2) y tres comprobaciones distintas de «esto no es un número»: unas escribían «NaN» en pantalla y otras «—». El nombre y los
// decimales de esta pantalla se conservan; la implementación es una sola.
const nf = (n, d = 2) => nfBase(n, d);
const BASES = [['last', 'Latest'], ['pa', 'Personal Average'], ['pb', 'Personal Best']];

// El formato de la variación y el rótulo de lo que compara cada base viven en evolucion.js (definición única: la comparten este cuadro,
// Asimetrías, Déficits y COMPOSITE). Se re-exporta para no romper lo que ya los importaba de aquí.
export { fmtVar };

// Reparte las columnas en bloques que caben en pantalla: cada bloque suma como máximo `presupuesto` subcolumnas (una variable con dos piernas ocupa 2, una de un solo valor ocupa 1).
// El orden se conserva (las variables siguen consecutivas); un bloque nunca queda vacío.
export function trocear(cols, presupuesto) {
  const out = []; let cur = [], suma = 0;
  for (const c of cols) {
    const w = c.span ?? 1;
    if (cur.length && suma + w > presupuesto) { out.push(cur); cur = []; suma = 0; }
    cur.push(c); suma += w;
  }
  if (cur.length) out.push(cur);
  return out;
}
// Subcolumnas que caben según el ancho de la ventana (menú lateral, márgenes y columna de rótulos descontados; ≥ 80 px por subcolumna).
export const presupuestoAncho = (anchoVentana) => Math.max(6, Math.min(14, Math.floor((anchoVentana - 460) / 80)));

function celdaPercentil(ev, forma = null) {
  if (!ev) return html`<span class="muted">—</span>`;
  if (!ev.sufficient || ev.percentileStat === null) return html`<span class="muted" title=${`Insufficient sample: ${ev.n ?? 0} player(s), minimum ${ev.minN}.`}>${'n<' + ev.minN}</span>`;
  return ev.band !== null ? html`<${Banda} ev=${ev} forma=${forma} />` : html`<span class=${'muted' + (forma ? ' ' + forma : '')} title="Statistical percentile, without performance colour.">P${nf(ev.percentileStat, 0)}</span>`;
}

// Iso-Hold y RM: orden de columnas pedido por el usuario (11/11/2026) — MVIC iso-push, carga externa, %PIMA y %SW/%BW. En el resto de tests no cambia nada.
const ORDEN_ISO = (v) => {
  const op = isIsoDerived(v) ? v.formula.op : null;
  if (op === 'ISO_MVIC') return 0;
  if (!op && LOAD_VARIABLE_NAMES.some((n) => n.toLowerCase() === String(v.name ?? '').trim().toLowerCase())) return 1;
  if (op === 'ISO_PIMA') return 2;
  if (op === 'ISO_LOAD_SW' || op === 'ISO_LOAD_BW') return 3;
  return op === 'RM_EST' ? 4 : 5;
};
export const ordenIsoHold = (vars) => (vars.some(isIsoDerived) ? vars.map((v, i) => [v, i]).sort((a, b) => ORDEN_ISO(a[0]) - ORDEN_ISO(b[0]) || a[1] - b[1]).map(([v]) => v) : vars);

// Valor, percentiles, Premier, Natera y asimetría de cada variable de un test para un jugador. ÚNICA fuente: la usan el cuadro Normative Benchmarking y el
// bloque de Déficits, para que un mismo dato no pueda salir distinto en dos sitios (el error «68 frente a 60/68» de 9m nació justo de tener dos cálculos).
export function columnasNormativas({ player, test, catalog, sessions, refData, vars, base, f, positionId }) {
  const { minN } = refData;
  const from = f.from ?? null, to = f.to ?? null;
  const playersById = Object.fromEntries(refData.players.map((p) => [p.id, p]));
  const histories = {}; for (const r of refData.records) (histories[r.playerId] ??= []).push(r);
  // Asimetría absoluta de cada jugador con ambos lados (misma base): cada medida se compara solo consigo misma.
  // 30/11/2026: la cuenta vive en percentiles.js (`entradasAsimetria`), compartida con «Strength vs. Perimeters», para que la misma asimetría no
  // pueda dar dos percentiles distintos según la pantalla. Aquí solo se le pasan las sesiones y los filtros de este cuadro.
  // 3/12/2026: donde antes iba el percentil de asimetría ahora va el GRADO DE COHEN (NORMAL / MOD HIGH / HIGH), por decisión del usuario. El cálculo
  // vive en percentiles.js (`asimetriaCohen`), compartido con «Strength vs. Perimeters», «Asimetrías» y «Déficits», para que la misma asimetría no
  // pueda recibir dos grados distintos según la pantalla. A diferencia del percentil, ahora también se calcula para las medidas que van en diferencia
  // absoluta (grados, centímetros, puntos): la media y la SD funcionan en cualquier unidad.
  // El suelo de ruido de este test, una sola vez por llamada (recorre las sesiones de la plantilla buscando parejas próximas).
  const ruidoCol = ruidoPorColumna(refData.sessions ?? [], {});
  // La puerta de la fase excéntrica de ESTE test (null mientras los umbrales estén apagados, que es lo normal).
  const puerta = puertaPara(test, catalog.variables, refData.umbralesExc ?? {});
  const gradoAsim = (v, magnitud) => asimetriaCohen({ sessions: refData.sessions, variable: v, players: playersById, histories, basis: base, positionId, from, to, protocolId: f.protocolId, minN, magnitud, puerta });
  return vars.map((v) => {
    const sides = v.sides === 'LR' ? ['L', 'R'] : ['S'];
    const srcVar = isRelative(v) ? catalog.variables.find((x) => x.id === v.formula.operands[0]) ?? null : null;
    const ctx = refContext({ refData, test, variable: v, sides, filters: f, playerId: player.id, positionId, srcVar });
    const nat = findNatera(test, v);
    const lado = {};
    for (const sd of sides) {
      const x = valorBase(sessions, v, sd, base, f);
      const act = valorBase(sessions, v, sd, 'last', f);
      const prev = valorPrevio(sessions, v, sd, f);
      // «Latest» se compara con la sesión previa; con Personal Average / Personal Best, el resultado de la última sesión se compara con ese valor.
      const vari = act ? variacionPct(act.value, base === 'last' ? prev?.value : x?.value) : null;
      // 3/12/2026 (método de Cohen): el MISMO cambio, además, en desviaciones típicas del grupo. Un 5 % de altura de salto y un 5 % de RFD no son
      // comparables —cada variable tiene su dispersión—, y en SD sí lo son: es como Cohen expresa el progreso en sus resúmenes longitudinales. El
      // porcentaje no se toca; esto va al lado, en pequeño. La dispersión es la de la plantilla por Personal Average, con el jugador fuera (D28a).
      const refVari = base === 'last' ? prev?.value : x?.value;
      const variSd = act ? cambioEnSd({ actual: act.value, referencia: refVari, valoresGrupo: ctx.entries('pa', null).filter((e) => e.playerId !== player.id).map((e) => e.value) }) : null;
      const pbReason = base === 'pb' && !x && act ? personalBestFor(sessions, v, sd, f).reason ?? null : null;
      // 20/12/2026, decisión del usuario: la variación se marca en TODAS las pantallas cuando no supera el error de medición, y no solo en
      // Asimetrías y el cuadro unificado. Se calcula aquí, junto al porcentaje que acompaña, con la misma `cambioReal` de ruido.js, y así
      // Normative, el COMPOSITE, Déficits y el cuadro unificado reciben la misma respuesta en vez de pedírsela cada uno por su cuenta.
      const rn = ruidoCol.get(`${v.testId}.${v.id}.${sd}`) ?? null;
      const real = act ? cambioReal(refVari, act.value, rn?.te) : null;
      lado[sd] = { x, act, prev, vari, variSd, pbReason, ruido: rn, real, ev: x ? ctx.evalValor(x.value, base, positionId) : null, pl: x && ctx.plRef ? placeAgainstPremier(ctx.plRef, x.value) : null, nat: nat && x ? classifyNatera(nat, x.value) : null };
    }
    const L = lado.L?.x, R = lado.R?.x;
    // 20/12/2026: la regla de «misma medición» vive en `asimetriaDeBases`, compartida con la pantalla de Asimetrías y con la referencia de
    // plantilla. Cuando los dos lados no son de la misma sesión no hay asimetría, y `asimReason` dice por qué en vez de dejar un hueco mudo.
    const { pct: asim, reason: asimReason } = asimetriaDeBases(v, L, R, base);
    const evAsim = Number.isFinite(asim) && sides.length === 2 ? gradoAsim(v, asim) : null;
    return { v, sides, span: sides.length, lado, asim, asimReason, evAsim, ctx, nat, hayPl: !!ctx.plRef, est: !!ctx.plRef?.estimated, asy: isAsymVariable(v) };
  });
}


export function NormativeBenchmarking({ player, test, catalog, sessions, refData, q, setQ, selectedId, abs = null, posJugador = null }) {
  const refTabla = useRef(null);
  const [ancho, setAncho] = useState(typeof window === 'undefined' ? 1440 : window.innerWidth);
  useEffect(() => { const h = () => setAncho(window.innerWidth); window.addEventListener('resize', h); return () => window.removeEventListener('resize', h); }, []);
  if (!refData) return null;
  const { positions, minN } = refData;
  const from = q.from || null, to = q.to || null;
  const proto = q.p ?? 'all';
  const f = { from, to, protocolId: proto === 'all' ? undefined : proto === 'none' ? null : Number(proto) };
  // 26/11/2026 (pedido del usuario): se retira el selector «La Liga reference». El percentil de toda La Liga y el de la posición principal del
  // jugador se enseñan SIEMPRE, cada uno en su fila, en vez de tener que cambiar de referencia a mano para ver uno u otro.
  const positionId = null;
  // Las variables con ESCALA CERRADA (los grados clínicos de la exploración de cadera, 0–3, y el impingement) quedan fuera de este cuadro: un percentil
  // de La Liga sobre un juicio clínico ordinal no significa nada y se leería como si lo significara. Su déficit se decide por criterio, en el bloque
  // «Exploración de cadera» de Déficits (27/11/2026). Si el test no tiene ninguna otra variable, el cuadro entero no se dibuja.
  const visibles = orderVars(catalog.variables.filter((v) => v.testId === test.id && isViewable(v) && hasData(v, sessions) && !escalaDe(v)));
  const normales = ordenIsoHold(visibles.filter((v) => !isAsymVariable(v)));
  const sel = visibles.find((v) => v.id === selectedId) ?? null;
  // Todas las variables en columnas (por defecto) o, si el test lo tiene desactivado en el Catálogo, solo la variable seleccionada. Una variable de asimetría de VALD solo aparece si es la seleccionada.
  const vars = usaPanelColumnas(test) ? [...normales, ...(sel && isAsymVariable(sel) ? [sel] : [])] : [sel ?? normales[0]].filter(Boolean);
  if (!vars.length) return null;
  const puedePB = (v) => !!v.pbCriterion || v.direction === 'higher' || v.direction === 'lower';
  const bases = vars.some(puedePB) ? BASES : BASES.filter(([k]) => k !== 'pb'); // sin criterio ni dirección en ninguna variable no hay «mejor»: sin Personal Best
  const base = bases.some(([k]) => k === q.pn) ? q.pn : 'last';
  const cols = columnasNormativas({ player, test, catalog, sessions, refData, vars, base, f, positionId });
  // Percentil dentro de la posición principal del jugador. Es el MISMO cálculo, con la muestra reducida a esa posición: si no llega al mínimo,
  // la celda lo dice («n<10») en vez de quedarse en blanco.
  const colsPos = posJugador == null ? null : columnasNormativas({ player, test, catalog, sessions, refData, vars, base, f, positionId: posJugador });
  const nombrePos = posJugador == null ? null : (positions.find((p) => p.id === posJugador)?.name ?? 'deleted position');
  const tienePl = cols.some((c) => c.hayPl), tieneNat = cols.some((c) => c.nat), tieneLR = cols.some((c) => c.sides.length === 2);
  const tieneEvAsim = cols.some((c) => c.evAsim);
  const fechas = (k) => cols.flatMap((c) => Object.values(c.lado).map((l) => l.x?.[k]).filter(Boolean));
  const lastDate = cols.flatMap((c) => Object.values(c.lado).map((l) => l.act?.date).filter(Boolean)).sort().at(-1) ?? null;
  const paFrom = fechas('from').sort()[0] ?? null, paTo = fechas('date').sort().at(-1) ?? null;
  const crit = vars.find((v) => v.pbCriterion)?.pbCriterion ?? null;
  const critCorto = crit ? (/\bRSI\b/i.test(crit.name) ? 'RSI' : crit.name) : '';
  const etq = (k, n) => {
    if (k !== base) return k === 'pb' && crit ? `Personal Best (best ${critCorto} session)` : n;
    if (k === 'last') return `Latest${lastDate ? ` (${fmtDay(lastDate)})` : ''}`;
    if (k === 'pb') return crit ? `Personal Best (best ${critCorto} session)` : 'Personal Best';
    return `Personal Average${paFrom && paTo ? (paFrom === paTo ? ` (${fmtDay(paTo)})` : ` (${fmtDay(paFrom)} – ${fmtDay(paTo)})`) : ''}`;
  };
  const pick = (id) => { setQ({ v: id }); setTimeout(() => document.getElementById('detalle-variable')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 250); };
  const tipVal = (c, sd) => { const x = c.lado[sd]?.x; return x ? `${sd === 'S' ? '' : sd === 'L' ? 'Left · ' : 'Right · '}${base === 'pa' ? `${fmtDay(x.from)} to ${fmtDay(x.date)}` : fmtDay(x.date)}${c.lado[sd].act && base !== 'last' ? ` · latest session ${fmtDay(c.lado[sd].act.date)}: ${nf(c.lado[sd].act.value)}` : ''}` : ''; };
  const rotuloVar = `Value (${rotuloComp(base)})`;
  const tipVar = TIP_COMP[base];
  const bloques = trocear(cols, presupuestoAncho(ancho));
  const celdasLado = (c, fn, cls = '') => c.sides.map((sd) => html`<td key=${c.v.id + sd} class=${cls + (c.v.id === selectedId ? ' sel' : '')}>${fn(c.lado[sd], sd)}</td>`);
  const celdaUnica = (c, contenido) => html`<td key=${c.v.id} colSpan=${c.span} class=${c.v.id === selectedId ? 'sel' : ''}>${contenido}</td>`;
  const valorTxt = (c, l) => (c.asy ? asymText(l.x.value, 2) : nf(l.x.value));
  const tabla = (blk, i) => html`<div class="table-wrap pano-wrap" key=${'b' + i}><table class="pano norm"><caption class="sr">${dn(test.name)}: value and percentiles for each variable and leg (${etq(base, '')})</caption>
    <thead><tr><td class="pano-lab"></td>${blk.map((c) => html`<th key=${c.v.id} colSpan=${c.span} scope="colgroup" class=${c.v.id === selectedId ? 'sel' : ''}><button type="button" class="pano-th" aria-pressed=${c.v.id === selectedId} title="Show the longitudinal chart and the rest of the analysis for this variable" onClick=${() => pick(c.v.id)}><span class="pano-nm">${dn(c.v.name)}</span>${c.v.unit ? html`<small>${c.v.unit}</small>` : null}</button></th>`)}</tr>
      ${blk.some((c) => c.sides.length === 2) ? html`<tr class="lados"><td class="pano-lab"></td>${blk.flatMap((c) => (c.sides.length === 2 ? [html`<th key=${c.v.id + 'L'} scope="col" class="l"><abbr title="Left">L</abbr></th>`, html`<th key=${c.v.id + 'R'} scope="col" class="r"><abbr title="Right">R</abbr></th>`] : [html`<th key=${c.v.id + 'S'} scope="col" class="sr">Value</th>`]))}</tr>` : null}</thead>
    <tbody>
      <tr><th scope="row" class="pano-lab" title=${tipVar}>${rotuloVar}</th>${blk.flatMap((c) => celdasLado(c, (l, sd) => (l.x ? html`<span class=${'val ' + (sd === 'L' ? 'l' : sd === 'R' ? 'r' : '') + (c.asy ? ' ' + asimClase(l.x.value) : '')} title=${tipVal(c, sd)}><strong>${valorTxt(c, l)}</strong>${fmtVar(l.vari) ? html` <small class="var">(${fmtVar(l.vari)})</small>` : null}${fmtVar(l.vari) ? html`<${MarcaCambio} ruido=${l.ruido} real=${l.real} />` : null}${textoSd(l.variSd) ? html`<small class="var-sd" title="The same change, in standard deviations of La Liga for this variable. It lets you compare progress across different variables: 5 % of jump height and 5 % of RFD are not the same thing, but 1 SD and 1 SD are.">${textoSd(l.variSd)}</small>` : null}</span>` : html`<span class="muted" title=${l.pbReason ?? ''}>—</span>`), 'num'))}</tr>
      <tr><th scope="row" class="pano-lab" title="Percentile of each leg against the La Liga reference (both legs of every player pooled), for the selected basis">La Liga percentile</th>${blk.flatMap((c) => celdasLado(c, (l) => celdaPercentil(l.ev, 'nu-ref-liga')))}</tr>
      <tr><th scope="row" class="pano-lab" title=${colsPos ? `Percentile within the player's main position (${nombrePos}), same calculation with the sample restricted to that position` : 'This player has no main position assigned: assign it on their profile'}>La Liga ${nombrePos ?? '(position)'} percentile</th>${colsPos
        ? blk.flatMap((c) => { const cp = colsPos.find((x) => x.v.id === c.v.id); return celdasLado(c, (l, sd) => (cp?.lado[sd] ? celdaPercentil(cp.lado[sd].ev, 'nu-ref-pos') : html`<span class="muted">—</span>`)); })
        : [html`<td key="sinpos" colSpan=${blk.reduce((n, c) => n + c.span, 0)} class="muted">This player has no main position assigned: it is set on their profile.</td>`]}</tr>
      ${tienePl ? html`<tr><th scope="row" class="pano-lab" title="The Premier League publishes cut-offs (P5, P25, P50, P75, P95): the zone is shown, without interpolation. For relative measures it is an estimate (*).">Premier League percentile</th>${blk.flatMap((c) => (!c.hayPl ? [celdaUnica(c, html`<span class="muted" title="No Premier League reference">—</span>`)] : celdasLado(c, (l) => (l.pl?.placed ? html`<span class=${l.pl.band ? `badge band-${l.pl.band}` : 'badge badge-neutro'} title=${l.pl.reason ?? ''}>${l.pl.text}${c.est ? '*' : ''}</span>` : l.x ? html`<span class="muted">not placed</span>` : html`<span class="muted">—</span>`))))}</tr>` : null}
      ${tieneNat ? html`<tr><th scope="row" class="pano-lab" title="Natera classification (Run-Specific Iso-Push only, relative maximal strength)">Natera benchmarks</th>${blk.flatMap((c) => (!c.nat ? [celdaUnica(c, html`<span class="muted">—</span>`)] : celdasLado(c, (l) => (l.nat ? html`<span class=${`badge band-${l.nat.band}`}>${l.nat.text}</span>` : html`<span class="muted">—</span>`))))}</tr>` : null}
      ${/* 30/11/2026: la letra y el color son los del lado DOMINANTE; en las medidas de movilidad ese es el del número más bajo. La magnitud no cambia. */ ''}
      ${tieneLR ? html`<tr><th scope="row" class="pano-lab" title=${'Interlimb asymmetry: |R − L| ÷ the greater of the two in magnitude × 100, with the letter of the dominant side (for variables in degrees or clinical scales: R − L, in its unit). ' + NOTA_DOMINANCIA}>Asymmetry</th>${blk.map((c) => { const dm = pctDominancia(c.v, c.asim); return celdaUnica(c, c.sides.length === 2 && Number.isFinite(c.asim) ? html`<span title=${dominanciaInvertida(c.v) ? NOTA_DOMINANCIA : undefined}><${AsimTexto} pct=${dm} texto=${esDiferenciaAbsoluta(c.v) ? `${nf(Math.abs(dm), 1)} ${unidadAsimetria(c.v)}${asymSideLetter(dm) ? ' ' + asymSideLetter(dm) : ''}` : null} /></span>` : c.asimReason ? html`<span class="muted" title=${c.asimReason}>different days</span>` : '—'); })}</tr>` : null}
      ${tieneEvAsim ? html`<tr><th scope="row" class="pano-lab" title="SD grade (Daniel Cohen's method) for this asymmetry, against the same measure in the rest of La Liga: NORMAL up to mean + 0.5 SD, MOD HIGH up to mean + 1 SD, HIGH above that. The number below is how far it is from the La Liga mean, in standard deviations.">Asymmetry (SD grade)</th>${blk.map((c) => celdaUnica(c, c.evAsim ? html`<${GradoCohen} ev=${c.evAsim} />` : '—'))}</tr>` : null}
    </tbody></table></div>`;
  // Motivos por los que no hay Personal Best (se listan en las notas; en la tabla la celda lleva el motivo como ayuda).
  const sinPB = base === 'pb' ? cols.flatMap((c) => c.sides.map((sd) => (c.lado[sd].pbReason ? `${dn(c.v.name)}${c.sides.length === 2 ? ` (${sd})` : ''}: ${c.lado[sd].pbReason}` : null)).filter(Boolean)) : [];
  const selCol = cols.find((c) => c.v.id === selectedId) ?? cols[0];
  const plRef = selCol?.ctx.plRef ?? null, natSel = selCol?.nat ?? null, unitSel = selCol?.v.unit ?? '', uSel = unitSel ? ` ${unitSel}` : '';
  const posName = positionId === null ? 'all positions' : positions.find((p) => p.id === positionId)?.name ?? 'deleted position';
  // «data-ancla»: al elegir un test, la pantalla baja hasta aquí (15/11/2026). Se localiza por la marca y no por una referencia al nodo, porque el
  // cuadro se vuelve a crear al cambiar de test.
  return html`<section class="panorama" data-ancla="normativo" aria-label=${`${dn(test.name)}: Normative Benchmarking`}>
    <h4 class="sec-titulo">Normative Benchmarking</h4>
    <div class="filters">
      <fieldset class="modes"><legend>Value shown</legend>${bases.map(([k, n]) => html`<label class="check" key=${k}><input type="radio" name="pano-base" checked=${base === k} onChange=${() => setQ({ pn: k })} /> ${etq(k, n)}</label>`)}</fieldset>
    </div>
    <${BotonesImagen} obtener=${() => refTabla.current} nombre=${`normative-benchmarking_${dn(test.name)}_${base}`} titulo=${`${playerLabel(player)} · ${dn(test.name)} · Normative Benchmarking · ${etq(base, '')}`} />
    <div ref=${refTabla} class="pano-todas exportable">${bloques.map(tabla)}</div>
    ${sinPB.length ? html`<p class="muted">${sinPB.join(' · ')}</p>` : null}
    <${Desplegable} titulo="Notes and percentile method">
      <p class="muted"><strong>What each option means and what it is compared with.</strong></p>
      <ul class="plain muted">
        <li><strong>Personal Average:</strong> the mean of every valid session of this player within the selected period and protocol (each session is already the mean of its repetitions; sessions are weighted by the number of repetitions, and weigh 1 when it is unknown). Compared with the Personal Average of the other La Liga players.</li>
        <li><strong>Personal Best:</strong> the player's best result. If the test defines a criterion (RSI in CMJ, SL CMJ, Hop Test and Drop Jump 30/45 cm; Jump Height in Squat Jump) it is the value of the session with the best criterion, so that every variable comes from the same session; otherwise, the best value according to the direction of the variable (higher or lower is better). Compared with the Personal Best of the other players.</li>
        <li><strong>Latest:</strong> the value of the player's last valid session. Compared with the Personal Average of the other players (not with their latest sessions), so that today's result is placed against what is usual in La Liga.</li>
      </ul>
      <p class="muted"><strong>Change in brackets.</strong> With «Latest»: against the previous valid session. With «Personal Average» or «Personal Best»: the latest session against that value. It is (new − reference) ÷ |reference| × 100, computed per leg; it is not shown when there is no previous session or the reference is 0.</p>
      <p class="muted"><strong>Percentiles.</strong> Exact percentile by mid-rank. La Liga reference (${posName}): one value per player and basis, excluded sessions left out, <strong>no synthetic data and without this player</strong>; minimum ${minN} players (change it in Settings). With two legs, the reference pools the left and right values of every player (a single P50) and <strong>each leg is ranked separately</strong> against it. The performance percentile takes the direction of the variable into account (lower is better → it is inverted); without a direction, the colour shows the position within La Liga. Six colour bands, as in the guide. «n&lt;${minN}» = insufficient sample. Hover over a value to see its dates.</p>
      <p class="muted"><strong>Asymmetry.</strong> |R − L| ÷ max × 100 with the letter of the higher side (for variables in degrees, R − L in degrees). Its percentile is computed against the asymmetries of the other players on the same basis (more asymmetry = worse) and is indicative only.</p>
      ${selCol ? html`<p class="muted"><strong>${dn(selCol.v.name)}</strong> (selected variable):</p>` : null}
      ${natSel ? html`<p class="muted">Natera (${natSel.unit}): Normal from ${nf(natSel.normal, 2)} · Good from ${nf(natSel.good, 2)} · Excellent from ${nf(natSel.excellent, 2)}. Source: ${NATERA_SOURCE}. The limits are applied as continuous intervals (the source publishes ranges with rounding gaps). Below «Normal» the source gives no label: it is shown in red, as decided by the user. Whether the thresholds are per leg or per player has not been verified; they are applied to each leg.</p>` : null}
      ${abs ? html`<p class="muted">Relative measure (${unitSel}): the La Liga percentiles are computed on this relative measure.${plRef?.estimated ? html` Premier League, ESTIMATED: the Premier League publishes force (N) and body mass (P5 72.0 · P25 76.6 · P50 81.8 · P75 88.2 · P95 97.1 kg) separately, not the ratio between them. Estimated cut-offs (${unitSel}) P5/P25/P50/P75/P95 = ${plRef.cuts.map((c) => nf(c, 2)).join(' · ')}; possible range between minimum and maximum dispersion: ${plRef.range.lo.map((a, i) => `${nf(a, 2)}–${nf(plRef.range.hi[i], 2)}`).join(' · ')} (the median is the same at both ends).` : ''}</p>` : null}
      ${!plRef ? html`<p class="muted">This variable is not in the Premier League tables provided (${PREMIER_SEASON}): it has no Premier League percentile.</p>`
        : html`<p class="muted">Premier League (${PREMIER_SEASON}, «In Season» table${plRef.unitConverted ? ', converted to the unit of the catalogue' : ''}): the zone between the published cut-offs (P5, P25, P50, P75, P95) is shown, without interpolating percentiles. P50 = ${nf(plRef.cuts[2], 3)}${uSel}. The Premier League thresholds are not validated as performance thresholds. * = estimated.</p>`}
    <//>
    ${/* 22/12/2026 — ASIMETRÍA POR MÉTRICA FRENTE A LA PREMIER. Nace del informe 2025/26 de la Premier League, que enseña la asimetría de
         cada métrica como una distribución y concluye que un umbral único no vale: la liga entera cabe en ±13 % en el impulso concéntrico
         y se reparte en ±29 % en la fuerza de aterrizaje. Va DENTRO de este panel, y no en una pantalla aparte, porque usa exactamente la
         misma base (`base`) y las mismas sesiones que la tabla de arriba: separarlos sería arriesgarse a que un día enseñen bases
         distintas sin que nadie lo note. Solo sale si el test tiene alguna asimetría con referencia con signo. */ ''}
    ${/* 23/12/2026, decisión del usuario: se retira «Asymmetry by metric vs Premier League». Lo que hacía ese cuadro —colocar cada métrica
         sobre la anchura normal de una referencia— lo hace ahora «Asymmetry by metric» en la pantalla del test, debajo de «Interlimb
         Asymmetry Over Time», con DOS mejoras: la referencia es la propia base de datos del usuario (y la Premier solo donde la plantilla
         no llega a los 10 jugadores), y detrás va el suelo de ruido, que es lo que dice si la cifra se distingue del error de medición.
         Tener los dos cuadros era tener dos sitios que contestan casi lo mismo con referencias distintas. */ ''}
  </section>`;
}
