// componentes.js — piezas de interfaz compartidas por las páginas.
import { html, useState, useEffect, Component } from './libs.js';

export const Msg = ({ msg }) =>
  msg ? html`<p class=${'status ' + msg.level} role="status">${msg.level === 'ok' ? 'Correcto: ' : msg.level === 'fail' ? 'Error: ' : ''}${msg.text}</p>` : null;

// Barra fija con el jugador y los mandos del panel (26/11/2026, pedido del usuario: al bajar por la pantalla se perdían de vista el nombre del
// jugador y los mandos). Se queda pegada arriba mientras se desplaza el contenido. Una sola línea, para no comerse la pantalla.
export const BarraFija = ({ jugador, children }) =>
  html`<div class="barra-fija">${jugador ? html`<span class="barra-id">${jugador}</span>` : null}<div class="barra-mandos">${children}</div></div>`;

// Bloque, subcategoría o test plegable (26/11/2026, pedido del usuario): todo se abre de inicio y se pliega pulsando su título, como en COMPOSITE.
// Son <details> nativos: ni una línea de JavaScript para abrir y cerrar, funcionan con teclado y el estado de cada uno sobrevive a los repintados
// (el prop `open` no cambia, así que Preact no vuelve a tocar el elemento). `extra` va a la derecha del título, fuera de la zona que pliega.
export const Plegable = ({ titulo, clase, nivel, extra, children }) =>
  html`<details class=${`plg plg-${nivel}`} open><summary class=${clase}><span class="plg-txt">${titulo}</span>${extra ? html`<span class="plg-extra">${extra}</span>` : null}</summary><div class="plg-cuerpo">${children}</div></details>`;

// Cada tarjeta lleva su propia red de seguridad desde el 22/12/2026: el cuadro que falla enseña su mensaje y los demás siguen dibujándose. Antes la
// red estaba solo a la altura de la ruta, así que un gráfico roto se llevaba por delante los otros nueve de la pantalla.
export const Card = ({ titulo, children, id }) => html`<section class="card" id=${id}><h2>${titulo}</h2>
  <${RedDeSeguridad} ambito="tarjeta" titulo=${titulo}>${children}<//></section>`;

export const Sintetico = () => html`<span class="badge sint" title="Dato sintético de demostración, no real">SINTÉTICO</span>`;

// Carga asíncrona: mantiene los datos anteriores mientras recarga (los formularios no se desmontan).
export function useLoad(fn, deps) {
  const [state, setState] = useState({ data: null, error: null });
  useEffect(() => {
    let alive = true;
    fn().then((data) => alive && setState({ data, error: null })).catch((e) => alive && setState({ data: null, error: e?.message || String(e) }));
    return () => { alive = false; };
  }, deps);
  return state;
}

// Ejecuta una acción mostrando errores en un mensaje.
export function useRunner() {
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const run = (fn, okText) => async (e) => {
    e?.preventDefault?.();
    setBusy(true);
    try {
      const r = await fn();
      setMsg(okText ? { level: 'ok', text: typeof okText === 'function' ? okText(r) : okText } : null);
      return r;
    } catch (err) {
      setMsg({ level: 'fail', text: err?.message || String(err) });
    } finally {
      setBusy(false);
    }
  };
  return { msg, setMsg, busy, run };
}

// Texto explicativo desplegable (como «Notas y método de los percentiles»): los textos largos no se muestran enteros, se abren a demanda.
export const Desplegable = ({ titulo, children }) => html`<details class="notas"><summary>${titulo}</summary>${children}</details>`;

