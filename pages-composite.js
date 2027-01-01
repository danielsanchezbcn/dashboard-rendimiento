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
import { columnasNormativas } from './normativo.js';
import { MarcaCambio } from './ruido-ui.js';
import { Banda } from './vista-percentiles.js';
import { MIN_N_DEFAULT, perfQuantile, bandFor, BANDS, evaluate } from './percentiles.js';
import { fitLoadVelocity, classText, pmaxRelativoPorJugador } from './fuerzavelocidad.js';
import { CUALIDADES, UMBRALES_DEFAULT, T, TEND_MARGEN, testsNecesarios, claveDesc, calcular, referenciaPosicional, pesosDe, expandirImpulsos, alturaDropJump, orientacionDe, tendencia, DESC_IMP100, DESC_CPP, DESC_DJ_CT, DESC_DJ_JH, DESC_DEPTH, DESC_CT, CUALIDAD_REACTIVA, CUALIDAD_PROPULSIVA } from './composite.js';
import { orientacionCualidades, corroboracionDropJump, UMBRAL_MEDIA, SEPARACION_MINIMA } from './cohen.js';
import { BotonesImagen, Copiable, chartToBlob } from './copiar.js';
import { FUENTE_GRAFICOS } from './fuentes.js';
import { estiloRef, trazoRef, BASES, rotuloBase } from './convenio.js';
import { PAL } from './colores.js';
import { CartaJugador, ENCUADRE_DEFAULT, MODOS_FOTO, MODO_FOTO_DEFAULT, TITULO_MODO_FOTO, AYUDA_MODO_FOTO } from './carta-vista.js';
import { AJUSTE_CORTES, CORTES_DEFAULT, cortesDe } from './carta.js';
import { fmtVar, rotuloComp, TIP_COMP } from './evolucion.js';
import { fmtDay } from './fechas.js';
import { mismoTest, dn } from './nombres.js';
import { buildHash } from './rutas.js';
import { nombreCarta, playerLabel } from './jugadores.js';
import { porCualidad, porGrupo, enPierna, NOTA_METAFORAS } from './metaforas.js';
import { Metaforas, porQue } from './metaforas-ui.js';

import { testsDelComposite } from './composite.js';
import { cargarDatosComposite, perfilComposite } from './composite-perfil.js';

