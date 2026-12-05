// pages-hip.js — Importar → «Exploración de cadera (Excel)»: lee el libro del usuario (cabecera de tres filas combinadas), vincula los nombres con
// los jugadores y guarda UNA valoración por jugador en el test «Hip» de NME. El fichero no trae fecha: se elige una para toda la importación.
// Nada se corrige por nuestra cuenta: las celdas que no son un valor válido de la escala (0 a 3, solo enteros) se enseñan con su motivo y NO se importan.
import { html, useState } from './libs.js';
import { useApp } from './context.js';
import { Card, Desplegable, Msg, useLoad, useRunner } from './componentes.js';
import * as CA from './copias-auto.js';
import { APP_VERSION } from './db.js';
import { readFileGrid } from './excel.js';
import { listCatalog } from './catalogo.js';
import { todayIso, isIsoDay, fmtDay } from './fechas.js';
import { playerLabel } from './jugadores.js';
import { proposeLinks } from './cargas-excel.js';
import { parseHipSheet, resumenFila, testHip, commitHip, leerHoja, PERFIL_TOBILLO, PERFILES } from './hip-excel.js';
import { asimetriaCm as asimetriaTobillo, bandaDeTobillo, redondea, textoTramos, UMBRAL_TOBILLO, UMBRAL_ASIMETRIA_CM } from './tobillo.js';
import { GRADOS_ROM, HIP_TEST, UMBRAL_ROM, bandaDeGrado, FILAS_REJILLA, GRUPOS_REJILLA, LADOS_REJILLA, escalaDe, gradosDeEscala, etiquetaValor, etiquetaGradoConOrigen, esHallazgo } from './hip.js';

