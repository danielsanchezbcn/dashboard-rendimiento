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
import { patronesDeJugador } from './hallazgos.js';
import { veredictosDeSaltos } from './comparacion-saltos.js';
import { filasIntervencion, trocearNegritas, partesEtiqueta, leerIntervencion, guardarIntervencion, textosAutomaticos, aplicaAutomatico, TITULO_BLOQUE } from './intervencion.js';
import { cargarDatosDeficits, calcularDeficits } from './deficits.js';

// Una línea del texto, con sus negritas. El marcado lo monta htm a partir de trozos, nunca con innerHTML: lo que él escriba es texto, no código.
function Linea({ partes }) {
  return html`<p>${partes.map((p, i) => (p.fuerte ? html`<strong key=${i}>${p.t}</strong>` : html`<span key=${i}>${p.t}</span>`))}</p>`;
}

// 01/01/2027 — tres celdas: etiqueta, «Intervention» y la propuesta de siempre. El orden lo eligió Dani: la etiqueta sigue abriendo la fila
// porque es la que dice de qué cualidad se habla, y la columna nueva entra justo después, con el mismo ancho y el mismo tratamiento de negritas
// que la propuesta. De momento la rellena él a mano; automatizarla llegará con instrucciones suyas.
function Celda({ texto, color }) {
  const lineas = trocearNegritas(texto ?? '');
  return html`<div class="int-txt" style=${`color:${color}`}>
    ${texto ? lineas.map((partes, i) => html`<${Linea} key=${i} partes=${partes} />`) : html`<p class="int-vacia">—</p>`}
  <//>`;
}

function Fila({ fila, texto, intervencion }) {
  const { principal, cola } = partesEtiqueta(fila.nombre);
  return html`<div class="int-fila">
    <div class="int-etq" style=${`color:${fila.color}`}>${principal}${cola ? html`<span class="int-cola"> ${cola}</span>` : null}</div>
    <${Celda} texto=${intervencion} color=${fila.color} />
    <${Celda} texto=${texto} color=${fila.color} />
  <//>`;
}

