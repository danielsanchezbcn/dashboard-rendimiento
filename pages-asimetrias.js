// pages-asimetrias.js — bloque «Asimetrías» del perfil del jugador (10/11/2026): todas las asimetrías del jugador organizadas por bloque → subcategoría → test → variable.
// Cada fila lleva una barra desde el eje central: hacia la izquierda y azul si domina Left, hacia la derecha y naranja si domina Right. Longitud proporcional a la magnitud, con una escala común.
// Variables por lado (L y R): asimetría D25 = (R − L) ÷ máx × 100; en grados (ángulos) = R − L en °, con su propia escala. Variables «ASYM» de VALD (un valor con signo, %): se usan tal cual.
// Valores de la base elegida (Latest, Personal Average o Personal Best), calculados con las mismas funciones que el resto del perfil. Las variables relativas (BW/SW) no se repiten.
import { html, useMemo } from './libs.js';
import { orderVars, isViewable, hasData, isRelative, expandRelative } from './relativos.js';
import { isAsymVariable, asymText, esDiferenciaAbsoluta, unidadAsimetria, asimetriaLR, testExcluidoDeAsimetrias, variableExcluidaDeAsimetrias } from './catalogo.js';
import { valorBase, valorPrevio, variacionBase, fmtVar, fmtPuntos, rotuloComp, TIP_COMP, asimetriaDeBases } from './evolucion.js';
import { AsimTexto, GradoCohen } from './asim-ui.js';
import { pctDominancia, dominanciaInvertida, NOTA_DOMINANCIA } from './dominancia.js';
import { fmtDay } from './fechas.js';
import * as RU from './ruido.js';
import { MarcaRuido, MarcaCambio } from './ruido-ui.js';
import { dn, mismoTest } from './nombres.js';
import { Desplegable, Plegable, BarraFija, useLoad } from './componentes.js';
import { useApp } from './context.js';
import { getSetting } from './db.js';
import { withReferenceWeights } from './relaciones.js';
import { asimetriaCohen, MIN_N_DEFAULT } from './percentiles.js';
import { esTestDeCarga, esPorcentajeBW } from './isohold.js';
import { grupoNme, ordenNme, ORDEN_GRUPOS_NME, grupoFuerza, ordenFuerza, ORDEN_GRUPOS_FUERZA, MANIFESTACIONES_UNIDAS } from './catalogo-inicial.js';
import { TablaCompensacionCapacidad, entradasCohenCmj } from './pages-cohen.js';
import { PanelPerimetros } from './pages-isoperim.js';
import { claveIso } from './iso-perimetros.js';
import { perfilAsimetriasCmj } from './cohen.js';
import { NOTA_COMPARACION } from './comparacion-saltos.js';

// Variables de asimetría (VALD) del catálogo de un test en las que este jugador no tiene ningún valor.
export const asimSinDatos = (test, catalog, tsess) => orderVars(candidatas(test, catalog).filter((v) => isAsymVariable(v) && isViewable(v) && !hasData(v, tsess)));
export const BLOQUES_ASIM = [['fuerza', 'Strength manifestations'], ['perimetros', 'Anthropometrics'], ['nme', 'NME']];
const BASES = [['last', 'Latest'], ['pa', 'Personal Average'], ['pb', 'Personal Best']];
const nf = (n, d = 1) => (n === null || n === undefined || !Number.isFinite(n) ? '—' : Number(n).toLocaleString('es-ES', { maximumFractionDigits: d }));

// Valor y fecha de un jugador en una variable y lado, según la base (definición única: valorBase en evolucion.js).
const own = (sessions, v, side, base) => { const x = valorBase(sessions, v, side, base, {}); return x ? { value: x.value, date: x.date, from: x.from ?? x.date } : null; };
// Cambio en PUNTOS porcentuales de una magnitud que ya es un porcentaje (variables «ASYM» de VALD): se compara la MAGNITUD de la asimetría,
// no el valor con signo, porque pasar de −8 % a +6 % es menos asimetría aunque cambie de lado.
const puntosBase = (sessions, v, side, base) => {
  const act = valorBase(sessions, v, side, 'last', {});
  const ref = base === 'last' ? valorPrevio(sessions, v, side, {}) : valorBase(sessions, v, side, base, {});
  return act && ref && Number.isFinite(act.value) && Number.isFinite(ref.value) ? Math.abs(act.value) - Math.abs(ref.value) : null;
};

