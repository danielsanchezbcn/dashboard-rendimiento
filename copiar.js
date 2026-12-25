// copiar.js — «Copiar imagen» para cualquier gráfico (canvas de Chart.js o SVG). Al hacer clic sobre el gráfico aparece un menú
// con «Copiar imagen» y «Descargar PNG». Todo ocurre en el navegador; el portapapeles exige HTTPS (la página publicada lo es) o localhost.
import { html, useState, useRef, useEffect } from './libs.js';
import { downloadBlob } from './io.js';

// Las propiedades de presentación SVG que hay que copiar al clon antes de convertirlo en imagen. El clon se dibuja AISLADO, como una imagen
// `data:`, donde el CSS de la página no existe: lo que no esté en esta lista se pierde y el navegador usa su valor por defecto.
// 3/12/2026 — entran `paint-order` y `stroke-linejoin`, y no es un detalle estético: los alias del gráfico de dispersión se dibujan con relleno
// claro y un borde grueso del color del fondo, para que se lean por encima de la rejilla. Ese truco solo funciona con `paint-order: stroke`, que
// pinta el borde ANTES del relleno. Sin él vuelve el orden por defecto —relleno y luego borde—, así que un borde negro de 2,5 px tapaba por
// completo unas letras de 9 px: los nombres salían negros sobre negro y no se veían. Hay una prueba que comprueba que esta lista cubre todas las
// propiedades SVG que el CSS usa, para que no vuelva a perderse ninguna.
export const PROPS = ['fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-linecap', 'stroke-linejoin', 'stroke-miterlimit', 'paint-order', 'font-size', 'font-weight', 'font-family', 'font-style', 'letter-spacing', 'text-anchor', 'opacity', 'fill-opacity', 'stroke-opacity', 'dominant-baseline'];

// Fondo de la imagen: negro puro en tema oscuro y blanco en claro. Se toma el tono de la página solo para saber si es oscura o clara; así, al pegar la
// imagen en una diapositiva negra, no se ve el recuadro del dashboard (12/11/2026).
function fondoDe(el) {
  let c = '#ffffff';
  for (let n = el; n; n = n.parentElement) { const x = getComputedStyle(n).backgroundColor; if (x && x !== 'transparent' && !/rgba\(.*,\s*0\)$/.test(x)) { c = x; break; } }
  const m = String(c).match(/\d+(\.\d+)?/g);
  if (!m) return '#ffffff';
  const [r, g, b] = m.map(Number);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 < 0.5 ? '#000000' : '#ffffff';
}

function svgToCanvas(svg, bg) {
  const vb = svg.viewBox?.baseVal; const w0 = vb?.width || svg.clientWidth || 800, h0 = vb?.height || svg.clientHeight || 400;
  const k = 2; const clone = svg.cloneNode(true);
  const src = [svg, ...svg.querySelectorAll('*')], dst = [clone, ...clone.querySelectorAll('*')];
  src.forEach((s, i) => { const cs = getComputedStyle(s); for (const p of PROPS) { const v = cs.getPropertyValue(p); if (v) dst[i].setAttribute(p, v); } dst[i].removeAttribute('style'); });
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); clone.setAttribute('width', String(w0 * k)); clone.setAttribute('height', String(h0 * k));
  const xml = new XMLSerializer().serializeToString(clone);
  return new Promise((ok, no) => {
    const img = new Image();
    img.onload = () => { const c = document.createElement('canvas'); c.width = w0 * k; c.height = h0 * k; const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height); ok(c); };
    img.onerror = () => no(new Error('The chart image could not be created.'));
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
  });
}

export async function chartToBlob(box) {
  const canvas = box.querySelector('canvas'), svg = box.querySelector('svg');
  const bg = fondoDe(canvas ?? svg ?? box);
  let c;
  if (canvas) { c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height; const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); g.drawImage(canvas, 0, 0); }
  else if (svg) c = await svgToCanvas(svg, bg);
  else throw new Error('There is no chart to copy.');
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('The PNG could not be generated.'))), 'image/png'));
}

