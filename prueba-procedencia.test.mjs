// PROCEDENCIA: cada concepto tiene UN dueño (24/12/2026).
//
// POR QUÉ EXISTE, dicho sin adornos. Las suites de este proyecto comprueban COMPORTAMIENTO: que una pantalla enseñe el número correcto. Ninguna
// comprobaba PROCEDENCIA: de dónde saca esa pantalla el nombre, el color o el umbral que pinta. Y esa es exactamente la grieta por la que se
// coló todo lo que la auditoría del 24/12 encontró:
//
//   · la tabla de bases (Latest / Personal Average / Personal Best) copiada a mano en ONCE ficheros, dos en orden distinto;
//   · la misma referencia con TRES nombres, dos de ellos dentro del mismo radar;
//   · el nombre de un bloque del catálogo escrito a mano en la barra de pestañas además de guardado en la base, divergiendo mes y medio;
//   · seis títulos con una palabra («squad») que el usuario había prohibido, en ficheros que ningún guardia miraba.
//
// Las cuatro son el mismo fallo: construir una pantalla nueva es más rápido escribiendo el concepto otra vez que buscando dónde vive. Arreglar
// esas cuatro una a una sería poner parches: mañana nace la pantalla número doce y vuelve a pasar. Esta prueba es la regla general. Cuando
// aparezca un concepto compartido nuevo, se apunta aquí con su dueño y queda cerrado para siempre.
//
// CÓMO SE LEE UN FALLO. «pages-x.js define 'rótulos de referencia', que es de convenio.js» significa: ese fichero está escribiendo a mano algo
// que ya existe. No se arregla cambiando el texto para que coincida; se arregla importándolo del dueño.

import { readFileSync, readdirSync } from 'node:fs';

let failed = 0;
const check = (n, ok, d = '') => { console.log(`${ok ? 'OK  ' : 'FAIL'} ${n}${ok ? '' : ` ${d}`}`); if (!ok) failed++; };

const esPrueba = (f) => f.startsWith('prueba') || f.startsWith('generar') || f.includes('.test.');
const FUERA = new Set(['libs.js', 'libs-fuente.js', 'fflate-sync.js', 'ocr-core.js', 'ocr-tesseract.js', 'ocr-worker.js',
  'vision_wasm_internal.js', 'vision_wasm_nosimd_internal.js']);
const FICHEROS = readdirSync('.').filter((f) => f.endsWith('.js') && !esPrueba(f) && !FUERA.has(f));
const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const CODIGO = Object.fromEntries(FICHEROS.map((f) => [f, sinComentarios(readFileSync(f, 'utf8'))]));

