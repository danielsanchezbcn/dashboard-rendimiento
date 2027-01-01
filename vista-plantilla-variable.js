// vista-plantilla-variable.js — toda la plantilla en un test y una variable: la tabla con sus referencias y el dot plot (antes «pages-test.js»).
//
// 22/12/2026: era una PANTALLA, y el domingo Team-Wide tuvo que importarla entera para enseñar aquí los mismos dos cuadros. Una pantalla importando
// otra pantalla es exactamente lo que la auditoría de arquitectura marcó como el riesgo mayor: el grafo pierde la dirección y cualquier pantalla
// puede acabar dependiendo de cualquier otra. Ahora es una VISTA: un componente con parámetros que dos pantallas pueden usar sin tocarse. (RF-03) y G4 básico.
import { Migas, KEEP } from './navegacion.js';

import { html, useState } from './libs.js';
import { useApp } from './context.js';
import { Card, Desplegable, Msg, useLoad, useRunner } from './componentes.js';
import { fmtDay } from './fechas.js';
import { listCatalog, isAsymVariable, asymText, asymSideLetter, esDiferenciaAbsoluta, unidadAsimetria } from './catalogo.js';
import { listPositions } from './posiciones.js';
import { compareTest, MODES } from './comparativa.js';
import { positionOnDate } from './posiciones.js';
import { buildHash, replaceQuery } from './rutas.js';
import { getSetting } from './db.js';
import { MIN_N_DEFAULT, referenciaPlantilla } from './percentiles.js';
import { CeldaPercentil } from './vista-percentiles.js';
import { buildCsv } from './exportar.js';
import { expandRelative, isViewable, isRelative, relFactor, hasData, orderVars, defaultVar, prefiereRsi, variableDefectoDe } from './relativos.js';
import { pairContext, isIsoDerived } from './isohold.js';
import { PREMIER_SEASON, findPremier, estimateRelative, placeAgainstPremier } from './premier.js';
import { withReferenceWeights, playersWithoutMass } from './relaciones.js';
import { downloadBlob } from './io.js';
import { AsimTexto, asimClase } from './asim-ui.js';
import { pctDominancia, dominanciaInvertida, NOTA_DOMINANCIA } from './dominancia.js';
import { playerLabel, temporadaDe } from './jugadores.js';
import { dn } from './nombres.js';
import { resumenSesiones } from './historico-tests.js';
import { findNatera, classifyNatera } from './natera.js';
import { testSessionsSummary, deleteTestSessions } from './evolucion.js';
import { etiquetador } from './poblacion.js';
import { ruidoPorColumna, MIN_PAREJAS } from './ruido.js';
import { clasificarCambio, teDe, resumenCambios } from './cambio.js';
import { nf, nf2 } from './util.js';

// 23/12/2026: este archivo tenía su propia copia de `nf` con DOS decimales por defecto, mientras la del resto del dashboard tiene UNO. El
// mismo valor salía con dos decimales en esta pantalla y con uno en las demás. Ahora usa la compartida y los dos decimales van escritos
// en cada llamada, así que lo que se ve no cambia y el formateador es uno solo.

// Parámetros que se conservan al ir y volver entre jugador y test.

const sideName = { L: 'Left', R: 'Right', S: 'Value' };
// Pareja carga ↔ relativo al peso: dada una de las dos, devuelve la otra. Es lo que permite enseñar los kilos movilizados junto al %BW (y al revés) en
// cualquier test que tenga esa pareja, sin lista de tests que mantener.
export const parejaDeCarga = (variables, variable) => {
  if (!variable) return null;
  if (variable.formula?.op === 'LOAD_BW') return variables.find((v) => v.id === variable.formula.operands?.[0] && !v.archived) ?? null;
  return variables.find((v) => v.formula?.op === 'LOAD_BW' && v.formula.operands?.[0] === variable.id && !v.archived) ?? null;
};