// Exclusiones (pedidas el 10/11/2026) como propiedades editables en el catálogo (test: «excluir de Asimetrías»; variable: ídem). Por defecto: el test Nordic Hamstring Exercise completo
// y las variables Torque, Force at 100 ms y RFD at 100 ms. Solo afecta a esta pestaña.
const candidatas = (test, catalog) => (testExcluidoDeAsimetrias(test) ? [] : catalog.variables.filter((v) => v.testId === test.id && !v.archived && !variableExcluidaDeAsimetrias(v) && (v.sides === 'LR' || isAsymVariable(v))));
export function filasAsimetria(test, catalog, tsess, base) {
  const sinAsimetria = [];
  const conDatos = candidatas(test, catalog).filter((v) => isViewable(v) && hasData(v, tsess));
  // 26/11/2026 (pedido del usuario, igual que en Déficits): en los tests cuya medida es una carga externa —los iso-hold y todos los RM— solo se lista
  // el %BW. La carga en kilos, el 1RM estimado y el %PIMA se calculan desde esa misma carga, así que su asimetría es EXACTAMENTE la misma y la tabla
  // repetía la misma fila con tres nombres. En el resto de tests se sigue dejando fuera lo relativo al peso por ese mismo motivo.
  const vars = esTestDeCarga(test.id, catalog.variables)
    ? orderVars(conDatos.filter(esPorcentajeBW))
    : orderVars(conDatos.filter((v) => !isRelative(v)));
  const rows = [];
  for (const v of vars) {
    if (v.sides === 'LR') {
      const L = own(tsess, v, 'L', base), R = own(tsess, v, 'R', base);
      if (!L || !R) continue;
      const deg = esDiferenciaAbsoluta(v); // «deg» quiere decir, desde el 29/11/2026, «se mide en diferencia absoluta», no solo grados
      // 20/12/2026: la MISMA regla que Normative Benchmarking y que la referencia de plantilla. Si los dos lados no son de la misma medición no hay
      // asimetría que calcular; la variable no desaparece sin más, se recoge en `sinAsimetria` para decirlo al pie de la pantalla.
      const { pct, reason } = asimetriaDeBases(v, L, R, base);
      if (reason) { sinAsimetria.push({ v, reason }); continue; }
      if (pct === null || !Number.isFinite(pct)) continue;
      // Comparación de la última sesión con la base mostrada, por lado (misma definición que Normative Benchmarking).
      rows.push({ v, deg, uni: unidadAsimetria(v), pct, dom: pctDominancia(v, pct), invertida: dominanciaInvertida(v), L: L.value, R: R.value, date: [L.date, R.date].sort().at(-1), from: [L.from, R.from].sort()[0], variL: variacionBase(tsess, v, 'L', base), variR: variacionBase(tsess, v, 'R', base) });
    } else {
      const S = own(tsess, v, 'S', base);
      // Variable «ASYM» de VALD: es un porcentaje en sí misma, así que su cambio va en puntos porcentuales.
      if (S && Number.isFinite(S.value)) rows.push({ v, deg: false, pct: S.value, dom: S.value, invertida: false, L: null, R: null, date: S.date, from: S.from ?? S.date, vald: true, variPuntos: puntosBase(tsess, v, 'S', base) });
    }
  }
  rows.sinAsimetria = sinAsimetria; // va pegado a las filas para no cambiar la firma de una función que usan tres pantallas
  return rows;
}