// EL REGISTRO. `define` describe cómo se ve DEFINIR ese concepto, no mencionarlo: importarlo del dueño y usarlo nunca casa.
// `duenos` son los ficheros con derecho a definirlo (a veces dos: el convenio nombra y la paleta colorea).
const CONCEPTOS = [
  { concepto: 'rótulos de las referencias', duenos: ['convenio.js'],
    define: /'(?:P50|P75) (?:La Liga|Premier League)'|'Personal (?:Average|Best)'|'Natera · \w+'|'First measurement'|label:\s*'Latest'|'Player (?:first|latest) measurement'/ },
  { concepto: 'la tabla de bases del jugador', duenos: ['convenio.js'],
    define: /\[\s*'(?:last|pa|pb|hist)'\s*,\s*'(?:Latest|Personal Average|Personal Best|Full history)'\s*\]/ },
  { concepto: 'el trazo y el grosor de cada referencia', duenos: ['convenio.js'],
    define: /dash(?:Svg|Canvas|Array)?\s*[:=]\s*(?:\[[\d.,\s]+\]|'[\d.\s]+')/ },
  // `fatiga.js` usa las MISMAS palabras a propósito —decisión de diseño anotada en su código— pero con otros umbrales (la Z del propio
  // jugador, no la SD de La Liga), así que no puede importarlas de Cohen: es co-dueño declarado del vocabulario, no un intruso.
  { concepto: 'las palabras del grado de Cohen', duenos: ['cohen.js', 'fatiga.js'],
    define: /titulo:\s*'(?:NORMAL|MOD HIGH|HIGH)'|'MOD HIGH'/ },
  { concepto: 'los umbrales de Cohen (media + 0,5 y + 1 SD)', duenos: ['cohen.js'],
    define: /rango:\s*'[^']*SD'/ },
  { concepto: 'el color de cada lado (azul izquierda, naranja derecha)', duenos: ['colores.js'],
    define: /#31B3FE|#FC912F|--side-l\s*:|--side-r\s*:/i },
  { concepto: 'los colores de las bandas de percentil', duenos: ['colores.js'],
    define: /BANDAS_HEX\s*=|rojo:\s*'#|verde:\s*'#/ },
  { concepto: 'las clases de Natera (Below Normal / Normal / Good / Excellent)', duenos: ['natera.js', 'convenio.js'],
    define: /'Below Normal'|text:\s*'Excellent'/ },
  { concepto: 'qué variables entran en asimetrías', duenos: ['asimetrias.js', 'catalogo.js'],
    define: /sides === 'LR' \|\| isAsymVariable\(/ },
  // 31/12/2026 — `comprobar.js` es co-dueño por necesidad, igual que `app.js` más abajo. Es la página de diagnóstico: existe para decirte qué le
  // pasa al dashboard cuando el dashboard NO carga, y por eso no importa nada de él (cero imports, a propósito). Si tomara el formateador de
  // `util.js`, un fallo en `util.js` dejaría sin funcionar justo la página que tiene que explicarlo. Este uso llevaba meses escondido dentro del
  // HTML y salió a la luz al sacar el script a su fichero para que esa página pudiera llevar CSP.
  { concepto: 'el formato de número y de fecha', duenos: ['util.js', 'fechas.js', 'comprobar.js'],
    define: /toLocaleString\('es-ES'|toLocaleDateString/ },
  // 24/12/2026: el 23/12 se unificó la IMPLEMENTACIÓN de `nf` y se dejaron los VALORES POR DEFECTO repartidos. Llegó a haber veintiséis
  // pantallas con su propio `const nf = (n, d = X) => nfBase(n, d)` y tres valores por defecto distintos, así que leer `nf(x)` seguía sin
  // decir cuántos decimales salían: exactamente lo que aquel arreglo quería evitar. Ahora cada valor por defecto tiene nombre en util.js
  // (`nf`, `nf0`, `nf2`, `nfFijo2`) y una pantalla declara cuál usa en vez de volver a derivarlo.
  { concepto: 'los decimales por defecto de una pantalla', duenos: ['util.js'],
    define: /const nf\w* = \(n(?:, d = \d)?\) =>\s*(?:nfBase|nfFijo)?\(?n/ },
  // El menú lateral (`app.js`) se dibuja antes de que la base responda, así que no puede leer el nombre del catálogo. Es co-dueño por
  // necesidad —no por comodidad—, y por eso debajo hay una comprobación de que los dos dicen exactamente lo mismo. Esa comprobación es
  // la que habría cazado el 10/11 que la pestaña decía «Datos antropométricos» mientras la fila de la base seguía en «Perimeters».
  { concepto: 'el nombre de los bloques del catálogo', duenos: ['catalogo-definicion.js', 'app.js'],
    define: /'Strength manifestations'|'Anthropometric data'/ },
];

for (const { concepto, duenos, define } of CONCEPTOS) {
  // El dueño tiene que definirlo de verdad: si la expresión dejó de casar con su propio dueño, la prueba estaría pasando sin mirar nada.
  const loDefine = duenos.filter((d) => define.test(CODIGO[d] ?? ''));
  check(`«${concepto}»: su dueño lo define`, loDefine.length > 0, `ninguno de ${duenos.join(', ')} casa — la expresión se ha quedado vieja`);
  const intrusos = FICHEROS.filter((f) => !duenos.includes(f) && define.test(CODIGO[f]));
  check(`«${concepto}»: nadie más lo define`, intrusos.length === 0, `${intrusos.join(', ')} → impórtalo de ${duenos.join(' o ')}`);
}

// ---------- Donde hay dos dueños por necesidad, se comprueba que no divierjan ----------
{
  const semilla = Object.fromEntries([...CODIGO['catalogo-definicion.js'].matchAll(/\{ key: '(\w+)', name: '([^']+)' \}/g)].map((m) => [m[1], m[2]]));
  const menu = Object.fromEntries([...CODIGO['app.js'].matchAll(/\{ id: '(fuerza|perimetros|nme)', label: '([^']+)' \}/g)].map((m) => [m[1], m[2]]));
  check('la semilla del catálogo declara los tres bloques', Object.keys(semilla).length === 3, JSON.stringify(semilla));
  check('el menú lateral nombra los tres bloques', Object.keys(menu).length === 3, JSON.stringify(menu));
  const difieren = Object.keys(menu).filter((k) => semilla[k] !== menu[k]);
  check('el menú y el catálogo llaman igual a cada bloque', difieren.length === 0,
    difieren.map((k) => `${k}: menú «${menu[k]}» ≠ catálogo «${semilla[k]}»`).join(' | '));
}

// El registro tiene que seguir vivo: si alguien lo vacía o lo deja sin dueños, esta prueba pasaría sin comprobar nada.
check('el registro de conceptos no está vacío', CONCEPTOS.length >= 12, String(CONCEPTOS.length));
check('todos los dueños existen', CONCEPTOS.every((c) => c.duenos.every((d) => CODIGO[d] !== undefined)),
  CONCEPTOS.flatMap((c) => c.duenos).filter((d) => CODIGO[d] === undefined).join(', '));
// Autoprueba del método: un fichero inventado que copia la tabla de bases tiene que salir señalado.
{
  const falso = "const BASES = [['last', 'Latest'], ['pa', 'Personal Average']];";
  check('el método detecta una copia nueva de un concepto', CONCEPTOS.find((c) => c.concepto === 'la tabla de bases del jugador').define.test(falso));
}

console.log(failed ? `\n${failed} FALLOS` : '\nTodo correcto');
process.exit(failed ? 1 : 0);