// G4 en su forma básica: escala horizontal MIN–MAX de la variable con un marcador por jugador (círculo blanco sin lado; azul «L» y naranja «R» por lado).
// Sin referencias externas (llegan en la fase 5c). Los mismos datos están en la tabla.
function EscalaG4({ groups, sides, unit, originId, hrefFor, cambioDe = null, conTitulo = true }) {
  const rows = groups.flatMap((g) => g.rows.map((r) => ({ ...r, gname: g.name, first: r === g.rows[0] })));
  // 20/12/2026: con el dato previo la escala tiene que abarcar TAMBIÉN los valores anteriores, o un jugador que ha bajado mucho se saldría por la
  // izquierda sin que se vea de dónde venía.
  const vals = rows.flatMap((r) => sides.flatMap((s) => [r.cells[s]?.value, cambioDe ? r.prev?.[s]?.value : null]).filter((v) => v != null));
  if (!vals.length) return null;
  const min = Math.min(...vals), max = Math.max(...vals), span = max - min || 1;
  const W = 640, left = 150, right = 20, rowH = 22, top = 24;
  const x = (v) => left + ((v - min) / span) * (W - left - right);
  let y = top, out = [];
  let lastGroup = null;
  for (const r of rows) {
    if (r.gname !== lastGroup) { out.push(html`<text key=${'g' + r.gname + y} x="4" y=${y + 10} class="gname">${r.gname}</text>`); y += 24; lastGroup = r.gname; }
    out.push(html`<g key=${'r' + r.playerId + '-' + y + r.date}><a href=${hrefFor(r.playerId)}>
      <text x="4" y=${y + 4} font-weight=${r.playerId === originId ? 700 : 400}>${r.playerName.length > 20 ? r.playerName.slice(0, 19) + '…' : r.playerName}</text>
      <line x1=${left} x2=${W - right} y1=${y} y2=${y} class="axis" />
      ${(() => {
        if (sides.length !== 2) return null;
        const a2 = r.cells[sides[0]]?.value, b2 = r.cells[sides[1]]?.value;
        if (a2 == null || b2 == null) return null;
        const m = (a2 + b2) / 2;
        return html`<g><title>${r.playerName} · mean of both legs ${nf2(m)} ${unit ?? ''}</title>
          <line x1=${x(m)} x2=${x(m)} y1=${y - 9} y2=${y + 9} class="esc-media" /></g>`;
      })()}
      ${sides.map((s) => {
        if (r.cells[s]?.value == null) return null;
        const col = s === 'L' ? 'var(--side-l)' : s === 'R' ? 'var(--side-r)' : 'var(--text)';
        const prev = cambioDe ? r.prev?.[s] ?? null : null;
        const c = prev?.value == null ? null : cambioDe(r, s);
        return html`<g key=${s}><title>${r.playerName} · ${sideName[s]} ${nf2(r.cells[s].value)} ${unit ?? ''}${r.cells[s].date ? ` (${fmtDay(r.cells[s].date)})` : ''}${c ? ` · ${TEXTO_CAMBIO[c.estado]}: ${c.delta > 0 ? '+' : ''}${nf2(c.delta)} ${unit ?? ''} desde ${nf2(prev.value)} (${fmtDay(prev.date)})${c.verificado ? '' : ' · no reliability data for this variable'}` : cambioDe ? ' · no previous session' : ''}</title>
        ${c ? html`<line x1=${x(prev.value)} x2=${x(r.cells[s].value)} y1=${y} y2=${y} class=${`esc-cambio esc-${c.estado}${c.verificado ? '' : ' esc-sin-margen'}`} />
          <circle cx=${x(prev.value)} cy=${y} r="6" class="esc-previo" stroke=${col} />` : null}
        <circle cx=${x(r.cells[s].value)} cy=${y} r="8" fill=${s === 'L' ? 'var(--side-l)' : s === 'R' ? 'var(--side-r)' : 'var(--surface)'} stroke=${s === 'S' ? 'var(--text)' : 'none'} stroke-width="1.5" />
        ${s === 'S' ? null : html`<text x=${x(r.cells[s].value)} y=${y + 3} text-anchor="middle" class="esc-lado">${s}</text>`}</g>`;
      })}
    </a></g>`);
    y += rowH;
  }
  const H = y + 26;
  return html`<section>${conTitulo ? html`<h3>La Liga dot plot (one variable)</h3>` : null}
    <svg class="scale" viewBox=${`0 0 ${W} ${H}`} width="100%" role="img" aria-label=${`Scale from ${nf2(min)} to ${nf2(max)} ${unit ?? ''} with one marker per player; the same data is in the table`}>
      ${out}
      <text x=${left} y=${H - 6} text-anchor="start">${nf2(min)} ${unit ?? ''}</text><text x=${W - right} y=${H - 6} text-anchor="end">${nf2(max)} ${unit ?? ''}</text>
    </svg>
    ${/* 26/12/2026 — mismo orden que en Evolución, por la misma petición: leyenda pegada al gráfico, texto después. Aquí el párrafo que se colaba
         en medio era el aviso de que no hay referencias externas todavía, que no ayuda a leer el dibujo; la leyenda sí. */ ''}
    ${cambioDe ? html`<${LeyendaCambio} rows=${rows} sides=${sides} cambioDe=${cambioDe} />` : null}
    <p class="muted">No external references (percentiles and «La Liga» arrive in phase 5c). Each marker opens that player on this test.</p></section>`;
}

// 27/12/2026: las cuatro entradas siguen ahora el MISMO patrón. Antes tres decían «(real change)» y la cuarta se salía con «≈ within noise»,
// que además era la única que usaba jerga. El paréntesis desaparece de la negativa porque ahí no hay dirección que calificar: no es «peor de
// forma no fiable», es que no se ha podido confirmar que haya cambiado nada.
const TEXTO_CAMBIO = { mejora: 'Better (reliable change)', empeora: 'Worse (reliable change)', ruido: 'No reliable change', 'sin-direccion': 'Changes (reliable change)' };

// El pie del gráfico. Dice lo que significan el círculo hueco y los colores, y cuántos jugadores hay en cada caso: sin ese recuento, un gráfico
// mayoritariamente gris parece roto, cuando lo que dice es que la mayoría de los cambios no superan lo que el test es capaz de detectar.
function LeyendaCambio({ rows, sides, cambioDe }) {
  const cs = [];
  let sinAnterior = 0;
  for (const r of rows) for (const s of sides) {
    if (r.cells[s]?.value == null) continue;
    if (r.prev?.[s]?.value == null) { sinAnterior += 1; continue; }
    cs.push(cambioDe(r, s));
  }
  const n = resumenCambios(cs, sinAnterior);
  // 20/12/2026: en una variable de dos piernas se dibuja una comparación POR PIERNA, así que el recuento también va por pierna: decir «12 mejoran»
  // en jugadores sería falso (un jugador que mejora con las dos cuenta dos veces). El rótulo dice cuál de las dos cosas se está contando.
  const q = (k) => `${n[k]} ${sides.length === 2 ? (n[k] === 1 ? 'leg' : 'legs') : (n[k] === 1 ? 'player' : 'players')}`;
  const trozos = [
    n.mejora ? `${q('mejora')} better` : null,
    n.empeora ? `${q('empeora')} worse` : null,
    n.ruido ? `${q('ruido')} with no reliable change` : null,
    n['sin-direccion'] ? `${q('sin-direccion')} change (the variable does not say whether higher is better)` : null,
    n.sinAnterior ? `${q('sinAnterior')} with no previous session` : null,
  ].filter(Boolean);
  return html`<p class="muted esc-leyenda">
    <span class="esc-k"><svg viewBox="0 0 34 12" width="34" height="12" aria-hidden="true"><circle cx="6" cy="6" r="5" class="esc-previo" stroke="var(--text)" /><circle cx="28" cy="6" r="5" fill="var(--surface)" stroke="var(--text)" stroke-width="1.5" /></svg> previous session → latest</span>
    <span class="esc-k"><svg viewBox="0 0 22 12" width="22" height="12" aria-hidden="true"><line x1="2" x2="20" y1="6" y2="6" class="esc-cambio esc-mejora" /></svg> better</span>
    <span class="esc-k"><svg viewBox="0 0 22 12" width="22" height="12" aria-hidden="true"><line x1="2" x2="20" y1="6" y2="6" class="esc-cambio esc-empeora" /></svg> worse</span>
    <span class="esc-k"><svg viewBox="0 0 22 12" width="22" height="12" aria-hidden="true"><line x1="2" x2="20" y1="6" y2="6" class="esc-cambio esc-ruido" /></svg> no reliable change</span>
    <span class="esc-k"><svg viewBox="0 0 22 12" width="22" height="12" aria-hidden="true"><line x1="2" x2="20" y1="6" y2="6" class="esc-cambio esc-mejora esc-sin-margen" /></svg> dashed: no known margin</span>
    ${trozos.length ? html`<span class="esc-cuenta">${trozos.join(' · ')}.</span>` : null}
    ${n.sinMargen ? html`<span class="esc-cuenta">Of the changes drawn, ${n.sinMargen} are of variables with no reliability data (${MIN_PAREJAS} pairs of close sessions are needed): they are shown, but there was nothing to check them against.</span>` : null}
  </p>`;
}