// Subapartados de un bloque: en NME, los dos grupos del usuario (Flexibility y Range of Motion), en su orden y con sus tests dentro también en su
// orden; en el resto de bloques, la manifestación del test, como siempre. 29/11/2026, pedido del usuario: en NME cada test tiene una manifestación con
// su mismo nombre, así que salía un apartado por test y, además, mezclados —jurdan, hip, ely's, tobillo— en vez de los de flexibilidad seguidos.
// La comparten «Asimetrías» y «Déficits» para que las dos pantallas enseñen lo mismo en el mismo orden.
// 10/12/2026 — EL BLOQUE DE FUERZA, POR ARTICULACIÓN. «Max Isometric Strength» y «Heavy Dynamic Strength» dejan de salir como dos apartados y se
// ven juntos, ordenados Ankle · Knee · Hip · Groin (pedido del usuario). Se hace AQUÍ porque esta función la comparten «Asimetrías» y «Déficits»:
// un solo cambio vale para las dos pantallas, que es justo lo que el usuario pidió. Los tests de las demás manifestaciones del bloque —CMJ, SL CMJ,
// Squat Jump, los hop y los drop jump— no se tocan: siguen en su apartado de siempre.
// Los grupos de articulación ocupan los HUECOS donde ya salían esos tests, así que el resto del bloque no se mueve de sitio.
export function agrupaPorSub(items, testDe, { key, mName, rank }) {
  const esNme = key === 'nme';
  const esFuerza = key === 'fuerza';
  const sub = (x) => {
    const t = testDe(x);
    if (esNme) return grupoNme(mName(t)) ?? mName(t);
    if (esFuerza) return grupoFuerza(t?.name) ?? mName(t);
    return mName(t);
  };
  let nombres = [...new Set(items.map(sub))];
  if (esNme) nombres.sort((a, b) => (ORDEN_GRUPOS_NME.indexOf(a) + 1 || 99) - (ORDEN_GRUPOS_NME.indexOf(b) + 1 || 99));
  if (esFuerza) {
    // 10/12/2026 (corregido a petición del usuario): PRIMERO las cuatro articulaciones, en su orden, y detrás lo que quede de las dos
    // manifestaciones unidas —hoy el «ratio knee ÷ ankle», que es un pseudo-test de Max Isometric Strength y no se clasifica por articulación—.
    // Después, el resto del bloque (Fast Dynamic Strength, Reactive Strength…) en su orden de siempre. Así todo lo que viene de las dos
    // manifestaciones unidas queda junto, que es lo que el usuario pidió, en vez de aparecer el resto al final de la lista.
    const esArt = (g) => ORDEN_GRUPOS_FUERZA.includes(g);
    const esRestoUnido = (g) => MANIFESTACIONES_UNIDAS.some((m) => m.toLowerCase() === String(g ?? '').trim().toLowerCase());
    nombres = [
      ...nombres.filter(esArt).sort((a, b) => ORDEN_GRUPOS_FUERZA.indexOf(a) - ORDEN_GRUPOS_FUERZA.indexOf(b)),
      ...nombres.filter(esRestoUnido),
      ...nombres.filter((g) => !esArt(g) && !esRestoUnido(g)),
    ];
  }
  const dentro = (x) => (esNme ? ordenNme(mName(testDe(x))) : esFuerza && grupoFuerza(testDe(x)?.name) ? ordenFuerza(testDe(x)?.name) : rank(testDe(x)));
  return nombres.map((g) => ({
    g,
    tests: items.filter((x) => sub(x) === g).map((x, i) => [x, i])
      .sort((a, b) => (dentro(a[0]) - dentro(b[0])) || a[1] - b[1])
      .map(([x]) => x),
  }));
}

const W = 100; // semianchura del eje (unidades del viewBox)
function Barra({ pct, lim }) {
  const w = Math.min(W, (Math.abs(pct) / lim) * W);
  return html`<svg class="asim-svg" viewBox=${`0 0 ${2 * W} 14`} preserveAspectRatio="none" role="img" aria-label=${asymText(pct)}>
    ${w > 0 ? html`<rect class=${pct < 0 ? 'bar-l' : 'bar-r'} x=${pct < 0 ? W - w : W} y="2" width=${w} height="10" />` : null}
    <line class="asim-eje" x1=${W} x2=${W} y1="0" y2="14" vector-effect="non-scaling-stroke" />
  </svg>`;
}

