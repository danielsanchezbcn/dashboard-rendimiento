// pages-normativo-unificado.js — «Normative Benchmarking» de CMJ y SL CMJ en UN SOLO cuadro, idéntico en los dos tests (6/12/2026, pedido del usuario).
//
// Cambia la ORIENTACIÓN respecto al cuadro normal: aquí cada VARIABLE es una fila y las columnas son CMJ (bilateral) · SL CMJ izquierda · SL CMJ
// derecha · Asimetría. Así caben las 18 variables en una pantalla y se lee de un vistazo el salto a dos piernas contra cada pierna suelta.
//
// REGLA DE ORO DE ESTE FICHERO: aquí NO se calcula ningún dato. Los valores, los percentiles, la Premier y el grado de Cohen salen tal cual de
// `columnasNormativas` (pages-normativo.js), la misma función que alimenta el cuadro normal y el bloque de Déficits. Este módulo solo EMPAREJA las
// variables de los dos tests por su nombre y las coloca. Si alguna vez un número de este cuadro no coincidiera con el del cuadro normal, el fallo
// estaría en el emparejamiento, nunca en un segundo cálculo: no existe (lección del «68 frente a 60/68»).
//
// EL HUECO ENTRE LAS COLUMNAS NO ES DECORATIVO. El percentil del CMJ se calcula contra la distribución de valores BILATERALES y el del SL CMJ contra
// la de piernas sueltas: son dos referencias distintas y sus colores no son comparables entre sí. La separación lo recuerda a la vista.
import { html, useRef } from './libs.js';
import { orderVars, isViewable, hasData } from './relativos.js';
import { isAsymVariable, asymSideLetter, esDiferenciaAbsoluta, unidadAsimetria } from './catalogo.js';
import { fmtVar, rotuloComp, TIP_COMP } from './evolucion.js';
import { textoSd } from './cohen.js';
import { fmtDay } from './fechas.js';
import { AsimTexto, asimClase, GradoCohen } from './asim-ui.js';
import { pctDominancia, dominanciaInvertida, NOTA_DOMINANCIA } from './dominancia.js';
import { Desplegable } from './componentes.js';
import { dn, mismoTest } from './nombres.js';
import { BotonesImagen } from './copiar.js';
import { playerLabel } from './jugadores.js';
import { escalaDe } from './hip.js';
import { columnasNormativas } from './pages-normativo.js';
import { PREMIER_SEASON } from './premier.js';
import { BANDS } from './percentiles.js';

const nf = (n, d = 2) => (n === null || n === undefined || !Number.isFinite(n) ? '—' : Number(n).toLocaleString('es-ES', { maximumFractionDigits: d }));
const BASES = [['last', 'Latest'], ['pa', 'Personal Average'], ['pb', 'Personal Best']];

// Los dos tests que comparte este cuadro. Se emparejan por nombre con `mismoTest` (la misma función que usa COHEN para encontrar el SL CMJ), así que
// da igual cómo estén escritos en el Catálogo. Devuelve null si falta alguno de los dos o si está archivado: entonces cada test sigue con su cuadro normal.
export const PAREJA = ['CMJ', 'SL CMJ'];
export function parejaNormativa(test, catalog) {
  if (!test || !catalog) return null;
  const esBil = mismoTest(test.name, 'CMJ'), esUni = mismoTest(test.name, 'SL CMJ');
  if (!esBil && !esUni) return null;
  const busca = (n) => (catalog.tests ?? []).find((t) => !t.archived && mismoTest(t.name, n)) ?? null;
  const bil = esBil ? test : busca('CMJ');
  const uni = esUni ? test : busca('SL CMJ');
  if (!bil || !uni || bil.id === uni.id) return null;
  return { bil, uni, otro: esBil ? uni : bil, esBil };
}