export function ImportarHip() {
  const { db, version, bump } = useApp();
  const { data } = useLoad(async () => ({ cat: await listCatalog(db), players: (await db.players.toArray()).sort((a, b) => playerLabel(a).localeCompare(playerLabel(b), 'es')) }), [db, version]);
  const { msg, setMsg, busy, run } = useRunner();
  const [hojas, setHojas] = useState(null); // [{ name, parsed, links, on }]
  const [fecha, setFecha] = useState(todayIso());
  const [elegido, setElegido] = useState({}); // `${hoja}|${nombre}` → id de jugador ('' = omitir)
  const [notas, setNotas] = useState({}); // `${hoja}|${nombre}` → anotación de esa valoración
  const [res, setRes] = useState(null);
  const hip = data ? testHip(data.cat) : null;

  const onFile = (ev) => { const f = ev.target.files?.[0] ?? null; return run(async () => {
    setRes(null); setElegido({}); setNotas({}); setHojas(null); setMsg(null);
    if (!f) return;
    const grid = await readFileGrid(f);
    const lista = [];
    for (const s of grid.sheets) {
      const parsed = leerHoja(s.rows); // se detecta sola si es la hoja de cadera o la de tobillo
      const links = parsed.ok ? await proposeLinks(db, parsed.filas.filter((r) => !r.vacia).map((r) => r.name)) : {};
      lista.push({ name: s.name, parsed, links, on: parsed.ok && parsed.filas.some((r) => !r.vacia) });
    }
    setHojas(lista);
    if (!lista.some((h) => h.parsed.ok)) throw new Error('Ninguna hoja se reconoce: ni la exploración de cadera («IMPIGMENT», «HIP INTERNAL ROTATION»…) ni el dorsiflexión de tobillo en carga («WEIGHT BEARING ANKLE DORSIFLEXION»).');
  })(); };
  const setHoja = (name, patch) => setHojas(hojas.map((h) => (h.name === name ? { ...h, ...patch } : h)));
  const clave = (h, r) => `${h.name}|${r.name}`;
  const playerFor = (h, r) => { const k = clave(h, r); return k in elegido ? (elegido[k] === '' ? null : Number(elegido[k])) : h.links[r.name]?.autoId ?? null; };
  const activas = (hojas ?? []).filter((h) => h.on && h.parsed.ok);
  const total = activas.reduce((n, h) => n + h.parsed.filas.filter((r) => !r.vacia && playerFor(h, r)).length, 0);
  const celdasMal = activas.reduce((n, h) => n + h.parsed.filas.reduce((m, r) => m + r.incidencias.length, 0), 0);
  const faltaTest = activas.some((h) => !testHip(data.cat, h.parsed.perfil));
  const listo = activas.length > 0 && isIsoDay(fecha) && total > 0 && !faltaTest;
  const importar = run(async () => {
    // 5/12/2026 — Copia automática antes de escribir. «Antes de importar» no puede significar «a veces»: si una pestaña de importación
    // no la hiciera, sería justo la que te deje sin red el día que falle. Si la copia no se puede guardar, no se importa.
    await CA.crearCopiaAuto(db, { motivo: 'importacion', detalle: 'exploración de cadera', appVersion: APP_VERSION });
    const out = { creadas: 0, duplicadas: 0, omitidas: 0, alias: 0, incidencias: [] };
    for (const h of activas) {
      const r = await commitHip(db, { catalog: data.cat, perfil: h.parsed.perfil, date: fecha, items: h.parsed.filas.filter((row) => !row.vacia).map((row) => ({
        name: row.name, valores: row.valores, textos: row.textos, playerId: playerFor(h, row), nota: notas[clave(h, row)] ?? '',
        remember: clave(h, row) in elegido && elegido[clave(h, row)] !== '',
      })) });
      for (const k of ['creadas', 'duplicadas', 'omitidas', 'alias']) out[k] += r[k];
      out.incidencias.push(...r.incidencias.map((x) => `${h.name}: ${x}`));
    }
    setRes(out); bump();
  }, 'Importación terminada.');

  return html`<${Card} titulo="Exploración de cadera y tobillo desde Excel">
    <${Desplegable} titulo="Formato de los Excel que se leen aquí">
      <p class="muted">Sube el libro con los jugadores en la primera columna y la cabecera de tres filas: «IMPIGMENT», «HIP INTERNAL ROTATION» y «HIP EXTERNAL ROTATION» con sus «SUPINE POSITION» / «PRONE POSITION», «HIP FLEXION» y «BENT KNEE OVER», y debajo «LEFT» / «RIGHT» en cada pareja. El Bent Knee Over es un único valor, sin lado.</p>
      <p class="muted">Impingement: «+» es positivo y «✓» es negativo. El resto de columnas son el déficit de rango articular, de ${GRADOS_ROM[0].valor} a ${GRADOS_ROM.at(-1).valor} y solo con números enteros (${GRADOS_ROM.map((g) => `${g.valor} = ${g.etiqueta.toLowerCase()}`).join(', ')}). Una celda vacía es «no explorado», nunca 0.</p>
      <p class="muted"><strong>Dorsiflexión de tobillo en carga:</strong> jugadores en la primera columna y la cabecera «WEIGHT BEARING ANKLE DORSIFLEXION» con «LEFT» y «RIGHT» debajo. Se anota en centímetros, con decimales si los tiene. ${textoTramos()}.</p>
      <p class="muted">Nada se redondea: una celda con un 4, con medio punto o con un texto que no se reconoce se señala con su fila y su columna y esa celda no se importa; el resto de la fila sí. El fichero no trae fecha: elige la de la valoración. Cada jugador genera una valoración del test correspondiente de NME, y la hoja se reconoce sola.</p>
    <//>
    <label class="fields"><span class="muted">Fichero</span><input type="file" accept=".xlsx,.csv,.txt" onChange=${onFile} disabled=${busy} /></label>
    <${Msg} msg=${msg} />
    ${hojas && faltaTest ? html`<p class="status warn" role="status">Alguno de los tests de estas hojas todavía no está en el catálogo. Abre «Catálogo de tests» una vez para que se creen y vuelve aquí.</p>` : null}
    ${hojas ? html`<div class="filters"><label>Fecha de la valoración <input type="date" value=${fecha} onInput=${(e) => setFecha(e.target.value)} required /></label></div>
      ${hojas.map((h) => html`<section key=${h.name} class="refs"><h4>Hoja «${h.name}»</h4>
        ${!h.parsed.ok ? html`<p class="muted">${h.parsed.reason}</p>` : html`
        <div class="filters"><label class="check"><input type="checkbox" checked=${h.on} onChange=${(e) => setHoja(h.name, { on: e.target.checked })} /> Importar esta hoja</label></div>
        ${h.on ? html`<div class="table-wrap"><table><caption>Hoja reconocida como <strong>${h.parsed.perfil.nombre}</strong> · ${h.parsed.cols.length} columnas reconocidas · nombres en la columna ${h.parsed.nameCol + 1} · ${h.parsed.filas.length} filas con nombre</caption>
          <thead><tr><th>Nombre en el Excel</th><th>Jugador</th><th>Valores leídos</th><th>Anotación (opcional)</th><th>Estado</th></tr></thead>
          <tbody>${h.parsed.filas.map((r) => { const pid = playerFor(h, r); const L = h.links[r.name]; const ids = new Set((L?.candidates ?? []).map((c) => c.id));
            return html`<tr key=${r.rowNumber} class=${pid && !r.vacia ? '' : 'excluded'}><th scope="row">${r.name}</th>
              <td>${r.vacia ? html`<span class="muted">—</span>` : html`<select aria-label=${`Jugador para ${r.name}`} value=${pid ?? ''} onChange=${(e) => setElegido({ ...elegido, [clave(h, r)]: e.target.value })}><option value="">— omitir —</option>${(L?.candidates ?? []).map((c) => html`<option key=${'c' + c.id} value=${c.id}>${playerLabel(data.players.find((p) => p.id === c.id))}${c.level === 'alta' ? '' : ' (parecido)'}</option>`)}${data.players.filter((p) => !ids.has(p.id)).map((p) => html`<option key=${p.id} value=${p.id}>${playerLabel(p)}</option>`)}</select>`}</td>
              <td class="hip-valores">${r.vacia ? html`<span class="muted">—</span>` : resumenFila(r.valores, h.parsed.perfil, r.textos)}</td>
              <td>${r.vacia ? html`<span class="muted">—</span>` : html`<input aria-label=${`Anotación para ${r.name}`} value=${notas[clave(h, r)] ?? ''} onInput=${(e) => setNotas({ ...notas, [clave(h, r)]: e.target.value })} />`}</td>
              <td>${r.incidencias.map((x, i) => html`<span class="status fail" key=${i}>${x}</span>`)}${r.vacia ? html`<span class="muted">fila sin ningún valor: se omite</span>` : pid ? 'Se importará' : html`<span class="muted" title=${(L?.reasons ?? []).join(' ')}>sin jugador vinculado: se omite</span>`}</td></tr>`; })}</tbody></table></div>` : null}`}
      </section>`)}
      <p>${total} valoración(es) listas para importar${isIsoDay(fecha) ? ` con fecha ${fmtDay(fecha)}` : ''}${celdasMal ? ` · ${celdasMal} celda(s) no se importan por no ser un valor válido de la escala` : ''}. Las filas sin jugador vinculado o sin ningún valor se omiten; si ya existe una valoración de ese jugador en esa fecha, no se duplica. Si eliges un jugador a mano, su nombre del Excel se guarda como alias (fuente Excel).</p>
      <button type="button" disabled=${busy || !listo} onClick=${importar}>Importar ${total} valoración(es)</button>` : null}
    ${res ? html`<p class="status ok" role="status">Creadas: ${res.creadas} · ya existían: ${res.duplicadas} · omitidas: ${res.omitidas}${res.alias ? ` · alias guardados: ${res.alias}` : ''}.</p>${res.incidencias.map((x, i) => html`<p class="status warn" key=${i}>${x}</p>`)}` : null}
  <//>`;
}

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Rejilla de la exploración (28/11/2026, pedido del usuario): cinco filas (una por test) y cuatro columnas de valor. La MISMA estructura para
// escribir (`RejillaCadera`, desplegables) y para ver (`TablaCadera`, solo lectura), porque es la misma hoja de papel.
// En la rejilla de escritura, Enter salta a la celda siguiente en orden de lectura: la exploración se anota seguida, sin tocar el ratón.

