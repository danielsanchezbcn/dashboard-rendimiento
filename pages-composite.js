// pages-composite.js — bloque «COMPOSITE PROFILE SCORE» (encargo del usuario, especificación v0.3 del 13/11/2026).
// Tabla de las 6 cualidades con su puntuación en color, radar de percentiles 0–100 con las referencias de La Liga, y desglose de cada cualidad
// con sus variables de puntuación (con peso) y sus interpretativas. Los percentiles salen de `columnasNormativas`, la MISMA función que dibuja
// Normative Benchmarking y alimenta Déficits: un número de aquí se puede rastrear hasta la tabla de su test.
import { html, useState, useRef } from './libs.js';
import { useApp } from './context.js';
import { useLoad, Card, Desplegable, BarraFija } from './componentes.js';
import { listCatalog } from './catalogo.js';
import { listPositions, positionOnDate } from './posiciones.js';
import { getSetting } from './db.js';
import { expandRelative } from './relativos.js';
import { withReferenceWeights, massNearest, relationsFor, ratioReferences, strengthOrientation, locate } from './relaciones.js';
import { columnasNormativas } from './pages-normativo.js';
import { MarcaCambio } from './ruido-ui.js';
import { Banda } from './vista-percentiles.js';
import { MIN_N_DEFAULT, perfQuantile, bandFor, BANDS, evaluate } from './percentiles.js';
import { fitLoadVelocity, classText, pmaxRelativoPorJugador } from './fuerzavelocidad.js';
import { CUALIDADES, UMBRALES_DEFAULT, T, TEND_MARGEN, testsNecesarios, claveDesc, calcular, referenciaPosicional, pesosDe, expandirImpulsos, alturaDropJump, orientacionDe, tendencia, DESC_IMP100, DESC_CPP, DESC_DJ_CT, DESC_DJ_JH, DESC_DEPTH, DESC_CT, CUALIDAD_REACTIVA, CUALIDAD_PROPULSIVA } from './composite.js';
import { orientacionCualidades, corroboracionDropJump, UMBRAL_MEDIA, SEPARACION_MINIMA } from './cohen.js';
import { BotonesImagen, Copiable, chartToBlob } from './copiar.js';
import { FUENTE_GRAFICOS } from './fuentes.js';
import { estiloRef } from './convenio.js';
import { PAL } from './colores.js';
import { CartaJugador, ENCUADRE_DEFAULT } from './carta-vista.js';
import { AJUSTE_CORTES, CORTES_DEFAULT, cortesDe } from './carta.js';
import { fmtVar, rotuloComp, TIP_COMP } from './evolucion.js';
import { fmtDay } from './fechas.js';
import { mismoTest, dn } from './nombres.js';
import { buildHash } from './rutas.js';
import { nombreCarta, playerLabel } from './jugadores.js';
import { porCualidad, porGrupo, enPierna, NOTA_METAFORAS } from './metaforas.js';
import { Metaforas, porQue } from './metaforas-ui.js';
import { nf as nfBase } from './util.js';

const FONT = FUENTE_GRAFICOS;
const lc = (s) => String(s ?? '').trim().toLowerCase();
// 23/12/2026: copia local de `nf` sustituida por la compartida de util.js. Había DIECISIETE, con tres decimales por defecto distintos
// (0, 1 y 2) y tres comprobaciones distintas de «esto no es un número»: unas escribían «NaN» en pantalla y otras «—». El nombre y los
// decimales de esta pantalla se conservan; la implementación es una sola.
const nf = (n, d = 2) => nfBase(n, d);
const pc = (p) => (Number.isFinite(p) ? String(Math.round(p)) : '—');
const BASES = [['last', 'Latest'], ['pa', 'Personal Average'], ['pb', 'Personal Best']]; // nombres completos, nunca «PA» ni «PB» (26/11/2026)
// 16/11/2026: el radar puede dibujar Latest, Personal Average y Personal Best A LA VEZ, cada una con su propio polígono. Es un selector APARTE
// del de «Valor»: ese sigue mandando sobre la tabla de cualidades y sobre el desglose, que solo pueden mostrar una base a la vez.
const CAPAS = [['last', 'Latest'], ['pa', 'Personal Average'], ['pb', 'Personal Best']];
// 15/11/2026: el usuario deja SOLO las referencias posicionales. Los polígonos regulares de P50 y P75 de La Liga (que en un radar de percentiles
// no aportan nada que no diga ya el propio eje) desaparecen del selector, de la tabla y del radar.
// 26/11/2026: un solo texto para la referencia posicional en TODO el dashboard: «P50 La Liga (External Midfielder)». Antes el filtro decía
// «P50 posicional» y la leyenda del radar «P50 External Midfielder»: tres nombres para la misma línea.
const REFS = ['p50pos', 'p75pos'];
export const etiquetaRefPos = (clave, nombrePos) => `${clave === 'p75pos' ? 'P75' : 'P50'} La Liga (${nombrePos || 'by position'})`;
const BACK_SQUAT = 'Back Squat Force–Velocity Profile';
const SIN_DATOS = '—';

// ---- Radar de las 6 cualidades (3.9): los ejes YA son percentiles, así que la escala es 0–100 fija y no se normaliza por el P50.
// Mismo estilo que el radar del CMJ (negro, Agency FB, jugador en blanco y referencias en amarillo), pero gráfico aparte: el del CMJ no se toca.
const W = 1000, CX = 500, CY = 300, RREF = 190, R0 = 0;
// Las tres capas del jugador van en blanco (la paleta reserva el color para izquierda y derecha): se distinguen por el trazo, como en el resto del dashboard.
// 22/12/2026: FUNCIÓN y no constante. Antes era un objeto de nivel superior que leía `PAL.jugador` y `PAL.laLiga` al importar el módulo;
// desde que la paleta tiene dos modos, eso congelaría los colores del modo que hubiera al cargar la página y el radar se quedaría en
// negro para siempre al pasar a blanco. Se llama al dibujar.
// 23/12/2026: el estilo sale de `convenio.js`. Antes este objeto daba a P75 La Liga el trazo «10 6» mientras el radar le daba «12 7» y
// Evolución «2 3»: la misma referencia con tres dibujos según la pantalla.
const ESCALA_COMPOSITE = 3.6;
const lineas = () => Object.fromEntries(['last', 'pa', 'pb', 'p50', 'p75', 'p50pos', 'p75pos']
  .map((k) => { const e = estiloRef(k, ESCALA_COMPOSITE); return [k, { color: e.color, w: e.w, dash: e.dash }]; }));
