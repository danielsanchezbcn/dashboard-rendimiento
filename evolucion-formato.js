// evolucion-formato.js — los ayudantes de etiqueta y de fecha que comparten las piezas de la ficha del jugador.
//
// 24/12/2026: salen de `pages-evolucion.js` al repartirlo (ver la nota de grafico-config.js). El formato de número NO está aquí: los
// decimales por defecto de cada pantalla tienen nombre en `util.js` (`nf2`), que es el único sitio donde se decide cuántos salen.

import { dn } from './nombres.js';

// Etiqueta de una variable en los selectores (el de arriba y los que hay bajo cada título): nombre, unidad si no viene ya en el nombre, y «I/D» si tiene dos lados.
export const varLabel = (v) => `${dn(v.name)}${v.unit && !v.name.includes(`(${v.unit})`) ? ` (${v.unit})` : ''}${v.sides === 'LR' ? ' · L/R' : ''}`;
export const dayNum = (iso) => Date.parse(iso + 'T00:00:00Z') / 86400000;
export const dayFromNum = (n) => new Date(n * 86400000).toISOString().slice(0, 10);