const celdasDeFila = (fila) => {
  const out = [...fila.celdas];
  const usadas = out.reduce((n, c) => n + (c.span ?? 1), 0);
  return { celdas: out, resto: 4 - usadas };
};

export function CabeceraRejilla() {
  return html`<thead>
    <tr><th scope="col" rowSpan="2">Test</th>${GRUPOS_REJILLA.map((g) => html`<th key=${g.etiqueta} scope="colgroup" colSpan=${g.cols}>${g.etiqueta}</th>`)}</tr>
    <tr>${LADOS_REJILLA.map((l, i) => html`<th key=${i} scope="col">${l}</th>`)}</tr>
  </thead>`;
}

// Rejilla de escritura. `valores` es { [variableId]: { L, R, S } } con lo elegido; `setVal(variableId, side)` devuelve el manejador del desplegable.
export function RejillaCadera({ porClave, valores, setVal }) {
  // Enter = siguiente celda. Dentro de un formulario, Enter en un desplegable lo enviaría, así que se corta y se mueve el foco a mano.
  const onKey = (e) => {
    if (e.key !== 'Enter' || e.target.tagName !== 'SELECT') return;
    e.preventDefault();
    const campos = [...e.currentTarget.querySelectorAll('select')];
    const i = campos.indexOf(e.target);
    const sig = campos[i + 1] ?? e.currentTarget.parentElement?.querySelector('.nota-valoracion textarea');
    sig?.focus();
  };
  return html`<div class="table-wrap rejilla-cadera" onKeyDown=${onKey}><table><${CabeceraRejilla} />
    <tbody>${FILAS_REJILLA.map((fila) => { const { celdas, resto } = celdasDeFila(fila);
      return html`<tr key=${fila.etiqueta}><th scope="row">${fila.etiqueta}${fila.bilateral ? html` <span class="muted">· bilateral</span>` : null}</th>
        ${celdas.map((c) => { const v = porClave[c.clave]; const esc = escalaDe(v);
          return html`<td key=${c.clave + c.side} colSpan=${c.span ?? 1}>${!v ? html`<span class="muted">—</span>` : html`
            <select aria-label=${`${fila.etiqueta}${c.span ? '' : ` · ${c.side === 'L' ? 'izquierda' : 'derecha'}`}${/supina|prona/.test(c.clave) ? (c.clave.includes('supina') ? ' · supino' : ' · prono') : ''}`}
              value=${valores[v.id]?.[c.side] ?? ''} onChange=${setVal(v.id, c.side)}>
              <option value="">Sin explorar</option>
              ${gradosDeEscala(esc).map((g) => html`<option key=${g.valor} value=${String(g.valor)}>${etiquetaValor(esc, g.valor)}</option>`)}
            </select>`}</td>`; })}
        ${resto > 0 ? html`<td colSpan=${resto} class="muted no-aplica">no aplica</td>` : null}</tr>`; })}</tbody></table></div>`;
}

