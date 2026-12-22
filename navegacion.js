// Navegación compartida entre pantallas (22/12/2026).
//
// Estas dos cosas las usaban cuatro pantallas importándolas de `pages-test.js`, es decir, importando una PANTALLA entera —con su cargador de datos y
// sus cuarenta dependencias— para quedarse con una miga de pan. Es el patrón que la auditoría de arquitectura señaló como el más peligroso: el grafo
// de dependencias deja de tener dirección y cualquier pantalla puede acabar dependiendo de cualquier otra. Aquí no hay pantalla: solo piezas.
import { html } from './libs.js';

export const Migas = ({ items }) => html`<nav aria-label="Ruta de navegación"><ol class="crumbs">${items.map((it, i) => html`<li key=${i}>${it.href ? html`<a href=${it.href}>${it.label}</a>` : html`<span aria-current="page">${it.label}</span>`}</li>`)}</ol></nav>`;

// Los filtros que viajan de una pantalla a otra cuando saltas entre vistas del mismo test.
export const KEEP = (q) => ({ v: q.v, p: q.p, from: q.from, to: q.to, m: q.m, pos: q.pos, temp: q.temp });
