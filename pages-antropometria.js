// pages-antropometria.js — Importar → «Antropometrías (Excel)»: lee el libro del club (hoja «BDD ANTROPOMETRIES»), vincula los nombres con los
// jugadores y guarda los perímetros como sesiones del test «Perímetros», con su fecha, más la altura definitiva de cada jugador.
// Antes de escribir nada pregunta qué hacer con lo anterior: conservarlo o borrarlo (29/11/2026, pedido del usuario).
import { html, useState } from './libs.js';
import { useApp } from './context.js';
import { Card, Desplegable, Msg, useLoad, useRunner } from './componentes.js';
import * as CA from './copias-auto.js';
import { APP_VERSION } from './db.js';
import { readFileGrid } from './excel.js';
import { listCatalog } from './catalogo.js';
import { fmtDay } from './fechas.js';
import { playerLabel } from './jugadores.js';
import { proposeLinks } from './cargas-excel.js';
import { parseAntropometria, agruparPorJugador, testPerimetros, commitAntropometria, HOJA_ANTROPOMETRIA, RANGO_ALTURA_M } from './antropometria-excel.js';
import { PERIMETERS } from './catalogo-inicial.js';

export function ImportarAntropometria() {
  const { db, version, bump } = useApp();
  const { data } = useLoad(async () => ({ cat: await listCatalog(db), players: (await db.players.toArray()).sort((a, b) => playerLabel(a).localeCompare(playerLabel(b), 'es')) }), [db, version]);
  const { msg, setMsg, busy, run } = useRunner();
  const [hoja, setHoja] = useState(null); // { nombre, parsed, grupos, links }
  const [elegido, setElegido] = useState({});
  const [borrar, setBorrar] = useState('conservar');
  const [res, setRes] = useState(null);
  const perim = data ? testPerimetros(data.cat) : null;

  const onFile = (ev) => { const f = ev.target.files?.[0] ?? null; return run(async () => {
    setRes(null); setElegido({}); setHoja(null); setMsg(null);
    if (!f) return;
    const grid = await readFileGrid(f);
    let mejor = null;
    for (const s of grid.sheets) {
      const parsed = parseAntropometria(s.rows);
      if (!parsed.ok) continue;
      const grupos = agruparPorJugador(parsed.filas);
      if (!mejor || grupos.length > mejor.grupos.length) mejor = { nombre: s.name, parsed, grupos };
    }
    if (!mejor) throw new Error(`Ninguna hoja de este libro tiene la tabla de antropometrías. Se espera la hoja «${HOJA_ANTROPOMETRIA}», con las columnas «FECHA», «NOM», «ALTURA (m)» y los perímetros con «RIGHT» y «LEFT».`);
    mejor.links = await proposeLinks(db, mejor.grupos.map((g) => g.name));
    setHoja(mejor);
  })(); };

  const playerFor = (g) => (g.name in elegido ? (elegido[g.name] === '' ? null : Number(elegido[g.name])) : hoja.links[g.name]?.autoId ?? null);
  const grupos = hoja?.grupos ?? [];
  const elegidos = grupos.filter((g) => playerFor(g));
  const totalMed = elegidos.reduce((n, g) => n + g.mediciones.length, 0);
  const totalAlt = elegidos.filter((g) => g.altura !== null).length;
  const incidencias = (hoja?.parsed.filas ?? []).filter((f) => f.incidencias.length);
  const listo = !!perim && elegidos.length > 0;
  const importar = run(async () => {
    // 5/12/2026 — Copia automática antes de escribir. «Antes de importar» no puede significar «a veces»: si una pestaña de importación
    // no la hiciera, sería justo la que te deje sin red el día que falle. Si la copia no se puede guardar, no se importa.
    await CA.crearCopiaAuto(db, { motivo: 'importacion', detalle: 'antropometrías', appVersion: APP_VERSION });
    const out = await commitAntropometria(db, { catalog: data.cat, borrarAnterior: borrar === 'borrar',
      items: elegidos.map((g) => ({ ...g, playerId: playerFor(g), remember: g.name in elegido && elegido[g.name] !== '' })) });
    setRes(out); bump();
  }, 'Importación terminada.');

  return html`<${Card} titulo="Antropometrías desde Excel">
    <${Desplegable} titulo="Qué se lee de este libro y qué no">
      <p class="muted">Se lee la hoja <strong>«${HOJA_ANTROPOMETRIA}»</strong>: una fila por jugador y fecha, con <strong>FECHA</strong>, <strong>NOM</strong>, <strong>ALTURA (m)</strong> y los diez perímetros (cinco por pierna, con «RIGHT» y «LEFT»). Los cinco nombres tienen que coincidir con los del catálogo: ${PERIMETERS.join(', ')}.</p>
      <p class="muted">Los <strong>perímetros</strong> se guardan como sesiones del test «Perímetros», cada una con su fecha. La <strong>altura</strong> viene en metros y se guarda en centímetros como la altura del jugador: es la definitiva y sobrescribe cualquier otra. Si un jugador trae varias alturas distintas, manda la de la fecha más reciente y aquí se avisa.</p>
      <p class="muted">No se importan la <strong>temporada</strong> (ya está en la fecha) ni la <strong>lateralidad</strong> (el pie dominante no se guarda todavía en el dashboard). Una celda vacía se queda vacía: nunca se guarda un 0. Un valor que no sea un número, o una altura fuera de ${RANGO_ALTURA_M[0]}–${RANGO_ALTURA_M[1]} m, se señala con su fila y no se importa.</p>
    <//>
    <label class="fields"><span class="muted">Fichero</span><input type="file" accept=".xlsx,.csv,.txt" onChange=${onFile} disabled=${busy} /></label>
    <${Msg} msg=${msg} />
    ${hoja && !perim ? html`<p class="status warn" role="status">El test «Perímetros» no está en el catálogo. Abre «Catálogo de tests» una vez para que se cree y vuelve aquí.</p>` : null}
    ${hoja ? html`
      <p class="muted">Hoja «${hoja.nombre}» · ${hoja.parsed.cols.length} columnas de perímetro · ${hoja.parsed.filas.length} filas con nombre · ${grupos.length} jugadores distintos.</p>
      ${incidencias.length ? html`<${Desplegable} titulo=${`${incidencias.length} fila(s) con algo que no se puede importar`}>
        ${incidencias.slice(0, 60).map((f) => html`<p class="status fail" key=${f.rowNumber}>Fila ${f.rowNumber} · ${f.name}: ${f.incidencias.join(' · ')}</p>`)}
        ${incidencias.length > 60 ? html`<p class="muted">… y ${incidencias.length - 60} más.</p>` : null}
      <//>` : null}
      <fieldset class="modes"><legend>Qué hago con lo que ya había de estos jugadores</legend>
        <label class="check"><input type="radio" name="antro-borrar" checked=${borrar === 'conservar'} onChange=${() => setBorrar('conservar')} /> Conservarlo todo y añadir estas mediciones</label>
        <label class="check"><input type="radio" name="antro-borrar" checked=${borrar === 'borrar'} onChange=${() => setBorrar('borrar')} /> Borrar sus perímetros y alturas anteriores y dejar solo lo de este fichero</label>
      </fieldset>
      ${borrar === 'borrar' ? html`<p class="status warn" role="status">Se borrarán <strong>todas</strong> las sesiones de «Perímetros» y todo el historial de alturas de los ${elegidos.length} jugador(es) vinculados, de cualquier fecha. Los demás jugadores no se tocan. Haz una copia de seguridad antes si no estás seguro.</p>` : null}
      <div class="table-wrap"><table>
        <thead><tr><th>Nombre en el Excel</th><th>Jugador</th><th>Mediciones</th><th>Fechas</th><th>Altura</th><th>Estado</th></tr></thead>
        <tbody>${grupos.map((g) => { const pid = playerFor(g); const L = hoja.links[g.name]; const ids = new Set((L?.candidates ?? []).map((c) => c.id));
          const fechas = g.mediciones.map((m) => m.date).sort();
          return html`<tr key=${g.name} class=${pid ? '' : 'excluded'}><th scope="row">${g.name}</th>
            <td><select aria-label=${`Jugador para ${g.name}`} value=${pid ?? ''} onChange=${(e) => setElegido({ ...elegido, [g.name]: e.target.value })}>
              <option value="">— omitir —</option>
              ${(L?.candidates ?? []).map((c) => html`<option key=${'c' + c.id} value=${c.id}>${playerLabel(data.players.find((p) => p.id === c.id))}${c.level === 'alta' ? '' : ' (parecido)'}</option>`)}
              ${data.players.filter((p) => !ids.has(p.id)).map((p) => html`<option key=${p.id} value=${p.id}>${playerLabel(p)}</option>`)}
            </select></td>
            <td class="num">${g.mediciones.length}</td>
            <td class="muted">${fechas.length ? `${fmtDay(fechas[0])} → ${fmtDay(fechas.at(-1))}` : '—'}</td>
            <td>${g.altura === null ? html`<span class="muted">—</span>` : html`${String(g.altura).replace('.', ',')} cm <span class="muted">· ${fmtDay(g.alturaFecha)}</span>${g.alturasDistintas.length > 1 ? html`<br /><span class="status warn">En el fichero hay ${g.alturasDistintas.length} alturas distintas (${g.alturasDistintas.map((x) => String(x).replace('.', ',')).join(', ')} cm): se guarda la más reciente.</span>` : null}`}</td>
            <td>${pid ? 'Se importará' : html`<span class="muted" title=${(L?.reasons ?? []).join(' ')}>sin jugador vinculado: se omite</span>`}</td></tr>`; })}</tbody></table></div>
      <p>${elegidos.length} jugador(es) · ${totalMed} medición(es) de perímetros · ${totalAlt} altura(s). Las mediciones que ya existan con la misma fecha no se duplican. Si eliges un jugador a mano, su nombre del Excel se guarda como alias (fuente Excel).</p>
      <button type="button" disabled=${busy || !listo} onClick=${importar}>Importar ${totalMed} medición(es)</button>` : null}
    ${res ? html`<p class="status ok" role="status">Mediciones creadas: ${res.creadas} · ya existían: ${res.duplicadas} · omitidas: ${res.omitidas} · alturas guardadas: ${res.alturas}${res.borradasSesiones ? ` · mediciones anteriores borradas: ${res.borradasSesiones}` : ''}${res.borradasAlturas ? ` · alturas anteriores borradas: ${res.borradasAlturas}` : ''}${res.alias ? ` · alias guardados: ${res.alias}` : ''}.</p>
      ${res.incidencias.slice(0, 40).map((x, i) => html`<p class="status warn" key=${i}>${x}</p>`)}` : null}
  <//>`;
}
