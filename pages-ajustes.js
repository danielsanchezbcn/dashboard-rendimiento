import { html, useState } from './libs.js';
import { useApp } from './context.js';
import { Card, Msg, Sintetico, useLoad, useRunner } from './componentes.js';
import { AJUSTE_VEL } from './excentrica.js';
import { AJUSTE_CONFIANZA, CONFIANZAS, CONFIANZA_DEFECTO } from './asimetria-contexto.js';
import { AJUSTE_CORTES, CORTES_DEFAULT, cortesDe } from './carta.js';
import { getSetting, setSetting, clearSetting } from './db.js';
import { listPositions, createPosition, renamePosition, setPositionActive, movePosition, deletePosition, positionUsage } from './posiciones.js';
import { loadSyntheticDemo, deleteSynthetic, countSynthetic, totalOf } from './sinteticos.js';
import { CUALIDADES, UMBRALES_DEFAULT, pesosDe } from './composite.js';
import { comprobarNombres } from './usos.js';
import { listCatalog } from './catalogo.js';

// ---------- Posiciones: lista definida por el usuario con orden configurable (D9) ----------

function PositionRow({ p, first, last, used }) {
  const { db, bump } = useApp();
  const [edit, setEdit] = useState(false);
  const [name, setName] = useState(p.name);
  const { msg, run, busy } = useRunner();
  const act = (fn) => run(async () => { await fn(); bump(); });
  return html`<tr class=${p.active ? '' : 'inactive'}>
    <td>${edit
      ? html`<input type="text" aria-label="Nombre de la posición" value=${name} onInput=${(e) => setName(e.target.value)} />`
      : html`${p.name} ${p.synthetic ? html`<${Sintetico} />` : null} ${p.active ? null : html`<span class="badge">ARCHIVADA</span>`}`}
      <${Msg} msg=${msg} /></td>
    <td class="num">${used}</td>
    <td class="acts">
      <button type="button" class="secondary" aria-label=${`Subir ${p.name}`} disabled=${first || busy} onClick=${act(() => movePosition(db, p.id, 'up'))}>↑</button>
      <button type="button" class="secondary" aria-label=${`Bajar ${p.name}`} disabled=${last || busy} onClick=${act(() => movePosition(db, p.id, 'down'))}>↓</button>
      ${edit
        ? html`<button type="button" disabled=${busy} onClick=${act(async () => { await renamePosition(db, p.id, name); setEdit(false); })}>Guardar</button><button type="button" class="secondary" onClick=${() => { setEdit(false); setName(p.name); }}>Cancelar</button>`
        : html`<button type="button" class="secondary" onClick=${() => setEdit(true)}>Renombrar</button>`}
      <button type="button" class="secondary" disabled=${busy} onClick=${act(() => setPositionActive(db, p.id, !p.active))}>${p.active ? 'Archivar' : 'Activar'}</button>
      <button type="button" class="secondary" disabled=${busy || used > 0} title=${used > 0 ? 'La usan registros del historial: archívala' : ''} onClick=${act(async () => { if (confirm(`¿Eliminar la posición «${p.name}»?`)) await deletePosition(db, p.id); })}>Eliminar</button>
    </td></tr>`;
}

