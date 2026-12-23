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
import { dentroDelRuido } from './ruido.js';
import { MarcaCambio } from './ruido-ui.js';
import { html, useRef } from './libs.js';
import { orderVars, isViewable, hasData } from './relativos.js';
import { isAsymVariable, asymSideLetter, esDiferenciaAbsoluta, unidadAsimetria } from './catalogo.js';
import { fmtVar, rotuloComp, TIP_COMP } from './evolucion.js';
import { textoSd } from './cohen.js';
import { fmtDay } from './fechas.js';
import { AsimTexto, asimClase, GradoCohen } from './asim-ui.js';
import { pctDominancia, dominanciaInvertida, NOTA_DOMINANCIA } from './dominancia.js';
import { Desplegable, Card } from './componentes.js';
import { dn, mismoTest } from './nombres.js';
import { BotonesImagen } from './copiar.js';
import { playerLabel } from './jugadores.js';
import { escalaDe } from './hip.js';
import { columnasNormativas } from './pages-normativo.js';
import { PREMIER_SEASON } from './premier.js';
import { BANDS } from './percentiles.js';
import { nf as nfBase } from './util.js';

// 23/12/2026: este archivo tenía su propia copia de `nf`. Había SEIS, con tres decimales por defecto distintos (0, 1 y 2), así que leer
// `nf(x)` no decía cuántos decimales salían. El nombre y los decimales de esta pantalla se conservan; la implementación es la compartida.
const nf = (n, d = 2) => nfBase(n, d);
const BASES = [['last', 'Latest'], ['pa', 'Personal Average'], ['pb', 'Personal Best']];
// Contra QUÉ se compara el % de cada celda. `columnasNormativas` lo calcula así: con «Latest», la última sesión contra la ANTERIOR; con Personal
// Average o Personal Best, la última sesión contra ese valor. Antes esto se leía en el rótulo de la fila («Value (% change vs previous session)»);
// girada la tabla ese rótulo desapareció y el usuario se quedó sin saber qué comparaba el número (6/12/2026). Ahora va dentro del paréntesis.
const CONTRA = { last: 'vs prev', pa: 'vs PA', pb: 'vs PB' };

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
  if (!ev.sufficient || ev.percentileStat === null) return { txt: 'n<' + ev.minN, banda: null, tip: `Insufficient sample: ${ev.n ?? 0} player(s), minimum ${ev.minN}.` };
  const p = ev.band !== null ? ev.percentilePerf : ev.percentileStat;
  return { txt: 'P' + nf(p, 0), banda: ev.band === null ? null : BANDS[ev.band]?.key ?? null, tip: ev.band === null ? 'Statistical percentile, no performance colour.' : null };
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
  const nombrePos = posJugador == null ? null : (positions.find((p) => p.id === posJugador)?.name ?? 'deleted position');
  const todasCols = [...colsBil, ...colsUni];
  const tienePl = todasCols.some((c) => c.hayPl);
  // Fechas de los rótulos de las bases. Se dan SEPARADAS POR TEST (6/12/2026): el CMJ y el SL CMJ casi nunca se miden el mismo día, y con una sola
  // fecha el usuario no sabía de cuál de los dos era ni cuándo se midió el otro.
  const ladosDe = (cols) => cols.flatMap((c) => Object.values(c.lado));
  const ultimaDe = (cols) => ladosDe(cols).map((l) => l.act?.date).filter(Boolean).sort().at(-1) ?? null;
  const rangoDe = (cols) => { const ls = ladosDe(cols); return [ls.map((l) => l.x?.from).filter(Boolean).sort()[0] ?? null, ls.map((l) => l.x?.date).filter(Boolean).sort().at(-1) ?? null]; };
  const porTest = (f) => [[bil, colsBil], [uni, colsUni]].map(([t, cols]) => [dn(t.name), f(cols)]).filter(([, v]) => v).map(([n, v]) => `${n} ${v}`).join(' · ');
  const fechasUltima = porTest((cols) => { const d = ultimaDe(cols); return d ? fmtDay(d) : null; });
  const fechasRango = porTest((cols) => { const [a, b] = rangoDe(cols); return b ? (a && a !== b ? `${fmtDay(a)} – ${fmtDay(b)}` : fmtDay(b)) : null; });
  const crit = todas.find((v) => v.pbCriterion)?.pbCriterion ?? null;
  const critCorto = crit ? (/\bRSI\b/i.test(crit.name) ? 'RSI' : crit.name) : '';
  const etq = (k, n) => {
    if (k !== base) return k === 'pb' && crit ? `Personal Best (best ${critCorto} session)` : n;
    if (k === 'last') return `Latest${fechasUltima ? ` (${fechasUltima})` : ''}`;
    if (k === 'pb') return crit ? `Personal Best (best ${critCorto} session)` : 'Personal Best';
    return `Personal Average${fechasRango ? ` (${fechasRango})` : ''}`;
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
  // EL CONTENIDO DE UNA CELDA, en tres líneas fijas. Es una COLUMNA FLEX, no texto que se va apilando: los hijos de un contenedor flex se colocan
  // uno por línea pase lo que pase con su `display`, así que las líneas no pueden fundirse. Se hizo así el 6/12/2026 porque al usuario se le juntaron
  // el valor y el percentil en un mismo renglón («287P61 P60») en las celdas sin % de cambio, y la maquetación no debe depender de ganar una pelea
  // de especificidad en CSS. Las tres líneas: valor + unidad · (cambio en % y en SD) · los dos percentiles y la banda de la Premier.
  // 16/12/2026, pedido del usuario: el suelo de ruido llega a la tabla. El margen sale del mapa que `useRefData` calcula por test con las parejas
  // de sesiones próximas de toda la plantilla; se busca en los dos mapas (bilateral y unilateral) porque la clave lleva el test dentro, así que
  // solo uno puede responder. Sin parejas suficientes no hay entrada y no se escribe nada: un hueco es honesto, una etiqueta inventada no.
  const ruidoDe = (clave) => refDataBil?.ruido?.get(clave) ?? refDataUni?.ruido?.get(clave)
    ?? refDataBil?.ruidoAsim?.get(clave) ?? refDataUni?.ruidoAsim?.get(clave) ?? null;
  // 20/12/2026: el cálculo y las palabras vienen de `columnasNormativas` y de `MarcaCambio`. Antes este cuadro repetía aquí la llamada a
  // `cambioReal` y escribía su propio texto: la misma pregunta contestada en dos sitios, que es como empiezan las discrepancias.
  const etiquetaCambio = (col, sd, l) => html`<${MarcaCambio} ruido=${l.ruido ?? ruidoDe(`${col.v.testId}.${col.v.id}.${sd}`)} real=${l.real} />`;

  const trio = (col, colPos, sd) => {
    const l = col.lado[sd];
    const evPos = colPos?.lado[sd]?.ev ?? null;
    const pAll = textoPercentil(l.ev ?? null), pPos = textoPercentil(evPos);
    const manda = refPos ? pPos : pAll, otro = refPos ? pAll : pPos;
    const pct = fmtVar(l.vari), sdTxt = textoSd(l.variSd);
    return {
      banda: manda?.banda ?? null,
      cuerpo: html`<span class="nu-caja">
        <span class="nu-val" title=${tipVal(col, sd)}><strong>${nf(l.x.value)}</strong>${col.v.unit ? html`<span class="nu-u">${col.v.unit}</span>` : null}</span>
        ${etiquetaCambio(col, sd, l)}
        ${pct || sdTxt ? html`<span class="nu-cmp" title=${`The change of the latest session against ${base === 'last' ? 'the previous session' : base === 'pa' ? 'their Personal Average' : 'their Personal Best'}. In SD: the same change in standard deviations of La Liga, so it can be compared across different variables.`}>(${[pct ? `${pct} ${CONTRA[base]}` : null, sdTxt].filter(Boolean).join(' · ')})</span>` : null}
        ${/* 22/12/2026: cada percentil dice QUÉ REFERENCIA es, además de si manda. `nu-ref-liga` = toda La Liga, `nu-ref-pos` = su
             posición. Hasta ahora los dos números solo se distinguían por negrita contra atenuado, y eso dice cuál manda —lo que
             elige el filtro «Referencia»—, no de quién es cada uno. Sin estas clases, la hoja de estilos no puede darles forma. */ ''}
        <span class="nu-p">
          ${manda ? html`<strong class=${refPos ? 'nu-ref-pos' : 'nu-ref-liga'} title=${manda.tip ?? `La Liga percentile · ${refPos ? nombrePos : 'all positions'}`}>${manda.txt}</strong>` : html`<strong class="muted">—</strong>`}
          ${otro ? html`<span class=${'nu-p2 ' + (refPos ? 'nu-ref-liga' : 'nu-ref-pos')} title=${otro.tip ?? `La Liga percentile · ${refPos ? 'all positions' : nombrePos ?? 'position'}`}>${otro.txt}</span>` : null}
          ${l.pl?.placed ? html`<span class=${'badge band-' + l.pl.band + ' nu-pl'} title=${'Premier League ' + PREMIER_SEASON + (col.est ? ' (estimated)' : '')}>${l.pl.text}${col.est ? '*' : ''}</span>` : col.hayPl ? html`<span class="nu-pl muted">not placed</span>` : null}
        </span>
      </span>`,
    };
  };
  const vacia = (clase, tip) => html`<td class=${'nu-c nu-vacia ' + clase}><span class="muted" title=${tip}>—</span></td>`;
  const celda = (col, colPos, sd, clase) => {
    if (!col || !col.lado[sd]) return vacia(clase, 'This variable does not exist in this test');
    if (!col.lado[sd].x) return vacia(clase, col.lado[sd].pbReason ?? 'No data for this base');
    const t = trio(col, colPos, sd);
    return html`<td class=${'nu-c ' + clase + (t.banda ? ' band-' + t.banda : '')}>${t.cuerpo}</td>`;
  };
  // La celda del CMJ cuando la variable viene POR PIERNAS dentro del salto bilateral (hoy solo «con impulse 100ms per limb»). Antes se apretaban los
  // dos números en un renglón y se leían mal, sin cambio respecto a la sesión previa (6/12/2026). Ahora cada pierna lleva el mismo trío que cualquier
  // otra celda, con su marca de lado delante, para que no haya una maquetación distinta que pueda romperse por su cuenta.
  const celdaPorPiernas = (col, colPos, clase) => html`<td class=${'nu-c nu-piernas ' + clase}><span class="nu-piernas-fila">
    ${col.sides.map((sd) => {
      if (!col.lado[sd]?.x) return html`<span key=${sd} class="nu-pierna"><abbr class=${sd === 'L' ? 'nu-l' : 'nu-r'} title=${sd === 'L' ? 'Left' : 'Right'}>${sd}</abbr><span class="muted">—</span></span>`;
      const t = trio(col, colPos, sd);
      return html`<span key=${sd} class=${'nu-pierna' + (t.banda ? ' band-' + t.banda : '')}><abbr class=${sd === 'L' ? 'nu-l' : 'nu-r'} title=${sd === 'L' ? 'Left' : 'Right'}>${sd}</abbr>${t.cuerpo}</span>`;
    })}
  </span></td>`;
  // La asimetría también en columna: el porcentaje, el grado de Cohen y el cambio en SD, cada uno en su línea. Iban pegados («4,1 % LHIGH»).
  const celdaAsim = (col) => {
    if (!col || col.sides.length !== 2 || !Number.isFinite(col.asim)) return html`<td class="nu-c nu-asim nu-vacia"><span class="muted">—</span></td>`;
    const dm = pctDominancia(col.v, col.asim);
    return html`<td class="nu-c nu-asim"><span class="nu-caja">
      <span class=${'nu-asim-t ' + (asimClase(dm) || '')} title=${dominanciaInvertida(col.v) ? NOTA_DOMINANCIA : undefined}><${AsimTexto} pct=${dm} texto=${esDiferenciaAbsoluta(col.v) ? `${nf(Math.abs(dm), 1)} ${unidadAsimetria(col.v)}${asymSideLetter(dm) ? ' ' + asymSideLetter(dm) : ''}` : null} /></span>
      ${(() => { const r = ruidoDe(`${col.v.testId}.${col.v.id}.ASIM`); if (!r) return null;
        const dentro = dentroDelRuido(col.asim, r.te);
        return html`<span class=${dentro ? 'nu-ruido' : 'nu-margen'}
          title=${`Measurement margin of this asymmetry: ± ${nf(r.margen, 1)}, from ${r.n} close session pairs across La Liga. Below it, the asymmetry cannot be told apart from zero.`}
          >± ${nf(r.margen, 1)}${dentro ? ' · ≈ noise' : ''}</span>`; })()}
      ${col.evAsim ? html`<${GradoCohen} ev=${col.evAsim} />` : null}
    </span></td>`;
  };

  const tabla = html`<div class="table-wrap pano-wrap"><table class="pano nu"><caption class="sr">${dn(bil.name)} and ${dn(uni.name)}: value and percentiles of each variable (${etq(base, '')})</caption>
    <thead>
      <tr class="nu-grupo"><td class="nu-lab"></td><th scope="col">${dn(bil.name)}</th><th scope="colgroup" colSpan="2" class="nu-sep">${dn(uni.name)}</th><th scope="col">${dn(uni.name)}</th></tr>
      <tr class="nu-sub"><td class="nu-lab">Variable</td><th scope="col">Bilateral</th><th scope="col" class="nu-sep nu-l">Left</th><th scope="col" class="nu-r">Right</th><th scope="col">Asymmetry</th></tr>
    </thead>
    <tbody>
      ${filas.map((fi) => {
        const vSel = varDelTest(fi);
        const esSel = vSel && vSel.id === selectedId;
        const asimCol = fi.uni ?? (fi.bil?.sides.length === 2 ? fi.bil : null);
        return html`<tr key=${fi.clave} class=${esSel ? 'sel' : null}>
          <th scope="row" class="nu-lab">${vSel
            ? html`<button type="button" class="nu-nm" aria-pressed=${!!esSel} title="Show the longitudinal chart and the rest of the analysis for this variable" onClick=${() => pick(vSel.id)}>${fi.nombre}</button>`
            : html`<span class="nu-nm nu-nm-fijo" title=${`This variable only exists in ${dn(fi.vBil ? bil.name : uni.name)}`}>${fi.nombre}</span>`}</th>
          ${fi.bil && fi.bil.sides.length === 2 ? celdaPorPiernas(fi.bil, fi.bilPos, 'nu-bil') : celda(fi.bil, fi.bilPos, 'S', 'nu-bil')}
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
      <label>Reference <select class="nu-ref" value=${refPos ? 'pos' : 'todas'} onChange=${(e) => setQ({ nr: e.target.value })}>
        <option value="todas">La Liga · all positions</option>
        ${posJugador == null ? null : html`<option value="pos">La Liga · ${nombrePos}</option>`}
      </select></label>
    </div>
    <${BotonesImagen} obtener=${() => refTabla.current} nombre=${`normative-benchmarking_${dn(bil.name)}-${dn(uni.name)}_${base}`} titulo=${`${playerLabel(player)} · ${dn(bil.name)} + ${dn(uni.name)} · Normative Benchmarking · ${etq(base, '')}`} />
    <div ref=${refTabla} class="pano-todas nu-todas exportable">${tabla}</div>
    ${posJugador == null ? html`<p class="muted">This player has no main position assigned: it is set on their profile. In the meantime each cell shows a single percentile (La Liga, all positions).</p>` : null}
    ${sinPB.length ? html`<p class="muted">${sinPB.join(' · ')}</p>` : null}
    <${Desplegable} titulo="How to read this table">
      <p class="muted"><strong>Por qué hay un hueco entre el CMJ y el SL CMJ.</strong> El percentil del CMJ se calcula contra la distribución de valores bilaterales de La Liga y el del SL CMJ contra la de piernas sueltas (las dos piernas de todos los jugadores juntas). Son dos referencias distintas: los colores de un lado y del otro no se pueden comparar entre sí, y el hueco lo recuerda a la vista.</p>
      <p class="muted"><strong>Qué hay en cada celda.</strong> Arriba el valor y, entre paréntesis, el cambio respecto a la referencia de la base elegida; debajo, en desviaciones típicas de la plantilla. Después los dos percentiles de La Liga: en negrita el que manda (el elegido en «Referencia»), detrás y atenuado el otro. Abajo, la banda de la Premier League.</p>
      <p class="muted"><strong>El filtro «Referencia» solo cambia la lectura, no los datos.</strong> Decide cuál de los dos percentiles va en negrita y pinta el fondo de la celda: contra toda La Liga o contra la posición principal del jugador${nombrePos ? ` (${nombrePos})` : ''}. Los dos números siguen viéndose siempre.</p>
      <p class="muted"><strong>Percentiles.</strong> Percentil exacto por rango medio, con el jugador fuera de su propia referencia, sin datos sintéticos y con un mínimo de ${minN} jugadores (se cambia en Ajustes). «n&lt;${minN}» = muestra insuficiente. Con dos piernas, la referencia junta la izquierda y la derecha de todos los jugadores (un solo P50) y <strong>cada pierna se ordena por separado</strong> contra ella.</p>
      <p class="muted"><strong>Premier League (${PREMIER_SEASON}).</strong> La Premier publica cortes (P5, P25, P50, P75, P95), no percentiles exactos: por eso se enseña la ZONA entre cortes y nunca un número interpolado. «*» = corte estimado.${tienePl ? '' : ' Ninguna variable de este cuadro tiene referencia Premier.'}</p>
      <p class="muted"><strong>Asimetría.</strong> |R − L| ÷ máximo × 100 con la letra del lado dominante (en las medidas en grados, R − L en su unidad), y debajo el grado de Cohen contra la misma asimetría en el resto de la plantilla. Es la asimetría del SL CMJ: la del salto bilateral solo existe en las variables que VALD da por pierna. ${NOTA_DOMINANCIA}</p>
      <p class="muted"><strong>Benchmarks de Natera.</strong> No aparecen: solo existen para los tres Iso-Push, nunca para CMJ ni SL CMJ.</p>
      <p class="muted"><strong>Filas con una columna vacía.</strong> Una variable que solo existe en uno de los dos tests ocupa igualmente su fila, con la otra columna en gris. No se emparejan variables «parecidas»: solo las que se llaman igual.</p>
    <//>
    ${/* 22/12/2026 — el MISMO cuadro que en Normative Benchmarking, aquí también. El CMJ se dibuja con este panel unificado y es
         precisamente el test con más asimetrías con referencia de la Premier (cinco): dejarlo fuera habría sido dejarlo fuera justo
         donde hace falta. Las dos llamadas usan `base` y las sesiones de su propio panel, que es lo que hay que respetar; la definición
         del cálculo es única y vive en asimetrias.js. */ ''}
    ${/* 23/12/2026, decisión del usuario: se retira «Asymmetry by metric vs Premier League». Lo que hacía ese cuadro —colocar cada métrica
         sobre la anchura normal de una referencia— lo hace ahora «Asymmetry by metric» en la pantalla del test, debajo de «Interlimb
         Asymmetry Over Time», con DOS mejoras: la referencia es la propia base de datos del usuario (y la Premier solo donde la plantilla
         no llega a los 10 jugadores), y detrás va el suelo de ruido, que es lo que dice si la cifra se distingue del error de medición.
         Tener los dos cuadros era tener dos sitios que contestan casi lo mismo con referencias distintas. */ ''}
  </section>`;
}