// Filtros de referencias en cuatro filas fijas (13/11/2026, pedido por el usuario): 1) medidas del jugador (Latest, PA, PB…), 2) La Liga,
// 3) Premier League, 4) Natera. Solo agrupa y ordena: cada página sigue decidiendo sus etiquetas y qué filtro está disponible.
const FILAS_FILTROS = [
  ['last', 'pa', 'pb', 'first'],
  ['p50', 'p50pos', 'p75', 'p75pos'],
  ['premier50', 'premier75'],
  ['natNormal', 'natGood', 'natExcellent'],
];
const ALIAS_FILTRO = { natN: 'natNormal', natG: 'natGood', natE: 'natExcellent' };
// Clave de fila de un filtro: «paL»/«paR» son la misma medida (Personal Average) en dos lados, y «natN» es el nombre corto de «natNormal».
export function claveFiltro(k) {
  const s = String(k ?? '');
  if (ALIAS_FILTRO[s]) return ALIAS_FILTRO[s];
  const m = /^(pa|pb|last|first)([LRS])$/.exec(s);
  return m ? m[1] : s;
}
// Reparte los filtros en sus filas y devuelve solo las filas con contenido. Entre claves de la misma fila mantiene el orden de la lista
// original, así que los lados izquierdo y derecho de una misma medida quedan juntos. Una clave desconocida va a una última fila: nunca desaparece.
export function agruparFiltros(items, keyOf = (x) => x.key) {
  const pos = (k) => {
    const c = claveFiltro(k);
    for (let i = 0; i < FILAS_FILTROS.length; i++) { const j = FILAS_FILTROS[i].indexOf(c); if (j >= 0) return [i, j]; }
    return [FILAS_FILTROS.length, 0];
  };
  const filas = Array.from({ length: FILAS_FILTROS.length + 1 }, () => []);
  items.forEach((it, i) => { const [f, r] = pos(keyOf(it)); filas[f].push({ it, r, i }); });
  return filas.map((f) => f.sort((a, b) => a.r - b.r || a.i - b.i).map((x) => x.it)).filter((f) => f.length);
}

// Selector de variable bajo el título de un apartado (13/11/2026, pedido por el usuario): con el foco puesto, las flechas recorren
// las variables una tras otra sin tener que subir a «Normative Benchmarking». `vars` son objetos {id, label}.
// Al cambiar de variable cambia la altura de lo que hay encima (la escala tiene una fila o dos, la nota aparece o no…) y la página «saltaba»:
// el gráfico quedaba cada vez en un sitio distinto de la pantalla. Se devuelve el selector al mismo punto en el que estaba, hasta que todo
// termina de dibujarse; si mientras tanto el usuario mueve la pantalla a mano, se deja de corregir para no pelearse con él.
export const SelectorVariable = ({ vars, value, onChange, etiqueta = 'Variable', id = undefined, ancla = 'variable' }) => {
  // El apartado se localiza por su marca («data-ancla»), no por una referencia al nodo: al cambiar de variable se vuelve a crear, y una
  // referencia al nodo viejo no sirve para medir dónde ha quedado el nuevo.
  const nodo = () => (typeof document === 'undefined' ? null : document.querySelector(`[data-ancla="${ancla}"]`));
  const cambia = (v) => {
    const antes = nodo()?.getBoundingClientRect().top ?? null;
    onChange(v);
    if (antes === null || typeof window === 'undefined' || !window.requestAnimationFrame) return;
    let vivo = true;
    const parar = () => { vivo = false; };
    const eventos = ['wheel', 'touchstart'];
    eventos.forEach((e) => window.addEventListener(e, parar, { passive: true }));
    const ajusta = () => { const el = vivo ? nodo() : null; if (!el) return; const d = el.getBoundingClientRect().top - antes; if (Math.abs(d) > 1) window.scrollBy(0, d); };
    requestAnimationFrame(() => { ajusta(); requestAnimationFrame(ajusta); });
    const t1 = setTimeout(ajusta, 120);
    const t2 = setTimeout(() => { ajusta(); eventos.forEach((e) => window.removeEventListener(e, parar)); }, 400);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  };
  return html`<div class="sel-variable" data-ancla=${ancla}>
    <label>${etiqueta} <select id=${id} value=${String(value)} onChange=${(e) => cambia(e.target.value)}>
      ${vars.map((v) => html`<option key=${v.id} value=${String(v.id)}>${v.label}</option>`)}
    </select></label></div>`;
};