export function PosicionesCard() {
  const { db, version, bump } = useApp();
  const [name, setName] = useState('');
  const { msg, run, busy } = useRunner();
  const { data } = useLoad(async () => {
    const list = await listPositions(db);
    const usage = {};
    for (const p of list) usage[p.id] = await positionUsage(db, p.id);
    return { list, usage };
  }, [db, version]);
  if (!data) return html`<${Card} titulo="Posiciones"><p>Cargando…</p><//>`;
  return html`
    <${Card} titulo="Posiciones" id="posiciones">
      <p>Lista definida por ti; no se precarga ninguna. <strong>El orden es el que configures</strong> con las flechas: las posiciones nuevas se añaden al final y no hay un orden definitivo. Una posición usada en algún historial no se elimina: se archiva.</p>
      ${data.list.length === 0 ? html`<p class="muted">Todavía no hay posiciones.</p>` : html`<div class="table-wrap"><table>
        <thead><tr><th scope="col">Posición (por orden)</th><th scope="col" class="num">Registros que la usan</th><th scope="col"><span class="sr">Acciones</span></th></tr></thead>
        <tbody>${data.list.map((p, i) => html`<${PositionRow} key=${p.id} p=${p} first=${i === 0} last=${i === data.list.length - 1} used=${data.usage[p.id]} />`)}</tbody></table></div>`}
      <form class="fields" onSubmit=${run(async () => { await createPosition(db, { name }); setName(''); bump(); }, 'posición creada al final de la lista.')}>
        <label>Nueva posición <input type="text" required value=${name} onInput=${(e) => setName(e.target.value)} /></label>
        <div class="actions"><button type="submit" disabled=${busy}>Añadir posición</button></div>
      </form>
      <${Msg} msg=${msg} />
    <//>`;
}

// ---------- Ventana antropométrica ----------

// ---------- Muestra mínima para percentiles (D52) ----------

export function PercentilCard() {
  const { db, version, bump } = useApp();
  const [input, setInput] = useState(null);
  const { msg, setMsg } = useRunner();
  const { data: saved } = useLoad(async () => (await getSetting(db, 'percentileMinN')) ?? null, [db, version]);
  const cur = Number.isInteger(saved) && saved >= 1 ? saved : 10;
  const shown = input ?? String(cur);
  const save = async (e) => {
    e.preventDefault();
    const n = Number(shown);
    if (!Number.isInteger(n) || n < 1 || n > 1000) return setMsg({ level: 'fail', text: 'Introduce un número entero de jugadores entre 1 y 1000.' });
    await setSetting(db, 'percentileMinN', n);
    setInput(null);
    setMsg({ level: 'ok', text: `mínimo de ${n} jugadores guardado.` });
    bump();
  };
  return html`
    <${Card} titulo="Muestra mínima para percentiles">
      <p>Número mínimo de jugadores en la referencia de «La Liga» para mostrar un percentil como clasificación y colorearlo. Con menos jugadores se muestra «muestra insuficiente» con el N, sin color. Ahora: <strong>${cur}</strong> (10 por decisión del usuario). Un N pequeño da percentiles poco estables.</p>
      <form class="fields" onSubmit=${save}>
        <label>Jugadores <input type="number" min="1" max="1000" value=${shown} onInput=${(e) => setInput(e.target.value)} /></label>
        <div class="actions"><button type="submit">Guardar</button></div>
      </form>
      <${Msg} msg=${msg} />
    <//>`;
}

// ---------- Puerta de la fase excéntrica (23/12/2026) ----------

export function PuertaExcentricaCard() {
  const { db, version, bump } = useApp();
  const [input, setInput] = useState(null);
  const { msg, setMsg } = useRunner();
  const { data: saved } = useLoad(async () => (await getSetting(db, AJUSTE_VEL)) ?? null, [db, version]);
  const cur = Number.isFinite(Number(saved)) && Number(saved) > 0 ? Number(saved) : 0;
  const shown = input ?? String(cur);
  const save = async (e) => {
    e.preventDefault();
    const n = Number(shown);
    if (!Number.isFinite(n) || n < 0 || n > 5) return setMsg({ level: 'fail', text: 'Introduce una velocidad entre 0 y 5 m/s. 0 apaga la puerta.' });
    await setSetting(db, AJUSTE_VEL, n);
    setInput(null);
    setMsg({ level: 'ok', text: n > 0 ? `umbral de ${n} m/s guardado.` : 'puerta apagada: vuelven a contar todas las repeticiones.' });
    bump();
  };
  return html`
    <${Card} titulo="Velocidad mínima de bajada en el SL CMJ">
      <p>Para medir la capacidad de frenar hay que haber frenado. Una repetición en la que el jugador baja despacio produce igualmente un valor excéntrico, pero no mide su capacidad de deceleración. Con un umbral mayor que cero, las lecturas <strong>excéntricas</strong> de las repeticiones que no lleguen a esa velocidad dejan de contar para la dispersión de la plantilla con la que se fijan las bandas de Cohen. No se borra ni se excluye nada: el salto sigue valiendo entero para la altura y para la fase concéntrica.</p>
      <p class="muted">Ahora: <strong>${cur > 0 ? `${cur} m/s` : 'apagada'}</strong>. Cohen y sus colaboradores proponen 0,6 m/s para este test, como objetivo potencial y no como corte validado. En «Fiabilidad» puedes ver qué haría con tus datos antes de encenderla. Solo el SL CMJ: ForceDecks dejó de exportar la velocidad excéntrica del CMJ bilateral.</p>
      <form class="fields" onSubmit=${save}>
        <label>m/s <input type="number" min="0" max="5" step="0.05" value=${shown} onInput=${(e) => setInput(e.target.value)} /></label>
        <div class="actions"><button type="submit">Guardar</button></div>
      </form>
      <${Msg} msg=${msg} />
    <//>`;
}