export function PropuestaIntervencion({ player }) {
  const { db } = useApp();
  const [tick, setTick] = useState(0);
  const [editando, setEditando] = useState(false);
  const [borrador, setBorrador] = useState(null);
  const [borradorInt, setBorradorInt] = useState(null);   // 01/01/2027: la columna «Intervention», en su propio borrador
  const { msg, busy, run } = useRunner();
  const ref = useRef(null);
  const { data, error } = useLoad(async () => {
    const catalog = await listCatalog(db);
    const { textos, intervenciones, updatedAt } = await leerIntervencion(db, player.id);
    return { filas: filasIntervencion(catalog), textos, intervenciones, updatedAt };
  }, [db, player.id, tick]);

  if (error) return html`<${Card} titulo=${TITULO_BLOQUE}><p class="status err">${error.message}</p><//>`;
  if (!data) return html`<${Card} titulo=${TITULO_BLOQUE}><p>Loading…</p><//>`;
  const { filas, textos, intervenciones } = data;

  const abrirEdicion = () => { setBorrador({ ...textos }); setBorradorInt({ ...intervenciones }); setEditando(true); };
  // «Automate» (15/12/2026, pedido del usuario): trae los déficits ya analizados y rellena SOLO las filas vacías. Nunca pisa texto suyo, y lo que
  // escribe queda fijo y editable. Los déficits salen del mismo cálculo que la pestaña Déficits, con sus criterios por defecto (percentil ≤ 35,
  // asimetrías con SD grade HIGH o MOD HIGH, y los hallazgos de NME por criterio clínico): no hay aquí una segunda definición de «déficit».
  const [auto, setAuto] = useState(null);
  const automatizar = async () => {
    setAuto({ cargando: true, msg: 'Looking up the analysed deficits…' });
    try {
      const datos = await cargarDatosDeficits(db, player);
      const def = calcularDeficits(datos, { player });
      // Los patrones salen de la MISMA puerta que los de la pestaña Déficits (`patronesDeJugador`), no de un cálculo parecido al lado.
      // Esto estuvo mal unas horas el 27/12/2026 y conviene que quede escrito: aquí se llamaba a `patronesDe` con una sola fuente de hallazgos
      // mientras Déficits ya le pasaba tres, así que las dos pantallas daban patrones distintos para el mismo jugador y nada fallaba. El
      // comentario que había aquí afirmaba que leían lo mismo, y había dejado de ser verdad. Por eso ahora hay una función y no dos llamadas.
      const { patrones } = patronesDeJugador({ data: datos, deficits: def, playerId: player.id });
      const saltos = veredictosDeSaltos({ catalog: datos.catalog, refs: datos.refs, playerId: player.id, minN: datos.minN });
      const propuesta = textosAutomaticos({ ...def, hipTest: datos.hip?.test ?? null, tobTest: datos.tob?.test ?? null }, datos.catalog, patrones, saltos);
      const { textos: nuevos, tocadas } = aplicaAutomatico(borrador ?? {}, propuesta);
      setBorrador(nuevos);
      const conDeficit = Object.keys(propuesta).length;
      setAuto({ cargando: false, msg: !conDeficit ? 'No deficits found for this player with the usual criteria.'
        : !tocadas.length ? `${conDeficit} row(s) have deficits, but none was empty: clear a row and press again to fill it.`
        : `${tocadas.length} empty row(s) filled. Review the text before saving; your own rows were left untouched.` });
    } catch (e) { setAuto({ cargando: false, msg: `Could not read the deficits: ${e.message}` }); }
  };
  const guardar = run(async () => {
    await guardarIntervencion(db, player.id, borrador ?? {}, borradorInt ?? {});
    setEditando(false); setBorrador(null); setBorradorInt(null); setTick((t) => t + 1);
  }, 'Intervention proposal saved.');

  const cuadro = html`<div ref=${ref} class="intervencion exportable">
    <div class="int-barra"><h3>${TITULO_BLOQUE}</h3></div>
    <div class="int-filas">${filas.map((f) => html`<${Fila} key=${f.clave} fila=${f} texto=${textos[f.clave]} intervencion=${intervenciones[f.clave]} />`)}</div>
  </div>`;

  const formulario = html`<form class="int-form" onSubmit=${guardar}>
    ${filas.map((f) => {
      const { principal, cola } = partesEtiqueta(f.nombre);
      return html`<label key=${f.clave} class="int-campo">
        <span class="int-etq" style=${`color:${f.color}`}>${principal}${cola ? html`<span class="int-cola"> ${cola}</span>` : null}</span>
        <div class="int-campo-dos">
          <textarea rows="4" value=${borradorInt?.[f.clave] ?? ''} aria-label=${`${f.nombre} — intervention`} placeholder="Intervention"
            onInput=${(e) => setBorradorInt({ ...(borradorInt ?? {}), [f.clave]: e.target.value })}></textarea>
          <textarea rows="4" value=${borrador?.[f.clave] ?? ''} aria-label=${`${f.nombre} — proposal`} placeholder="Proposal"
            onInput=${(e) => setBorrador({ ...(borrador ?? {}), [f.clave]: e.target.value })}></textarea>
        </div>
      </label>`;
    })}
    <p class="muted">One line per sentence, as in the report. Write <strong>**between double asterisks**</strong> to put a phrase in bold; if an
      asterisk is left unpaired, the line is shown as typed so you can spot it.</p>
    <div class="acciones">
      <button type="submit" disabled=${busy}>Save</button>
      <button type="button" class="ghost" disabled=${busy || auto?.cargando} onClick=${automatizar}
        title="Fill the empty rows with the deficits from the Deficits tab. Rows you have written are left untouched.">Automate</button>
      <button type="button" class="ghost" onClick=${() => { setEditando(false); setBorrador(null); }}>Cancel</button>
    </div>
    ${auto?.msg ? html`<p class="status">${auto.msg}</p>` : null}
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