function wrap(label, max = 15) {
  if (label.length <= max || !label.includes(' ')) return [label];
  const words = label.split(' '); const out = []; let cur = '';
  for (const w of words) { if (cur && (cur + ' ' + w).length > max) { out.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w; }
  if (cur) out.push(cur);
  return out;
}
export function RadarCualidades({ ejes, series, playerName, svgRef, pie = '' }) {
  const n = ejes.length;
  const ang = (i) => ((-90 + (i * 360) / n) * Math.PI) / 180;
  const rOf = (p) => R0 + (Math.max(0, Math.min(100, p)) / 100) * (RREF - R0);
  const pt = (i, p) => [CX + Math.cos(ang(i)) * rOf(p), CY + Math.sin(ang(i)) * rOf(p)];
  // Un eje sin puntuación («—», falta el dato) deja un HUECO: nunca se dibuja como 0 (3.9).
  const trazos = (vals) => {
    const segs = []; let cur = [];
    for (let i = 0; i < n; i++) {
      const v = vals[i];
      if (Number.isFinite(v)) cur.push(pt(i, v).map((x) => x.toFixed(1)).join(','));
      else { if (cur.length > 1) segs.push(cur); cur = []; }
    }
    if (cur.length > 1) segs.push(cur);
    const completo = vals.every((v) => Number.isFinite(v));
    if (completo) return [{ pts: vals.map((v, i) => pt(i, v).map((x) => x.toFixed(1)).join(',')).join(' '), cerrado: true }];
    return segs.map((sg) => ({ pts: sg.join(' '), cerrado: false }));
  };
  const geo = ejes.map((e, i) => {
    const c = Math.cos(ang(i)), s = Math.sin(ang(i));
    const arriba = s < -0.9, abajo = s > 0.9;
    const lineas = wrap(e.nombre);
    const RR = RREF + 16;
    const x = CX + c * RR, y = CY + s * RR;
    const marca = e.texto ?? pc(e.valor);
    if (arriba || abajo) {
      const y0 = arriba ? y - 22 - (lineas.length - 1) * 23 : y + 32;
      return { i, x, lineas, y0, yMarca: arriba ? y0 - 30 : y0 + (lineas.length - 1) * 23 + 30, anchor: 'middle', marca, gris: e.gris, yMax: Math.max(y0 + (lineas.length - 1) * 23, arriba ? y0 : y0 + (lineas.length - 1) * 23 + 30) };
    }
    const der = c > 0; const lx = x + (der ? 10 : -10); const y0 = y + (s < 0 ? -2 : 6) - (lineas.length - 1) * 11;
    return { i, x: lx, lineas, y0, yMarca: y0 + (lineas.length - 1) * 23 + 26, anchor: der ? 'start' : 'end', marca, gris: e.gris, yMax: y0 + (lineas.length - 1) * 23 + 26 };
  });
  const yEtiq = Math.max(...geo.map((g) => g.yMax));
  const dibujadas = series.filter((sr) => sr.vals.some((v) => Number.isFinite(v)));
  const filas = Math.ceil(dibujadas.length / 2);
  const yLeg = yEtiq + 34;
  // Con más de un polígono del jugador hay que decir de cuál son los números de los ejes, igual que hace el radar de cada test (16/11/2026).
  const yPie = yLeg + Math.max(0, filas - 1) * 26 + 30;
  const HH = Math.round((pie ? yPie + 14 : yLeg + Math.max(0, filas - 1) * 26 + 18));
  return html`<svg ref=${svgRef} xmlns="http://www.w3.org/2000/svg" viewBox=${`0 0 ${W} ${HH}`} width="100%" role="img" class="radar-svg"
      aria-label=${`Composite profile radar for ${playerName}: ${ejes.map((e) => `${e.nombre} ${e.texto ?? pc(e.valor)}`).join('; ')}`}>
    <rect width=${W} height=${HH} fill=${PAL.fondo} />
    ${dibujadas.map((sr) => { const st = lineas()[sr.clave]; return trazos(sr.vals).map((tz, k) => (tz.cerrado
      ? html`<polygon key=${sr.clave + k} points=${tz.pts} fill="none" stroke=${st.color} stroke-width=${st.w} stroke-dasharray=${st.dash?.join(' ') ?? null} stroke-linejoin="round" />`
      : html`<polyline key=${sr.clave + k} points=${tz.pts} fill="none" stroke=${st.color} stroke-width=${st.w} stroke-dasharray=${st.dash?.join(' ') ?? null} stroke-linejoin="round" />`)); })}
    ${geo.map((g) => html`<g key=${g.i}>
      ${g.lineas.map((l, k) => html`<text key=${k} x=${g.x} y=${g.y0 + k * 23} text-anchor=${g.anchor} font-family=${FONT} font-size="21" font-weight="700" fill=${g.gris ? PAL.gris3 : PAL.texto}>${l}</text>`)}
      <text x=${g.x} y=${g.yMarca} text-anchor=${g.anchor} font-family=${FONT} font-size="26" font-weight="700" fill=${g.gris ? PAL.gris3 : PAL.texto}>${g.marca}</text></g>`)}
    <text x=${CX} y=${CY + 8} text-anchor="middle" font-family=${FONT} font-size="20" fill=${PAL.gris3}>0 · centre</text>
    <g font-family=${FONT} font-size="19">${(() => {
      const ancho = (sr) => 72 + sr.nombre.length * 9; const GAP = 50;
      const filasK = []; for (let q = 0; q < dibujadas.length; q += 2) filasK.push(dibujadas.slice(q, q + 2));
      return filasK.map((fila, r) => { const total = fila.reduce((a, sr) => a + ancho(sr), 0) + GAP * (fila.length - 1); let x = (W - total) / 2; const y = yLeg + r * 26;
        return fila.map((sr) => { const st = lineas()[sr.clave]; const x0 = x; x += ancho(sr) + GAP;
          return html`<g key=${sr.clave}><line x1=${x0} x2=${x0 + 60} y1=${y} y2=${y} stroke=${st.color} stroke-width=${st.w} stroke-dasharray=${st.dash?.join(' ') ?? null} /><text x=${x0 + 72} y=${y + 6} fill=${st.color}>${sr.nombre}</text></g>`; }); });
    })()}</g>
    ${pie ? html`<text x=${CX} y=${yPie} text-anchor="middle" font-family=${FONT} font-size="18" fill=${PAL.gris3}>${pie}</text>` : null}
  </svg>`;
}

// Los cinco tests que alimentan el Composite, con sus sesiones ya expandidas (variables relativas e impulsos relativizados a la masa) y su
// «refData» de toda la plantilla. 30/11/2026: se exporta para que la pantalla de una cualidad en todos los jugadores parta exactamente de los
// mismos datos que la ficha; antes vivía dentro del componente.
export function testsDelComposite({ catalog, allSessions, players, records, positions, anth, minN }) {
  const testDe = (nombre) => catalog.tests.find((t) => mismoTest(t.name, nombre) && !t.archived) ?? null;
  const porTest = new Map();
  for (const s of allSessions) (porTest.get(s.testId) ?? porTest.set(s.testId, []).get(s.testId)).push(s);
  // Un «refData» por test, igual que en Déficits: sesiones de TODOS los jugadores con las variables relativas ya calculadas.
  const prep = (nombre) => {
    const test = testDe(nombre);
    if (!test) return null;
    const crudas = porTest.get(test.id) ?? [];
    const { sessions } = expandRelative(catalog.variables, test.id, crudas, anth, { tests: catalog.tests, allSessions });
    const imp = expandirImpulsos({ variables: catalog.variables, testId: test.id, sessions, anthropometry: anth });
    return { test, refData: { sessions: imp.sessions, players, records, positions, minN }, variables: [...catalog.variables.filter((v) => v.testId === test.id), ...imp.variables], sinMasa: imp.sinMasa };
  };
  const tests = {};
  // La lista sale de las propias cualidades (`testsNecesarios`), más los dos Drop Jump, que no se nombran en ningún descriptor porque la altura la
  // elige el jugador. Así, añadir una variable de un test nuevo a CUALIDADES basta para que ese test se cargue: no hay una segunda lista que
  // actualizar ni filas que resuelvan a nada.
  // 14/12/2026: `faltan` recoge los tests que el Composite espera y no encuentra (renombrados en el catálogo, archivados o borrados). Antes se
  // omitían en silencio: la puntuación seguía saliendo, repartiendo el peso entre las variables que sí tenían dato, sin decir que faltaba una fuente.
  // El nombre es la ÚNICA unión entre el código y el catálogo, y el catálogo es editable, así que esta comprobación es la que avisa de la rotura.
  const faltan = [];
  for (const nombre of [...testsNecesarios(), T.dj30, T.dj45]) { const p = prep(nombre); if (p) tests[nombre] = p; else faltan.push(nombre); }
  return { tests, testDe, faltan };
}

// Medidas de los descriptores NORMALES (test + variable) de un jugador con una base dada: valor, percentil de La Liga y fecha de cada uno.
// 30/11/2026: estaba dentro del componente y ahora se exporta, porque la pantalla «esta cualidad en todos los jugadores» tiene que puntuar a cada
// jugador EXACTAMENTE igual que su ficha. Dos copias de esta cuenta acabarían dando dos puntuaciones distintas para el mismo jugador.
export function medidasNormales({ player, catalog, tests, djTests, base: b }) {
  // ---- Columnas (valores y percentiles) de cada test, con la base elegida. positionId = null: el percentil del jugador es SIEMPRE el de La Liga completa.
  const columnas = {};
  for (const [nombre, t] of Object.entries(tests)) {
    const mine = t.refData.sessions.filter((s) => s.playerId === player.id);
    const necesarias = new Set();
    const recoger = (d) => { if (!d.tipo && (d.orz ? djTests.includes(nombre) : mismoTest(d.test, nombre))) necesarias.add(lc(d.rel ? d.variable + '/BM' : d.variable)); };
    for (const c of CUALIDADES) { for (const s of c.scores) { recoger(s); (s.interp ?? []).forEach(recoger); } c.interp.forEach(recoger); }
    recoger(DESC_IMP100); recoger(DESC_CPP); // la comparación propulsivo / explosivo necesita los dos percentiles
    const vars = t.variables.filter((v) => necesarias.has(lc(v.name)) && !v.archived);
    columnas[nombre] = vars.length && mine.length
      ? columnasNormativas({ player, test: t.test, catalog, sessions: mine, refData: t.refData, vars, base: b, f: {}, positionId: null })
      : [];
  }

  // ---- Una medida por descriptor: valor, percentil de La Liga, fecha y, con dos lados, cada pierna por separado (3.6).
  // Los nombres se comparan sin distinguir mayúsculas (y los tests con `mismoTest`), como en el resto de la aplicación: si renombras una
  // variable cambiando una mayúscula, el bloque tiene que seguir encontrándola (14/11/2026).
  const colDe = (nombre, varName) => (columnas[nombre] ?? []).find((c) => lc(c.v.name) === lc(varName)) ?? null;
  const medidaCol = (col, nombre) => {
    if (!col) return null;
    const partes = col.sides.map((sd) => {
      const l = col.lado[sd] ?? {};
      const pct = l.ev && l.ev.sufficient && Number.isFinite(l.ev.percentilePerf) ? l.ev.percentilePerf : null;
      // `vari`: la comparación de la última sesión con la base elegida que ya calcula `columnasNormativas` (con «Latest», con la sesión anterior).
      return { sd, x: l.x ?? null, ev: l.ev ?? null, pct, vari: l.vari ?? null, ruido: l.ruido ?? null, real: l.real ?? null };
    });
    const con = partes.filter((p) => p.pct !== null);
    return { pct: con.length ? con.reduce((a, p) => a + p.pct, 0) / con.length : null, partes, v: col.v, test: nombre, n: partes.find((p) => p.ev)?.ev?.n ?? 0 };
  };
  const cache = new Map();
  const medida = (d) => {
    if (!d || d.tipo) return null; // los descriptores especiales (DSI, EUR, perfil F–V, otra cualidad) no puntúan: los resuelve quien llama
    const k = claveDesc(d);
    if (cache.has(k)) return cache.get(k);
    const varName = d.rel ? d.variable + '/BM' : d.variable;
    let out = null;
    if (d.orz) {
      const ms = djTests.map((n) => medidaCol(colDe(n, varName), n)).filter((x) => x && Number.isFinite(x.pct));
      // Empate de ORZ: media de los percentiles de las dos alturas (3.4).
      out = ms.length ? (ms.length === 1 ? ms[0] : { ...ms[0], pct: ms.reduce((a, x) => a + x.pct, 0) / ms.length, varias: ms }) : null;
    } else out = medidaCol(colDe(d.test, varName), d.test);
    cache.set(k, out);
    return out;
  };
  return { columnas, colDe, medidaCol, medida };
}

// ---- Conclusión de Cohen sobre las cualidades del Composite (3/12/2026).
// No repite ninguna variable: lee las dos puntuaciones que la tabla de arriba acaba de enseñar y dice cuál va por detrás. Lo único que añade sobre el
// Composite es la FRASE —qué priorizar y con qué números— y la comprobación en el Drop Jump, que es la observación de Cohen sobre Yan Couto.
const ConclusionCohen = ({ orientacion: o, dj }) => html`<section class="cohen-conclusion">
  <h4 class="sec-titulo">Jump profile conclusion (Cohen method)</h4>
  <div class=${'cohen-veredicto v-' + o.clave} role="status">
    <p class="cohen-veredicto-t">${o.titulo}</p>
    <p>${o.texto}</p>
    ${Number.isFinite(o.dif) ? html`<p class="muted">Difference between the two qualities: ${Math.abs(Math.round(o.dif))} points (the minimum gap to speak of a profile is ${o.separacion}).</p>` : null}
    ${dj?.corrobora !== null ? html`<p class=${dj.corrobora ? 'cohen-dj si' : 'cohen-dj'}><strong>Drop Jump:</strong> ${dj.texto}</p>` : null}
  </div>
  <${Desplegable} titulo="Criteria for this conclusion">
    <ul class="deficit-criterios">
      <li>Compara las puntuaciones de <strong>Energy Storage / Reactivity</strong> y <strong>Propulsive / Dynamic Strength</strong> tal como las calcula este mismo cuadro, <strong>con tus pesos</strong>. No se recalcula nada por separado: una sola definición de cada cualidad en todo el dashboard.</li>
      <li><strong>En la media o por encima</strong> significa ${UMBRAL_MEDIA} o más. El ${UMBRAL_MEDIA} exacto cuenta como por encima.</li>
      <li><strong>Separación mínima de ${SEPARACION_MINIMA} puntos</strong> entre las dos para hablar de un perfil. <strong>Este número no es de Cohen</strong>: está puesto para que un 52 frente a un 48 no se presente como un perfil cuando es ruido. Se puede cambiar.</li>
      <li>La <strong>comprobación del Drop Jump</strong> —contacto largo con buena altura— es la observación de Cohen en el resumen de Yan Couto. Es una comprobación aparte: no decide la conclusión. En el tiempo de contacto el percentil está orientado a rendimiento, así que un percentil bajo es un contacto largo.</li>
      <li>Donde Cohen usa FT:CT, aquí se usa el <strong>RSI</strong>, que es la variable principal de tu cualidad reactiva. VALD describe FT:CT como «comparable a RSImod».</li>
      <li>Dice <strong>qué cualidad va por detrás y con qué números</strong>. No prescribe ejercicios: esa parte de los informes de Cohen es criterio del preparador, no una regla que se pueda calcular.</li>
    </ul>
  <//>
</section>`;

// ---- Puntuación con el color del percentil exacto de La Liga (mismo código de color que el resto del dashboard).
// 22/12/2026: lleva la forma redonda («contra toda La Liga») igual que un percentil, y no es un abuso: la puntuación es la media
// ponderada de percentiles de La Liga de sus variables, así que el 0–100 que enseña está referenciado a esa misma base. Lo que la
// forma dice —contra quién está medido este número— es cierto aquí también.
const Puntuacion = ({ q }) => (q.estado === 'ok'
  ? html`<span class=${'band band-' + BANDS[bandFor(q.score)].key + ' nu-ref-liga'} title=${`${BANDS[bandFor(q.score)].name} (P${BANDS[bandFor(q.score)].range})`}>${q.score}</span>`
  : html`<span class="muted">${SIN_DATOS}</span>`);

const fechaTexto = (x) => (!x?.date ? '—' : x.from && x.from !== x.date ? `${fmtDay(x.from)} – ${fmtDay(x.date)}` : fmtDay(x.date));

export function CompositeProfile({ player, positionId = null }) {
  const { db, version } = useApp();
  const [base, setBase] = useState('last');
  // Cualidades con el desglose abierto. Se abren y cierran de forma independiente, haciendo clic en su nombre dentro de la tabla.
  const [abiertas, setAbiertas] = useState([]);
  const alternar = (id) => setAbiertas((xs) => (xs.includes(id) ? xs.filter((x) => x !== id) : [...xs, id]));
  const [refs, setRefs] = useState(['p50pos']);
  // Capas del radar: por defecto solo «Latest», como hasta ahora. Siempre queda al menos una marcada.
  const [capas, setCapas] = useState(['last']);
  const refTabla = useRef(null), refSvg = useRef(null), refRadar = useRef(null);
  const { data, error } = useLoad(async () => {
    const catalog = await listCatalog(db);
    const [allSessions, players, records, positions, mn, anthropometry, fvProfiles, cfg] = await Promise.all([
      db.sessions.toArray(), db.players.toArray(), db.playerPositions.toArray(), listPositions(db), getSetting(db, 'percentileMinN'), db.anthropometry.toArray(), db.fvProfiles.toArray(), getSetting(db, 'compositeConfig'),
    ]);
    const minN = Number.isInteger(mn) && mn >= 1 ? mn : MIN_N_DEFAULT;
    const anth = withReferenceWeights(anthropometry, players);
    const { tests, testDe, faltan } = testsDelComposite({ catalog, allSessions, players, records, positions, anth, minN });
    // DSI, EUR y ORZ: las funciones ya existentes de «Relaciones» (mismos números y mismas etiquetas que allí).
    const loc = locate(catalog.tests, catalog.variables);
    const playersById = Object.fromEntries(players.map((p) => [p.id, p]));
    const rel = ratioReferences({ loc, sessions: allSessions, anthropometry: anth, players: playersById, playerId: player.id, minN });
    const mias = relationsFor({ loc, sessions: allSessions, anthropometry: anth, playerId: player.id });
    // Perfil carga-velocidad del Back Squat: el más reciente de ese test (etiqueta existente).
    const bs = testDe(BACK_SQUAT);
    const perfiles = fvProfiles.filter((p) => p.playerId === player.id && bs && (p.testId ?? null) === bs.id).sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
    const fv = perfiles.length ? fitLoadVelocity(perfiles[0].points, { fdmVelocity: perfiles[0].fdmVelocity, mass: massNearest(anth.filter((a) => a.playerId === player.id), perfiles[0].date)?.kg ?? null }) : null;
    // Pmax del perfil carga-velocidad, relativo a la masa (19/12/2026): no es una variable guardada, así que la referencia de plantilla se
    // construye aquí ajustando el perfil más reciente de CADA jugador. Sin el mínimo de jugadores, `evaluate` lo deja sin percentil y su 10 %
    // se reparte entre las demás variables de Propulsive, como cualquier otra que falte.
    const masaDe = (pid, fecha) => massNearest(anth.filter((x) => x.playerId === pid), fecha)?.kg ?? null;
    const entradasPmax = pmaxRelativoPorJugador({
      fvProfiles, testId: bs ? bs.id : null, masaDe,
      fitear: (pf, kg) => fitLoadVelocity(pf.points, { fdmVelocity: pf.fdmVelocity, mass: kg }),
    });
    const miPmax = entradasPmax.find((e) => e.playerId === player.id) ?? null;
    const pmaxEv = miPmax ? evaluate(entradasPmax, { playerId: player.id, value: miPmax.value, direction: 'higher', minN }) : null;
    // 20/12/2026: por qué ESTE jugador no entra. Antes las tres causas salían con el mismo texto («No load–velocity profile»), que manda a buscar
    // donde no es cuando el perfil sí está y lo que falta es el peso. El ajuste y la masa son los mismos que usa la fila interpretativa de arriba.
    const miMasa = perfiles.length ? massNearest(anth.filter((a) => a.playerId === player.id), perfiles[0].date)?.kg ?? null : null;
    const pmaxRazon = !perfiles.length ? 'No load–velocity profile'
      : !Number.isFinite(miMasa) || miMasa <= 0 ? 'Load–velocity profile recorded, but no body mass near its date'
        : !fv || !fv.ok ? (fv?.reason ?? 'The load–velocity profile could not be fitted')
          : null;
    const posActual = positionOnDate(records.filter((r) => r.playerId === player.id)).principal?.positionId ?? positionId;
    return { catalog, tests, faltan, minN, rel, mias, fv, fvFecha: perfiles[0]?.date ?? null, pmaxEv, pmaxRazon, pmaxValor: miPmax ? miPmax.value : null, pmaxFecha: miPmax ? miPmax.date : null, posActual, positions, cfg: cfg ?? {}, nJugadores: players.filter((p) => !p.synthetic).length };
  }, [db, player.id, version]);
  if (error) return html`<p class="status fail">${error}</p>`;
  if (!data) return html`<p>Computing the profile…</p>`;
  const { catalog, tests, faltan, minN, rel, mias, fv, fvFecha, pmaxEv, pmaxRazon, pmaxValor, pmaxFecha, posActual, positions, cfg } = data;
  const umbrales = { ...UMBRALES_DEFAULT, ...(cfg.umbrales ?? {}) };
  const pesos = cfg.pesos ?? {};

  // ---- Metáforas visuales (4/12/2026, pedido del usuario). NO calculan nada: leen las puntuaciones y los percentiles que esta misma pantalla ya
  // ha calculado, igual que hace la conclusión de Cohen. Si una cualidad no puntúa, su metáfora simplemente no sale.
  const datosMetaforas = (qsBase, porIdBase, medidaBase) => {
    // El percentil de una medida normal está en `m.pct` (la media de los lados que tengan dato), NO en `m.ev`: `m.ev` sencillamente no existe y
    // devolvía `null` siempre, así que las dos metáforas del muelle no podían salir nunca aunque se cumpliera la condición (4/12/2026).
    const pct = (d) => { const m = medidaBase(d); return Number.isFinite(m?.pct) ? m.pct : null; };
    const pDsi = (sd) => ({
      knee: (sd === 'L' ? rel.kneeL : rel.kneeR)?.sufficient ? (sd === 'L' ? rel.kneeL : rel.kneeR).percentilePerf : null,
      sl: (sd === 'L' ? rel.slForceL : rel.slForceR)?.sufficient ? (sd === 'L' ? rel.slForceL : rel.slForceR).percentilePerf : null,
    });
    return {
      scores: Object.fromEntries(qsBase.map((q) => [q.id, q.estado === 'ok' ? q.score : null])),
      dsi: { L: pDsi('L'), R: pDsi('R') },
      eur: rel.eur?.sufficient ? rel.eur.percentilePerf : null,
      fv: fv && fv.ok ? fv.class : null,   // la ETIQUETA completa; la agrupa `familiaFv` en metaforas.js
      depth: pct(DESC_DEPTH), ct: pct(DESC_CT),
    };
  };

  // ---- ORZ (3.4): la altura del Drop Jump con mayor RSI de Personal Average; con una sola altura, esa; con empate exacto, la media de las dos.
  const hayDj = (n) => !!tests[n] && tests[n].refData.sessions.some((s) => s.playerId === player.id);
  const dj = alturaDropJump({ orz: mias.orz, hay30: hayDj(T.dj30), hay45: hayDj(T.dj45) });
  const djTests = dj.alturas.map((h) => (h === 30 ? T.dj30 : T.dj45));
  const orzNota = dj.motivo === 'orz' ? `ORZ: ${dj.alturas[0]} cm (highest Personal Average RSI)`
    : dj.motivo === 'empate' ? 'Exact RSI tie between 30 and 45 cm: no ORZ, the mean of the percentiles of both heights is used'
    : dj.motivo === 'unica' ? `Only one height tested (${dj.alturas[0]} cm): that one is used` : 'No Drop Jump sessions';

  // ---- Un perfil completo calculado con UNA base. Desde el 16/11/2026 el radar puede dibujar Latest, PA y PB a la vez, así que esto se calcula
  // una vez por base pedida (la de «Valor» para la tabla y el desglose, y una por cada capa marcada del radar); cada una se guarda en `perfiles`
  // para no repetir el trabajo si la misma base sale en los dos sitios.
  const perfilDe = (b) => {
  const { columnas, colDe, medidaCol, medida: medidaNormal } = medidasNormales({ player, catalog, tests, djTests, base: b });
  const medida = (d) => (!d || d.tipo ? medidaEspecial(d) : medidaNormal(d));

  // Conclusiones de texto: no puntúan, se muestran con su etiqueta (3.5).
  function medidaEspecial(d) {
    if (d.tipo === 'dsi') {
      const kneeEvs = [{ label: 'L', ev: rel.kneeL }, { label: 'R', ev: rel.kneeR }];
      const filas = ['L', 'R'].map((sd) => {
        const ev = sd === 'L' ? rel.dsiL : rel.dsiR;
        const val = mias.dsi[sd];
        const knee = (sd === 'L' ? rel.kneeL : rel.kneeR);
        const kneePct = knee && knee.sufficient ? knee.percentilePerf : null;
        // La orientación la decide `strengthOrientation`, que ya aplica la regla del usuario (14/11/2026): con el Knee Iso-Push de ESA pierna por
        // debajo del percentil 35 de La Liga, la orientación es siempre «Iso max strength training orientation», sea cual sea el ratio del DSI.
        const o = strengthOrientation('dsi', ev, kneeEvs.filter((k) => k.label === sd), umbrales.p35);
        return { sd, defined: val.defined, value: val.defined ? val.value : null, ev, kneePct, etiqueta: o?.text ?? null, nota: o?.kneeNote ?? null, razon: val.defined ? null : val.reason };
      });
      return { tipo: 'dsi', filas };
    }
    if (d.tipo === 'eur') {
      const e = mias.eur;
      return { tipo: 'eur', defined: e.defined, value: e.defined ? e.value : null, ev: rel.eur, etiqueta: strengthOrientation('eur', rel.eur)?.text ?? null, razon: e.defined ? null : e.reason };
    }
    if (d.tipo === 'fv') return { tipo: 'fv', etiqueta: fv && fv.ok ? classText(fv.class) : null, fecha: fvFecha, razon: !fv ? 'No data' : fv.ok ? null : fv.reason };
    // A diferencia de las demás especiales, esta PUNTÚA: devuelve percentil. Sin perfil, sin masa o sin jugadores suficientes para comparar,
    // devuelve null y `puntuarCualidad` reparte su peso entre el resto, en proporción, que es la regla del usuario.
    if (d.tipo === 'fvpmax') {
      if (!pmaxEv || !pmaxEv.sufficient || !Number.isFinite(pmaxEv.percentilePerf)) return null;
      return { tipo: 'fvpmax', pct: pmaxEv.percentilePerf, value: pmaxValor, ev: pmaxEv, fecha: pmaxFecha, v: { unit: 'W/kg' }, partes: [], n: pmaxEv.n };
    }
    // Interpretativa que mira la puntuación de OTRA cualidad (Reactivity lee Dynamic Strength; Propulsive lee Reactivity): el número ya está calculado.
    if (d.tipo === 'cualidad') { const q = porId[d.id]; return q && q.score !== null ? { tipo: 'cualidad', pct: q.score } : null; }
    return null;
  }

  const qs = calcular({ medida, umbrales, pesos });
  const porId = Object.fromEntries(qs.map((q) => [q.id, q]));
    return { columnas, colDe, medida, qs, porId };
  };
  const perfiles = new Map();
  const perfil = (b) => { if (!perfiles.has(b)) perfiles.set(b, perfilDe(b)); return perfiles.get(b); };
  // La tabla de cualidades y el desglose siguen una sola base: la de «Valor».
  const { colDe, medida, qs, porId } = perfil(base);
  // Metáforas visuales de este jugador con esta base, agrupadas por la cualidad junto a la que se dibuja cada una.
  const datosMet = datosMetaforas(qs, porId, medida);
  const metaforas = porCualidad(datosMet);
  // Las mismas, indexadas por grupo: el desglose las repite junto a la fila concreta que las motiva (4/12/2026, pedido del usuario).
  const metGrupo = porGrupo(datosMet);

  // ---- Referencias del radar: P50 y P75 de La Liga son polígonos regulares; las posicionales se combinan con los mismos pesos (3.9).
  const pctPosicional = (d, p) => {
    if (d.tipo || posActual == null) return null;
    const varName = d.rel ? d.variable + '/BM' : d.variable;
    const nombres = d.orz ? djTests : [d.test];
    const vs = nombres.map((n) => colDe(n, varName)).filter(Boolean);
    const out = vs.map((col) => {
      const vals = col.ctx.entries(base, posActual).filter((e) => e.playerId !== player.id).map((e) => e.value);
      if (vals.length < minN) return null;
      const q = perfQuantile(vals, p, col.v.direction);
      if (!Number.isFinite(q)) return null;
      const ev = col.ctx.evalValor(q, base, null);
      return ev.sufficient && Number.isFinite(ev.percentilePerf) ? ev.percentilePerf : null;
    }).filter((x) => x !== null);
    return out.length ? out.reduce((a, x) => a + x, 0) / out.length : null;
  };
  // Una sola lista de referencias para la TABLA y el RADAR: las columnas que se ven en el cuadro son exactamente los polígonos que se dibujan,
  // así que no pueden contarse cosas distintas (13/11/2026, pedido por el usuario).
  // Sin posición principal no hay referencia posicional que calcular: no se añade una columna vacía de guiones (15/11/2026).
  const referencias = posActual == null ? [] : [
    ...(refs.includes('p50pos') ? [{ clave: 'p50pos', nombre: etiquetaRefPos('p50pos', posNombre(positions, posActual)), vals: CUALIDADES.map((c) => referenciaPosicional(c, (d) => pctPosicional(d, 0.5), pesos)) }] : []),
    ...(refs.includes('p75pos') ? [{ clave: 'p75pos', nombre: etiquetaRefPos('p75pos', posNombre(positions, posActual)), vals: CUALIDADES.map((c) => referenciaPosicional(c, (d) => pctPosicional(d, 0.75), pesos)) }] : []),
  ];
  // Un polígono del jugador por capa marcada, en el orden fijo Latest → PA → PB (16/11/2026). Las referencias posicionales se calculan con la base
  // de «Valor», que es la que enseña la tabla: así las columnas del cuadro y los polígonos amarillos siguen diciendo lo mismo.
  const capasOrden = CAPAS.filter(([k]) => capas.includes(k));
  const series = [
    ...capasOrden.map(([k, n]) => ({ clave: k, nombre: n, vals: perfil(k).qs.map((q) => (q.estado === 'ok' ? q.score : null)) })),
    ...referencias,
  ];
  // Los números junto a cada eje son los de la PRIMERA capa marcada; con más de una, el pie del gráfico dice cuál es.
  const qsEjes = capasOrden.length ? perfil(capasOrden[0][0]).qs : qs;
  const pieRadar = capasOrden.length > 1 ? `Axis values: ${capasOrden[0][1]}` : '';
  // Un eje solo deja hueco cuando FALTA el dato (14/11/2026): ya no hay cualidades anuladas por regla.
  const ejes = qsEjes.map((q) => ({ nombre: q.nombre, valor: q.score, texto: q.estado === 'ok' ? null : SIN_DATOS, gris: q.estado !== 'ok' }));

  // N de la referencia: el número de jugadores con los que se ha comparado, que depende de la variable.
  const enes = qs.flatMap((q) => q.scores.map((s) => s.med?.n).filter((x) => Number.isFinite(x) && x > 0));
  // La fecha de la carta. Una carta sin fecha se lee como si fuera de hoy y puede ser de hace un año, así que esto no es decorativo.
  // Las medidas que puntúan NO traen fecha (`medidaCol` devuelve percentil, valor y n, pero no cuándo se midió), así que se saca de las
  // sesiones del propio jugador en los tests que alimentan el COMPOSITE: la más reciente, que es la que acota desde cuándo deja de valer.
  // Con base «Personal Average» o «Personal Best» esa fecha es el final del periodo, no el día del dato, y por eso la carta escribe la base
  // al lado: «Personal Average · 22/09/2026» se lee como el promedio hasta esa fecha.
  const fechasCarta = Object.values(tests).flatMap((t) => (t?.refData?.sessions ?? [])
    .filter((x) => x.playerId === player.id && (!x.status || x.status === 'valid') && x.date).map((x) => x.date)).sort();
  const fechaCarta = fechasCarta.length ? fmtDay(fechasCarta[fechasCarta.length - 1]) : null;
  const nTexto = enes.length ? (Math.min(...enes) === Math.max(...enes) ? `${Math.max(...enes)}` : `${Math.min(...enes)}–${Math.max(...enes)}`) : '0';

  const toggleRef = (k) => setRefs(refs.includes(k) ? refs.filter((x) => x !== k) : [...refs, k]);
  // Nunca se quedan las tres sin marcar: un radar sin ningún polígono del jugador no diría nada.
  const toggleCapa = (k) => setCapas(capas.includes(k) ? (capas.length > 1 ? capas.filter((x) => x !== k) : capas) : [...capas, k]);
  const etiquetaVar = (d, med) => (d.tipo === 'dsi' ? 'DSI' : d.tipo === 'eur' ? 'EUR' : d.tipo === 'fv' ? 'Back Squat load–velocity profile' : d.tipo === 'fvpmax' ? 'Back Squat F–V · optimal power (W/kg)' : d.tipo === 'cualidad' ? porId[d.id]?.nombre ?? d.id : `${d.orz ? (med?.varias ? '30 + 45 cm' : `${dj.alturas[0] ?? '—'} cm`) + ' · ' : ''}${d.variable}${d.rel ? '/BM' : ''}`);

  // ---- Comparación propulsivo / explosivo (14/11/2026): se decide con los percentiles de los dos impulsos, no con los valores.
  const textoTendencia = () => tendencia(medida);

  // 10/12/2026 (pedido del usuario): debajo del nombre de la variable va EL TEST al que pertenece. Con el Squat Jump en el desglose había dos filas
  // llamadas «JH (imp-mom)» —una del CMJ y otra del Squat Jump— y no había forma de distinguirlas; lo mismo pasa con el Hop Test. `etiquetaVar`
  // se queda devolviendo texto porque también se usa como CLAVE de cada fila: el nombre del test se añade solo al dibujar.
  const nombreTest = (d) => {
    if (d.tipo) return null;
    if (d.orz) return 'Drop Jump';
    return d.test ? dn(d.test) : null;
  };
  const etiquetaVarHtml = (d, med) => { const t = nombreTest(d); const txt = etiquetaVar(d, med); return t ? html`${txt}<small class="muted var-test">${t}</small>` : txt; };

  // Una fila del desglose: las SEIS columnas pedidas el 14/11/2026 más la comparación con la base, que va justo al lado del valor (14/11/2026, tarde).
  // Variable | La Liga percentile | Value | % … | Orientation | Date | Weight / label
  const fila = (k, { variable, percentil, valor, comp = null, orientacion, nota = null, fecha, peso }) => html`<tr key=${k}>
    <th scope="row">${variable}</th>
    <td>${percentil ?? html`<span class="muted">${SIN_DATOS}</span>`}</td>
    <td class="num">${valor ?? html`<span class="muted">${SIN_DATOS}</span>`}</td>
    <td class="num muted" title=${TIP_COMP[base]}>${comp ?? SIN_DATOS}</td>
    ${/* 20/12/2026: la nota se dibujaba SOLO como texto emergente de la orientación, así que en una fila sin orientación no se veía en ninguna parte.
         Ahí es justo donde más falta hace: es la que explica por qué la fila está vacía. Ahora ocupa la celda cuando no hay orientación. */ ''}
    <td>${orientacion ? html`<span title=${nota ?? ''}>${orientacion}</span>` : nota ? html`<span class="muted nota-fila">${nota}</span>` : html`<span class="muted">${SIN_DATOS}</span>`}</td>
    <td>${fecha ?? html`<span class="muted">${SIN_DATOS}</span>`}</td>
    <td>${peso ?? html`<span class="muted">${SIN_DATOS}</span>`}</td></tr>`;
  const pesoTexto = (peso) => (peso === null ? null : html`<span class="muted">${pc(peso * 100)} %</span>`);
  // Con qué número entra una variable de dos piernas: la media de los percentiles de las piernas medidas. Con una sola pierna medida no es una
  // media, así que se dice cuál es; y si no hay ninguna, no hay nada que escribir.
  const textoMediaPiernas = (med) => {
    const con = (med?.partes ?? []).filter((p) => Number.isFinite(p.pct));
    if (!con.length || !Number.isFinite(med.pct)) return null;
    return html`<span class="muted">${con.length > 1 ? `scores on the mean of both legs: ${pc(med.pct)}` : `scores on the ${con[0].sd === 'L' ? 'left' : 'right'} leg only: ${pc(med.pct)}`}</span>`;
  };

  const filaMedida = (d, med, peso = null) => {
    if (d.tipo === 'dsi') return med.filas.map((f) => fila('dsi' + f.sd, {
      variable: html`DSI ${f.sd === 'L' ? 'left' : 'right'}<${Metaforas} metaforas=${[enPierna(metGrupo.dsi, f.sd)].filter(Boolean)} />`,
      percentil: f.ev ? html`<${Banda} ev=${f.ev} forma="nu-ref-liga" />` : null,
      valor: f.defined ? nf(f.value) : html`<span class="muted">${f.razon}</span>`,
      orientacion: f.etiqueta, nota: f.nota, fecha: null, peso: html`<span class="muted">interpretativa</span>`,
    }));
    if (d.tipo === 'eur') return fila('eur', {
      variable: html`EUR<${Metaforas} metaforas=${metGrupo.eur} />`, percentil: med.ev ? html`<${Banda} ev=${med.ev} forma="nu-ref-liga" />` : null,
      valor: med.defined ? nf(med.value) : html`<span class="muted">${med.razon}</span>`,
      orientacion: med.etiqueta, fecha: null, peso: html`<span class="muted">interpretativa</span>`,
    });
    if (d.tipo === 'fv') return fila('fv', {
      variable: html`Back Squat load–velocity profile<${Metaforas} metaforas=${metGrupo.fv} />`, percentil: null, valor: null,
      orientacion: med.etiqueta, nota: med.razon, fecha: med.fecha ? fmtDay(med.fecha) : null, peso: html`<span class="muted">interpretativa</span>`,
    });
    // El valor del jugador es SUYO y no depende de la plantilla: se enseña aunque no haya jugadores suficientes para darle percentil (20/12/2026).
    // Sin percentil sigue sin puntuar —eso no cambia—, así que su peso se reparte igual entre las demás variables de la cualidad.
    if (d.tipo === 'fvpmax') return fila('fvpmax', {
      variable: etiquetaVar(d), percentil: med?.ev ? html`<${Banda} ev=${med.ev} forma="nu-ref-liga" />` : null,
      valor: med && Number.isFinite(med.value) ? `${nf(med.value)} W/kg` : Number.isFinite(pmaxValor) ? html`<span class="muted">${nf(pmaxValor)} W/kg</span>` : null,
      orientacion: null, nota: med ? null : (pmaxRazon ?? pmaxEv?.reason ?? 'No load–velocity profile'),
      fecha: med?.fecha ? fmtDay(med.fecha) : pmaxFecha ? fmtDay(pmaxFecha) : null, peso: pesoTexto(peso),
    });
    if (d.tipo === 'cualidad') return fila('q' + d.id, {
      variable: etiquetaVar(d), percentil: med && Number.isFinite(med.pct) ? pc(med.pct) : null, valor: null,
      orientacion: orientacionDe(d, med?.pct, umbrales), fecha: null, peso: html`<span class="muted">quality score</span>`,
    });
    const u = med?.v?.unit ? ` ${med.v.unit}` : '';
    if (!med) return fila(etiquetaVar(d, med), { variable: etiquetaVarHtml(d, med), percentil: null, valor: null, orientacion: null, nota: 'No data with this base', fecha: null, peso: pesoTexto(peso) ?? html`<span class="muted">interpretativa</span>` });
    return med.partes.map((p, i) => fila(etiquetaVar(d, med) + p.sd, {
      variable: html`${i === 0 ? etiquetaVarHtml(d, med) : ''}${med.partes.length > 1 ? html` <span class="muted">${p.sd === 'L' ? 'left' : 'right'}</span>` : null}`,
      percentil: p.ev ? html`<${Banda} ev=${p.ev} forma="nu-ref-liga" />` : null,
      valor: p.x ? `${nf(p.x.value)}${u}` : null,
      comp: fmtVar(p.vari) ? html`${fmtVar(p.vari)}<${MarcaCambio} ruido=${p.ruido} real=${p.real} />` : null,
      orientacion: orientacionDe(d, p.pct, umbrales) ?? (d.tendencia && i === 0 ? textoTendencia() : null),
      nota: i === 0 ? d.nota ?? null : null,
      fecha: p.x ? fechaTexto(p.x) : null,
      // 20/12/2026: el peso se imprime una vez, en la primera pierna, y la segunda quedaba con un guion que se lee como «esta pierna no cuenta».
      // En su lugar va escrito el número que PUNTÚA, que hasta ahora no estaba en ninguna parte: el percentil con el que entra la variable es la
      // media de las dos piernas, y si solo hay una medida, esa pierna se lleva el peso entero.
      peso: i === 0 ? pesoTexto(peso) ?? html`<span class="muted">interpretativa</span>` : (peso === null ? null : textoMediaPiernas(med)),
    }));
  };

  // El desglose ya no es una pestaña aparte: se abre haciendo clic en el NOMBRE de la cualidad, en la propia tabla (15/11/2026, pedido del usuario).
  const desglose = (q) => {
    const cual = CUALIDADES.find((c) => c.id === q.id);
    const ps = pesosDe(cual, pesos);
    const sumaP = ps.reduce((a, b) => a + b, 0) || 1;
    return html`<div class="composite-desglose">
      ${q.orientacion ? html`<p class="status" role="status">${q.nombre}: ${q.orientacion}</p>` : null}
      ${q.estado !== 'sin-datos' && q.usadas < q.total ? html`<p class="muted">Computed with ${q.usadas} of ${q.total} scoring variables: the weight is shared out among those available.</p>` : null}
      ${q.faltaCritica ? html`<p class="muted">The main variable of this quality is missing, so it is not scored (${SIN_DATOS}).</p>` : null}
      ${q.id === 'shortgct' ? html`<p class="muted">${orzNota}.</p>` : null}
      ${/* Por qué está ahí cada imagen. En la tabla la condición se lee pasando el ratón; aquí se escribe, que es donde se viene a entender el número. */ ''}
      ${(metaforas[q.id] ?? []).length ? html`<p class="muted metafora-pie"><strong>Visual metaphor:</strong> ${(metaforas[q.id] ?? []).map((mm, i) => html`${i ? ' · ' : ''}<span key=${mm.clave}>«${mm.titulo}» — ${porQue(mm)}</span>`)}. ${NOTA_METAFORAS}</p>` : null}
      <div class="table-wrap"><table class="composite-det">
        <thead><tr><th scope="col">Variable</th><th scope="col">La Liga percentile</th><th scope="col">Value</th><th scope="col" title=${TIP_COMP[base]}>${rotuloComp(base)}</th><th scope="col">Orientation</th><th scope="col">Date</th><th scope="col">Weight / label</th></tr></thead>
        <tbody>
          ${cual.scores.flatMap((s, i) => [filaMedida(s, q.scores[i].med, ps[i] / sumaP), ...(s.interp ?? []).map((it) => filaMedida(it, medida(it), null))])}
          ${cual.interp.map((it) => filaMedida(it, medida(it), null))}
        </tbody></table></div>
    </div>`;
  };

  // La columna de referencia enseña su puntuación y, entre paréntesis, cuánto se separa DEL JUGADOR: «70 (−5)» = el P50 de su posición está 5 puntos
  // por debajo de él (30/11/2026, pedido del usuario, con su ejemplo literal). El signo es el de referencia − jugador, no al revés.
  const celdaRef = (v, q) => {
    if (!Number.isFinite(v)) return SIN_DATOS;
    const mio = q.estado === 'ok' && Number.isFinite(q.score) ? q.score : null;
    if (mio === null) return html`${v}`;
    const d = Math.round(v - mio);
    return html`${v} <span class=${'ref-dif ' + (d < 0 ? 'ref-dif-abajo' : d > 0 ? 'ref-dif-arriba' : '')} title=${`The reference is ${d === 0 ? 'at the same level as' : d < 0 ? `${Math.abs(d)} point(s) below` : `${d} point(s) above`} the player's score (${mio}).`}>(${d > 0 ? '+' : d < 0 ? '−' : '±'}${Math.abs(d)})</span>`;
  };

  // Conclusión de Cohen: enfrenta las dos cualidades del propio usuario, con sus pesos, y corrobora con el Drop Jump que ya está cargado.
  const cualDe = (id) => { const q = qs.find((x) => x.id === id); return q && q.estado === 'ok' && Number.isFinite(q.score) ? { id, nombre: q.nombre, score: q.score } : { id, nombre: CUALIDADES.find((c) => c.id === id)?.nombre ?? id, score: null }; };
  const oriCohen = orientacionCualidades({ reactiva: cualDe(CUALIDAD_REACTIVA), propulsiva: cualDe(CUALIDAD_PROPULSIVA) });
  const medDj = (d) => { const x = medida(d); return x ? { percentil: x.pct, direccionDefinida: x.v?.direction === 'higher' || x.v?.direction === 'lower' } : null; };
  const djCohen = corroboracionDropJump({ contacto: medDj(DESC_DJ_CT), altura: medDj(DESC_DJ_JH) });

  return html`<${Card} titulo="COMPOSITE PROFILE SCORE">
    <${BarraFija} jugador=${playerLabel(player)}>
      <fieldset class="modes"><legend>Value</legend>${BASES.map(([k, n]) => html`<label class="check" key=${k}><input type="radio" name="cps-base" checked=${base === k} onChange=${() => setBase(k)} /> ${n}</label>`)}</fieldset>
    <//>
    ${faltan.length ? html`<p class="status warn" role="status" data-ancla="composite-faltan">
      The COMPOSITE expects ${faltan.length === 1 ? 'this test' : 'these tests'} and does not find ${faltan.length === 1 ? 'it' : 'them'} in the catalogue: ${faltan.map((n) => `«${n}»`).join(', ')}.
      Their scores have no source, so each weight has been shared out among the variables that do have data.
      Create ${faltan.length === 1 ? 'it' : 'them'} with that exact name, or rename the one you use in the catalogue.
    </p>` : null}
    <div class="filters">
      <fieldset class="modes"><legend>Radar layers</legend>${CAPAS.map(([k, n]) => { const sola = capas.length === 1 && capas.includes(k); return html`<label class="check" key=${k} title=${sola ? 'At least one layer has to stay checked.' : ''}><input type="checkbox" name="cps-capa" disabled=${sola} checked=${capas.includes(k)} onChange=${() => toggleCapa(k)} /> ${n}</label>`; })}</fieldset>
      <fieldset class="modes"><legend>La Liga positional reference (radar)</legend>${REFS.map((k) => { const off = posActual == null; return html`<label class="check" key=${k} title=${off ? 'El jugador no tiene posición principal.' : ''}><input type="checkbox" disabled=${off} checked=${!off && refs.includes(k)} onChange=${() => toggleRef(k)} /> ${etiquetaRefPos(k, posNombre(positions, posActual))}</label>`; })}
        ${posActual == null ? html`<p class="muted" data-ancla="sin-posicion">Without a main position there is no reference: assign it on their profile.</p>` : null}</fieldset>
    </div>
    ${/* Las metáforas se calculan con la MISMA base que muestra la tabla, para que la imagen y el número que tiene al lado hablen de lo mismo. */ ''}
    <${BotonesImagen} rotulo="Tabla" obtener=${() => refTabla.current} nombre=${`composite-${player.id}`} titulo=${`COMPOSITE PROFILE SCORE · ${playerLabel(player)}`} />
    <p class="muted">Click a quality name to open its breakdown.</p>
    <div ref=${refTabla} class="exportable"><div class="table-wrap"><table class="composite">
      <thead><tr><th scope="col">Quality</th><th scope="col">${BASES.find(([k]) => k === base)[1]}</th>${referencias.map((r) => html`<th scope="col" key=${r.clave}>${r.nombre}</th>`)}</tr></thead>
      <tbody>${qs.flatMap((q, i) => {
        const abierta = abiertas.includes(q.id);
        return [
          html`<tr key=${q.id} class=${abierta ? 'abierta' : ''}>
            <th scope="row"><button type="button" class="fila-abre" aria-expanded=${abierta} aria-controls=${`det-${q.id}`} onClick=${() => alternar(q.id)}><span class="caret" aria-hidden="true"></span>${q.nombre}</button><${Metaforas} metaforas=${metaforas[q.id]} /></th>
            <td><${Puntuacion} q=${q} />${q.estado !== 'sin-datos' && q.usadas < q.total
              ? html` <abbr class="parcial" title=${`Partial score: ${q.usadas} of ${q.total} scoring variables. The missing weight is shared out among the others, in proportion.`}>partial</abbr>` : null}</td>
            ${referencias.map((r) => html`<td key=${r.clave} class="ref">${celdaRef(r.vals[i], q)}</td>`)}</tr>`,
          abierta ? html`<tr key=${`${q.id}-det`} class="fila-det"><td id=${`det-${q.id}`} colSpan=${2 + referencias.length}>${desglose(q)}</td></tr>` : null,
        ];
      })}</tbody>
    </table></div>
    <p class="muted">Percentiles over N = ${nTexto} players in the database.</p></div>
    ${/* 3/12/2026 (observación del usuario): la conclusión de Cohen vive AQUÍ, sobre las puntuaciones de sus propias cualidades, y no en una pestaña
         aparte que repetía las mismas variables con una media plana. Va fuera de `refTabla` para que la tabla que se exporta como imagen siga siendo
         solo la tabla. */ ''}
    <${ConclusionCohen} orientacion=${oriCohen} dj=${djCohen} />
    <div ref=${refRadar}><${Copiable} nombre=${`composite-radar-${player.id}`}><${RadarCualidades} ejes=${ejes} series=${series} playerName=${playerLabel(player)} svgRef=${refSvg} pie=${pieRadar} /><//></div>
    <${BotonesImagen} rotulo="Radar" obtener=${() => refRadar.current} hacerBlob=${() => chartToBlob(refRadar.current)} nombre=${`composite-radar-${player.id}`} />
    <${NotaMetodo} umbrales=${umbrales} minN=${minN} />
    ${/* 30/11/2026, pedido del usuario: los enlaces para comparar la plantilla, abajo del todo. Van FUERA del bloque que se exporta como imagen
         (`refTabla`), para que la tabla copiada siga siendo solo la tabla. */ ''}
    <${CartaSeccion} player=${player} posicion=${posNombre(positions, posActual)} cualidades=${qs} base=${BASES.find(([k]) => k === base)[1]} fecha=${fechaCarta} />
    <p class="muted">Ver todos los jugadores en: ${CUALIDADES.map((c, i) => html`${i ? ' · ' : ''}<a key=${c.id} href=${buildHash('composite-cualidad', { c: c.id, b: base, j: player.id })}>${c.nombre}</a>`)}</p>
  <//>`;
}

// ---------- La carta del jugador (23/12/2026) ----------
//
// Pedido del usuario: «quiero que se me pida una foto y yo la adjunto en el caso que quiera hacerla». Por eso la foto se pide aquí, es
// opcional —la carta se dibuja igual sin ella, con un hueco que lo dice— y NO se guarda en ningún sitio: vive en el estado de este
// componente y desaparece al cambiar de pantalla. Decisión suya, y por eso la base de datos no cambia de esquema ni crecen las copias.
const FOTO_LADO = 512;   // la foto se reduce antes de entrar en el SVG: el PNG se exporta al doble de resolución y una foto de móvil lo haría enorme

function CartaSeccion({ player, posicion, cualidades, base, fecha }) {
  const { db, version } = useApp();
  const [foto, setFoto] = useState(null);
  const [enc, setEnc] = useState(ENCUADRE_DEFAULT);
  const [aviso, setAviso] = useState(null);
  const refCarta = useRef(null);
  const { data: cortes } = useLoad(async () => cortesDe(await getSetting(db, AJUSTE_CORTES)), [db, version]);

  const elegir = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (!/^image\//.test(f.type)) return setAviso('That file is not an image.');
    try {
      setFoto(await aFotoPequena(f));
      setEnc(ENCUADRE_DEFAULT);   // cada foto viene con su propio encuadre: empezar donde quedó la anterior desconcierta
      setAviso(null);
    } catch (err) { setAviso(`The image could not be read: ${err.message}`); }
  };

  return html`<section class="carta-seccion">
    <h4 class="sec-titulo">Player card</h4>
    <p class="muted">The photo is optional and <strong>is not saved anywhere</strong>: it lives in this screen only, and it is gone as soon as you leave. Attach one each time you want a card with a portrait.</p>
    <div class="carta-foto-fila">
      <label class="check">Photo <input type="file" accept="image/*" onChange=${elegir} /></label>
      ${foto ? html`<button type="button" onClick=${() => setFoto(null)}>Remove photo</button>` : null}
      <${BotonesImagen} rotulo="Card" obtener=${() => refCarta.current} nombre=${`card-${player.id}`} titulo=${`${playerLabel(player)} · player card`} />
    </div>
    ${aviso ? html`<p class="status warn" role="status">${aviso}</p>` : null}
    ${/* Encuadre: un recorte trae al jugador donde lo haya dejado quien lo recortó, y sin esto no hay forma de centrarlo en la carta.
         No se guarda, como la foto: vive en esta pantalla. */ ''}
    ${foto ? html`<div class="carta-encuadre">
      ${[['dx', 'Left / right', -120, 120, 1], ['dy', 'Up / down', -120, 120, 1], ['zoom', 'Size', 0.6, 1.8, 0.02]].map(([k, rotulo, min, max, step]) => html`
        <label key=${k} class="check">${rotulo}
          <input type="range" min=${min} max=${max} step=${step} value=${enc[k]} onInput=${(ev) => setEnc({ ...enc, [k]: Number(ev.target.value) })} />
        </label>`)}
      <button type="button" onClick=${() => setEnc(ENCUADRE_DEFAULT)}>Reset framing</button>
    </div>` : null}
    <div ref=${refCarta}><${CartaJugador} cualidades=${cualidades} nombre=${nombreCarta(player)} posicion=${posicion}
      fecha=${fecha} foto=${foto} encuadre=${enc} cortes=${cortes ?? CORTES_DEFAULT} base=${base} /></div>
  </section>`;
}

// Reduce la foto y la convierte en data URL. Va por canvas y no por el archivo tal cual porque una foto de móvil son varios megas, el SVG
// la lleva dentro como texto y el PNG se exporta al doble de resolución: sin esto, copiar la carta tardaría segundos. Una imagen cargada
// desde data: no mancha el canvas, así que `toDataURL` no pide permisos ni falla.
function aFotoPequena(file) {
  return new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onerror = () => rej(new Error('could not be opened'));
    fr.onload = () => {
      const img = new Image();
      img.onerror = () => rej(new Error('it is not a readable image'));
      img.onload = () => {
        const k = Math.min(1, FOTO_LADO / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * k)), h = Math.max(1, Math.round(img.height * k));
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        res(c.toDataURL('image/jpeg', 0.85));
      };
      img.src = fr.result;
    };
    fr.readAsDataURL(file);
  });
}