// ---------- Nivel de confianza del margen de medición (23/12/2026) ----------

const ETIQUETA_CONFIANZA = {
  95: '95 % · el criterio de Exell et al. (2012) y el que se da por supuesto cuando se escribe «MDC»',
  90: '90 % · menos exigente: marca más asimetrías como reales, y con ellas más falsas alarmas',
};

export function ConfianzaMargenCard() {
  const { db, version, bump } = useApp();
  const { msg, setMsg } = useRunner();
  const { data: saved } = useLoad(async () => (await getSetting(db, AJUSTE_CONFIANZA)) ?? null, [db, version]);
  const cur = Number(saved) === 90 ? 90 : CONFIANZA_DEFECTO;
  const guardar = async (pct) => {
    await setSetting(db, AJUSTE_CONFIANZA, pct);
    setMsg({ level: 'ok', text: `margen al ${pct} % guardado.` });
    bump();
  };
  return html`
    <${Card} titulo="Exigencia del margen de medición (asimetrías)">
      <p>Una asimetría solo cuenta como real si se sale del margen de la propia medición. Este ajuste decide cuánto hay que salirse. Con el <strong>95 %</strong> se marcan menos asimetrías como reales, pero casi ninguna de las marcadas es una falsa alarma. Con el <strong>90 %</strong> se marcan más, y alguna lo será por azar. No afecta a ningún dato: solo a dónde se pone la raya.</p>
      <p class="muted">El 95 % es el que usan Exell y sus colaboradores (2012) al contrastar cada asimetría contra la variabilidad del propio
        atleta, y el que se da por supuesto cuando la literatura escribe «MDC» sin más. El 90 % lo prefiere parte de las ciencias del deporte
        cuando dejar pasar un problema real cuesta más que una falsa alarma. No hay un consenso único, y por eso se elige aquí.</p>
      <p class="muted">En ese mismo trabajo, de ocho atletas entrenados, solo el 39 % de las variables cinemáticas y el 23 % de las cinéticas
        tenían asimetría significativa, y hubo asimetrías de más del 90 % que no lo eran porque la variabilidad del propio atleta era enorme.
        Que la mayoría no pase el corte es el hallazgo publicado, no un defecto del gráfico.</p>
      ${/* El rótulo vive aquí y no en `asimetria-contexto.js`: aquella es la lógica, y su texto visible va en inglés como el resto de los
           cuadros; esta pantalla está en español. */ ''}
      <div class="fields">${CONFIANZAS.map((c) => html`<label class="check" key=${c.pct}>
        <input type="radio" name="confianza-margen" checked=${cur === c.pct} onChange=${() => guardar(c.pct)} /> ${ETIQUETA_CONFIANZA[c.pct]}
      </label>`)}</div>
      <${Msg} msg=${msg} />
    <//>`;
}

// ---------- Niveles de la carta del jugador (23/12/2026) ----------