// Clave de emparejamiento: el nombre de la variable normalizado. CMJ y SL CMJ escriben igual las 15 variables que comparten («ECC DECEL RFD»,
// «JH (imp-mom)»…), así que basta con quitar espacios de sobra y mayúsculas. No se intenta adivinar nada más: dos variables solo se emparejan si se
// llaman igual. Una que no encuentre pareja ocupa su fila con la otra columna vacía, nunca se empareja «por parecido».
export const claveVar = (nombre) => String(nombre ?? '').trim().toLowerCase().replace(/\s+/g, ' ');

// Variables que entran en el cuadro, en orden: primero las del test bilateral (en su orden del Catálogo) y después las que solo existen en el
// unilateral. Las variables de asimetría que VALD ya trae calculadas (CMJ) quedan fuera, igual que en el cuadro normal, salvo que sea la seleccionada.
// Las de escala cerrada (grados clínicos) también, por la misma razón que en el cuadro normal.
export function variablesUnificadas({ catalog, testBil, testUni, sesionesBil, sesionesUni, selectedId = null }) {
  const util = (v, ses) => isViewable(v) && hasData(v, ses) && !escalaDe(v);
  const deTest = (t, ses) => orderVars((catalog.variables ?? []).filter((v) => v.testId === t.id && util(v, ses)));
  const bil = deTest(testBil, sesionesBil), uni = deTest(testUni, sesionesUni);
  const sueltaAsim = (lista) => lista.filter((v) => !isAsymVariable(v) || v.id === selectedId);
  const filas = [];
  const porClave = new Map();
  for (const v of sueltaAsim(bil)) {
    const k = claveVar(v.name);
    const fila = { clave: k, vBil: v, vUni: null };
    porClave.set(k, fila); filas.push(fila);
  }
  for (const v of sueltaAsim(uni)) {
    const k = claveVar(v.name);
    const ya = porClave.get(k);
    if (ya && !ya.vUni) { ya.vUni = v; continue; }
    const fila = { clave: k, vBil: null, vUni: v };
    porClave.set(k, fila); filas.push(fila);
  }
  return filas;
}

// Une las columnas de los dos tests en filas listas para dibujar. `colsBil`/`colsUni` son la salida de `columnasNormativas` y se buscan por id de
// variable: no se recalcula nada. `posBil`/`posUni` son las mismas columnas con la muestra reducida a la posición del jugador.
export function filasUnificadas({ variables, colsBil, colsUni, posBil = null, posUni = null }) {
  const porId = (cols) => new Map((cols ?? []).map((c) => [c.v.id, c]));
  const mB = porId(colsBil), mU = porId(colsUni), mBP = porId(posBil), mUP = porId(posUni);
  return variables.map((f) => {
    const bil = f.vBil ? mB.get(f.vBil.id) ?? null : null;
    const uni = f.vUni ? mU.get(f.vUni.id) ?? null : null;
    const v = f.vUni ?? f.vBil;
    return {
      clave: f.clave,
      nombre: dn(v.name),
      unidad: v.unit ?? '',
      vBil: f.vBil, vUni: f.vUni,
      bil, uni,
      bilPos: f.vBil ? mBP.get(f.vBil.id) ?? null : null,
      uniPos: f.vUni ? mUP.get(f.vUni.id) ?? null : null,
    };
  });
}

// Percentil de una celda: el elegido en «Referencia» manda (negrita y color de fondo) y el otro va detrás, atenuado. Siempre con «P» delante
// (6/12/2026, pedido del usuario). Si la muestra no llega al mínimo, se escribe «n<10» en vez de dejarlo en blanco.
function textoPercentil(ev) {
  if (!ev) return null;
  if (!ev.sufficient || ev.percentileStat === null) return { txt: 'n<' + ev.minN, banda: null, tip: `Muestra insuficiente: ${ev.n ?? 0} jugador(es), mínimo ${ev.minN}.` };
  const p = ev.band !== null ? ev.percentilePerf : ev.percentileStat;
  return { txt: 'P' + nf(p, 0), banda: ev.band === null ? null : BANDS[ev.band]?.key ?? null, tip: ev.band === null ? 'Percentil estadístico, sin color de rendimiento.' : null };
}

