// pages-fatiga.js — LOAD MONITORING: la pestaña de la ficha del jugador que recrea el método del Excel «CMJ_FATIGA_XAVI_RECHE» (pedido del usuario
// el 3/12/2026). Toda la aritmética vive en fatiga.js, con sus pruebas; aquí solo se buscan los datos y se pintan.
//
// Qué se ve, en este orden:
//   1) El estado de la última sesión: la síntesis, grande, con lo que hay que mirar primero.
//   2) La tabla de sesiones × series, con la banda de cada celda y la Z debajo. Es la tabla del Excel, con nuestro lenguaje.
//   3) La normalidad del jugador: media, desviación y CV de cada serie, más la prueba de señal y ruido.
//   4) La explicación del método y lo que NO puede decir.
import { html, useState } from './libs.js';
import { Card, Desplegable, useLoad } from './componentes.js';
import { useApp } from './context.js';
import { listCatalog } from './catalogo.js';
import { fmtDay } from './fechas.js';
import { dn, mismoTest } from './nombres.js';
import { buildSeries } from './evolucion.js';
import {
  SERIES_FATIGA, BLOQUES_FATIGA, TEST_FATIGA, defBandaFatiga, BANDAS_FATIGA, serieFatiga, sintesisSesion, lineaBase,
  lecturasFatiga, bandaFatiga,
  senalRuido, MIN_BASE, BASE_FIABLE, NOTA_FATIGA, TEXTO_FALSAS_ALERTAS, TEXTO_SENAL_RUIDO, FUENTE_FATIGA, bandaFatiga as bandaDe,
  MODOS_BASE, MODO_BASE,
} from './fatiga.js';

// 23/12/2026: copia local de `nf` sustituida por la compartida de util.js. Había DIECISIETE, con tres decimales por defecto distintos
// (0, 1 y 2) y tres comprobaciones distintas de «esto no es un número»: unas escribían «NaN» en pantalla y otras «—». El nombre y los
// decimales de esta pantalla se conservan; la implementación es una sola.
import { nf } from './util.js';
const nz = (z) => (Number.isFinite(z) ? `${z > 0 ? '+' : z < 0 ? '−' : ''}${nf(Math.abs(z), 2)}` : '—');

// Una píldora con el nombre de la banda. El color NUNCA es el único canal: el nombre va siempre escrito.
// 23/12/2026: esta píldora NO es un percentil, y hasta hoy tenía exactamente el aspecto de uno (relleno de color, forma redonda). El usuario
// pidió el 23/12 que lo que el dashboard CONCLUYE se distinga de una posición en una distribución: fondo negro y la letra en color
// (`grado-band`), el mismo tratamiento que ya llevaban los grados de Cohen.
const Pildora = ({ banda, children }) => {
  const d = defBandaFatiga(banda);
  if (!d) return html`<span class="muted">—</span>`;
  return html`<span class=${`grado-band g-${d.banda}`} title=${d.texto}>${children ?? d.titulo}</span>`;
};

// Celda de una sesión en una serie: la banda arriba y la Z debajo, con el detalle de la línea base usada en el título (para poder comprobarlo a mano).
const Celda = ({ c }) => {
  if (!c) return html`<td class="num muted">—</td>`;
  if (!c.suficiente) return html`<td class="num muted" title=${c.razon ?? ''}>${nf(c.valor, 2)}<small>no baseline</small></td>`;
  const t = `Value ${nf(c.valor, 2)}. Baseline from their other ${c.base.n} sessions: mean ${nf(c.base.media, 2)}, SD ${nf(c.base.sd, 2)}. Z = (${nf(c.valor, 2)} − ${nf(c.base.media, 2)}) ÷ ${nf(c.base.sd, 2)} = ${nz(c.bruto)}${c.fiable ? '' : ` · con solo ${c.base.n} sesiones de referencia la lectura es orientativa`}`;
  return html`<td class=${`num fatiga-${c.banda}`} title=${t}>
    <${Pildora} banda=${c.banda} />
    <small>${nz(c.z)} SD${c.fiable ? null : html` <abbr class="fatiga-orient" title=${`Only ${c.base.n} reference sessions: indicative reading`}>~</abbr>`}</small>
  </td>`;
};