export function CortesCartaCard() {
  const { db, version, bump } = useApp();
  const [borr, setBorr] = useState(null);
  const { msg, setMsg } = useRunner();
  const { data: guardado } = useLoad(async () => cortesDe(await getSetting(db, AJUSTE_CORTES)), [db, version]);
  const cur = guardado ?? CORTES_DEFAULT;
  const val = (k) => (borr && borr[k] !== undefined ? borr[k] : String(cur[k]));
  const guardar = async (e) => {
    e.preventDefault();
    const plata = Number(val('plata')), oro = Number(val('oro'));
    if (![plata, oro].every((n) => Number.isFinite(n) && n >= 0 && n <= 100)) return setMsg({ level: 'fail', text: 'Los dos cortes van entre 0 y 100.' });
    if (oro < plata) return setMsg({ level: 'fail', text: 'El corte del oro no puede estar por debajo del de la plata: la plata se quedaría sin banda.' });
    await setSetting(db, AJUSTE_CORTES, { plata, oro });
    setBorr(null);
    setMsg({ level: 'ok', text: `bronce < ${plata} · plata ${plata}–${oro} · oro ≥ ${oro}.` });
    bump();
  };
  return html`
    <${Card} titulo="Niveles de la carta del jugador">
      <p>La carta pinta oro, plata o bronce según la puntuación global, que es la media de las seis cualidades del COMPOSITE. Aquí se decide dónde están los dos cortes.</p>
      <p class="muted">Vienen puestos en <strong>35</strong> y <strong>65</strong>, que son los mismos umbrales con los que ya se colorean todas tus tablas. EA usa bronce hasta 64, plata 65–74 y oro de 75 en adelante, pero esos cortes viven en una escala absoluta donde el profesional medio ronda 65; esta puntuación es la media de seis percentiles de tu propia base, cuya mediana es 50 por construcción. Medido sobre tus jugadores, los cortes de EA dejarían el 75 % en bronce y menos del 5 % en plata, porque su banda de plata mide 10 puntos y esta escala tiene 23 de desviación típica.</p>
      <form class="fields" onSubmit=${guardar}>
        <label>Plata desde <input type="number" min="0" max="100" step="1" value=${val('plata')} onInput=${(e) => setBorr({ ...borr, plata: e.target.value })} /></label>
        <label>Oro desde <input type="number" min="0" max="100" step="1" value=${val('oro')} onInput=${(e) => setBorr({ ...borr, oro: e.target.value })} /></label>
        <div class="actions"><button type="submit">Guardar</button></div>
      </form>
      <p class="muted">Ahora: bronce por debajo de ${cur.plata} · plata de ${cur.plata} a ${cur.oro} · oro de ${cur.oro} en adelante.</p>
      <${Msg} msg=${msg} />
    <//>`;
}

// ---------- Datos sintéticos ----------

export function SinteticosCard() {
  const { db, version, bump } = useApp();
  const { msg, run, busy } = useRunner();
  const { data } = useLoad(() => countSynthetic(db), [db, version]);
  const total = data ? totalOf(data) : 0;
  return html`
    <${Card} titulo="Datos sintéticos de demostración" id="sinteticos">
      <p>Datos ficticios para probar la aplicación. Se identifican con la etiqueta <${Sintetico} /> y se eliminan todos juntos con un botón. <strong>No representan jugadores, posiciones ni mediciones reales.</strong> Incluyen las posiciones «Posición sintética 1» y «2» y los jugadores A a F del conjunto de aceptación de <code>REQUISITOS.md</code>, además de una pareja con y sin ñ para probar la propuesta de candidatos.</p>
      ${data ? html`<p class=${'status ' + (total ? 'warn' : '')}>${total ? `Hay ${total} registros sintéticos: ${data.players} jugadores, ${data.playerAliases} alias, ${data.positions} posiciones, ${data.playerPositions} registros de posición y ${data.anthropometry} mediciones.` : 'No hay datos sintéticos cargados.'}</p>` : null}
      <div class="actions">
        <button type="button" disabled=${busy || total > 0} onClick=${run(async () => { const r = await loadSyntheticDemo(db); bump(); return r; }, (r) => `${r.counts.players} jugadores sintéticos cargados (lote ${r.batch}).`)}>Cargar datos sintéticos</button>
        <button type="button" class="danger" disabled=${busy || total === 0} onClick=${run(async () => {
          if (!confirm(`Se eliminarán TODOS los datos sintéticos (${total} registros: jugadores, alias, posiciones sintéticas, historial y mediciones sintéticas). Los datos reales no se tocan. ¿Continuar?`)) throw new Error('Eliminación cancelada: no se ha borrado nada.');
          const r = await deleteSynthetic(db);
          bump();
          return r;
        }, (r) => `${totalOf(r)} registros sintéticos eliminados.`)}>Eliminar todos los datos sintéticos</button>
      </div>
      <p class="muted">Si restauras una copia hecha mientras había datos sintéticos, volverán a aparecer. Si algún dato real depende de uno sintético (por ejemplo, un jugador real con una posición sintética), no se elimina nada hasta que lo reasignes.</p>
      <${Msg} msg=${msg} />
    <//>`;
}