export function NormativoUnificado({ player, catalog, pareja, sesionesBil, sesionesUni, refDataBil, refDataUni, testActual, q, setQ, selectedId, posJugador = null }) {
  const refTabla = useRef(null); // antes de cualquier return: los hooks no pueden quedar detrás de una salida temprana
  if (!refDataBil || !refDataUni) return null;
  const { bil, uni } = pareja;
  const { positions, minN } = refDataBil;
  const from = q.from || null, to = q.to || null;
  const proto = q.p ?? 'all';
  const fActual = { from, to, protocolId: proto === 'all' ? undefined : proto === 'none' ? null : Number(proto) };
  // El protocolo elegido pertenece al test que se está mirando: aplicarlo al OTRO test compararía contra un identificador que allí no existe y
  // vaciaría sus columnas. Al test compañero se le pasan solo las fechas.
  const fPara = (t) => (t.id === testActual.id ? fActual : { from, to });
  const variables = variablesUnificadas({ catalog, testBil: bil, testUni: uni, sesionesBil, sesionesUni, selectedId });
  if (!variables.length) return null;
  const varsBil = variables.map((f) => f.vBil).filter(Boolean);
  const varsUni = variables.map((f) => f.vUni).filter(Boolean);
  const puedePB = (v) => !!v.pbCriterion || v.direction === 'higher' || v.direction === 'lower';
  const todas = [...varsBil, ...varsUni];
  const bases = todas.some(puedePB) ? BASES : BASES.filter(([k]) => k !== 'pb');
  const base = bases.some(([k]) => k === q.pn) ? q.pn : 'last';
  // «Referencia»: decide cuál de los dos percentiles de La Liga va en negrita y pinta la celda. Los dos números se ven SIEMPRE en todas las celdas.
  const refPos = q.nr === 'pos' && posJugador != null;
  const calc = (t, ses, refData, vars, positionId) => (vars.length ? columnasNormativas({ player, test: t, catalog, sessions: ses, refData, vars, base, f: fPara(t), positionId }) : []);
  const colsBil = calc(bil, sesionesBil, refDataBil, varsBil, null);
  const colsUni = calc(uni, sesionesUni, refDataUni, varsUni, null);
  const posBil = posJugador == null ? null : calc(bil, sesionesBil, refDataBil, varsBil, posJugador);
  const posUni = posJugador == null ? null : calc(uni, sesionesUni, refDataUni, varsUni, posJugador);
  const filas = filasUnificadas({ variables, colsBil, colsUni, posBil, posUni });
  const nombrePos = posJugador == null ? null : (positions.find((p) => p.id === posJugador)?.name ?? 'posición eliminada');
  const todasCols = [...colsBil, ...colsUni];
  const tienePl = todasCols.some((c) => c.hayPl);
  // Fechas para los rótulos de las bases: las de los dos tests juntos.
  const lados = todasCols.flatMap((c) => Object.values(c.lado));
  const lastDate = lados.map((l) => l.act?.date).filter(Boolean).sort().at(-1) ?? null;
  const paFrom = lados.map((l) => l.x?.from).filter(Boolean).sort()[0] ?? null;
  const paTo = lados.map((l) => l.x?.date).filter(Boolean).sort().at(-1) ?? null;
  const crit = todas.find((v) => v.pbCriterion)?.pbCriterion ?? null;
  const critCorto = crit ? (/\bRSI\b/i.test(crit.name) ? 'RSI' : crit.name) : '';
  const etq = (k, n) => {
    if (k !== base) return k === 'pb' && crit ? `Personal Best (best ${critCorto} session)` : n;
    if (k === 'last') return `Latest${lastDate ? ` (${fmtDay(lastDate)})` : ''}`;
    if (k === 'pb') return crit ? `Personal Best (best ${critCorto} session)` : 'Personal Best';
    return `Personal Average${paFrom && paTo ? (paFrom === paTo ? ` (${fmtDay(paTo)})` : ` (${fmtDay(paFrom)} – ${fmtDay(paTo)})`) : ''}`;
  };
  // Al pulsar el nombre de una variable se selecciona la del TEST QUE SE ESTÁ MIRANDO (el gráfico longitudinal de abajo es de ese test). Si la fila
  // no tiene variable en ese test, el nombre no es un botón: no habría nada que seleccionar.
  const varDelTest = (fila) => (testActual.id === bil.id ? fila.vBil : fila.vUni);
  const pick = (id) => { setQ({ v: id }); setTimeout(() => document.getElementById('detalle-variable')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 250); };

  const tipVal = (col, sd) => {
    const x = col?.lado[sd]?.x; if (!x) return '';
    const act = col.lado[sd].act;
    return `${base === 'pa' ? `${fmtDay(x.from)} a ${fmtDay(x.date)}` : fmtDay(x.date)}${act && base !== 'last' ? ` · última sesión ${fmtDay(act.date)}: ${nf(act.value)}` : ''}`;
  };
  // UNA celda de valor. Reúne lo que antes ocupaba cuatro filas del cuadro normal: valor y variación, los dos percentiles de La Liga y la banda de la
  // Premier. El fondo de la celda es la banda del percentil elegido en «Referencia»; el número siempre está escrito, el color nunca es el único canal.
  const celda = (col, colPos, sd, clase) => {
    if (!col || !col.lado[sd]) return html`<td class=${'nu-c nu-vacia ' + clase}><span class="muted" title="Esta variable no existe en este test">—</span></td>`;
    const l = col.lado[sd];
    const evAll = l.ev ?? null;
    const evPos = colPos?.lado[sd]?.ev ?? null;
    const pAll = textoPercentil(evAll), pPos = textoPercentil(evPos);
    const manda = refPos ? pPos : pAll, otro = refPos ? pAll : pPos;
    const banda = manda?.banda ?? null;
    if (!l.x) return html`<td class=${'nu-c nu-vacia ' + clase}><span class="muted" title=${l.pbReason ?? 'Sin dato para esta base'}>—</span></td>`;
    return html`<td class=${'nu-c ' + clase + (banda ? ' band-' + banda : '')}>
      <span class="nu-val" title=${tipVal(col, sd)}><strong>${nf(l.x.value)}</strong>${fmtVar(l.vari) ? html` <small class="nu-var">(${fmtVar(l.vari)})</small>` : null}</span>
      ${textoSd(l.variSd) ? html`<small class="nu-sd" title="El mismo cambio, en desviaciones típicas de la plantilla en esta variable: sirve para comparar progresos entre variables distintas.">${textoSd(l.variSd)}</small>` : null}
      <span class="nu-p">${manda ? html`<strong title=${manda.tip ?? `Percentil La Liga · ${refPos ? nombrePos : 'todas las posiciones'}`}>${manda.txt}</strong>` : html`<strong class="muted">—</strong>`}${otro ? html` <span class="nu-p2" title=${otro.tip ?? `Percentil La Liga · ${refPos ? 'todas las posiciones' : nombrePos ?? 'posición'}`}>${otro.txt}</span>` : null}</span>
      ${l.pl?.placed ? html`<span class=${'badge band-' + l.pl.band + ' nu-pl'} title=${'Premier League ' + PREMIER_SEASON + (col.est ? ' (estimada)' : '')}>${l.pl.text}${col.est ? '*' : ''}</span>` : col.hayPl ? html`<span class="nu-pl muted">sin ubicar</span>` : null}
    </td>`;
  };
  const celdaAsim = (col) => {
    if (!col || col.sides.length !== 2 || !Number.isFinite(col.asim)) return html`<td class="nu-c nu-asim nu-vacia"><span class="muted">—</span></td>`;
    const dm = pctDominancia(col.v, col.asim);
    return html`<td class="nu-c nu-asim">
      <span class=${'nu-asim-t ' + (asimClase(dm) || '')} title=${dominanciaInvertida(col.v) ? NOTA_DOMINANCIA : undefined}><${AsimTexto} pct=${dm} texto=${esDiferenciaAbsoluta(col.v) ? `${nf(Math.abs(dm), 1)} ${unidadAsimetria(col.v)}${asymSideLetter(dm) ? ' ' + asymSideLetter(dm) : ''}` : null} /></span>
      ${col.evAsim ? html`<${GradoCohen} ev=${col.evAsim} />` : null}
    </td>`;
  };

  const tabla = html`<div class="table-wrap pano-wrap"><table class="pano nu"><caption class="sr">${dn(bil.name)} y ${dn(uni.name)}: valor y percentiles de cada variable (${etq(base, '')})</caption>
    <thead>
      <tr class="nu-grupo"><td class="nu-lab"></td><th scope="col">${dn(bil.name)}</th><th scope="colgroup" colSpan="2" class="nu-sep">${dn(uni.name)}</th><th scope="col">Asimetría</th></tr>
      <tr class="nu-sub"><td class="nu-lab">Variable</td><th scope="col">Bilateral</th><th scope="col" class="nu-sep nu-l">Izquierda</th><th scope="col" class="nu-r">Derecha</th><th scope="col">${dn(uni.name)}</th></tr>
    </thead>
    <tbody>
      ${filas.map((fi) => {
        const vSel = varDelTest(fi);
        const esSel = vSel && vSel.id === selectedId;
        const asimCol = fi.uni ?? (fi.bil?.sides.length === 2 ? fi.bil : null);
        return html`<tr key=${fi.clave} class=${esSel ? 'sel' : null}>
          <th scope="row" class="nu-lab">${vSel
            ? html`<button type="button" class="nu-nm" aria-pressed=${!!esSel} title="Mostrar el gráfico longitudinal y el resto del análisis de esta variable" onClick=${() => pick(vSel.id)}>${fi.nombre}</button>`
            : html`<span class="nu-nm nu-nm-fijo" title=${`Esta variable solo existe en ${dn(fi.vBil ? bil.name : uni.name)}`}>${fi.nombre}</span>`}${fi.unidad ? html`<small>${fi.unidad}</small>` : null}</th>
          ${fi.bil && fi.bil.sides.length === 2
            ? html`<td class="nu-c nu-par">${fi.bil.sides.map((sd) => html`<span key=${sd} class=${'nu-mini ' + (sd === 'L' ? 'nu-l' : 'nu-r')}><abbr title=${sd === 'L' ? 'Izquierda' : 'Derecha'}>${sd}</abbr> ${nf(fi.bil.lado[sd]?.x?.value)}</span>`)}</td>`
            : celda(fi.bil, fi.bilPos, 'S', 'nu-bil')}
          ${celda(fi.uni, fi.uniPos, 'L', 'nu-sep nu-izq')}
          ${celda(fi.uni, fi.uniPos, 'R', 'nu-der')}
          ${celdaAsim(asimCol)}
        </tr>`;
      })}
    </tbody></table></div>`;

  const sinPB = base === 'pb' ? todasCols.flatMap((c) => c.sides.map((sd) => (c.lado[sd].pbReason ? `${dn(c.v.name)}${c.sides.length === 2 ? ` (${sd})` : ''}: ${c.lado[sd].pbReason}` : null)).filter(Boolean)) : [];
  return html`<section class="panorama" data-ancla="normativo" aria-label=${`${dn(bil.name)} y ${dn(uni.name)}: Normative Benchmarking`}>
    <h4 class="sec-titulo">Normative Benchmarking · ${dn(bil.name)} + ${dn(uni.name)}</h4>
    <div class="filters">
      <fieldset class="modes"><legend>Value shown</legend>${bases.map(([k, n]) => html`<label class="check" key=${k}><input type="radio" name="nu-base" checked=${base === k} onChange=${() => setQ({ pn: k })} /> ${etq(k, n)}</label>`)}</fieldset>
      <label>Referencia <select class="nu-ref" value=${refPos ? 'pos' : 'todas'} onChange=${(e) => setQ({ nr: e.target.value })}>
        <option value="todas">La Liga · todas las posiciones</option>
        ${posJugador == null ? null : html`<option value="pos">La Liga · ${nombrePos}</option>`}
      </select></label>
    </div>
    <${BotonesImagen} obtener=${() => refTabla.current} nombre=${`normative-benchmarking_${dn(bil.name)}-${dn(uni.name)}_${base}`} titulo=${`${playerLabel(player)} · ${dn(bil.name)} + ${dn(uni.name)} · Normative Benchmarking · ${etq(base, '')}`} />
    <div ref=${refTabla} class="pano-todas nu-todas">${tabla}</div>
    ${posJugador == null ? html`<p class="muted">Este jugador no tiene posición principal asignada: se le asigna en su ficha. Mientras tanto, cada celda enseña un solo percentil (La Liga, todas las posiciones).</p>` : null}
    ${sinPB.length ? html`<p class="muted">${sinPB.join(' · ')}</p>` : null}
    <${Desplegable} titulo="Cómo se lee este cuadro">
      <p class="muted"><strong>Por qué hay un hueco entre el CMJ y el SL CMJ.</strong> El percentil del CMJ se calcula contra la distribución de valores bilaterales de La Liga y el del SL CMJ contra la de piernas sueltas (las dos piernas de todos los jugadores juntas). Son dos referencias distintas: los colores de un lado y del otro no se pueden comparar entre sí, y el hueco lo recuerda a la vista.</p>
      <p class="muted"><strong>Qué hay en cada celda.</strong> Arriba el valor y, entre paréntesis, el cambio respecto a la referencia de la base elegida; debajo, en desviaciones típicas de la plantilla. Después los dos percentiles de La Liga: en negrita el que manda (el elegido en «Referencia»), detrás y atenuado el otro. Abajo, la banda de la Premier League.</p>
      <p class="muted"><strong>El filtro «Referencia» solo cambia la lectura, no los datos.</strong> Decide cuál de los dos percentiles va en negrita y pinta el fondo de la celda: contra toda La Liga o contra la posición principal del jugador${nombrePos ? ` (${nombrePos})` : ''}. Los dos números siguen viéndose siempre.</p>
      <p class="muted"><strong>Percentiles.</strong> Percentil exacto por rango medio, con el jugador fuera de su propia referencia, sin datos sintéticos y con un mínimo de ${minN} jugadores (se cambia en Ajustes). «n&lt;${minN}» = muestra insuficiente. Con dos piernas, la referencia junta la izquierda y la derecha de todos los jugadores (un solo P50) y <strong>cada pierna se ordena por separado</strong> contra ella.</p>
      <p class="muted"><strong>Premier League (${PREMIER_SEASON}).</strong> La Premier publica cortes (P5, P25, P50, P75, P95), no percentiles exactos: por eso se enseña la ZONA entre cortes y nunca un número interpolado. «*» = corte estimado.${tienePl ? '' : ' Ninguna variable de este cuadro tiene referencia Premier.'}</p>
      <p class="muted"><strong>Asimetría.</strong> |R − L| ÷ máximo × 100 con la letra del lado dominante (en las medidas en grados, R − L en su unidad), y debajo el grado de Cohen contra la misma asimetría en el resto de la plantilla. Es la asimetría del SL CMJ: la del salto bilateral solo existe en las variables que VALD da por pierna. ${NOTA_DOMINANCIA}</p>
      <p class="muted"><strong>Benchmarks de Natera.</strong> No aparecen: solo existen para los tres Iso-Push, nunca para CMJ ni SL CMJ.</p>
      <p class="muted"><strong>Filas con una columna vacía.</strong> Una variable que solo existe en uno de los dos tests ocupa igualmente su fila, con la otra columna en gris. No se emparejan variables «parecidas»: solo las que se llaman igual.</p>
    <//>
  </section>`;
}