// Tabla de lectura de UNA valoración. `sesion` es la sesión elegida; marca en negrita los hallazgos (impingement positivo y rango articular ≥ 2).
export function TablaCadera({ porClave, sesion }) {
  return html`<div class="table-wrap rejilla-cadera"><table><${CabeceraRejilla} />
    <tbody>${FILAS_REJILLA.map((fila) => { const { celdas, resto } = celdasDeFila(fila);
      return html`<tr key=${fila.etiqueta}><th scope="row">${fila.etiqueta}${fila.bilateral ? html` <span class="muted">· bilateral</span>` : null}</th>
        ${celdas.map((c) => { const v = porClave[c.clave]; const esc = escalaDe(v); const x = v ? sesion?.values?.[v.id]?.[c.side] : undefined;
          const banda = bandaDeGrado(esc, x);
          return html`<td key=${c.clave + c.side} colSpan=${c.span ?? 1} class=${[esHallazgo(esc, x) ? 'hallazgo' : '', banda ? `band-${banda}` : ''].filter(Boolean).join(' ')}>
            ${/* 29/11/2026, pedido del usuario: el grado se lee igual que en Déficits, con el origen dentro («2 · Limitación moderada articular»). */ ''}
            ${Number.isFinite(x) ? etiquetaGradoConOrigen(esc, x, v) : html`<span class="muted">Sin explorar</span>`}</td>`; })}
        ${resto > 0 ? html`<td colSpan=${resto} class="muted no-aplica">no aplica</td>` : null}</tr>`; })}</tbody></table></div>`;
}