export function Copiable({ children, nombre = 'grafico', omitir = null }) {
  const box = useRef(null);
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState('');
  useEffect(() => {
    if (!open) return undefined;
    const off = (e) => { if (e.type === 'keydown' ? e.key === 'Escape' : !box.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('keydown', off); document.addEventListener('pointerdown', off);
    return () => { document.removeEventListener('keydown', off); document.removeEventListener('pointerdown', off); };
  }, [open]);
  const copy = async () => {
    setOpen(false);
    try {
      if (!window.ClipboardItem || !navigator.clipboard?.write) throw new Error('sin-portapapeles');
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': chartToBlob(box.current) })]);
      setMsg('Image copied to the clipboard.');
    } catch (e) {
      try { downloadBlob(await chartToBlob(box.current), `${nombre}.png`.replace(/[^\w.-]+/g, '_')); setMsg('This browser does not allow copying to the clipboard here: the image has been downloaded (PNG).'); }
      catch (e2) { setMsg(`The image could not be copied: ${e2.message}`); }
    }
  };
  const download = async () => { setOpen(false); try { downloadBlob(await chartToBlob(box.current), `${nombre}.png`.replace(/[^\w.-]+/g, '_')); setMsg('Image downloaded (PNG).'); } catch (e) { setMsg(`It could not be downloaded: ${e.message}`); } };
  return html`<div class="copiable" ref=${box} onClick=${(e) => { if (omitir?.(e)) return; if (!e.target.closest?.('.copiable-menu')) setOpen(true); }} onKeyDown=${(e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target === box.current) { e.preventDefault(); setOpen((v) => !v); } }} tabindex="0" role="group" aria-label="Chart: click to copy the image">
    ${children}
    ${open ? html`<div class="copiable-menu" role="menu"><button type="button" role="menuitem" onClick=${copy}>Copy image</button><button type="button" role="menuitem" class="secondary" onClick=${download}>Download PNG</button></div>` : null}
    ${msg ? html`<p class="muted copiable-msg" role="status">${msg}</p>` : null}
  </div>`;
}

// ---- Tabla HTML -> PNG: se dibuja lo que se ve (fondos, bordes y texto palabra a palabra) sobre un canvas, sin SVG ni foreignObject (compatible con la CSP y sin «taint»).
const alfa = (c) => { if (!c || c === 'transparent') return 0; const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return 1; const p = m[1].split(/[ ,/]+/).filter(Boolean); return p.length > 3 ? Number(p[3]) : 1; };
function rr(g, x, y, w, h, r) { g.beginPath(); if (r > 0 && g.roundRect) g.roundRect(x, y, w, h, Math.min(r, h / 2, w / 2)); else g.rect(x, y, w, h); }
export function domToBlob(el, titulo = '', escala = 2) {
  // 5/12/2026 — CAJAS CON ALTO LIMITADO. El mapa de calor vive dentro de una caja que se desplaza por dentro, para que su cabecera pueda quedarse
  // fija. Eso rompería la copia por dos sitios a la vez: el lienzo se dimensiona con el rectángulo del elemento, así que saldría RECORTADO a lo
  // que se ve, y la cabecera pegada se dibujaría en la posición en la que estuviera enganchada, encima de las filas. Mientras se mide y se dibuja
  // se le quita el alto y el pegado, y se le devuelven al terminar. Todo lo que sigue es síncrono, así que nadie llega a ver la tabla estirada.
  const cajas = [...(el.querySelectorAll?.('.alto-limitado') ?? [])];
  if (el.classList?.contains('alto-limitado')) cajas.push(el);
  for (const c of cajas) c.classList.add('copiando-entero');
  // 11/12/2026: aquí NO se cambia la letra. Se intentó exportar en Agency FB dejando la pantalla en Barlow y el resultado era una imagen con otra
  // maquetación que la pantalla (el navegador rehace el reparto de columnas con la letra nueva). La solución está en el CSS: los bloques que se
  // exportan usan Agency FB ya en pantalla, así que la imagen y lo que se ve son lo mismo.
  try {
    return dibujarDom(el, titulo, escala);
  } finally {
    for (const c of cajas) c.classList.remove('copiando-entero');
  }
}

function dibujarDom(el, titulo, escala) {
  const box = el.getBoundingClientRect(), bg = fondoDe(el), k = escala, cab = titulo ? 34 : 0, pad = 12;
  const c = document.createElement('canvas'); c.width = Math.ceil((box.width + pad * 2) * k); c.height = Math.ceil((box.height + cab + pad * 2) * k);
  const g = c.getContext('2d'); g.scale(k, k); g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height);
  const ox = pad - box.left, oy = pad + cab - box.top;
  if (titulo) { const cs = getComputedStyle(el); g.fillStyle = cs.color; g.font = `600 15px ${cs.fontFamily}`; g.textBaseline = 'middle'; g.fillText(titulo, pad, pad + 12); }
  // 5/12/2026 — TEXTO VERTICAL. Las cabeceras de la matriz de correlaciones van en vertical para que el mapa entero quepa en una pantalla. Este
  // dibujante escribe SIEMPRE en horizontal, en la posición que le da el navegador: con las cabeceras giradas, la imagen copiada habría salido con
  // todas las etiquetas amontonadas dentro de columnas de 18 px, ilegible. Así que aquí se giran también.
  // Se reconocen por el `writing-mode` YA CALCULADO, no por una clase: cualquier texto vertical que se añada mañana queda cubierto sin tocar esto.
  // El sentido es el de `vertical-rl` + `rotate(180deg)`: se lee de abajo arriba, y el primer trozo del DOM es el de más abajo.
  const vertical = (cs) => /^vertical/.test(cs.writingMode || cs.webkitWritingMode || '');
  const girados = [];
  const dibujaVertical = (nodo) => {
    const r = nodo.getBoundingClientRect(); if (!r.width || !r.height) return;
    g.save();
    // 11/12/2026 — SE RECORTA A LA CELDA. La imagen se dibuja con la letra de los informes (Agency FB), que no es la de la pantalla: si esa letra
    // es un poco más ancha que la de pantalla —Arial Narrow lo es, y es el respaldo en cualquier equipo sin Agency instalada—, la cabecera girada
    // se hace más larga que el alto de su columna y la tinta se derramaba a la derecha de la rejilla, cruzando la imagen. En la pantalla no se ve
    // porque la celda recorta; aquí hay que recortar igual. Una cabecera demasiado larga sale cortada, que es lo que la pantalla ya enseña.
    g.beginPath(); g.rect(r.left + ox, r.top + oy, r.width, r.height); g.clip();
    g.translate(r.left + ox, r.bottom + oy); g.rotate(-Math.PI / 2);
    // Tras el giro, avanzar en +x sube por la pantalla y +y va hacia la derecha: se escribe desde abajo, centrado en el ancho de la columna.
    // La posición de cada trozo la da el NAVEGADOR, no una suma de anchos de letra. Sumando anchos se perdía el espacio que hay entre el nombre
    // y la marca de lado —un nodo de solo espacio, que se descarta— y salía «per limbL». Con el rectángulo de cada trozo, el hueco es el que
    // el navegador ya ha calculado, exactamente igual que en la rama horizontal.
    const rg = document.createRange();
    const tw2 = document.createTreeWalker(nodo, NodeFilter.SHOW_TEXT);
    for (let t = tw2.nextNode(); t; t = tw2.nextNode()) {
      const p = t.parentElement; if (!p || !t.nodeValue.trim() || p.closest('.sr')) continue;
      const cs = getComputedStyle(p); if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      rg.selectNodeContents(t); const rc = rg.getClientRects()[0]; if (!rc) continue;
      g.fillStyle = cs.color; g.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; g.textBaseline = 'middle';
      g.fillText(cs.textTransform === 'uppercase' ? t.nodeValue.toUpperCase() : t.nodeValue, r.bottom - rc.bottom, r.width / 2);
    }
    g.restore();
  };
  const tw = document.createTreeWalker(el, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  for (let n = tw.currentNode; n; n = tw.nextNode()) {
    if (girados.some((r) => r.contains(n))) continue; // ya se dibujó entero al llegar a su raíz
    if (n.nodeType === 1) {
      const cs = getComputedStyle(n); if (cs.display === 'none' || cs.visibility === 'hidden' || n.classList.contains('sr')) { continue; }
      if (vertical(cs)) { girados.push(n); dibujaVertical(n); continue; }
      const r = n.getBoundingClientRect(); if (r.width === 0 || r.height === 0) continue;
      const x = r.left + ox, y = r.top + oy;
      if (alfa(cs.backgroundColor) > 0) { g.fillStyle = cs.backgroundColor; rr(g, x, y, r.width, r.height, parseFloat(cs.borderTopLeftRadius) || 0); g.fill(); }
      for (const [side, x1, y1, x2, y2] of [['Top', x, y, x + r.width, y], ['Bottom', x, y + r.height, x + r.width, y + r.height], ['Left', x, y, x, y + r.height], ['Right', x + r.width, y, x + r.width, y + r.height]]) {
        const w = parseFloat(cs[`border${side}Width`]); if (w > 0 && cs[`border${side}Style`] !== 'none' && alfa(cs[`border${side}Color`]) > 0) { g.strokeStyle = cs[`border${side}Color`]; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }
      }
    } else {
      const p = n.parentElement; if (!p || !n.nodeValue.trim() || p.closest('.sr')) continue;
      const cs = getComputedStyle(p); if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      g.fillStyle = cs.color; g.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; g.textBaseline = 'middle';
      const up = cs.textTransform === 'uppercase', txt = n.nodeValue; const re = /\S+/g; let m; const rg = document.createRange();
      while ((m = re.exec(txt))) {
        rg.setStart(n, m.index); rg.setEnd(n, m.index + m[0].length); const rc = rg.getClientRects()[0]; if (!rc) continue;
        g.fillText(up ? m[0].toUpperCase() : m[0], rc.left + ox, rc.top + oy + rc.height / 2);
      }
    }
  }
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('The PNG could not be generated.'))), 'image/png'));
}

