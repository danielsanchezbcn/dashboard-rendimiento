// metaforas-ui.js — cómo se ven las metáforas visuales: una miniatura discreta al lado del nombre de la cualidad y un visor a tamaño completo
// al hacer clic (4/12/2026). La lógica de QUÉ imagen toca está en metaforas.js; aquí solo está el dibujo.
//
// EL REQUISITO QUE MANDA, en palabras del usuario: «no es necesario que se vea en gran tamaño […] pero sí que pueda clicar, ampliarla y verla en la
// misma calidad que está en el documento que adjunto para poder copiarla y engancharla en power point a buena calidad».
// De ahí salen tres decisiones:
//   · Los archivos se publican TAL CUAL venían en su PowerPoint, sin recomprimir. Una prueba vigila que nadie los adelgace.
//   · El visor pinta la imagen a su tamaño natural (limitado solo por la ventana), nunca una miniatura escalada hacia arriba.
//   · «Copy image» pasa por un lienzo del TAMAÑO NATURAL de la imagen, no del tamaño en pantalla: copiar lo que se ve daría la resolución del visor
//     y no la del archivo. Para los PNG el lienzo es exacto; los dos JPEG se copian como PNG desde sus píxeles ya descodificados, que tampoco pierde
//     nada respecto de lo que hay en el archivo.
// El portapapeles y la descarga reutilizan `BotonesImagen`, que ya tiene resuelto el caso del navegador que no deja escribir en el portapapeles.

import { html, useState, useEffect, useRef } from './libs.js';
import { BotonesImagen } from './copiar.js';
import { NOTA_METAFORAS } from './metaforas.js';

const lado = (l) => (l === 'L' ? 'izquierda' : 'derecha');
export const etiquetaLados = (lados) => (!lados?.length || lados.length === 2 ? '' : lados[0]);
// El texto que explica por qué está ahí esa imagen. Se usa en el `title` de la miniatura y en el visor, para que nadie tenga que adivinarlo.
export const porQue = (m) => `${m.grupoTitulo}: ${m.condicion}${m.lados?.length === 1 ? ` · pierna ${lado(m.lados[0])}` : m.lados?.length === 2 ? ' · las dos piernas' : ''}`;

// La imagen a su tamaño natural, en un blob PNG. Si se le pasa el <img> ya cargado, no hace falta volver a pedir el archivo.
export function blobDeImagen(img) {
  const w = img?.naturalWidth || 0, h = img?.naturalHeight || 0;
  if (!w || !h) return Promise.reject(new Error('La imagen todavía no ha terminado de cargarse.'));
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  c.getContext('2d').drawImage(img, 0, 0, w, h);
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('El navegador no ha podido generar la imagen.'))), 'image/png'));
}

// El visor. Se cierra con Escape, con el botón y pinchando fuera de la imagen.
export function VisorMetafora({ m, onCerrar }) {
  const refImg = useRef(null), refCerrar = useRef(null);
  const [listo, setListo] = useState(false);
  useEffect(() => {
    const tecla = (e) => { if (e.key === 'Escape') { e.stopPropagation(); onCerrar(); } };
    document.addEventListener('keydown', tecla);
    refCerrar.current?.focus();
    return () => document.removeEventListener('keydown', tecla);
  }, [m.clave]);
  return html`<div class="metafora-visor" role="dialog" aria-modal="true" aria-label=${`${m.titulo}. ${porQue(m)}`}
    onClick=${(e) => { if (e.target === e.currentTarget) onCerrar(); }}>
    <div class="metafora-caja">
      <div class="metafora-cab">
        <div><strong>${m.titulo}</strong><small class="muted">${porQue(m)}</small></div>
        <button type="button" class="secondary" ref=${refCerrar} onClick=${onCerrar} aria-label="Cerrar">Cerrar</button>
      </div>
      <img ref=${refImg} src=${m.archivo} alt=${m.alt} onLoad=${() => setListo(true)} />
      ${listo
        ? html`<${BotonesImagen} rotulo="Imagen a tamaño original:" nombre=${m.clave} hacerBlob=${() => blobDeImagen(refImg.current)} />`
        : html`<p class="muted">Cargando la imagen…</p>`}
      <p class="muted">${NOTA_METAFORAS}</p>
    </div>
  </div>`;
}

// La miniatura que va al lado del nombre de la cualidad. Es un botón, no una imagen suelta: se abre con el teclado igual que con el ratón.
export function MiniMetafora({ m, onAbrir }) {
  const et = etiquetaLados(m.lados);
  return html`<button type="button" class="metafora-mini" title=${porQue(m)} aria-label=${`Ver la metáfora «${m.titulo}». ${porQue(m)}`} onClick=${() => onAbrir(m)}>
    <img src=${m.archivo} alt="" loading="lazy" />
    ${et ? html`<span class="metafora-lado" aria-hidden="true">${et}</span>` : null}
  </button>`;
}

// Las metáforas de una cualidad, con su visor. Se usa dentro de la celda del nombre, así que no abre ningún hueco cuando no hay ninguna.
export function Metaforas({ metaforas }) {
  const [abierta, setAbierta] = useState(null);
  if (!metaforas?.length) return null;
  return html`<span class="metaforas">
    ${metaforas.map((m) => html`<${MiniMetafora} key=${m.clave + (m.lados ?? []).join('')} m=${m} onAbrir=${setAbierta} />`)}
    ${abierta ? html`<${VisorMetafora} m=${abierta} onCerrar=${() => setAbierta(null)} />` : null}
  </span>`;
}