// ---------- COMPOSITE PROFILE SCORE: pesos de cada cualidad y umbrales de las reglas (13/11/2026, especificación v0.3 §3.10) ----------

export function CompositeCard() {
  const { db, version, bump } = useApp();
  const [borrador, setBorrador] = useState(null);
  const { msg, setMsg } = useRunner();
  const { data: cfg } = useLoad(async () => (await getSetting(db, 'compositeConfig')) ?? {}, [db, version]);
  if (!cfg) return null;
  const umbrales = { ...UMBRALES_DEFAULT, ...(cfg.umbrales ?? {}) };
  const pesos = cfg.pesos ?? {};
  const d = borrador ?? { pesos: Object.fromEntries(CUALIDADES.map((c) => [c.id, pesosDe(c, pesos).map((p) => String(Math.round(p * 1000) / 10))])), umbrales: Object.fromEntries(Object.entries(umbrales).map(([k, v]) => [k, String(v)])) };
  const set = (patch) => setBorrador({ ...d, ...patch });
  const setPeso = (id, i, val) => set({ pesos: { ...d.pesos, [id]: d.pesos[id].map((x, k) => (k === i ? val : x)) } });
  const guardar = async (e) => {
    e.preventDefault();
    const out = { pesos: {}, umbrales: {} };
    for (const c of CUALIDADES) {
      const vals = d.pesos[c.id].map((x) => Number(String(x).replace(',', '.')));
      if (vals.some((v) => !Number.isFinite(v) || v < 0)) return setMsg({ level: 'fail', text: `Los pesos de ${c.nombre} tienen que ser números de 0 en adelante.` });
      if (!(vals.reduce((a, b) => a + b, 0) > 0)) return setMsg({ level: 'fail', text: `${c.nombre} no puede tener todos los pesos a cero.` });
      out.pesos[c.id] = vals.map((v) => v / 100);
    }
    for (const k of Object.keys(UMBRALES_DEFAULT)) {
      const v = Number(d.umbrales[k]);
      if (!Number.isFinite(v) || v < 0 || v > 100) return setMsg({ level: 'fail', text: 'Los umbrales son percentiles entre 0 y 100.' });
      out.umbrales[k] = v;
    }
    await setSetting(db, 'compositeConfig', out);
    setBorrador(null); setMsg({ level: 'ok', text: 'Pesos y umbrales guardados.' }); bump();
  };
  const volver = async () => { await clearSetting(db, 'compositeConfig'); setBorrador(null); setMsg({ level: 'ok', text: 'Se han restaurado los pesos y umbrales del documento.' }); bump(); };
  return html`<${Card} titulo="COMPOSITE PROFILE SCORE">
    <p>Pesos de las variables de puntuación de cada cualidad (en %, sobre el total de la cualidad: si no suman 100 se reparten en proporción) y umbrales de los textos de orientación. Los valores de partida son los de la especificación.</p>
    <form class="fields" onSubmit=${guardar}>
      ${CUALIDADES.map((c) => html`<fieldset key=${c.id}><legend>${c.nombre}</legend>
        ${c.scores.map((s, i) => html`<label key=${i}>${s.tipo === 'fvpmax' ? 'Back Squat F–V · optimal power (W/kg)' : html`${s.orz ? 'Drop Jump (ORZ) · ' : s.test + ' · '}${s.variable}${s.rel ? '/BM' : ''}`} <input type="number" min="0" max="100" step="0.1" value=${d.pesos[c.id][i]} onInput=${(e) => setPeso(c.id, i, e.target.value)} /></label>`)}
      </fieldset>`)}
      <fieldset><legend>Umbrales de los textos de orientación (percentil)</legend>
        <label>Umbral bajo (p35): jump height, Knee Iso-Push, Dynamic Strength, DSI, depth y contraction time <input type="number" min="0" max="100" value=${d.umbrales.p35} onInput=${(e) => set({ umbrales: { ...d.umbrales, p35: e.target.value } })} /></label>
        <label>Umbral alto (p65): Prioritize Power, Reactive strategy, «Snappy» (contraction time) y las tres variables con peso de Eccentric Deceleration <input type="number" min="0" max="100" value=${d.umbrales.p65} onInput=${(e) => set({ umbrales: { ...d.umbrales, p65: e.target.value } })} /></label>
        <label>Umbral muy alto (p90): depth, «Prioritize increase depth» <input type="number" min="0" max="100" value=${d.umbrales.p90} onInput=${(e) => set({ umbrales: { ...d.umbrales, p90: e.target.value } })} /></label>
      </fieldset>
      <div class="actions"><button type="submit">Guardar</button> <button type="button" class="secondary" onClick=${volver}>Volver a los valores del documento</button></div>
    </form>
    <${Msg} msg=${msg} />
  <//>`;
}

