// UN NOMBRE, UN DATO (24/12/2026).
//
// POR QUÉ EXISTE. Dani lleva pidiendo lo mismo desde el 23/12: «la leyenda será común para todos los documentos y es imprescindible que esté
// muy cuidada», y la regla permanente «unifica todo, y hagamos lo mismo siempre que encontremos discrepancias». Aun así, una auditoría
// mecánica del 24/12 encontró tres cosas que ninguna prueba miraba:
//
//   · la MISMA referencia con TRES nombres: «Latest» en `convenio.js`, «Player latest measurement» en la tabla propia de `radar.js` y
//     «latest measurement» en `pages-radar.js` — dos de ellos dentro del mismo radar;
//   · la tabla de bases (Latest / Personal Average / Personal Best) copiada A MANO en ONCE ficheros, dos de ellos en ORDEN distinto, así que
//     los mismos botones salían en distinto orden según la pantalla;
//   · el nombre de un bloque del catálogo escrito a mano en la barra de pestañas además de guardado en la base, de modo que renombrarlo en
//     el catálogo no cambiaba la pestaña.
//
// Las tres son la misma enfermedad: un concepto con dos fuentes. Esta prueba no comprueba textos, comprueba que la fuente sea UNA.

import { readFileSync, readdirSync } from 'node:fs';
import { REFERENCIAS, BASES, BASE_HISTORICO, BASES_CON_HISTORICO, rotuloRef, estiloRef } from './convenio.js';
import { RADAR_REFS } from './radar.js';
import { MODES } from './comparativa.js';
import { BASES_TW } from './asociaciones.js';

let failed = 0;
const check = (n, ok, d = '') => { console.log(`${ok ? 'OK  ' : 'FAIL'} ${n}${ok ? '' : ` ${d}`}`); if (!ok) failed++; };

const esPrueba = (f) => f.startsWith('prueba') || f.startsWith('generar') || f.includes('.test.');
const FICHEROS = readdirSync('.').filter((f) => f.endsWith('.js') && !esPrueba(f));
const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const CODIGO = Object.fromEntries(FICHEROS.map((f) => [f, sinComentarios(readFileSync(f, 'utf8'))]));

// ---------- 1. La tabla de bases tiene un solo sitio ----------
{
  const copias = FICHEROS.filter((f) => f !== 'convenio.js' && /\[\s*'(?:last|pa|pb)'\s*,\s*'(?:Latest|Personal Average|Personal Best)'\s*\]/.test(CODIGO[f]));
  check('la tabla de bases no está copiada en ninguna pantalla', copias.length === 0, copias.join(', '));
  check('«Latest» va primero: es el valor por defecto en todas las pantallas (16/11/2026)', BASES[0][0] === 'last', JSON.stringify(BASES[0]));
  check('las tres bases salen del convenio, no de un texto escrito al lado',
    BASES.every(([k, n]) => REFERENCIAS[k] && REFERENCIAS[k].rotulo === n), JSON.stringify(BASES));
}

// ---------- 2. Las pantallas comparten ese orden y esos nombres ----------
{
  const mismo = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  check('la plantilla por variable ofrece las mismas bases, y en el mismo orden', mismo(MODES.slice(0, 3), BASES), JSON.stringify(MODES));
  check('…más el histórico completo al final, que no es una medida del jugador', mismo(MODES[3], BASE_HISTORICO), JSON.stringify(MODES[3]));
  check('el histórico completo está en inglés como el resto', BASE_HISTORICO[1] === 'Full history', BASE_HISTORICO[1]);
  check('la vista de dos variables usa las mismas bases', mismo(BASES_TW, BASES), JSON.stringify(BASES_TW));
  check('el histórico completo NO tiene estilo de referencia: nunca se dibuja como una línea', estiloRef('hist') === null);
}

// ---------- 3. El radar no tiene nombres propios ----------
{
  // Solo la TABLA de referencias: los `label` de los EJES («EDRFD/BM», «RSI mod») son nombres de variable para el gráfico, otro concepto,
  // y esos sí viven aquí con razón.
  const tablaRefs = CODIGO['radar.js'].match(/export const RADAR_REFS = \[[\s\S]*?\]\.map\(/)?.[0] ?? '';
  check('el radar no guarda sus propios rótulos de referencia', tablaRefs !== '' && !/label:/.test(tablaRefs), tablaRefs ? 'sigue escribiendo rótulos' : 'no se encuentra la tabla RADAR_REFS');
  check('cada referencia del radar se llama como en el convenio',
    RADAR_REFS.every((r) => r.label === REFERENCIAS[r.key].rotulo),
    RADAR_REFS.filter((r) => r.label !== REFERENCIAS[r.key]?.rotulo).map((r) => `${r.key}: «${r.label}»`).join(' | '));
  check('la última medida se llama «Latest» y nada más', REFERENCIAS.last.rotulo === 'Latest'
    && RADAR_REFS.find((r) => r.key === 'last').label === 'Latest'
    && !/latest measurement/i.test(CODIGO['pages-radar.js'] + CODIGO['radar.js']), 'queda algún «latest measurement»');
  check('el nombre de la posición lo compone un solo sitio', rotuloRef('p50pos', 'Central Defender') === 'P50 La Liga (Central Defender)', rotuloRef('p50pos', 'Central Defender'));
  check('…y sin posición dice de qué habla igualmente', rotuloRef('p50pos') === 'P50 La Liga (by position)', rotuloRef('p50pos'));
  // El radar dibuja al jugador SIEMPRE en blanco desde el 23/12: lo que distingue una medida de otra es el trazo. Su texto de ayuda decía
  // «grey: first and latest measurement» y describía el comportamiento anterior.
  check('la ayuda del radar ya no promete un gris que no se pinta', !/grey:\s*first/i.test(CODIGO['pages-radar.js']));
  check('las cuatro medidas del jugador comparten color y se distinguen por el trazo',
    new Set(['last', 'pa', 'pb', 'first'].map((k) => estiloRef(k).color)).size === 1
    && new Set(['last', 'pa', 'pb', 'first'].map((k) => String(estiloRef(k).dashSvg))).size === 4);
}

// ---------- 4. El nombre de un bloque del catálogo vive solo en el catálogo ----------
{
  const barra = CODIGO['pages-evolucion.js'];
  check('la barra de pestañas no lleva escritos los nombres de los bloques del catálogo',
    !/'Manifestaciones de la fuerza'|'Datos antropométricos'|'Perímetros'/.test(barra), 'sigue habiendo un nombre de bloque a mano');
  check('…y los lee del catálogo', /bloquesDe\(data\?\.catalog\?\.blocks\)/.test(barra));
  check('las secciones que NO son del catálogo sí tienen su nombre aquí', /BLOQUES_PROPIOS/.test(barra));
  // Si el orden de las pestañas dependiera de la base, un bloque archivado haría desaparecer una vía de navegación del perfil.
  check('el orden de las pestañas no depende de la base de datos', /const BLOQUES_ORDEN = \[/.test(barra));
}

// ---------- 5. «Squad» no vuelve ----------
// Vigilado también en prueba-idioma sobre el texto visible; aquí se mira el CÓDIGO entero, identificadores incluidos, que es por donde
// volvería a colarse a un texto.
{
  const culpables = FICHEROS.filter((f) => f !== 'convenio.js' && /squad/i.test(CODIGO[f]));
  check('la palabra «squad» no queda ni en los identificadores', culpables.length === 0, culpables.join(', '));
}

console.log(failed ? `\n${failed} FALLOS` : '\nTodo correcto');
process.exit(failed ? 1 : 0);