// Quién falta en un percentil relativo al peso: con los nombres, no solo el número (12/11/2026). Solo se nombra a quien tiene datos de ESTE test.
export function SinPeso({ variable, players, anthropometry, sessions, test }) {
  if (!isRelative(variable) && !isIsoDerived(variable)) return null;
  const conDatos = [...new Set(sessions.filter((s) => s.testId === test.id && s.status !== 'excluded').map((s) => s.playerId))];
  const faltan = playersWithoutMass(players, anthropometry, conDatos);
  if (!faltan.length) return null;
  return html`<p class="status warn">${faltan.length === 1 ? 'This player has data for the test but does not enter the weight-relative percentiles, because they have neither a measured weight nor a reference weight' : `${faltan.length} players have data for the test but do not enter the weight-relative percentiles, because they have neither a measured weight nor a reference weight`}: ${faltan.map((p) => playerLabel(p)).join(' · ')}. It is fixed on each player’s page (anthropometry or reference weight).</p>`;
}

export function NotaRelativa({ variable, omitted = {}, catalog }) {
  if (isIsoDerived(variable)) {
    const n = omitted[variable.id] ?? 0;
    const op = variable.formula.op;
    const txt = { ISO_MVIC: 'MVIC iso-push: mean, weighted by reps and across both sides, of (Peak Force of the paired Iso-Push ÷ 9,80665 − factor × body mass of each Iso-Push session), over all valid sessions.', ISO_PIMA: '%PIMA: external load ÷ iso-push MVIC × 100.', ISO_LOAD_BW: '%BW: external load ÷ body mass × 100, with the measured mass closest to today.', ISO_LOAD_SW: `%SW: external load ÷ (${String(variable.formula.params?.factor ?? '').replace('.', ',')} × body mass) × 100, with the measured mass closest to today.`, RM_EST: `Estimated 1RM: (load + body mass) × ${String(variable.formula.params?.factor ?? '').replace('.', ',')}; estimated, not measured. The mass is the one measured closest to the session date.` }[op];
    return html`<details class="notas"><summary>How this variable is computed</summary><p class="muted">Variable <strong>computed</strong> on the fly (it is not stored). ${txt} With no mass measurement and no reference weight it is not computed${n ? `: ${n} session(s) or player(s) with no value for that reason` : ''}.</p></details>`;
  }
  if (!isRelative(variable)) return null;
  const f = relFactor(variable);
  const raw = catalog.variables.find((v) => v.id === variable.formula.operands[0]);
  const n = omitted[variable.id] ?? 0;
  // Carga relativa al peso (23/11/2026): el origen son kilos movilizados, no newtons, así que no interviene la gravedad y se expresa en porcentaje.
  if (variable.formula.op === 'LOAD_BW') return html`<details class="notas"><summary>How this variable is computed</summary><p class="muted"><strong>Relative</strong> value (%): ${raw?.name ?? 'load'} (kg) ÷ body mass (kg) × 100. The mass is the measurement closest to each session’s date (before or after), or the player’s reference weight if they have no measurement; the weight in the source Excel is not stored. The load in kilos is in the «${raw?.name ?? 'absolute'}» variable.${n ? html` <span class="muted" title="Add a body-mass measurement or the reference weight on the player’s page (Anthropometry) and those sessions will have a relative value.">No mass: ${n} session(s) have no relative value (see the load in kilos).</span>` : null}</p></details>`;
  if (variable.formula.op === 'REL_LEVER') return html`<details class="notas"><summary>How this variable is computed</summary><p class="muted"><strong>Relative</strong> value (${variable.unit}): ${raw?.name ?? 'force'} (N) × leg / lever length (m) ÷ body mass (kg). The mass and the length are the measurements closest to each session’s date (before or after); the mass may be the reference weight. With no leg length or no mass there is no value${n ? `: ${n} session(s) with no value for that reason` : ''}. Fill the length in on the player’s «Antropometría» page or import it with the «Longitud de pierna / palanca» column.</p></details>`;
  return html`<details class="notas"><summary>How this variable is computed</summary><p class="muted"><strong>Relative</strong> value (${variable.unit}): ${raw?.name ?? 'force'} of the side (N) ÷ (${f !== 1 ? `${String(f).replace('.', ',')} × ` : ''}body mass (kg) × 9,80665). The mass is the body mass measured closest to each session’s date (before or after), or the player’s reference weight if they have no measurement. The absolute value is in the «${raw?.name ?? 'absolute'}» variable.${n ? html` <span class="muted" title="Add a body-mass measurement or the reference weight on the player’s page (Anthropometry) and those sessions will have a relative value.">No mass: ${n} session(s) have no relative value (see the absolute value).</span>` : null}</p></details>`;
}