// Primera sección de la ficha en NME → Hip: la valoración elegida, de un vistazo, con su anotación.
export function PanelCadera({ test, catalog, sessions }) {
  const hip = testHip(catalog);
  const valoraciones = (sessions ?? []).filter((s) => s.testId === test.id && s.status === 'valid')
    .sort((a, b) => String(b.date ?? '').localeCompare(String(a.date ?? '')) || (b.id ?? 0) - (a.id ?? 0));
  const [sel, setSel] = useState('');
  if (!hip || !valoraciones.length) return null;
  const sesion = valoraciones.find((s) => String(s.id) === sel) ?? valoraciones[0];
  const nota = String(sesion.nota ?? '').trim();
  return html`<${Card} titulo="Hip assessment">
    ${valoraciones.length > 1 ? html`<div class="filters"><label>Valoración <select value=${String(sesion.id)} onChange=${(e) => setSel(e.target.value)}>
      ${valoraciones.map((s) => html`<option key=${s.id} value=${String(s.id)}>${fmtDay(s.date)}</option>`)}</select></label></div>`
      : html`<p class="muted">Valoración del ${fmtDay(sesion.date)}.</p>`}
    <${TablaCadera} porClave=${hip.porClave} sesion=${sesion} />
    ${/* 29/11/2026, pedido del usuario: el texto explicativo va plegado, como el resto de los del dashboard. */ ''}
    <${Desplegable} titulo="Cómo se lee esta tabla">
      <p class="muted">Escala de rango articular: ${GRADOS_ROM.map((g) => `${g.valor} = ${g.etiqueta.toLowerCase()}`).join(', ')} — en color: 0 verde, 1 amarillo, 2 naranja, 3 rojo; impingement positivo rojo y negativo verde. En negrita, lo que aparece en Déficits: impingement positivo y rango articular de ${UMBRAL_ROM} o más. «Sin explorar» no es un 0.</p>
      <p class="muted">En las rotaciones, el grado lleva el origen del déficit, igual que en Déficits: lo explorado en <strong>decúbito supino</strong> es compromiso <strong>articular</strong> y lo explorado en <strong>decúbito prono</strong> es de origen <strong>muscular</strong>. La flexión de cadera y el bent knee over no llevan origen.</p>
    <//>
    ${nota ? html`<p class="hip-nota"><strong>Anotación de la valoración:</strong> ${nota}</p>` : null}
  <//>`;
}

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Dorsiflexión de tobillo en carga (28/11/2026): se anota y se ve igual que la cadera, pero con una sola fila y centímetros en lugar de grados.
// La asimetría se enseña SIEMPRE, en centímetros, porque es la mitad de la información de este test.

// 28/11/2026, corrección del usuario: la pierna con menos centímetros no es «la más corta», es la que tiene MENOR AMPLITUD de flexión dorsal.
const filaAsimetria = (asim) => (asim.defined
  ? html`${redondea(asim.cm)} cm${asim.menor ? html` <span class="muted">· menor amplitud en la ${asim.menor === 'L' ? 'izquierda' : 'derecha'}</span>` : html` <span class="muted">· simétrico</span>`}`
  : html`<span class="muted">—</span>`);