// Botones «Copiar imagen» / «Descargar PNG» para un elemento HTML (p. ej. la tabla de Normative Benchmarking).
export function BotonesImagen({ obtener, nombre = 'imagen', titulo = '', hacerBlob = null, rotulo = '' }) {
  const [msg, setMsg] = useState('');
  const arch = `${nombre}.png`.replace(/[^\w.-]+/g, '_');
  // Con `hacerBlob` la imagen la genera quien llama (p. ej. el radar, que es un SVG y se dibuja con `chartToBlob`); si no, se pinta el HTML.
  const img = () => (hacerBlob ? hacerBlob() : domToBlob(obtener(), titulo));
  const copiar = async () => {
    try {
      if (!window.ClipboardItem || !navigator.clipboard?.write) throw new Error('sin-portapapeles');
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': img() })]); setMsg('Image copied to the clipboard.');
    } catch (e) {
      try { downloadBlob(await img(), arch); setMsg('This browser does not allow copying to the clipboard here: the image has been downloaded (PNG).'); } catch (e2) { setMsg(`The image could not be copied: ${e2.message}`); }
    }
  };
  const bajar = async () => { try { downloadBlob(await img(), arch); setMsg('Image downloaded (PNG).'); } catch (e) { setMsg(`The image could not be downloaded: ${e.message}`); } };
  return html`<div class="img-botones">${rotulo ? html`<span class="muted">${rotulo}</span> ` : null}<button type="button" class="secondary" onClick=${copiar}>Copy image</button> <button type="button" class="secondary" onClick=${bajar}>Download PNG</button>${msg ? html` <span class="muted" role="status">${msg}</span>` : null}</div>`;
}
