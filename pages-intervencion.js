// pages-intervencion.js — el cuadro «Specific Intervention Proposal» de la ficha del jugador.
// Recrea el que el usuario ya usa en sus informes: fondo negro, barra blanca con el título, y una fila por cualidad con su etiqueta a la izquierda en
// dos tonos y el texto de la propuesta a la derecha, los dos en el color de la fila.
//
// SE EDITA Y SE LEE EN SITIOS DISTINTOS A PROPÓSITO. Por defecto se ve EXACTAMENTE como va a salir la imagen, sin casillas ni bordes de formulario:
// este cuadro existe para copiarlo a un documento. El botón «Edit» cambia a las casillas, y «Save» vuelve a la vista de lectura.
import { html, useState, useRef } from './libs.js';
import { useApp } from './context.js';
import { useLoad, Card, useRunner, Msg } from './componentes.js';
import { listCatalog } from './catalogo.js';
import { BotonesImagen } from './copiar.js';
import { playerLabel } from './jugadores.js';
import { filasIntervencion, trocearNegritas, partesEtiqueta, leerIntervencion, guardarIntervencion, TITULO_BLOQUE } from './intervencion.js';

// Una línea del texto, con sus negritas. El marcado lo monta htm a partir de trozos, nunca con innerHTML: lo que él escriba es texto, no código.
function Linea({ partes }) {
  return html`<p>${partes.map((p, i) => (p.fuerte ? html`<strong key=${i}>${p.t}</strong>` : html`<span key=${i}>${p.t}</span>`))}</p>`;
}

function Fila({ fila, texto }) {
  const { principal, cola } = partesEtiqueta(fila.nombre);
  const lineas = trocearNegritas(texto ?? '');
  return html`<div class="int-fila">
    <div class="int-etq" style=${`color:${fila.color}`}>${principal}${cola ? html`<span class="int-cola"> ${cola}</span>` : null}</div>
    <div class="int-txt" style=${`color:${fila.color}`}>
      ${texto ? lineas.map((partes, i) => html`<${Linea} key=${i} partes=${partes} />`) : html`<p class="int-vacia">—</p>`}
    </div>
  <//>`;
}

export function PropuestaIntervencion({ player }) {
  const { db } = useApp();
  const [tick, setTick] = useState(0);
  const [editando, setEditando] = useState(false);
  const [borrador, setBorrador] = useState(null);
  const { msg, busy, run } = useRunner();
  const ref = useRef(null);
  const { data, error } = useLoad(async () => {
    const catalog = await listCatalog(db);
    const { textos, updatedAt } = await leerIntervencion(db, player.id);
    return { filas: filasIntervencion(catalog), textos, updatedAt };
  }, [db, player.id, tick]);

  if (error) return html`<${Card} titulo=${TITULO_BLOQUE}><p class="status err">${error.message}</p><//>`;
  if (!data) return html`<${Card} titulo=${TITULO_BLOQUE}><p>Loading…</p><//>`;
  const { filas, textos } = data;

  const abrirEdicion = () => { setBorrador({ ...textos }); setEditando(true); };
  const guardar = run(async () => {
    await guardarIntervencion(db, player.id, borrador ?? {});
    setEditando(false); setBorrador(null); setTick((t) => t + 1);
  }, 'Intervention proposal saved.');

  const cuadro = html`<div ref=${ref} class="intervencion exportable">
    <div class="int-barra"><h3>${TITULO_BLOQUE}</h3></div>
    <div class="int-filas">${filas.map((f) => html`<${Fila} key=${f.clave} fila=${f} texto=${textos[f.clave]} />`)}</div>
  </div>`;

  const formulario = html`<form class="int-form" onSubmit=${guardar}>
    ${filas.map((f) => {
      const { principal, cola } = partesEtiqueta(f.nombre);
      return html`<label key=${f.clave} class="int-campo">
        <span class="int-etq" style=${`color:${f.color}`}>${principal}${cola ? html`<span class="int-cola"> ${cola}</span>` : null}</span>
        <textarea rows="4" value=${borrador?.[f.clave] ?? ''} aria-label=${f.nombre}
          onInput=${(e) => setBorrador({ ...(borrador ?? {}), [f.clave]: e.target.value })}></textarea>
      </label>`;
    })}
    <p class="muted">One line per sentence, as in the report. Write <strong>**between double asterisks**</strong> to put a phrase in bold; if an
      asterisk is left unpaired, the line is shown as typed so you can spot it.</p>
    <div class="acciones">
      <button type="submit" disabled=${busy}>Save</button>
      <button type="button" class="ghost" onClick=${() => { setEditando(false); setBorrador(null); }}>Cancel</button>
    </div>
    <${Msg} msg=${msg} />
  </form>`;

  return html`<${Card} titulo=${TITULO_BLOQUE}>
    <p class="muted">The text of each row is written by hand: ${playerLabel(player)}'s proposal, in the same layout as the report.</p>
    ${editando ? formulario : html`
      <div class="acciones"><button type="button" onClick=${abrirEdicion}>Edit</button></div>
      ${cuadro}
      <${BotonesImagen} obtener=${() => ref.current} nombre=${`specific-intervention-proposal_${player.id}`} titulo="" />
      <${Msg} msg=${msg} />`}
  <//>`;
}
