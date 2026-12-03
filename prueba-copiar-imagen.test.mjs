// Pruebas de la exportación de gráficos a imagen (3/12/2026). Existe este fichero por un fallo concreto: al copiar el gráfico de dispersión, los
// nombres de los jugadores salían NEGROS sobre fondo negro y no se veían, aunque en pantalla se ven blancos.
//
// La causa. Para convertir un SVG en imagen se clona, se le copian a cada elemento las propiedades de presentación calculadas, y el clon se dibuja
// AISLADO como una imagen `data:`, donde el CSS de la página ya no existe. Lo que no esté en la lista `PROPS` se pierde. Los alias del gráfico de
// dispersión usan `fill: var(--text)` con `stroke: var(--bg)` de 2,5 px y `paint-order: stroke`, un truco para que el texto se lea por encima de la
// rejilla: el borde se pinta ANTES que el relleno, como un halo. `paint-order` no estaba en la lista, así que en el clon volvía el orden por
// defecto —relleno y después borde— y un borde negro de 2,5 px tapaba por completo unas letras de 9 px.
//
// La prueba no comprueba ese caso concreto, sino la REGLA que lo evita: que la lista cubra todas las propiedades SVG que el CSS usa. Así el fallo
// no puede volver por otra propiedad distinta.
import { readFileSync } from 'node:fs';
import { PROPS } from './copiar.js';

let failed = 0;
const check = (name, cond, extra = '') => { console.log(`${cond ? 'OK  ' : 'FAIL'} ${name} ${extra}`); if (!cond) failed++; };

// Propiedades que, puestas por CSS, cambian cómo se ve un SVG. Si el CSS usa una de estas sobre un elemento de un gráfico, tiene que estar en PROPS.
const PRESENTACION_SVG = new Set([
  'fill', 'fill-opacity', 'fill-rule', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-dashoffset', 'stroke-linecap', 'stroke-linejoin',
  'stroke-miterlimit', 'stroke-opacity', 'paint-order', 'opacity', 'font-size', 'font-weight', 'font-family', 'font-style', 'font-variant',
  'letter-spacing', 'word-spacing', 'text-anchor', 'text-decoration', 'dominant-baseline', 'alignment-baseline', 'baseline-shift',
  'shape-rendering', 'vector-effect', 'color', 'visibility', 'clip-path', 'mask', 'marker-start', 'marker-mid', 'marker-end',
]);
// Selectores que apuntan a algo dentro de un gráfico SVG.
const APUNTA_A_SVG = /\bsvg\b|\.scatter|\.ranking|\.fases|\.barras|\.boxplot|\.curva|\btext\.|\bcircle\b|\bpolyline\b|\bpolygon\b|\brect\.|\bpath\.|\bline\./;

const css = readFileSync(new URL('./style.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const usadas = new Map();
for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
  const sel = m[1].trim(), cuerpo = m[2];
  if (!APUNTA_A_SVG.test(sel)) continue;
  for (const p of cuerpo.matchAll(/(^|[;{\s])([a-z-]+)\s*:/g)) {
    const prop = p[2];
    if (PRESENTACION_SVG.has(prop)) { if (!usadas.has(prop)) usadas.set(prop, []); usadas.get(prop).push(sel.slice(0, 70)); }
  }
}

check('el CSS define propiedades SVG sobre los gráficos (si no, esta prueba no comprueba nada)', usadas.size >= 5, `${usadas.size} propiedades`);
const faltan = [...usadas.keys()].filter((p) => !PROPS.includes(p));
check('la exportación copia TODAS las propiedades SVG que el CSS usa en los gráficos', faltan.length === 0,
  faltan.map((p) => `«${p}» (en ${usadas.get(p)[0]})`).join(' · '));

// Las dos del fallo, nombradas a propósito: si alguien las quita de la lista, esto lo dice con su nombre y no con un recuento.
check('«paint-order» se copia: sin ella el halo del texto se pinta encima y el texto desaparece', PROPS.includes('paint-order'));
check('«stroke-linejoin» se copia: es parte del mismo halo', PROPS.includes('stroke-linejoin'));
check('siguen las de siempre: relleno, borde y tipografía', ['fill', 'stroke', 'stroke-width', 'font-size', 'font-weight', 'font-family', 'text-anchor', 'opacity'].every((p) => PROPS.includes(p)));
check('ninguna propiedad repetida en la lista', new Set(PROPS).size === PROPS.length);
check('todas las de la lista son propiedades de presentación SVG de verdad', PROPS.every((p) => PRESENTACION_SVG.has(p)), PROPS.filter((p) => !PRESENTACION_SVG.has(p)).join(', '));

// El halo del gráfico de dispersión sigue existiendo: si alguien lo quita del CSS, esta prueba deja de tener sentido y conviene enterarse.
const regla = css.match(/svg\.scatter\s+text\.scatter-alias\s*\{([^}]*)\}/);
check('el alias del gráfico de dispersión sigue usando el halo (relleno claro + borde del fondo + paint-order)',
  !!regla && /paint-order\s*:\s*stroke/.test(regla[1]) && /stroke\s*:/.test(regla[1]) && /fill\s*:/.test(regla[1]), regla ? regla[1].trim().slice(0, 120) : 'no está la regla');

console.log(failed ? `\n${failed} prueba(s) fallan` : '\nTodo correcto');
process.exit(failed ? 1 : 0);