// Carga sus propios datos: necesita las sesiones del CMJ de TODA la plantilla, no solo las del jugador, porque el SWC de Hopkins se calcula con la
// desviación ENTRE jugadores (ver senalRuido en fatiga.js). Las series de este método son todas variables brutas, así que no hace falta expandir
// las relativas a la masa corporal.
export function LoadMonitoring({ player, q = {}, setQ = null }) {
  const { db, version } = useApp();
  const { data, error } = useLoad(async () => {
    const catalog = await listCatalog(db);
    const test = catalog.tests.find((t) => mismoTest(t.name, TEST_FATIGA) && !t.archived);
    const todas = test ? await db.sessions.where('testId').equals(test.id).toArray() : [];
    return { catalog, test, todas };
  }, [db, player.id, version]);
  const [minBaseLocal, setMinBaseLocal] = useState(null);
  const [modoLocal, setModoLocal] = useState(null);
  const minBase = Number.isFinite(Number(q.mb)) && Number(q.mb) >= 2 ? Number(q.mb) : (minBaseLocal ?? MIN_BASE);
  const modo = MODOS_BASE.some((m) => m.clave === q.lmb) ? q.lmb : (modoLocal ?? MODO_BASE);
  const cambiarMin = (n) => { setMinBaseLocal(n); if (setQ) setQ({ mb: n }); };
  const cambiarModo = (m) => { setModoLocal(m); if (setQ) setQ({ lmb: m }); };

  if (error) return html`<${Card} titulo="Load Monitoring"><p class="status fail">${error}</p><//>`;
  if (!data) return html`<${Card} titulo="Load Monitoring"><p>Loading…</p><//>`;
  const { catalog, test, todas } = data;
  const sessions = todas.filter((s) => s.playerId === player.id);
  if (!test) return html`<${Card} titulo="Load Monitoring"><p class="status warn">There is no «${TEST_FATIGA}» test in the catalogue, which is where this method takes its data from.</p><//>`;
  const sesionesTest = sessions;
  const varDe = (nombre) => catalog.variables.find((v) => v.testId === test.id && !v.archived && String(v.name).trim().toLowerCase() === nombre.trim().toLowerCase());

  // Una fila por serie. `puntos` sale de las sesiones del jugador en ese test, en orden; `serieFatiga` pone la Z y la banda.
  const filas = SERIES_FATIGA.map((sp) => {
    const v = varDe(sp.variable);
    if (!v) return { sp, v: null, celdas: [], motivo: `The «${sp.variable}» variable is not in the catalogue. It is added on its own when the new version is opened.` };
    const puntos = buildSeries(sesionesTest, v.id, sp.lado, {}).valid.map((p) => ({ fecha: p.date, tiempo: p.time, sessionId: p.sessionId, valor: p.value }));
    const direccion = sp.direccion ?? v.direction ?? null;
    const celdas = serieFatiga({ puntos, direccion, minBase, magnitud: !!sp.magnitud, modo });
    return {
      sp, v, direccion, celdas,
      motivo: !puntos.length ? `This player has no «${dn(v.name)}»${sp.lado === 'S' ? '' : sp.lado === 'L' ? ' (left)' : ' (right)'} sessions yet.` : !direccion ? 'The variable does not say whether higher or lower is better in the catalogue.' : null,
      base: lineaBase(celdas.map((c) => c.valor)),
      unidad: v.unit ?? '',
    };
  });

  // Las fechas que se muestran: todas las sesiones del test que tengan al menos un valor de alguna serie, de la más reciente a la más antigua.
  const claveSes = (c) => `${c.fecha}|${c.sessionId ?? ''}`;
  const mapaSes = new Map();
  for (const f of filas) for (const c of f.celdas) { const k = claveSes(c); if (!mapaSes.has(k)) mapaSes.set(k, { fecha: c.fecha, sessionId: c.sessionId }); }
  const sesiones = [...mapaSes.values()].sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)) || (b.sessionId ?? 0) - (a.sessionId ?? 0));
  const celdaDe = (f, s) => f.celdas.find((c) => c.fecha === s.fecha && (c.sessionId ?? null) === (s.sessionId ?? null)) ?? null;

  const sintesisDe = (s) => sintesisSesion(filas.map((f) => { const c = celdaDe(f, s); return { clave: f.sp.clave, bloque: f.sp.bloque, z: c && c.suficiente ? c.z : null }; }));

  if (!sesiones.length) {
    return html`<${Card} titulo="Load Monitoring">
      <p class="status warn">This player has no ${dn(test.name)} sessions with this method’s variables yet.</p>
      <p class="muted">These are needed: ${SERIES_FATIGA.map((x) => x.etiqueta).join(', ')}.</p>
    <//>`;
  }

  const ultima = sesiones[0];
  const sUlt = sintesisDe(ultima);
  const dUlt = defBandaFatiga(sUlt.banda);

  // ---- 1) Estado de la última sesión
  // Lecturas de causa de la última sesión (14/12/2026, conceptos del usuario). Las bandas se sacan de las MISMAS celdas que pinta la tabla, para que
  // una frase no pueda contradecir a la columna que tiene justo debajo. El valor con signo de la asimetría de aterrizaje se lee aparte: la serie se
  // vigila en magnitud, así que el signo —que es el que dice la pierna— no está en la celda.
  const bandasUlt = Object.fromEntries(filas.map((f) => { const c = celdaDe(f, ultima); return [f.sp.clave, c && c.suficiente ? bandaFatiga(c.z) : null]; }));
  const plfUlt = (() => { const f = filas.find((x) => x.sp.clave === 'plf-asym'); const c = f ? celdaDe(f, ultima) : null; return Number.isFinite(c?.crudo) ? c.crudo : null; })(); // `crudo`, no `valor`: la serie se guarda en magnitud y el signo es el que dice la pierna
  const lecturas = lecturasFatiga(bandasUlt, { plf: plfUlt });

  const Estado = () => html`<div class="fatiga-estado">
    <div class=${`fatiga-estado-banda band band-${dUlt ? dUlt.banda : 'verde-suave'}`}>
      <strong>${dUlt ? dUlt.titulo : 'SIN BASE'}</strong>
      <span>${Number.isFinite(sUlt.z) ? `${nz(sUlt.z)} SD` : 'not enough normal yet'}</span>
    </div>
    <div class="fatiga-estado-texto">
      <p><strong>${fmtDay(ultima.fecha)}</strong> · ${dUlt ? dUlt.texto : `No reading has ${minBase} reference sessions yet`}.</p>
      <p class="muted">Summary of ${sUlt.bloquesConDato} of ${BLOQUES_FATIGA.length} readings (${sUlt.series} series with enough baseline).${sUlt.avisos ? ` ${sUlt.avisos} serie${sUlt.avisos === 1 ? '' : 's'} en ALERT o LOW.` : ''}</p>
      <ul class="fatiga-bloques">${sUlt.bloques.map((b) => html`<li key=${b.clave}>
        <span class="fatiga-bloque-nombre">${b.titulo}</span>
        ${Number.isFinite(b.z)
          ? html`<${Pildora} banda=${bandaDe(b.z)} /> <strong>${nz(b.z)} SD</strong> <span class="muted">(${b.n} series)</span>`
          : html`<span class="muted">not enough baseline</span>`}
      </li>`)}</ul>
      ${lecturas.length ? html`<div class="fatiga-lecturas">
        <p class="muted">Possible readings of this pattern. They are hypotheses about the cause, not a diagnosis: what says whether the session is outside normal is the summary above.</p>
        <ul>${lecturas.map((l) => html`<li key=${l.clave}>${l.texto}${l.matiz ? html` <span class="muted">${l.matiz}</span>` : null}</li>`)}</ul>
      </div>` : null}
    </div>
  </div>`;

  // ---- 2) Tabla de sesiones × series
  const Tabla = () => html`<div class="table-wrap"><table class="fatiga-tabla">
    <thead>
      <tr><th class="fatiga-fecha">Session</th><th>Summary</th>${filas.map((f) => html`<th key=${f.sp.clave} title=${f.sp.etiqueta}>${f.sp.corto ?? f.sp.etiqueta}${f.unidad ? html`<small>${f.unidad}</small>` : null}</th>`)}</tr>
      <tr class="fatiga-bloquefila"><th></th><th></th>${filas.map((f) => html`<th key=${f.sp.clave}>${BLOQUES_FATIGA.find((b) => b.clave === f.sp.bloque)?.titulo ?? ''}</th>`)}</tr>
    </thead>
    <tbody>${sesiones.map((s) => {
      const sx = sintesisDe(s);
      return html`<tr key=${claveSes(s)}>
        <th class="fatiga-fecha">${fmtDay(s.fecha)}</th>
        <td class=${`num${sx.banda ? ` fatiga-${sx.banda}` : ''}`}><${Pildora} banda=${sx.banda} /><small>${Number.isFinite(sx.z) ? `${nz(sx.z)} SD` : '—'}</small></td>
        ${filas.map((f) => html`<${Celda} key=${f.sp.clave} c=${celdaDe(f, s)} />`)}
      </tr>`;
    })}</tbody>
  </table></div>`;

  // ---- 3) La normalidad del jugador, serie a serie, y la prueba de señal y ruido
  const sdEntreDe = (f) => {
    if (!f.v) return null;
    // Desviación ENTRE jugadores de esa variable, que es la que pide el SWC de Hopkins: se toma la MEDIA de cada jugador (no su última sesión, que
    // llevaría su propio ruido dentro de la desviación entre sujetos y la inflaría).
    const porJugador = new Map();
    for (const s of todas) (porJugador.get(s.playerId) ?? porJugador.set(s.playerId, []).get(s.playerId)).push(s);
    const medias = [];
    for (const lista of porJugador.values()) {
      const ps = buildSeries(lista, f.v.id, f.sp.lado, {}).valid.map((p) => (f.sp.magnitud ? Math.abs(p.value) : p.value));
      const b = lineaBase(ps);
      if (Number.isFinite(b.media)) medias.push(b.media);
    }
    const entre = lineaBase(medias);
    return entre.n >= 5 ? entre.sd : null;
  };
  const Normalidad = () => html`<table class="refs fatiga-base">
    <thead><tr><th>Series</th><th class="num">Sessions</th><th class="num">Mean</th><th class="num">SD</th><th class="num">CV</th><th class="num">SWC (0,2)</th><th>Signal / noise</th></tr></thead>
    <tbody>${filas.map((f) => {
      const sr = senalRuido({ sdDentro: f.base?.sd, sdEntre: sdEntreDe(f) });
      return html`<tr key=${f.sp.clave}>
        <th>${f.sp.etiqueta}</th>
        <td class="num">${f.base?.n ?? 0}</td>
        <td class="num">${nf(f.base?.media, 2)}</td>
        <td class="num">${nf(f.base?.sd, 2)}</td>
        <td class="num">${Number.isFinite(f.base?.cv) ? `${nf(f.base.cv * 100, 1)} %` : '—'}</td>
        <td class="num">${nf(sr.swc, 2)}</td>
        <td>${sr.clase ? html`<span class=${`grado-band g-${sr.clase === 'ideal' ? 'verde' : sr.clase === 'bueno' ? 'verde-suave' : 'amarillo'}`}>${sr.clase === 'ideal' ? 'IDEAL' : sr.clase === 'bueno' ? 'GOOD' : 'TIGHT'}</span> <small class="muted">×${nf(sr.ratio, 2)}</small>` : html`<span class="muted">not enough players</span>`}</td>
      </tr>`;
    })}</tbody>
  </table>`;

  const sinDatos = filas.filter((f) => f.motivo);

  return html`<${Card} titulo="Load Monitoring" id="load-monitoring">
    <p class="muted">${NOTA_FATIGA}</p>
    <${Estado} />

    <div class="filters">
      <label>Minimum reference sessions
        <select value=${String(minBase)} onChange=${(e) => cambiarMin(Number(e.target.value))}>
          ${[3, 5, 8, 10, 15].map((n) => html`<option key=${n} value=${String(n)}>${n}${n < BASE_FIABLE ? ' (indicative)' : ''}</option>`)}
        </select>
      </label>
      <label>Which sessions make up their normal
        <select value=${modo} onChange=${(e) => cambiarModo(e.target.value)}>
          ${MODOS_BASE.map((m) => html`<option key=${m.clave} value=${m.clave}>${m.titulo}</option>`)}
        </select>
      </label>
      <p class="muted fatiga-minnota">
        ${MODOS_BASE.find((m) => m.clave === modo)?.nota} The session being judged never enters its own reference, and on the latest session both
        options give the same result. Below ${BASE_FIABLE} reference sessions the band is marked as indicative: with so few, the standard
        deviation is mostly noise.
      </p>
    </div>

    <h3 class="sec-titulo">Session by session</h3>
    <${Tabla} />
    ${sinDatos.length ? html`<p class="muted">No data yet: ${sinDatos.map((f) => `${f.sp.etiqueta} (${f.motivo})`).join(' · ')}</p>` : null}

    <h3 class="sec-titulo">Su normalidad</h3>
    <${Normalidad} />
    <p class="muted">${TEXTO_SENAL_RUIDO}</p>

    <${Desplegable} titulo="How to read this, and what it does NOT say">
      <p><strong>The five bands.</strong> They are computed on the distance, in standard deviations, between the session and the player’s own normal, with the sign set so that negative always means «worse».</p>
      <ul>${BANDAS_FATIGA.map((b) => html`<li key=${b.clave}><span class=${`grado-band g-${b.banda}`}>${b.titulo}</span> ${b.rango} — ${b.texto}.</li>`)}</ul>
      <p><strong>The three pieces of information.</strong> The ${SERIES_FATIGA.length} series are not ${SERIES_FATIGA.length} separate pieces of information: measured on real data, they group into three. The summary averages within each group and then across the groups, so that the block with the most series does not take all the votes.</p>
      <ul>${BLOQUES_FATIGA.map((b) => html`<li key=${b.clave}><strong>${b.titulo}:</strong> ${b.nota}</li>`)}</ul>
      <p><strong>What a single flag is worth.</strong> ${TEXTO_FALSAS_ALERTAS}</p>
      <p><strong>What this does NOT say.</strong> It does not tell fatigue apart from a bad day, a badly executed session or a change of jump strategy. It says that a session falls outside the player’s normal, and in which direction. The cause is yours to put in.</p>
      <p class="muted">${FUENTE_FATIGA}</p>
    <//>
  <//>`;
}
