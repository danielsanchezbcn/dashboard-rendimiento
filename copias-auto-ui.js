// copias-auto-ui.js — lo que se ve de las copias automáticas: el botón de deshacer al terminar una importación y la lista en «Copias de
// seguridad» (5/12/2026). La lógica está en copias-auto.js; aquí solo está el dibujo y la confirmación.
//
// Hay UNA sola escritura del deshacer, `BotonDeshacer`, usada por las dos pantallas. Es a propósito: el aviso de lo que se va a perder y el
// texto de confirmación tienen que decir exactamente lo mismo en los dos sitios, y este mes ya se ha visto tres veces qué pasa cuando el mismo
// concepto se escribe dos veces.

import { html, useState } from './libs.js';
import { useApp } from './context.js';
import { Card, Msg, useLoad, useRunner } from './componentes.js';
import { APP_VERSION } from './db.js';
import * as CA from './copias-auto.js';
import { fmtDate } from './util.js';

const cuando = (iso) => { try { return fmtDate(iso); } catch { return iso; } };

// El aviso. Restaurar NO es «quitar la importación»: devuelve la base al momento exacto de la copia, así que cualquier otra cosa hecha después
// también se va. Decirlo claro es parte del trabajo; un deshacer que calla lo que se lleva por delante es peor que no tenerlo.
export const AVISO_DESHACER = 'Deshacer devuelve la base al momento exacto de esa copia. Se perderá todo lo guardado después, no solo esa importación. La copia es completa, así que vuelven también los datos que hubieras borrado.';

export function BotonDeshacer({ copia, rotulo = 'Deshacer esta importación', onHecho = null, clase = '' }) {
  const { db, bump } = useApp();
  const { msg, busy, run } = useRunner();
  const [hecho, setHecho] = useState(null);
  if (!copia) return null;
  const deshacer = run(async () => {
    if (!confirm(`${rotulo}\n\n${AVISO_DESHACER}\n\nCopia: ${CA.describeCopia(copia)} (${cuando(copia.createdAt)}).\n\n¿Continuar?`)) throw new Error('Deshacer cancelado.');
    const r = await CA.restaurarCopiaAuto(db, copia.id, { appVersion: APP_VERSION });
    setHecho(r);
    bump();
    onHecho?.(r);
    return r;
  }, (r) => `hecho: la base ha vuelto al estado del ${cuando(r.restaurada.createdAt)}. Antes de deshacer se ha guardado otra copia, así que esto también se puede deshacer.`);
  return html`<span class=${clase}>
    <button type="button" class="danger" disabled=${busy || !!hecho} onClick=${deshacer}>${hecho ? 'Deshecho' : rotulo}</button>
    <${Msg} msg=${msg} />
  </span>`;
}

// La lista completa, para la pantalla de copias de seguridad.
export function CopiasAutomaticas() {
  const { db, version } = useApp();
  const { msg, busy, run } = useRunner();
  const [recargar, setRecargar] = useState(0);
  const { data: copias, error } = useLoad(() => CA.listarCopiasAuto(db), [db, version, recargar]);
  const borrar = (c) => run(async () => {
    if (!confirm(`¿Borrar la copia automática del ${cuando(c.createdAt)}?\n\nNo afecta a tus datos: solo se elimina esa copia, y ya no podrás volver a ese momento.`)) throw new Error('Cancelado.');
    await CA.borrarCopiaAuto(db, c.id);
    setRecargar((n) => n + 1);
  }, 'copia borrada.');
  return html`<${Card} titulo="Copias automáticas">
    <p>Antes de cada importación se guarda aquí una copia completa de la base, comprimida, sin que tengas que hacer nada. Se conservan las <strong>${CA.MAX_COPIAS}</strong> más recientes.</p>
    <p class="muted">${AVISO_DESHACER}</p>
    ${error ? html`<p class="status fail" role="status">${error}</p>` : !copias ? html`<p class="muted">Cargando…</p>`
      : !copias.length ? html`<p class="muted">Todavía no hay ninguna. Se creará sola la próxima vez que importes.</p>`
        : html`<div class="table-wrap"><table>
          <thead><tr><th scope="col">Fecha</th><th scope="col">Motivo</th><th scope="col">Contenido</th><th scope="col">Tamaño</th><th scope="col"></th></tr></thead>
          <tbody>${copias.map((c) => html`<tr key=${c.id}>
            <td>${cuando(c.createdAt)}</td>
            <td>${CA.describeCopia(c)}</td>
            <td>${c.counts?.players ?? 0} jugadores · ${c.counts?.sessions ?? 0} sesiones</td>
            <td>${CA.tamanoLegible(c.tamano)}</td>
            <td class="actions">
              <${BotonDeshacer} copia=${c} rotulo="Volver a este momento" onHecho=${() => setRecargar((n) => n + 1)} />
              <button type="button" class="secondary" disabled=${busy} onClick=${borrar(c)}>Borrar</button>
            </td></tr>`)}</tbody></table></div>`}
    <${Msg} msg=${msg} />
  <//>`;
}