// 21/12/2026, a petición del usuario: esta misma tabla y este mismo dot plot tienen que verse en Team-Wide Analysis. En vez de reescribirlos allí
// —que es como nacen las discrepancias que llevamos tres días quitando—, el componente aprende a dibujarse en dos sitios: `modo` dice si es la
// pantalla entera (con sus filtros, su CSV y su borrado) o solo los dos cuadros dentro de otra pantalla, que ademas manda su propia seleccion de
// jugadores (`ids`) y si los nombres van ocultos (`anonimo`).
// ÚLTIMA REALIZACIÓN DEL TEST, JUGADOR A JUGADOR (31/12/2026, pedido de Dani).
//
// Va al hueco que queda a la derecha del dot plot: ese gráfico está limitado a 55rem (`svg.scale` en el CSS), así que en pantalla ancha sobra
// sitio y hasta hoy estaba muerto. En pantalla estrecha el panel baja debajo en lugar de estrujar el gráfico.
//
// QUÉ CUENTA. Solo las sesiones que pasan los filtros activos, decisión de Dani: si filtras por temporada o por fechas, el recuento y la fecha
// hablan de ese periodo. Así las dos cifras y el gráfico de al lado dicen siempre lo mismo; un recuento «de toda la historia» al lado de un
// gráfico filtrado haría que el panel contradijera al dibujo.
//
// Por qué nace aquí y no en Team-Wide: esta vista la comparten Team-Wide y la pantalla del test, así que escrito una vez sale en las dos. Y el
// cálculo no está aquí sino en `historico-tests.js`, que es también el que alimenta la «Testing timeline»: es el mismo hecho agrupado por otra
// clave, y tener dos recorridos distintos para él era pedir que un día uno filtrara las sesiones excluidas y el otro no.
function UltimaRealizacion({ sesionesFiltradas, test, playersById, hrefFor }) {
  const [orden, setOrden] = useState('antiguos');
  const resumen = resumenSesiones(sesionesFiltradas.filter((s) => s.testId === test.id), (s) => s.playerId);
  const filas = [...resumen].map(([playerId, r]) => ({ playerId, ...r, nombre: playersById[playerId] ? playerLabel(playersById[playerId]) : '—' }));
  if (!filas.length) return null;
  filas.sort((a, b) => (orden === 'antiguos' ? a.ultima.localeCompare(b.ultima) : orden === 'recientes' ? b.ultima.localeCompare(a.ultima) : a.nombre.localeCompare(b.nombre, 'es')));
  const rotulo = { antiguos: 'Oldest first', recientes: 'Most recent first', nombre: 'By name' };
  const siguiente = { antiguos: 'recientes', recientes: 'nombre', nombre: 'antiguos' };
  return html`<aside class="ult-test" aria-label=${`Last time each player did ${dn(test.name)}`}>
    <div class="ult-test-cab">
      <h4>Last tested</h4>
      <button type="button" class="ghost ult-test-orden" onClick=${() => setOrden(siguiente[orden])} title="Change the order">${rotulo[orden]}</button>
    </div>
    <ol class="ult-test-lista">${filas.map((f) => html`
      <li key=${f.playerId}><a href=${hrefFor(f.playerId)}>${f.nombre}</a><span class="ult-test-fecha">${fmtDay(f.ultima)}<span class="ult-test-veces" title=${`${f.veces} session(s) within the current filters, from ${fmtDay(f.primera)}`}>×${f.veces}</span></span></li>`)}
    </ol>
    <p class="muted ult-test-pie">Within the current filters. Excluded sessions do not count.</p>
  </aside>`;
}