const FONT = FUENTE_GRAFICOS;
const lc = (s) => String(s ?? '').trim().toLowerCase();
// 23/12/2026: copia local de `nf` sustituida por la compartida de util.js. Había DIECISIETE, con tres decimales por defecto distintos
// (0, 1 y 2) y tres comprobaciones distintas de «esto no es un número»: unas escribían «NaN» en pantalla y otras «—». El nombre y los
// decimales de esta pantalla se conservan; la implementación es una sola.
import { nf2 as nf } from './util.js';
const pc = (p) => (Number.isFinite(p) ? String(Math.round(p)) : '—');
// nombres completos, nunca «PA» ni «PB» (26/11/2026)
// 16/11/2026: el radar puede dibujar Latest, Personal Average y Personal Best A LA VEZ, cada una con su propio polígono. Es un selector APARTE
// del de «Valor»: ese sigue mandando sobre la tabla de cualidades y sobre el desglose, que solo pueden mostrar una base a la vez.
const CAPAS = BASES;
// 15/11/2026: el usuario deja SOLO las referencias posicionales. Los polígonos regulares de P50 y P75 de La Liga (que en un radar de percentiles
// no aportan nada que no diga ya el propio eje) desaparecen del selector, de la tabla y del radar.
// 26/11/2026: un solo texto para la referencia posicional en TODO el dashboard: «P50 La Liga (External Midfielder)». Antes el filtro decía
// «P50 posicional» y la leyenda del radar «P50 External Midfielder»: tres nombres para la misma línea.
// 31/12/2026, pedido de Dani: además de las dos por posición, las dos generales. Importan cuando de su posición no hay bastantes jugadores —con
// menos de 10 un eje se queda sin referencia posicional— y para un jugador sin posición principal, que hasta hoy no tenía ninguna.
const REFS = ['p50pos', 'p75pos', 'p50', 'p75'];
const ES_POSICIONAL = (k) => k.endsWith('pos');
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
// El trazo de cada capa y de cada referencia sale entero de `trazoRef`, que es el único sitio del dashboard donde se monta. Aquí no se vuelve a
// escribir ningún atributo: si se escribieran a mano, bastaría olvidar uno —y el que se olvida siempre es `stroke-linecap`— para que un trazo de
// puntos se dibujara invisible. Ya pasó en Evolución el 23/12/2026 y en este mismo radar el 29/12/2026.
const trazo = (k) => trazoRef(k, ESCALA_COMPOSITE);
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
    ${dibujadas.map((sr) => { const tr = trazo(sr.clave); return trazos(sr.vals).map((tz, k) => (tz.cerrado
      ? html`<polygon key=${sr.clave + k} points=${tz.pts} fill="none" stroke-linejoin="round" ...${tr} />`
      : html`<polyline key=${sr.clave + k} points=${tz.pts} fill="none" stroke-linejoin="round" ...${tr} />`)); })}
    ${geo.map((g) => html`<g key=${g.i}>
      ${g.lineas.map((l, k) => html`<text key=${k} x=${g.x} y=${g.y0 + k * 23} text-anchor=${g.anchor} font-family=${FONT} font-size="21" font-weight="700" fill=${g.gris ? PAL.gris3 : PAL.texto}>${l}</text>`)}
      <text x=${g.x} y=${g.yMarca} text-anchor=${g.anchor} font-family=${FONT} font-size="26" font-weight="700" fill=${g.gris ? PAL.gris3 : PAL.texto}>${g.marca}</text></g>`)}
    <text x=${CX} y=${CY + 8} text-anchor="middle" font-family=${FONT} font-size="20" fill=${PAL.gris3}>0 · centre</text>
    <g font-family=${FONT} font-size="19">${(() => {
      const ancho = (sr) => 72 + sr.nombre.length * 9; const GAP = 50;
      const filasK = []; for (let q = 0; q < dibujadas.length; q += 2) filasK.push(dibujadas.slice(q, q + 2));
      return filasK.map((fila, r) => { const total = fila.reduce((a, sr) => a + ancho(sr), 0) + GAP * (fila.length - 1); let x = (W - total) / 2; const y = yLeg + r * 26;
        return fila.map((sr) => { const tr = trazo(sr.clave); const x0 = x; x += ancho(sr) + GAP;
          return html`<g key=${sr.clave}><line x1=${x0} x2=${x0 + 60} y1=${y} y2=${y} ...${tr} /><text x=${x0 + 72} y=${y + 6} fill=${tr.stroke}>${sr.nombre}</text></g>`; }); });
    })()}</g>
    ${pie ? html`<text x=${CX} y=${yPie} text-anchor="middle" font-family=${FONT} font-size="18" fill=${PAL.gris3}>${pie}</text>` : null}
  </svg>`;
}

// Medidas de los descriptores NORMALES (test + variable) de un jugador con una base dada: valor, percentil de La Liga y fecha de cada uno.
// 30/11/2026: estaba dentro del componente y ahora se exporta, porque la pantalla «esta cualidad en todos los jugadores» tiene que puntuar a cada
// jugador EXACTAMENTE igual que su ficha. Dos copias de esta cuenta acabarían dando dos puntuaciones distintas para el mismo jugador.
// `medidasNormales` se mudó a `composite-perfil.js` el 27/12/2026: la usan esta pantalla, «esta cualidad en todos los jugadores» y ahora
// Déficits, y un módulo de PÁGINA no es sitio para un cálculo que sirven tres pantallas. Se reexporta para no cambiarle la puerta a quien ya la
// importaba de aquí.
export { medidasNormales } from './composite-perfil.js';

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
      <li>It compares the <strong>Energy Storage / Reactivity</strong> and <strong>Propulsive / Dynamic Strength</strong> scores exactly as this same panel computes them, <strong>with your weights</strong>. Nothing is recomputed separately: one single definition of each quality across the whole dashboard.</li>
      <li><strong>At or above average</strong> means ${UMBRAL_MEDIA} or more. Exactly ${UMBRAL_MEDIA} counts as above.</li>
      <li><strong>A minimum gap of ${SEPARACION_MINIMA} points</strong> between the two before calling it a profile. <strong>This number is not Cohen’s</strong>: it is there so that 52 against 48 is not presented as a profile when it is noise. It can be changed.</li>
      <li>The <strong>Drop Jump check</strong> —a long contact with a good height— is Cohen’s observation in the Yan Couto summary. It is a separate check: it does not decide the conclusion. In contact time the percentile is performance-oriented, so a low percentile means a long contact.</li>
      <li>Where Cohen uses FT:CT, the <strong>RSI</strong> is used here, which is the main variable of your reactive quality. VALD describes FT:CT as «comparable to RSImod».</li>
      <li>It says <strong>which quality is lagging and with what numbers</strong>. It prescribes no exercises: that part of Cohen’s reports is the coach’s judgement, not a rule that can be computed.</li>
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
  // 29/12/2026 — EL RADIO DE «VALUE» MANDA EN TODO (decisión de Dani). Antes el radar tenía sus propias casillas con las mismas tres bases y
  // arrancaban siempre en «Latest», así que con «Personal Best» marcado arriba el gráfico seguía dibujando el Latest del jugador y, encima,
  // calculaba la referencia amarilla con el Personal Best: blanco con una base y amarillo con otra, en el mismo dibujo. Ahora el polígono
  // principal, los números de los ejes, la tabla y la referencia van todos con `base`, y este estado guarda SOLO las bases que se superponen.
  const [extras, setExtras] = useState([]);
  // 01/01/2027 — COMPARAR EL RADAR CON OTRO JUGADOR (pedido de Dani). Se carga aparte y solo cuando hay alguien elegido: calcular un composite
  // entero cuesta alrededor de un segundo, y no tiene sentido pagarlo en cada visita para una comparación que casi nunca está puesta.
  // Usa la MISMA base que el radio de «Value». Comparar el Latest de uno contra el Personal Best de otro no dice nada.
  const [otroId, setOtroId] = useState(null);
  const refTabla = useRef(null), refSvg = useRef(null), refRadar = useRef(null);
  const { data, error } = useLoad(async () => {
    return cargarDatosComposite(db, player, positionId);
  }, [db, player.id, version]);

  const { data: jugadores } = useLoad(async () => db.players.orderBy('id').toArray(), [db, version]);

  const { data: otroData } = useLoad(async () => {
    if (!otroId || otroId === player.id) return null;
    const otro = await db.players.get(otroId);
    return otro ? { jugador: otro, datos: await cargarDatosComposite(db, otro, null) } : null;
  }, [db, otroId, player.id, version]);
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

  // Un perfil por base pedida (la de «Valor» y cada capa del radar), guardado para no repetir el trabajo si la misma base sale en los dos sitios.
  const perfiles = new Map();
  const perfil = (b) => { if (!perfiles.has(b)) perfiles.set(b, perfilComposite({ data, umbrales, pesos, base: b })); return perfiles.get(b); };
  // La tabla de cualidades y el desglose siguen una sola base: la de «Valor».
  const { colDe, medida, qs, porId, djTests, dj, orzNota } = perfil(base);
  // Metáforas visuales de este jugador con esta base, agrupadas por la cualidad junto a la que se dibuja cada una.
  const datosMet = datosMetaforas(qs, porId, medida);
  const metaforas = porCualidad(datosMet);
  // Las mismas, indexadas por grupo: el desglose las repite junto a la fila concreta que las motiva (4/12/2026, pedido del usuario).
  const metGrupo = porGrupo(datosMet);

  // ---- Referencias del radar: P50 y P75 de La Liga son polígonos regulares; las posicionales se combinan con los mismos pesos (3.9).
  // Una sola función para las cuatro referencias: `posId` null significa toda la población. Antes solo sabía calcular la posicional, y duplicarla
  // para la general habría sido el copia-y-pega de siempre.
  const pctRef = (d, p, posId) => {
    if (d.tipo) return null;
    const varName = d.rel ? d.variable + '/BM' : d.variable;
    const nombres = d.orz ? djTests : [d.test];
    const vs = nombres.map((n) => colDe(n, varName)).filter(Boolean);
    const out = vs.map((col) => {
      const vals = col.ctx.entries(base, posId).filter((e) => e.playerId !== player.id).map((e) => e.value);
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
  const refDe = (k) => {
    const pos = ES_POSICIONAL(k);
    if (pos && posActual == null) return [];
    const p = k.startsWith('p75') ? 0.75 : 0.5;
    const posId = pos ? posActual : null;
    return [{
      clave: k,
      nombre: pos ? etiquetaRefPos(k, posNombre(positions, posActual)) : estiloRef(k, 2).rotulo,
      vals: CUALIDADES.map((c) => referenciaPosicional(c, (d) => pctRef(d, p, posId))),
    }];
  };
  const referencias = REFS.filter((k) => refs.includes(k)).flatMap(refDe);
  // Un polígono del jugador por capa marcada, en el orden fijo Latest → PA → PB (16/11/2026). Las referencias posicionales se calculan con la base
  // de «Valor», que es la que enseña la tabla: así las columnas del cuadro y los polígonos amarillos siguen diciendo lo mismo.
  // La base va SIEMPRE primero: es la que pone los números de los ejes. Un extra que coincida con la base no se dibuja dos veces.
  const extrasVivos = extras.filter((k) => k !== base);
  const capasOrden = [CAPAS.find(([k]) => k === base) ?? CAPAS[0], ...CAPAS.filter(([k]) => extrasVivos.includes(k))];
  // El jugador comparado se calcula con la MISMA base del radio de «Value»: si no, se estaría midiendo el Latest de uno contra el Personal Best
  // del otro. Sus cualidades salen de `perfilComposite` igual que las del jugador de la ficha, así que los dos polígonos son comparables eje a eje.
  const serieOtro = otroData?.datos
    ? [{ clave: 'otro', nombre: playerLabel(otroData.jugador), vals: perfilComposite({ data: otroData.datos, umbrales, pesos, base }).qs.map((q) => (q.estado === 'ok' ? q.score : null)) }]
    : [];
  const series = [
    ...capasOrden.map(([k, n]) => ({ clave: k, nombre: n, vals: perfil(k).qs.map((q) => (q.estado === 'ok' ? q.score : null)) })),
    ...serieOtro,
    ...referencias,
  ];
  // Los números junto a cada eje son los de la PRIMERA capa marcada; con más de una, el pie del gráfico dice cuál es.
  const qsEjes = perfil(base).qs;
  const pieRadar = capasOrden.length > 1 ? `Axis values: ${rotuloBase(base)}` : '';
  // Un eje solo deja hueco cuando FALTA el dato (14/11/2026): ya no hay cualidades anuladas por regla.
  const ejes = qsEjes.map((q) => ({ nombre: q.nombre, valor: q.score, texto: q.estado === 'ok' ? null : SIN_DATOS, gris: q.estado !== 'ok' }));

  // N de la referencia: el número de jugadores con los que se ha comparado, que depende de la variable.
  const enes = qs.flatMap((q) => q.scores.map((s) => s.med?.n).filter((x) => Number.isFinite(x) && x > 0));
  // EL PERIODO DE LA CARTA (31/12/2026, decisión de Dani). Antes esto cogía TODAS las sesiones del jugador en esos tests y estampaba la más
  // reciente, que es la más favorable: una carta podía decir «Latest · 09/12/2026» con un tercio de sus datos de 2023. Medido en su base, con
  // base «Latest» y los 28 jugadores de la plantilla actual, ninguno tiene todos los tests del composite del mismo día y la separación es de
  // 161 días de mediana (peor caso, 1.248). Ahora se estampa el periodo REAL de las sesiones que componen la carta, en las tres bases: una sola
  // fecha solo si de verdad coinciden, cosa que hoy no le pasa a ningún jugador. Si el rango sale feo, lo que falla es la cadencia de tests.
  const periodoCarta = perfil(base).fechasDe();
  const fechaCarta = !periodoCarta ? null
    : periodoCarta.desde === periodoCarta.hasta ? fmtDay(periodoCarta.hasta)
      : `${fmtDay(periodoCarta.desde)} – ${fmtDay(periodoCarta.hasta)}`;
  const nTexto = enes.length ? (Math.min(...enes) === Math.max(...enes) ? `${Math.max(...enes)}` : `${Math.min(...enes)}–${Math.max(...enes)}`) : '0';

  const toggleRef = (k) => setRefs(refs.includes(k) ? refs.filter((x) => x !== k) : [...refs, k]);
  // Nunca se quedan las tres sin marcar: un radar sin ningún polígono del jugador no diría nada.
  const toggleExtra = (k) => setExtras(extras.includes(k) ? extras.filter((x) => x !== k) : [...extras, k]);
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
      ${/* Solo las otras dos bases: la del radio ya se dibuja siempre, así que ofrecerla aquí sería un mando duplicado del mismo dato. */ ''}
      ${/* 01/01/2027 — comparar con otro jugador. Va junto a las casillas de superponer porque es lo mismo: una capa más en el radar. La lista
             lleva nombres, que en la ficha del jugador es lo correcto: aquí se está mirando a una persona con nombre, y Dani confirmó que no
             necesita anonimato en este caso. */ ''}
      <fieldset class="modes"><legend>Compare with another player</legend>
        <select class="cps-otro" aria-label="Compare the radar with another player" value=${otroId ?? ''} onChange=${(e) => setOtroId(e.target.value ? Number(e.target.value) : null)}>
          <option value="">— none —</option>
          ${(jugadores ?? []).filter((j) => j.id !== player.id).map((j) => html`<option key=${j.id} value=${j.id}>${playerLabel(j)}</option>`)}
        </select>
        ${otroId && !otroData ? html`<span class="muted"> Computing…</span>` : null}
      </fieldset>
      <fieldset class="modes"><legend>Also show on the radar</legend>${CAPAS.filter(([k]) => k !== base).map(([k, n]) => html`<label class="check" key=${k}><input type="checkbox" name="cps-capa" checked=${extras.includes(k)} onChange=${() => toggleExtra(k)} /> ${n}</label>`)}</fieldset>
      <fieldset class="modes"><legend>La Liga reference (radar)</legend>${REFS.map((k) => { const off = ES_POSICIONAL(k) && posActual == null; return html`<label class="check" key=${k} title=${off ? 'This player has no main position, so there is no reference by position. The overall ones do work.' : ''}><input type="checkbox" disabled=${off} checked=${!off && refs.includes(k)} onChange=${() => toggleRef(k)} /> ${ES_POSICIONAL(k) ? etiquetaRefPos(k, posNombre(positions, posActual)) : estiloRef(k, 2).rotulo}</label>`; })}
        ${posActual == null ? html`<p class="muted" data-ancla="sin-posicion">Without a main position there is no reference <em>by position</em>: assign it on their profile. The overall La Liga ones are available.</p>` : null}</fieldset>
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
  // Cada foto trae su modo: una foto nueva empieza por el modo de siempre, porque cambiarlo a mitad desconcierta tanto como heredar el encuadre.
  const [modoFoto, setModoFoto] = useState(MODO_FOTO_DEFAULT);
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
      setModoFoto(MODO_FOTO_DEFAULT);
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
    ${/* 27/12/2026 — EL MANDO QUE FALTABA. El usuario: «no siempre encuentro la imagen PNG para añadir». La causa no era que faltara un modo de
         foto, sino que esta pantalla llamaba a la carta sin pasar ninguno, así que siempre salía el que sangra, y ése necesita un PNG recortado con
         fondo transparente. El modo enmarcado llevaba desde el 23/12 escrito en `carta-vista.js` y sin forma de encenderlo. Ahora los tres se
         eligen aquí, y el círculo —el que él pidió, estilo foto carné— admite cualquier foto normal.
         Solo aparece con una foto puesta: sin foto no hay nada que encuadrar ni que recortar, y un selector que no cambia nada visible desconcierta. */ ''}
    ${foto ? html`<div class="carta-foto-modo" role="radiogroup" aria-label="Photo style">
      ${MODOS_FOTO.map((k) => html`<label key=${k} class="check" title=${AYUDA_MODO_FOTO[k]}>
        <input type="radio" name="carta-modo-foto" value=${k} checked=${modoFoto === k}
          onChange=${() => { setModoFoto(k); setEnc(ENCUADRE_DEFAULT); }} />${TITULO_MODO_FOTO[k]}</label>`)}
    </div>` : null}
    ${foto ? html`<p class="muted">${AYUDA_MODO_FOTO[modoFoto]}</p>` : null}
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
      fecha=${fecha} foto=${foto} modoFoto=${modoFoto} encuadre=${enc} cortes=${cortes ?? CORTES_DEFAULT} base=${base} /></div>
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
  <p class="muted">Each quality is the weighted mean of the La Liga performance percentiles of its scoring variables, rounded to a whole number. The percentiles are the same ones the «Normative Benchmarking» panel of each test shows: the reference excludes the player themselves and the synthetic ones, and a minimum of ${minN} players is needed. Interpretive variables never score: they are there to read the number by.</p>
  <p class="muted">All 6 qualities score whenever there is data: no rule cancels a quality; the text in the «Orientation» column says what to do with that number. Jump height from p${umbrales.p35} downwards → «Prioritize foundational dynamic strength», above it → «Acceptable output»; depth from p${umbrales.p90} upwards → «Prioritize increase functional depth», and from p${umbrales.p35} downwards → «Propulsive strategy»; contraction time from p${umbrales.p65} upwards → «Snappy», and from p${umbrales.p35} downwards → «Prioritize decrease contraction time, improve SSC utilization»; each of the propulsive and reactive qualities reads the other’s score and says whether that characteristic is good or bad; Propulsive / Dynamic Strength above p${umbrales.p65} → «Prioritize Power», and below p${umbrales.p35} → «Prioritize Strength». In Propulsive and in Explosive / Snappy the percentile of con impulse 100 ms is also compared with that of con peak power: ${TEND_MARGEN} points of difference are needed before calling it a tendency (below that it is measurement noise), and then it reads explosive if the first one leads and propulsive if the second does. With the Knee Iso-Push in La Liga percentile 0–${umbrales.p35}, the DSI orientation is always «Iso maximal strength training orientation», whatever the ratio. «${SIN_DATOS}» means there is not enough data to score, and it is never shown as 0.</p>
  <p class="muted">The impulses (con impulse, con impulse 100 ms and ecc deceleration impulse) arrive from VALD in absolute N·s and are used here divided by body mass (N·s/kg), in the La Liga reference too: comparing a relative value against an absolute reference would be a mistake. The mass is the measurement closest to the session’s date (the same rule as everywhere else in the dashboard); with no usable mass, that session has no relative impulse. In the Drop Jump the ORZ height is used, and the interpretive variables are of that same height. The Groin, Hip and Ankle tests do not enter this block.</p>
  <p class="muted">The radar can draw Latest, Personal Average and Personal Best at the same time: three white polygons told apart by their stroke (solid, dashed and dotted), with the legend saying which is which. Those layers are independent of the «Value» selector, which governs the qualities table and the breakdown, because those can only show one basis at a time. The numbers beside each axis are those of the first layer ticked; with more than one, the chart footer says so.</p>
  <p class="muted">The radar has its axes in percentile 0–100 (the centre is 0) and does not normalise by the P50, because the axes are already percentiles. The references are positional: for each variable, the La Liga percentile of the P50 (or P75) of the player’s position, combined with the same weights of the quality. With no main position there is no reference to draw. An axis with no score leaves a gap in the polygon; it is never drawn as 0.</p>
<//>`;