// ---------- Red de seguridad: que un fallo de una pantalla no deje la aplicación en blanco (3/12/2026) ----------
//
// POR QUÉ. Hasta hoy, si CUALQUIER componente lanzaba una excepción al dibujarse, Preact desmontaba el árbol entero y el usuario se quedaba con
// una página VACÍA: sin menú, sin mensaje y sin forma de ir a ningún sitio. Comprobado provocando un fallo a propósito: quedaban 0 nodos en
// pantalla. Para alguien cuya única copia de los datos vive en el navegador, eso no se lee como «esta pantalla ha fallado», se lee como «he
// perdido los datos» — y la reacción natural, recargar o borrar y volver a empezar, es justo la peligrosa.
//
// QUÉ HACE. Atrapa el fallo, deja el resto de la aplicación en pie, dice lo primero que hay que saber —que los datos no se han tocado—, ofrece
// reintentar, enseña el detalle técnico plegado para poder copiarlo, y enlaza a las copias de seguridad.
//
// NO escribe en la consola a propósito: el mensaje ya está en pantalla, y así una prueba puede provocar un fallo sin ensuciar la comprobación de
// «sin errores de consola». El detalle técnico no se pierde: está en el desplegable.
export class RedDeSeguridad extends Component {
  constructor(props) { super(props); this.state = { fallo: null }; }
  static getDerivedStateFromError(error) { return { fallo: error }; }
  componentDidCatch() { /* el mensaje se enseña en pantalla; no se escribe en la consola a propósito (ver la nota de arriba) */ }
  render() {
    if (!this.state.fallo) return this.props.children;
    const e = this.state.fallo;
    const detalle = `${e?.name ?? 'Error'}: ${e?.message ?? String(e)}${e?.stack ? `\n\n${String(e.stack).split('\n').slice(0, 6).join('\n')}` : ''}`;
    const esTarjeta = this.props.ambito === 'tarjeta';
    const Caja = esTarjeta ? 'div' : 'section';
    return html`<${Caja} class=${esTarjeta ? 'red-seguridad red-seguridad-tarjeta' : 'card red-seguridad'} role="alert">
      ${esTarjeta ? html`<p class="red-seguridad-tit"><strong>Este cuadro no se ha podido dibujar.</strong></p>` : html`<h2>Esta pantalla no se ha podido dibujar</h2>`}
      <p><strong>Tus datos no se han tocado.</strong> El fallo está en cómo se dibuja ${esTarjeta ? 'este cuadro' : 'esta pantalla'}, no en lo que
        hay guardado: nada se ha borrado ni modificado, y ${esTarjeta ? 'el resto de la pantalla sigue en pie' : 'el resto de la aplicación sigue funcionando'}.</p>
      <div class="actions">
        <button type="button" onClick=${() => this.setState({ fallo: null })}>Volver a intentarlo</button>
        ${esTarjeta ? null : html`
        <a class="boton-sec" href="#inicio">Ir al inicio</a>
        <a class="boton-sec" href="#copias">Ver mis copias de seguridad</a>`}
      </div>
      <details class="notas"><summary>Detalle técnico (cópialo si lo vas a reportar)</summary><pre class="red-seguridad-detalle">${detalle}</pre></details>
    <//>`;
  }
}

// Selector de jugadores (20/12/2026). Sustituye al `<select multiple>`, que obligaba a mantener control pulsado para elegir varios, perdía toda la
// selección con un clic despistado, enseñaba seis jugadores de 83 y no se podía buscar. Aquí: casillas, buscador, contador y atajos. El valor que
// sale es el mismo de antes (la lista de ids), así que nada de lo que hay debajo se entera del cambio.
export function SelectorJugadores({ jugadores, ids, onChange, titulo = 'Jugadores' }) {
  const [filtro, setFiltro] = useState('');
  const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const q = norm(filtro.trim());
  const visibles = q ? jugadores.filter((j) => norm(j.etiqueta).includes(q)) : jugadores;
  const marcado = new Set(ids);
  const alternar = (id) => onChange(marcado.has(id) ? ids.filter((x) => x !== id) : [...ids, id]);
  return html`<fieldset class="sel-jug">
    <legend>${titulo}${ids.length ? ` · ${ids.length} elegido${ids.length === 1 ? '' : 's'}` : ''}</legend>
    <div class="sel-jug-barra">
      <input type="search" class="sel-jug-buscar" placeholder="Buscar jugador…" aria-label=${`Buscar dentro de ${titulo.toLowerCase()}`}
        value=${filtro} onInput=${(e) => setFiltro(e.target.value)} />
      <button type="button" class="btn" disabled=${!visibles.length} onClick=${() => onChange([...new Set([...ids, ...visibles.map((j) => j.id)])])}>
        ${q ? 'Añadir los encontrados' : 'Todos'}</button>
      <button type="button" class="btn" disabled=${!ids.length} onClick=${() => onChange([])}>Ninguno</button>
    </div>
    <div class="sel-jug-lista">
      ${visibles.length ? visibles.map((j) => html`<label class="check" key=${j.id}>
        <input type="checkbox" checked=${marcado.has(j.id)} onChange=${() => alternar(j.id)} /> ${j.etiqueta}</label>`)
    : html`<p class="muted">Ningún jugador con ese texto.</p>`}
    </div>
  </fieldset>`;
}