// ---------- Comprobación de nombres (14/11/2026): el código localiza tests y variables por su NOMBRE; esta tarjeta comprueba que los encuentra todos ----------

export function NombresCard() {
  const { db, version } = useApp();
  const { data } = useLoad(async () => comprobarNombres(await listCatalog(db)), [db, version]);
  if (!data) return null;
  const porTipo = { test: 'Test que no se encuentra', variable: 'Variable que no se encuentra', duplicado: 'Nombre repetido', equivalente: 'Nombres equivalentes' };
  return html`<${Card} titulo="Comprobación de nombres">
    <p>Varias partes del dashboard localizan un test o una variable por su nombre: el radar, las referencias de la Premier League y de Natera, el emparejamiento iso-hold/iso-push, los cuadros del DSI, el EUR y la ORZ, y el bloque COMPOSITE PROFILE SCORE. Si renombras algo que usan, dejan de encontrarlo sin dar ningún error. Aquí se comprueba contra tu catálogo.</p>
    ${!data.length
      ? html`<p class="status ok" role="status">Todo correcto: cada test y cada variable que el código busca por su nombre está en tu catálogo, y no hay nombres repetidos ni equivalentes.</p>`
      : html`<p class="status warn" role="status">${data.length} ${data.length === 1 ? 'aviso' : 'avisos'}.</p>
        <div class="table-wrap"><table>
          <thead><tr><th scope="col">Aviso</th><th scope="col">Dónde</th><th scope="col">Qué busca</th><th scope="col">Detalle</th></tr></thead>
          <tbody>${data.map((p, i) => html`<tr key=${i}><td>${porTipo[p.tipo] ?? p.tipo}</td><td>${p.quien ?? '—'}</td><td>${p.test ?? '—'}${p.variable ? ` · ${p.variable}` : ''}</td><td>${p.detalle}</td></tr>`)}</tbody>
        </table></div>
        <p class="muted">Para arreglarlo, devuelve al test o a la variable el nombre que el dashboard espera (en el Catálogo), o dime el nombre nuevo y lo añado como equivalente en el código.</p>`}
  <//>`;
}