export function VistaTest({ id, query = {}, modo = 'pagina', ids = null, anonimo = false, sinPct = false }) {
  const enTw = modo === 'teamwide';
  const { db, version } = useApp();
  const { data, error } = useLoad(async () => {
    const test = await db.tests.get(id);
    if (!test) return { missing: true };
    const [catalog, raw, players, records, positions, mn, anthropometry] = await Promise.all([listCatalog(db), db.sessions.where('testId').equals(id).toArray(), db.players.toArray(), db.playerPositions.toArray(), listPositions(db), getSetting(db, 'percentileMinN'), db.anthropometry.toArray()]);
    const { sessions, omitted } = expandRelative(catalog.variables, id, raw, withReferenceWeights(anthropometry, players), await pairContext(db, catalog.tests, test));
    return { test, catalog, sessions, omitted, players, records, positions, anthropometry, minN: Number.isInteger(mn) && mn >= 1 ? mn : MIN_N_DEFAULT };
  }, [db, id, version]);
  if (error) return html`<p class="status fail">${error}</p>`;
  if (!data) return html`<p>Cargando…</p>`;
  if (data.missing) return html`<p>El test no existe. <a href="#fuerza">Volver</a></p>`;
  const { test, catalog, sessions, omitted, players, records, positions, anthropometry, minN } = data;
  const path = `test-${id}`;
  const set = (patch) => replaceQuery(path, { ...query, ...patch });
  const vars = orderVars(catalog.variables.filter((v) => v.testId === id && isViewable(v) && hasData(v, sessions)));
  const variable = vars.find((v) => String(v.id) === String(query.v)) ?? defaultVar(vars, sessions, prefiereRsi(test, catalog), variableDefectoDe(test));
  const protocols = catalog.protocols.filter((p) => p.testId === id);
  const mode = MODES.some(([k]) => k === query.m) ? query.m : 'last';
  const proto = query.p ?? 'all';
  const protocolId = proto === 'all' ? undefined : proto === 'none' ? null : Number(proto);
  const sort = ['player', 'value', 'date'].includes(query.s) ? query.s : 'player';
  const originId = query.j ? Number(query.j) : null;
  const origin = originId ? players.find((p) => p.id === originId) : null;
  const playersById = Object.fromEntries(players.map((p) => [p.id, p]));
  const histories = {}; for (const r of records) (histories[r.playerId] ??= []).push(r);
  const backLink = (pid) => buildHash(`jugador-${pid}`, { ...KEEP(query), t: id, v: variable?.id, b: 'fuerza' });
  const crumbs = [{ label: 'Players', href: '#jugadores' }, ...(origin ? [{ label: playerLabel(origin), href: backLink(origin.id) }] : []), { label: `${dn(test.name)} · all players` }];
  if (!variable) return html`<${Card} titulo=${dn(test.name)}><${Migas} items=${crumbs} /><p class="muted">No player has valid sessions of this test with variables to show.</p><//>`;
  // Filtro de posición (la posición única del jugador): 'all', 'none' (sin posición) o el id de una posición.
  const posQ = query.pos ?? 'all';
  const posOfPlayer = (pid) => positionOnDate(histories[pid] ?? []).principal?.positionId ?? null;
  // 15/12/2026, pedido del usuario: filtro de temporada, gemelo del de posición. Al elegir una temporada concreta se deja de agrupar por
  // posición y salen todos seguidos, ordenados por dorsal, que es como el usuario quiere imprimir la lista con la que trabaja hoy.
  const tempQ = query.temp ?? 'all';
  const tempOk = (pid) => tempQ === 'all' || temporadaDe(playersById[pid]) === tempQ;
  // En Team-Wide la lista de jugadores elegidos manda sobre los menus de posicion y temporada, igual que en el resto de aquella pantalla.
  const etq = anonimo ? etiquetador(players, true) : null;
  const idsSel = ids && ids.length ? new Set(ids) : null;
  const selOk = (pid) => !idsSel || idsSel.has(pid);
  const agrupar = tempQ === 'all';
  const posOk = (pid) => posQ === 'all' || (posQ === 'none' ? posOfPlayer(pid) === null : posOfPlayer(pid) === Number(posQ));
  const inRange = (s) => (protocolId === undefined || (s.protocolId ?? null) === protocolId) && (!query.from || s.date >= query.from) && (!query.to || s.date <= query.to);
  const excluded = query.ex === '1' ? sessions.filter((s) => s.status === 'excluded' && s.values?.[variable.id] && selOk(s.playerId) && posOk(s.playerId) && tempOk(s.playerId) && inRange(s)).sort((a, b) => b.date.localeCompare(a.date)) : [];
  const res = compareTest({ sessions: sessions.filter((s) => selOk(s.playerId) && posOk(s.playerId) && tempOk(s.playerId)), variable, players: playersById, histories, positions, mode, protocolId, etq, agrupar, from: query.from || null, to: query.to || null, sort });
  const lr = res.sides.length === 2;
  // 24/11/2026 (petición del usuario): en los tests de carga la tabla enseña SIEMPRE los kilos movilizados y su %BW a la vez, se elija arriba la variable
  // que se elija. La columna añadida es la pareja de la elegida (si miras el %BW, los kilos; si miras los kilos, el %BW). Sale sola en cualquier test que
  // tenga un %BW calculado sobre una carga, así que un test de RM nuevo la tendrá sin tocar nada. El percentil, la asimetría y las referencias siguen
  // siendo los de la variable elegida: esta columna es solo para leer el dato en bruto al lado del relativo.
  const pareja = parejaDeCarga(catalog.variables, variable);
  const resPar = pareja && pareja.sides === variable.sides
    ? compareTest({ sessions: sessions.filter((s) => selOk(s.playerId) && posOk(s.playerId) && tempOk(s.playerId)), variable: pareja, players: playersById, histories, positions, mode, protocolId, etq, agrupar, from: query.from || null, to: query.to || null, sort })
    : null;
  const celdasPar = resPar ? new Map(resPar.groups.flatMap((g) => g.rows).map((r) => [r.playerId, r.cells])) : null;
  const valorPar = (playerId, s) => celdasPar?.get(playerId)?.[s]?.value ?? null;
  // Percentil frente a La Liga (todas las posiciones) en los modos que lo definen: Personal Average, Personal Best y Última sesión.
  const pctOn = mode === 'pa' || mode === 'last' || mode === 'pb';
  const pctVisible = pctOn && !sinPct;
  // La media de las dos piernas, que el usuario quiere ver «aparte» (21/12/2026). Solo con los dos lados medidos: media de una pierna sola no es media.
  const dosLados = res.sides.length === 2;
  const mediaDe = (r) => { const a = r.cells[res.sides[0]]?.value, b = r.cells[res.sides[1]]?.value; return a == null || b == null ? null : (a + b) / 2; };
  // Referencia ÚNICA con ambos lados juntos (un valor por jugador y lado), la MISMA función que usa el perfil del jugador (`referenciaPlantilla`, 25/11/2026):
  // así el mismo valor da el mismo percentil en las dos pantallas, y una sola copia de la regla «Latest se compara con el Personal Average de los demás».
  const pool = pctOn ? referenciaPlantilla({ sessions, variable, sides: res.sides, players: playersById, histories, basis: mode, protocolId, from: query.from || null, to: query.to || null, minN }) : null;
  const pctOf = (r, sd) => (pool ? pool.evalDe(r.playerId, r.cells[sd]?.value) : null);
  // Cambio respecto a la sesión anterior, solo en «Latest» (20/12/2026). En Personal Average la fecha que se enseña es el final de un promedio de
  // varias sesiones, así que «la sesión anterior» cae DENTRO de ese promedio y la comparación no querría decir nada; en Personal Best, el mejor de
  // un jugador solo puede subir. Son los dos modos donde el dibujo engañaría, así que allí no se dibuja.
  // El suelo de ruido se calcula una sola vez por pantalla, no por variable: recorre las sesiones de toda la plantilla buscando parejas próximas.
  const ruido = mode === 'last' ? ruidoPorColumna(sessions, {}) : null;
  const cambioDe = ruido
    ? (r, sd) => clasificarCambio({ previo: r.prev?.[sd]?.value, actual: r.cells[sd]?.value, direction: variable.direction, te: teDe(ruido, test.id, variable.id, sd) })
    : null;
  const unit = variable.unit ? ` ${variable.unit}` : '';
  // Zona de la Premier League (sin interpolar; en medida relativa es una estimación, como en el perfil del jugador).
  const srcVar = isRelative(variable) ? catalog.variables.find((v) => v.id === variable.formula.operands[0]) ?? null : null;
  const plRef = isRelative(variable) ? (srcVar ? estimateRelative(findPremier(test, srcVar), relFactor(variable)) : null) : findPremier(test, variable);
  // Criterio de Natera (solo Peak Force relativo de los Run-Specific Iso-Push): una columna más, con el mismo color de banda que en el resto del dashboard.
  const natRef = findNatera(test, variable);
  const natCorto = { below: '< Normal', normal: 'Normal', good: 'Good', excellent: 'Excellent' };
  const CeldaNatera = ({ value }) => { const c = classifyNatera(natRef, value ?? null); return c ? html`<span class=${`badge band-${c.band}`} title=${c.text}>${natCorto[c.key]}</span>` : html`<span class="muted">—</span>`; };
  const plOf = (r, sd) => (plRef && r.cells[sd]?.value != null ? placeAgainstPremier(plRef, r.cells[sd].value) : null);
  const CeldaPremier = ({ pl }) => (!plRef ? html`<span class="muted">—</span>` : pl?.placed ? html`<span class=${pl.band ? `badge band-${pl.band}` : 'badge badge-neutro'} title=${pl.reason ?? ''}>${pl.text}</span>` : html`<span class="muted" title=${pl?.reason ?? ''}>${pl ? 'not placed' : '—'}</span>`);
  // Percentil medio del grupo (posición) por lado: media aritmética de los percentiles de rendimiento de La Liga de sus jugadores con muestra suficiente.
  const mediaPct = (g, sd) => { const v = g.rows.map((r) => pctOf(r, sd)).filter((e) => e?.sufficient && e.percentilePerf != null).map((e) => e.percentilePerf); return v.length ? { mean: v.reduce((a, b) => a + b, 0) / v.length, n: v.length } : null; };
  const cell = (c) => {
    if (c == null) return html`<span class="muted">—</span>`;
    if (c.value === null) return html`<span class="muted" title=${c.reason}>no definido</span>`;
    const asimV = isAsymVariable(variable), txt = asimV ? asymText(c.value) : `${nf2(c.value)}${unit}`;
    const tip = mode === 'pa' ? `${fmtDay(c.from)} to ${fmtDay(c.date)}` : c.date ? fmtDay(c.date) : '';   // 31/12/2026: era «a», castellano a la vista en una interfaz en inglés
    const cls = asimV ? asimClase(c.value) || null : null;
    return tip ? html`<span class=${cls} title=${tip} aria-label=${`${txt}. ${tip}`}>${txt}</span>` : html`<span class=${cls}>${txt}</span>`;
  };
  const repsOf = (r) => res.sides.map((s) => r.cells[s]).filter(Boolean).map((c) => (c.sessions ? `${c.sessions} ses.${c.reps != null ? `, ${c.reps} rep.` : ''}` : c.reps ?? '—')).join(' / ');
  const hrefFor = (pid) => buildHash(`jugador-${pid}`, { ...KEEP({ ...query, m: mode }), t: id, v: variable.id, b: 'fuerza', from: query.from, to: query.to });
  const exportCsv = () => {
    const header = ['Position', 'Player', ...res.sides.map((s) => `${sideName[s]}${variable.unit ? ` (${variable.unit})` : ''}`), ...(resPar ? res.sides.map((s) => `${sideName[s]} · ${dn(pareja.name)}${pareja.unit ? ` (${pareja.unit})` : ''}`) : []), ...(lr ? [esDiferenciaAbsoluta(variable) ? `Asymmetry (${unidadAsimetria(variable)})` : 'Asymmetry (%)', 'Side with the higher value'] : []), ...(pctOn ? res.sides.map((s) => `${sideName[s]} percentile (La Liga)`) : []), ...(pctOn && plRef ? res.sides.map((s) => `${sideName[s]} zone (Premier League)`) : []), 'From', 'To', 'Sessions', 'Reps'];
    const rows = res.groups.flatMap((g) => g.rows.map((r) => {
      const cs = res.sides.map((s) => r.cells[s]).filter(Boolean);
      return [g.name, r.playerName, ...res.sides.map((s) => r.cells[s]?.value ?? ''), ...(resPar ? res.sides.map((s) => valorPar(r.playerId, s) ?? '') : []), ...(lr ? [r.asym == null ? '' : Math.abs(r.asym), asymSideLetter(pctDominancia(variable, r.asym))] : []),
        ...(pctOn ? res.sides.map((s) => { const e = pctOf(r, s); return e?.sufficient ? e.percentileStat ?? '' : ''; }) : []),
        ...(pctOn && plRef ? res.sides.map((s) => plOf(r, s)?.text ?? '') : []),
        cs[0]?.from ?? cs[0]?.date ?? '', cs[0]?.to ?? cs[0]?.date ?? '', cs[0]?.sessions ?? '', cs.map((c) => c.reps ?? '').join(' / ')];
    }));
    const slug = (s) => String(s).normalize('NFD').replace(/\p{M}/gu, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase();
    downloadBlob(new Blob([buildCsv(header, rows)], { type: 'text/csv;charset=utf-8' }), `${slug(test.name)}_${slug(variable.name)}_${mode}.csv`);
  };
  // Los dos cuadros que Team-Wide Analysis comparte con esta pantalla: el mismo dot plot y la misma tabla, dibujados por el mismo código.
  const sesionesFiltradas = sessions.filter((s) => selOk(s.playerId) && posOk(s.playerId) && tempOk(s.playerId) && (!query.from || s.date >= query.from) && (!query.to || s.date <= query.to));
  const dotPlot = html`<div class="dot-con-ultima">
    <div class="dot-con-ultima-g"><${EscalaG4} groups=${res.groups} sides=${res.sides} unit=${variable.unit} originId=${originId} hrefFor=${hrefFor} cambioDe=${cambioDe} conTitulo=${!enTw} /></div>
    <${UltimaRealizacion} sesionesFiltradas=${sesionesFiltradas} test=${test} playersById=${playersById} hrefFor=${hrefFor} />
  </div>`;
  const tablaPlantilla = html`
    ${!res.rows ? html`<p class="muted">No data for these filters.</p>` : res.groups.map((g) => html`<div class="table-wrap tabla-wrap-comp" key=${g.key}><table class="tabla-comp"><caption>${g.name}</caption>
      <thead><tr><th rowspan="2" scope="col">Player</th><th colspan=${res.sides.length + (dosLados ? 1 : 0)} scope="colgroup">Value${variable.unit ? ` (${variable.unit})` : ''}</th>${resPar ? html`<th colspan=${res.sides.length} scope="colgroup" title=${`${dn(pareja.name)}: the other side of the same measure, to read the raw value next to the relative one`}>${dn(pareja.name)}${pareja.unit && !pareja.name.includes(`(${pareja.unit})`) ? ` (${pareja.unit})` : ''}</th>` : null}${lr ? html`<th rowspan="2" scope="col" class="num" title="|right − left| ÷ max × 100 and the letter of the side with the higher value (as in VALD), with both values shown">Asymmetry</th>` : null}${pctVisible ? html`<th colspan=${res.sides.length} scope="colgroup">La Liga percentile</th>` : null}${pctVisible ? html`<th colspan=${res.sides.length} scope="colgroup" title=${plRef ? `Zone between the published Premier League cut-offs ${PREMIER_SEASON}${plRef.estimated ? ' (ESTIMATED on the relative measure)' : ''}` : 'This variable is not in the Premier League tables provided'}>Premier League</th>` : null}${natRef && !sinPct ? html`<th colspan=${res.sides.length} scope="colgroup" title=${`Natera classification (${natRef.unit}): Normal from ${nf(natRef.normal, 2)} · Good from ${nf(natRef.good, 2)} · Excellent from ${nf(natRef.excellent, 2)}`}>Natera</th>` : null}</tr>
        <tr>${res.sides.map((s) => html`<th key=${'v' + s} scope="col" class="num">${sideName[s]}</th>`)}${dosLados ? html`<th scope="col" class="num">Mean</th>` : null}${resPar ? res.sides.map((s) => html`<th key=${'k' + s} scope="col" class="num">${sideName[s]}</th>`) : null}${pctVisible ? res.sides.map((s) => html`<th key=${'p' + s} scope="col">${sideName[s]}</th>`) : null}${pctVisible ? res.sides.map((s) => html`<th key=${'q' + s} scope="col">${sideName[s]}</th>`) : null}${natRef && !sinPct ? res.sides.map((s) => html`<th key=${'n' + s} scope="col">${sideName[s]}</th>`) : null}</tr>
        ${pctVisible ? html`<tr class="media-grupo"><th scope="row">Mean La Liga percentile (${g.name})</th>${res.sides.map((s) => html`<td key=${'m' + s}></td>`)}${resPar ? res.sides.map((s) => html`<td key=${'mk' + s}></td>`) : null}${lr ? html`<td></td>` : null}${res.sides.map((s) => { const m = mediaPct(g, s); return html`<td key=${'mp' + s} title=${m ? `Mean performance percentile of ${m.n} player(s) with enough sample` : 'No players with a computable percentile'}>${m ? html`<strong>${nf(m.mean, 0)}</strong> <small class="muted">n=${m.n}</small>` : '—'}</td>`; })}${res.sides.map((s) => html`<td key=${'mq' + s}></td>`)}${natRef ? res.sides.map((s) => html`<td key=${'mn' + s}></td>`) : null}</tr>` : null}</thead>
      <tbody>${g.rows.map((r, i) => html`<tr key=${i} class=${r.playerId === originId ? 'origin' : ''}>
        <th scope="row"><a href=${hrefFor(r.playerId)}>${r.playerName}</a>${r.playerId === originId ? html` <span class="muted">(source)</span>` : ''}${r.multi ? html`<small class="cell-date">held several positions</small>` : ''}<small class="cell-date">${repsOf(r)}</small></th>
        ${res.sides.map((s) => html`<td key=${s} class="num"><a href=${hrefFor(r.playerId)}>${cell(r.cells[s])}</a></td>`)}
        ${dosLados ? html`<td class="num media-lados">${mediaDe(r) === null ? SIN_DATOS : nf2(mediaDe(r))}</td>` : null}
        ${resPar ? res.sides.map((s) => html`<td key=${'k' + s} class="num">${nf(valorPar(r.playerId, s))}</td>`) : null}
        ${/* 30/11/2026: letra y color del lado DOMINANTE (en movilidad, el del número más bajo); la magnitud es la misma. */ ''}
        ${lr ? html`<td class="num" title=${dominanciaInvertida(variable) ? NOTA_DOMINANCIA : undefined}>${r.asym == null ? '—' : (() => { const dm = pctDominancia(variable, r.asym); return html`<${AsimTexto} pct=${dm} texto=${esDiferenciaAbsoluta(variable) ? `${nf2(Math.abs(dm))} ${unidadAsimetria(variable)}${asymSideLetter(dm) ? ' ' + asymSideLetter(dm) : ''}` : null} />`; })()}</td>` : null}
        ${pctVisible ? res.sides.map((s) => html`<td key=${'p' + s}><${CeldaPercentil} ev=${pctOf(r, s)} /></td>`) : null}
        ${pctVisible ? res.sides.map((s) => html`<td key=${'q' + s}><${CeldaPremier} pl=${plOf(r, s)} /></td>`) : null}
        ${natRef && !sinPct ? res.sides.map((s) => html`<td key=${'n' + s}><${CeldaNatera} value=${r.cells[s]?.value} /></td>`) : null}</tr>`)}</tbody></table></div>`)}
    ${pctVisible ? html`<details class="notas"><summary>How the percentile is computed</summary><p class="muted">Performance percentile against «La Liga» (all positions; no synthetic data and not the player themselves; minimum ${minN} players; mid-rank). A single reference with both legs pooled (one value per player and side), the same one as in the player’s profile. The latest session and the Personal Average are compared against everyone else’s Personal Average; the Personal Best against their Personal Best.</p></details>` : null}
    ${lr ? html`<${Desplegable} titulo="How the asymmetry is computed"><p class="muted">Asymmetry as in VALD: |R − L| ÷ max × 100, with the letter of the side holding the higher value (L left, R right); computed from the two values shown in the row.</p><//>` : null}
  `;
  if (enTw) return html`
    <${Card} titulo="La Liga dot plot (one variable)">${dotPlot}<//>
    <${Card} titulo="La Liga values with P50 La Liga, Premier League and Natera references (one variable)">
      <p class="muted">${res.players} player(s) with data · ${res.rows} row(s). Excluded sessions do not appear.</p>
      ${tablaPlantilla}
    <//>`;
  return html`<${Card} titulo=${`${dn(test.name)} · all players`}>
    <div class="test-sticky"><h3>${dn(test.name)}</h3><span class="muted">· all players</span></div>
    <${Migas} items=${crumbs} />
    <div class="filters">
      <label>Variable <select value=${variable.id} onChange=${(e) => set({ v: e.target.value })}>${vars.map((v) => html`<option key=${v.id} value=${v.id}>${dn(v.name)}${v.unit && !v.name.includes(`(${v.unit})`) ? ` (${v.unit})` : ''}${v.sides === 'LR' ? ' · L/R' : ''}</option>`)}</select></label>
      ${protocols.length ? html`<label>Protocol <select value=${proto} onChange=${(e) => set({ p: e.target.value })}><option value="all">All</option><option value="none">No protocol</option>${protocols.map((p) => html`<option key=${p.id} value=${p.id}>${p.name}</option>`)}</select></label>` : null}
      <label>Position <select value=${posQ} onChange=${(e) => set({ pos: e.target.value })}><option value="all">All</option><option value="none">No position</option>${positions.map((p) => html`<option key=${p.id} value=${p.id}>${p.name}</option>`)}</select></label>
      <label>Season <select value=${tempQ} onChange=${(e) => set({ temp: e.target.value })}><option value="all">Todas</option><option value="actual">Actual</option><option value="previous">Previous</option></select></label>
      <label>Desde <input type="date" value=${query.from ?? ''} onInput=${(e) => set({ from: e.target.value })} /></label>
      <label>Hasta <input type="date" value=${query.to ?? ''} onInput=${(e) => set({ to: e.target.value })} /></label>
      <label>Sort by <select value=${sort} onChange=${(e) => set({ s: e.target.value })}><option value="player">Player</option><option value="value">Value (best first)</option><option value="date">Date (most recent first)</option></select></label>
    </div>
    <${NotaRelativa} variable=${variable} omitted=${omitted} catalog=${catalog} />
    <${SinPeso} variable=${variable} players=${players} anthropometry=${anthropometry} sessions=${sessions} test=${test} />
    <label class="check"><input type="checkbox" checked=${query.ex === '1'} onChange=${(e) => set({ ex: e.target.checked ? '1' : undefined })} /> Also show the excluded sessions (for information only: they enter no calculation)</label>
    <fieldset class="modes"><legend>Value shown</legend>${MODES.map(([k, n]) => html`<label class="check" key=${k}><input type="radio" name="modo" checked=${mode === k} onChange=${() => set({ m: k })} /> ${n}</label>`)}</fieldset>
    ${mode === 'pa' ? html`<${Desplegable} titulo="What the Personal Average is"><p class="muted">Personal Average: mean of the valid sessions, weighted by repetitions.</p><//>` : null}
    ${mode === 'pb' && variable.direction !== 'higher' && variable.direction !== 'lower' ? html`<p class="status warn">This variable has no direction that lets the Personal Best be defined (${variable.direction === 'target' ? 'target range, D23' : 'define it in the catalogue'}).</p>` : null}
    <p>${res.players} player(s) with data · ${res.rows} row(s). Excluded sessions do not appear. <button type="button" class="secondary" disabled=${!res.rows} onClick=${exportCsv}>Export CSV</button></p>
    ${tablaPlantilla}
    ${query.ex === '1' ? (excluded.length ? html`<div class="table-wrap"><table><caption>Excluded sessions (they do not count in the table above or in percentiles)</caption>
      <thead><tr><th>Player</th><th>Date</th>${res.sides.map((s) => html`<th key=${s} class="num">${sideName[s]}</th>`)}<th>Reason</th></tr></thead>
      <tbody>${excluded.map((s) => html`<tr key=${s.id} class="excluded"><th scope="row">${(playersById[s.playerId] ? playerLabel(playersById[s.playerId]) : '—')}</th><td>${fmtDay(s.date)}</td>${res.sides.map((sd) => html`<td key=${sd} class="num">${isAsymVariable(variable) ? asymText(s.values[variable.id]?.[sd]) : html`${nf2(s.values[variable.id]?.[sd])}${unit}`}</td>`)}<td>${s.excludedReason || '—'}</td></tr>`)}</tbody></table></div>` : html`<p class="muted">There are no excluded sessions with these filters.</p>`) : null}
    ${dotPlot}
    <${BorrarSesionesTest} test=${test} />
  <//>`;
}

// Borrado masivo de las sesiones de este test (todos los jugadores), para volver a importarlas desde cero. Va plegado y exige escribir el nombre del test.
export function BorrarSesionesTest({ test }) {
  const { db, version, bump } = useApp();
  const { data: resumen } = useLoad(() => testSessionsSummary(db, test.id), [db, test.id, version]);
  const [fecha, setFecha] = useState('all');
  const [texto, setTexto] = useState('');
  const { msg, busy, run } = useRunner();
  if (!resumen || !resumen.total) return null;
  const sel = fecha === 'all' ? null : fecha;
  const n = sel ? (resumen.fechas.find((f) => f.date === sel)?.sesiones ?? 0) : resumen.total;
  const borrar = run(async () => {
    const r = await deleteTestSessions(db, test.id, { confirmText: texto, date: sel });
    setTexto(''); setFecha('all'); bump();
    return r;
  }, (r) => `Deleted ${r.eliminadas} sessions from ${r.jugadores} player(s) (${r.fechas.map(fmtDay).join(', ')}). You can import the file again now.`);
  return html`<${Desplegable} titulo=${`Delete this test’s sessions (${resumen.total} stored)`}>
    <p class="muted">Deletes the <strong>${dn(test.name)}</strong> sessions of <strong>every player</strong>, so you can import them again from scratch. It does not touch the catalogue, other tests, or the weights and heights. <strong>It cannot be undone:</strong> download a backup in Settings first.</p>
    <div class="table-wrap"><table><caption>Stored sessions of this test</caption>
      <thead><tr><th scope="col">Date</th><th scope="col">Sessions</th><th scope="col">Players</th><th scope="col">Source</th></tr></thead>
      <tbody>${resumen.fechas.map((f) => html`<tr key=${f.date}><td>${fmtDay(f.date)}</td><td class="num">${f.sesiones}</td><td class="num">${f.jugadores}</td><td>${f.origenes}</td></tr>`)}</tbody></table></div>
    <div class="filters">
      <label>What to delete <select value=${fecha} onChange=${(e) => setFecha(e.target.value)}><option value="all">Every date (${resumen.total} sessions)</option>${resumen.fechas.map((f) => html`<option key=${f.date} value=${f.date}>Only ${fmtDay(f.date)} (${f.sesiones} sessions)</option>`)}</select></label>
      <label>Type «${test.name}» to confirm <input type="text" value=${texto} onInput=${(e) => setTexto(e.target.value)} placeholder=${test.name} /></label>
    </div>
    <div class="actions"><button type="button" class="danger" disabled=${busy || texto.trim().toLowerCase() !== String(test.name).trim().toLowerCase()} onClick=${borrar}>Delete ${n} session${n === 1 ? '' : 's'} permanently</button></div>
    <${Msg} msg=${msg} />
  <//>`;
}