export function RejillaTobillo({ variable, valores, setVal }) {
  const onKey = (e) => {
    if (e.key !== 'Enter' || e.target.tagName !== 'INPUT') return;
    e.preventDefault();
    const campos = [...e.currentTarget.querySelectorAll('input')];
    const i = campos.indexOf(e.target);
    (campos[i + 1] ?? e.currentTarget.parentElement?.querySelector('.nota-valoracion textarea'))?.focus();
  };
  // Una casilla vacía NO es un 0: sin las dos medidas no hay asimetría que enseñar (si no, al abrir la pantalla ponía «0 cm · simétrico»).
  const n = (sd) => { const t = String(valores[variable.id]?.[sd] ?? '').trim(); return t === '' ? NaN : Number(t.replace(',', '.')); };
  const asim = asimetriaTobillo(n('L'), n('R'));
  return html`<div class="table-wrap rejilla-cadera" onKeyDown=${onKey}><table>
    <thead><tr><th scope="col">Test</th><th scope="col">Left</th><th scope="col">Right</th><th scope="col">Asimetría</th></tr></thead>
    <tbody><tr><th scope="row">Weight bearing ankle dorsiflexion <span class="muted">· cm</span></th>
      ${['L', 'R'].map((sd) => html`<td key=${sd}><input inputmode="decimal" aria-label=${`Dorsiflexión · ${sd === 'L' ? 'izquierda' : 'derecha'}`}
        value=${valores[variable.id]?.[sd] ?? ''} onInput=${setVal(variable.id, sd)} placeholder="cm" /></td>`)}
      <td>${filaAsimetria(asim)}</td></tr></tbody></table></div>`;
}

export function TablaTobillo({ variable, sesion }) {
  const v = sesion?.values?.[variable.id] ?? {};
  const asim = asimetriaTobillo(v.L, v.R);
  const celda = (sd) => { const x = v[sd]; const banda = bandaDeTobillo(x);
    return html`<td key=${sd} class=${banda ? `band-${banda}` : ''}>${Number.isFinite(x) ? `${redondea(x)} cm` : html`<span class="muted">Sin explorar</span>`}</td>`; };
  return html`<div class="table-wrap rejilla-cadera"><table>
    <thead><tr><th scope="col">Test</th><th scope="col">Left</th><th scope="col">Right</th><th scope="col">Asimetría</th></tr></thead>
    <tbody><tr><th scope="row">Weight bearing ankle dorsiflexion <span class="muted">· cm</span></th>
      ${celda('L')}${celda('R')}
      <td class=${asim.defined && asim.cm >= UMBRAL_ASIMETRIA_CM ? 'hallazgo' : ''}>${filaAsimetria(asim)}</td></tr></tbody></table></div>`;
}

export function PanelTobillo({ test, catalog, sessions }) {
  const tob = testHip(catalog, PERFIL_TOBILLO);
  const valoraciones = (sessions ?? []).filter((s) => s.testId === test.id && s.status === 'valid')
    .sort((a, b) => String(b.date ?? '').localeCompare(String(a.date ?? '')) || (b.id ?? 0) - (a.id ?? 0));
  const [sel, setSel] = useState('');
  if (!tob?.porClave?.tobillo || !valoraciones.length) return null;
  const sesion = valoraciones.find((s) => String(s.id) === sel) ?? valoraciones[0];
  const nota = String(sesion.nota ?? '').trim();
  return html`<${Card} titulo="Ankle dorsiflexion assessment">
    ${valoraciones.length > 1 ? html`<div class="filters"><label>Valoración <select value=${String(sesion.id)} onChange=${(e) => setSel(e.target.value)}>
      ${valoraciones.map((s) => html`<option key=${s.id} value=${String(s.id)}>${fmtDay(s.date)}</option>`)}</select></label></div>`
      : html`<p class="muted">Valoración del ${fmtDay(sesion.date)}.</p>`}
    <${TablaTobillo} variable=${tob.porClave.tobillo} sesion=${sesion} />
    ${/* 29/11/2026, pedido del usuario: el texto explicativo va plegado, como el resto de los del dashboard. */ ''}
    <${Desplegable} titulo="Cómo se lee esta tabla">
      <p class="muted">Color: ${textoTramos()}. A Déficits va cada pierna por debajo de ${UMBRAL_TOBILLO} cm, y la asimetría a partir de ${UMBRAL_ASIMETRIA_CM} cm de diferencia entre las dos (marcada en negrita).</p>
      <p class="muted">La asimetría va en <strong>centímetros</strong>, no en porcentaje, y se dice qué pierna tiene <strong>menor amplitud</strong> de flexión dorsal (la de menos centímetros). Este test no entra en los percentiles de La Liga: se evalúa por criterio.</p>
    <//>
    ${nota ? html`<p class="hip-nota"><strong>Anotación de la valoración:</strong> ${nota}</p>` : null}
  <//>`;
}