// OJO con los dos nombres parecidos: `jugador` es el RÓTULO del jugador (una cadena, para la barra de arriba) y `player` es el jugador de verdad,
// con su id. El 10/12/2026 se le pasó `jugador` al cuadro «compensación o capacidad», que filtra las sesiones del SL CMJ por `player.id`: con una
// cadena, el id era `undefined`, no encontraba ninguna sesión y el cuadro decía que el jugador no tenía SL CMJ cuando sí lo tenía. En la página del
// CMJ el mismo cuadro sí lo encontraba, así que las dos pantallas se contradecían.
export function PanelAsimetrias({ catalog, sessions, q, setQ, jugador, player }) {
  const base = BASES.some(([k]) => k === q.am) ? q.am : 'last';
  // 3/12/2026: para graduar cada asimetría con el método de Cohen hace falta la plantilla entera, no solo este jugador. Se carga aquí, igual que hace
  // Déficits, en vez de pedírsela a quien dibuja la ficha: así el panel sigue siendo autónomo.
  const { db, version } = useApp();
  const { data: plantilla } = useLoad(async () => {
    const [raw, anthropometry, players, records, mn] = await Promise.all([db.sessions.toArray(), db.anthropometry.toArray(), db.players.toArray(), db.playerPositions.toArray(), getSetting(db, 'percentileMinN')]);
    const anth = withReferenceWeights(anthropometry, players);
    const porTest = new Map();
    for (const t of catalog.tests) {
      const suyas = raw.filter((x) => x.testId === t.id);
      if (suyas.length) porTest.set(t.id, expandRelative(catalog.variables, t.id, suyas, anth, { tests: catalog.tests, allSessions: raw }).sessions);
    }
    const histories = {}; for (const r of records) (histories[r.playerId] ??= []).push(r);
    return { porTest, players: Object.fromEntries(players.map((pl) => [pl.id, pl])), histories, minN: Number.isInteger(mn) && mn >= 1 ? mn : MIN_N_DEFAULT };
  }, [db, version, catalog]);
  // Grado de Cohen de una asimetría. Sin la plantilla cargada todavía, devuelve null y la columna enseña una raya en lugar de un número inventado.
  const gradoDe = (t, r) => (plantilla && plantilla.porTest.has(t.id)
    ? asimetriaCohen({ sessions: plantilla.porTest.get(t.id), variable: r.v, players: plantilla.players, histories: plantilla.histories, basis: base, minN: plantilla.minN, magnitud: r.pct })
    : null);
  // 5/12/2026 — EL SUELO DE RUIDO. Se mide con las sesiones de TODA la plantilla, no con las de este jugador: los tests repetidos de uno solo no
  // dan para estimar nada, y el baile del aparato es del aparato, no del jugador. Se calcula una vez por panel y se reutiliza en cada fila.
  // Para las asimetrías CALCULADAS (las que salen de izquierda y derecha) se mide sobre la asimetría misma, no sobre cada pierna: los errores de
  // las dos piernas están correlacionados y sumarlos daría un número equivocado. El porqué, con el experimento que lo demuestra, está en ruido.js.
  const ruido = useMemo(() => {
    const m = new Map();
    if (!plantilla) return m;
    for (const [testId, ses] of plantilla.porTest) {
      for (const v of catalog.variables.filter((x) => x.testId === testId && isViewable(x))) {
        const r = v.sides === 'LR'
          ? RU.ruidoDerivado(ses, { testId, valorDe: (s) => { const c = s.values?.[v.id]; return c ? asimetriaLR(v, c.L, c.R) : null; } })
          : isAsymVariable(v)
            ? RU.ruidoDerivado(ses, { testId, valorDe: (s) => s.values?.[v.id]?.S ?? null })
            : null;
        if (r) m.set(v.id, r);
      }
    }
    return m;
  }, [plantilla, catalog]);
  // Lo que se le dice al usuario de una asimetría concreta: si su tamaño no supera el margen de error del propio test, no se distingue de cero.
  const ruidoDe = (r) => { const n = ruido.get(r.v.id); return n ? { ...n, dentro: RU.dentroDelRuido(r.pct, n.te) } : null; };
  const mName = (t) => catalog.manifestations.find((m) => m.id === t.manifestationId)?.name ?? null;
  const zName = (t) => catalog.zones.find((z) => z.id === t.zoneId)?.name ?? null;
  const rank = (t) => { const z = (zName(t) ?? '').toLowerCase(); return z.startsWith('ankle') ? 0 : z.startsWith('knee') ? 1 : z.startsWith('hip') ? 2 : z.startsWith('groin') ? 3 : 4; };
  const bloques = BLOQUES_ASIM.map(([key, nombre]) => {
    const tests = catalog.tests.filter((t) => (t.blockKey ?? 'fuerza') === key && !t.archived && sessions.some((s) => s.testId === t.id)).map((t) => { const ts = sessions.filter((s) => s.testId === t.id); return { t, rows: filasAsimetria(t, catalog, ts, base), falta: asimSinDatos(t, catalog, ts) }; }).filter((x) => x.rows.length || x.falta.length);
    return { key, nombre, grupos: agrupaPorSub(tests, (x) => x.t, { key, mName, rank }) };
  }).filter((b) => b.grupos.length);
  const todas = bloques.flatMap((b) => b.grupos.flatMap((g) => g.tests.flatMap((x) => x.rows)));
  const limPct = Math.max(10, Math.ceil(Math.max(0, ...todas.filter((r) => !r.deg).map((r) => Math.abs(r.pct))) / 5) * 5);
  // Cada unidad con su escala: grados, centímetros y puntos de la escala clínica no se pueden comparar en la misma barra (29/11/2026).
  const unidades = [...new Set(todas.filter((r) => r.deg).map((r) => r.uni))];
  const limUni = Object.fromEntries(unidades.map((u) => [u, Math.max(u === 'puntos' ? 1 : 5, Math.ceil(Math.max(0, ...todas.filter((r) => r.deg && r.uni === u).map((r) => Math.abs(r.pct))) / (u === 'puntos' ? 1 : 5)) * (u === 'puntos' ? 1 : 5))]));
  const limDe = (r) => (r.deg ? limUni[r.uni] ?? 5 : limPct);
  const hayDeg = unidades.length > 0;
  return html`<section class="asimetrias" aria-label="Player asymmetries">
    <${BarraFija} jugador=${jugador}>
      <fieldset class="modes"><legend>Value shown</legend>${BASES.map(([k, n]) => html`<label class="check" key=${k}><input type="radio" name="asim-base" checked=${base === k} onChange=${() => setQ({ am: k })} /> ${n}</label>`)}</fieldset>
    <//>
    ${!bloques.length ? html`<p class="muted">This player has no calculable asymmetries yet (tests with per-side values — left and right — or VALD asymmetry variables are required).</p>` : html`
      <${Desplegable} titulo="How to read the bars"><p class="muted">Barra hacia la izquierda y <span class="asim-l">azul</span>: domina Left. Hacia la derecha y <span class="asim-r">naranja</span>: domina Right. Escala común de ±${limPct} % (la barra llena = ese valor o más)${hayDeg ? `; los tests que se miden en diferencia absoluta (${unidades.join(', ')}) usan su propia escala: ${unidades.map((u) => `±${limUni[u]} ${u}`).join(', ')}` : ''}. Asimetría = |R − L| ÷ máx × 100 con el valor del lado más alto. ${NOTA_DOMINANCIA} La columna «${rotuloComp(base)}» compara, en cada lado, el valor de la última sesión con la base elegida (con «Latest», con la sesión válida anterior): es la misma comparación que muestra el cuadro «Normative Benchmarking» de cada test.</p><//>
      ${bloques.map((b) => html`<${Plegable} key=${b.key} nivel="bloque" clase="asim-h-bloque" titulo=${b.nombre} extra=${`${b.grupos.reduce((n, g) => n + g.tests.length, 0)} test(s)`}>
        ${b.grupos.map((g) => html`<${Plegable} key=${g.g ?? '-'} nivel="sub" clase="asim-h-sub" titulo=${g.g ?? 'No manifestation'}>
          ${g.tests.map(({ t, rows, falta }) => html`<${Plegable} key=${t.id} nivel="test" clase="asim-h-test" titulo=${html`<strong>${dn(t.name)}</strong>${zName(t) ? html` <span class="muted">· ${zName(t)}</span>` : null}`}>
            <div class="table-wrap asim-test"><table class="asim">
            <thead><tr><th scope="col">Variable</th><th scope="col" class="asim-th-barra"><span class="asim-l">◄ Left</span> <span class="asim-r">Right ►</span></th><th scope="col">Asymmetry</th><th scope="col">Values</th><th scope="col" title="SD grade (Daniel Cohen's method): NORMAL up to squad mean + 0.5 SD for this same variable, MOD HIGH up to mean + 1 SD, HIGH above that. Below it, how many standard deviations from that mean: the magnitude of the asymmetry RELATIVE to your squad.">Grade</th><th scope="col" title=${TIP_COMP[base]}>${rotuloComp(base)}</th><th scope="col">${base === 'last' ? 'Date' : base === 'pa' ? 'Period' : 'Session'}</th></tr></thead>
            <tbody>${rows.map((r) => { const rn = ruidoDe(r); return html`<tr key=${r.v.id} title=${fmtDay(r.date)} class=${rn?.dentro ? 'fila-en-ruido' : undefined}>
              <th scope="row">${dn(r.v.name)}</th>
              <td class="asim-barra"><${Barra} pct=${r.dom} lim=${limDe(r)} /></td>
              ${/* 30/11/2026: la barra y la letra van con el lado DOMINANTE, que en las medidas de movilidad es el del número más bajo. */ ''}
              <td class="num" title=${r.invertida ? NOTA_DOMINANCIA : undefined}>${r.deg ? html`<${AsimTexto} pct=${r.dom} texto=${Math.abs(r.dom) < 0.05 ? `0 ${r.uni}` : `${nf(Math.abs(r.dom))} ${r.uni} ${r.dom > 0 ? 'R' : 'L'}`} />` : html`<${AsimTexto} pct=${r.dom} />`}<${MarcaRuido} ruido=${rn} /></td>
              <td class="num muted">${r.vald ? 'VALD' : html`<span class="asim-l">L ${nf(r.L, 2)}</span> · <span class="asim-r">R ${nf(r.R, 2)}</span>${r.v.unit ? ' ' + r.v.unit : ''}`}</td>
              <td class="num asim-grado"><${GradoCohen} ev=${gradoDe(t, r)} /></td>
              <td class="num muted asim-comp" title=${r.vald ? 'The VALD asymmetry variable is already a percentage: its change is given in percentage points.' : TIP_COMP[base]}>${/* 5/12/2026 — El cambio contra la sesión anterior también se mide contra el baile del aparato: un cambio menor que el «cambio detectable»
                   no se distingue de que el test se haya movido solo. Es la mitad «evolución» del suelo de ruido. */ ''}
              ${r.vald
                ? html`${fmtPuntos(r.variPuntos) ?? '—'}<${MarcaCambio} ruido=${rn} real=${RU.cambioReal(0, r.variPuntos, rn?.te)} />`
                : fmtVar(r.variL) || fmtVar(r.variR)
                  ? html`<span class="asim-l">L ${fmtVar(r.variL) ?? '—'}</span> · <span class="asim-r">R ${fmtVar(r.variR) ?? '—'}</span>`
                  : '—'}</td>
              <td class="num muted asim-fecha">${base === 'last' ? fmtDay(r.date) : base === 'pb' ? `Personal Best · ${fmtDay(r.date)}` : `Personal Average · ${r.from === r.date ? fmtDay(r.date) : `${fmtDay(r.from)} – ${fmtDay(r.date)}`}`}</td></tr>`; })}</tbody></table>${falta.length ? html`<p class="muted asim-falta">No values for this player: ${falta.map((v) => dn(v.name)).join(', ')}. Those VALD columns must be imported into the session to see them.</p>` : null}${rows.sinAsimetria?.length ? html`<p class="muted asim-falta">No asymmetry for: ${rows.sinAsimetria.map((x) => dn(x.v.name)).join(', ')}. The two legs are not from the same measurement, and an asymmetry needs both legs from the same one.</p>` : null}</div>
          <//>
          ${/* 10/12/2026 (pedido del usuario): «Strength vs. Perimeters» sale también aquí, justo DEBAJO del Knee Iso-Push y del Ankle Iso-Push,
               dentro de su propio grupo. Es el MISMO componente de la página del test, reutilizado entero: si las cuentas se duplicaran, las dos
               pantallas acabarían dando percentiles distintos de la misma pierna. Va como sección (h4) y no como tarjeta, para no romper el orden
               de encabezados del árbol. La base que usa es la de ESTA página, la que el usuario tiene elegida arriba. */ ''}
          ${claveIso(t) ? html`<${PanelPerimetros} key=${'perim' + t.id} player=${player} test=${t} q=${{ pn: base }} comoSeccion />` : null}`)}
          ${/* 10/12/2026 (pedido del usuario): el cuadro «compensación o capacidad» CIERRA el apartado donde están el CMJ y el SL CMJ, no la página
               entera. Se ata al grupo que CONTIENE el CMJ y no al nombre «Fast Dynamic Strength»: el usuario puede renombrar una manifestación en el
               catálogo, y entonces el cuadro se quedaría huérfano sin que nada avisara. */ ''}
          ${g.tests.some(({ t }) => mismoTest(t.name, 'CMJ'))
            ? html`<${CierreCompensacion} player=${player} catalog=${catalog} sessions=${sessions} plantilla=${plantilla} />`
            : null}
        <//>`)}
      <//>`)}`}
  </section>`;
}

// El cierre de la página: «compensación o capacidad». Solo aparece si el jugador tiene CMJ con asimetrías de VALD; si no, no se dibuja nada, porque
// un bloque vacío al final de la página solo despista. Los datos de plantilla ya están cargados por el panel, así que esto no pide nada nuevo a la
// base: únicamente arma el `refData` del CMJ con la forma que espera `entradasCohenCmj` (sus jugadores van en lista, no en diccionario).
function CierreCompensacion({ player, catalog, sessions, plantilla }) {
  const test = catalog.tests.find((t) => !t.archived && mismoTest(t.name, 'CMJ'));
  // Sin un jugador de verdad no se dibuja NADA. Antes se recibía aquí el rótulo del jugador en vez del jugador, y el cuadro no fallaba: enseñaba
  // «este jugador no tiene SL CMJ», que es peor que no enseñar nada porque parece un dato.
  if (!test || !plantilla || !player?.id) return null;
  const mias = sessions.filter((x) => x.testId === test.id);
  if (!mias.length) return null;
  const refData = { sessions: plantilla.porTest.get(test.id) ?? [], players: Object.values(plantilla.players ?? {}), minN: plantilla.minN };
  const entradas = entradasCohenCmj({ test, catalog, sessions: mias, refData });
  if (!entradas.length) return null;
  const perfil = perfilAsimetriasCmj({ entradas, minN: plantilla.minN });
  if (!perfil.filas.length) return null;
  return html`<section class="asim-cierre"><h4 class="sec-titulo">Compensation or capacity?</h4>
    <p class="muted">The same measure in the bilateral jump and in the single-leg jump. The bilateral jump cannot separate the two possible causes of an
      asymmetry; the unilateral one supplies the other half. ${NOTA_COMPARACION}</p>
    <${TablaCompensacionCapacidad} player=${player} perfil=${perfil} minN=${plantilla.minN} />
  </section>`;
}