const posNombre = (positions, id) => (id == null ? null : positions.find((p) => p.id === id)?.name ?? null); // null → la etiqueta cae en «(by position)»

const NotaMetodo = ({ umbrales, minN }) => html`<${Desplegable} titulo="How it is computed">
  <p class="muted">Cada cualidad es la media ponderada de los percentiles de rendimiento de La Liga de sus variables de puntuación, redondeada a entero. Los percentiles son los mismos que muestra «Normative Benchmarking» de cada test: la referencia excluye al propio jugador y a los sintéticos, y hace falta un mínimo de ${minN} jugadores. Las variables interpretativas nunca puntúan: están para leer el número.</p>
  <p class="muted">Las 6 cualidades puntúan siempre que haya datos: ninguna regla anula una cualidad; el texto de la columna «Orientation» dice qué hacer con ese número. Jump height de p${umbrales.p35} para abajo → «Prioritize foundational dynamic strength», por encima → «Acceptable output»; depth de p${umbrales.p90} para arriba → «Prioritize increase functional depth», y de p${umbrales.p35} para abajo → «Propulsive strategy»; contraction time de p${umbrales.p65} para arriba → «Snappy», y de p${umbrales.p35} para abajo → «Prioritize decrease contraction time, improve SSC utilization»; cada una de las dos cualidades propulsiva y reactiva lee la puntuación de la otra y dice si esa característica está bien o mal; Propulsive / Dynamic Strength por encima de p${umbrales.p65} → «Prioritize Power», y por debajo de p${umbrales.p35} → «Prioritize Strength». En Propulsive y en Explosive / Snappy se compara además el percentil de con impulse 100 ms con el de con peak power: hacen falta ${TEND_MARGEN} puntos de diferencia para hablar de tendencia (por debajo de eso es ruido de medida), y entonces se dice explosiva si manda el primero y propulsiva si manda el segundo. Con el Knee Iso-Push en el percentil 0–${umbrales.p35} de La Liga, la orientación del DSI es siempre «Iso maximal strength training orientation», sea cual sea el ratio. «${SIN_DATOS}» significa que no hay datos suficientes para puntuar, y nunca se muestra como 0.</p>
  <p class="muted">Los impulsos (con impulse, con impulse 100 ms y ecc deceleration impulse) llegan de VALD en N·s absolutos y aquí se usan divididos por la masa corporal (N·s/kg), también en la referencia de La Liga: comparar un valor relativo con una referencia absoluta sería un error. La masa es la medida más cercana a la fecha de la sesión (la misma regla que el resto del dashboard); sin masa utilizable, esa sesión no tiene impulso relativo. En el Drop Jump se usa la altura de la ORZ, y las interpretativas son de esa misma altura. Los tests de Groin, Hip y Ankle no entran en este bloque.</p>
  <p class="muted">El radar puede dibujar a la vez Latest, Personal Average y Personal Best: son tres polígonos blancos que se distinguen por el trazo (continuo, a rayas y de puntos), y la leyenda dice cuál es cada uno. Esas capas son independientes del selector «Valor», que manda sobre la tabla de cualidades y sobre el desglose, porque esos solo pueden enseñar una base a la vez. Los números junto a cada eje son los de la primera capa marcada; con más de una, el pie del gráfico lo dice.</p>
  <p class="muted">El radar tiene los ejes en percentil 0–100 (el centro es 0) y no normaliza por el P50, porque los ejes ya son percentiles. Las referencias son posicionales: para cada variable, el percentil de La Liga del P50 (o P75) de la posición del jugador, combinado con los mismos pesos de la cualidad. Sin posición principal no hay referencia que dibujar. Un eje sin puntuación deja un hueco en el polígono; nunca se dibuja como 0.</p>
<//>`;
