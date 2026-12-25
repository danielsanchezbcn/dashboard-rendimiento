// ¿ESTÁ CIEGO EL GUARDIA? Esta prueba no busca español: busca puntos ciegos en quien lo busca.
//
// POR QUÉ EXISTE. El 24/12/2026 el control de idioma acumuló cinco agujeros en una jornada. Los cuatro primeros se encontraron por casualidad,
// traduciendo: alguien leía una pantalla y veía una palabra en español que la prueba daba por limpia. El quinto se encontró con esto, que es lo
// que había que haber hecho desde el principio: PLANTAR una frase española en cada posición en la que esta interfaz pinta texto y comprobar que
// el guardia la caza. Una prueba que no se sabe si mira algo no sirve de nada, y hasta ese día no se sabía.
//
// Uso:  node prueba-mutacion-idioma.mjs pages-ajustes.js pages-asociaciones.js ...
// Se le pasan los ficheros ya traducidos. Por cada uno planta la frase en las ocho formas de abajo, ejecuta el guardia sobre una COPIA en /tmp y
// dice si la cazó. No modifica nada del repositorio.
//
// CÓMO LEER SUS RESULTADOS. «no aplica» significa que ese fichero no tiene ese patrón, y no es un fallo. «CIEGO» sí lo es, y antes de darlo por
// bueno hay que mirar DÓNDE cayó la frase: una frase plantada delante de una comilla invertida no la ve el usuario tampoco, así que marcarla
// sería un falso positivo del arnés. Eso pasó la primera vez que se corrió, y por eso el caso de la auto-cerrada exige que detrás venga la
// etiqueta que cierra.
//
// Su hermano es la autoprueba que lleva dentro `prueba-navegador-idioma.cjs`, que hace lo mismo con el guardia del DOM: planta la frase en la
// pantalla viva en las seis formas en que se pinta texto. Los dos guardias tienen que poder demostrar que miran.

// Prueba de MUTACIÓN del guardia de idioma: planta una frase española en cada fichero ya traducido, en cada
// posición donde el usuario ve texto, y comprueba que el guardia la caza. Si no la caza, hay otro punto ciego.
// No toca los ficheros: trabaja sobre una copia en /tmp.
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, readdirSync } from 'node:fs';
import { execSync } from 'node:child_process';

const FRASE = 'Esta frase está en español y no debería pasar';
// Cada forma en la que este código pinta texto visible. Si el guardia es ciego a alguna, se verá aquí.
const FORMAS = {
  'texto entre etiquetas': (f) => f.replace(/<p class="muted">/, `<p class="muted">${FRASE} `),
  // La posición REALISTA: detrás de una auto-cerrada y DELANTE de la etiqueta que cierra. Plantarla delante de una
  // comilla invertida no probaba nada: ahí el usuario tampoco vería el texto.
  'detrás de auto-cerrada': (f) => f.replace(/\/>(\s*)</, `/> ${FRASE} $1<`),
  'atributo title': (f) => f.replace(/<p class="muted">/, `<p class="muted" title="${FRASE}">`),
  'dentro de ternario': (f) => f.replace(/<p class="muted">/, `<p class="muted">\${1 ? '${FRASE}' : ''}`),
  'cuerpo de Desplegable': (f) => f.replace(/<\$\{Desplegable\}([^>]*)>/, `<\${Desplegable}$1><p>${FRASE}</p>`),
  'cuerpo de details.notas': (f) => f.replace(/<\/summary>/, `</summary><p>${FRASE}</p>`),
  'celda de tabla': (f) => f.replace(/<td class="num">/, `<td class="num">${FRASE} `),
  'cabecera de tabla': (f) => f.replace(/<th scope="col">/, `<th scope="col">${FRASE} `),
};

const DIR = '/tmp/mut';
// Sin argumentos muta TODOS los ficheros que el guardia da por traducidos, leyendo la misma lista que él usa. Así el arnés no puede quedarse
// comprobando una lista vieja mientras el guardia protege otra: el 24/12/2026 tres fallos salieron justo de tener la misma lista por duplicado.
const { FICHEROS, PENDIENTES } = await import('./idioma-deuda.mjs');
const FICH = process.argv.length > 2 ? process.argv.slice(2) : FICHEROS.filter((f) => PENDIENTES[f] === undefined);
let fallos = 0;
const ciegos = [];
for (const fichero of FICH) {
  const original = readFileSync(fichero, 'utf8');
  for (const [nombre, muta] of Object.entries(FORMAS)) {
    const mutado = muta(original);
    if (mutado === original) { console.log(`  —    ${fichero} · ${nombre}: no aplica (ese patrón no está en el fichero)`); continue; }
    rmSync(DIR, { recursive: true, force: true }); mkdirSync(DIR, { recursive: true });
    for (const f of readdirSync('.')) if (f.endsWith('.js') || f.endsWith('.mjs')) cpSync(f, `${DIR}/${f}`);
    writeFileSync(`${DIR}/${fichero}`, mutado);
    let salida = '';
    try { salida = execSync('node prueba-idioma.test.mjs 2>&1', { cwd: DIR, encoding: 'utf8' }); }
    catch (e) { salida = (e.stdout ?? '') + (e.stderr ?? ''); }
    const cazada = salida.includes(FRASE) || new RegExp(`FAIL ${fichero.replace('.', '\\.')}`).test(salida);
    console.log(`${cazada ? 'OK  ' : 'CIEGO'} ${fichero} · ${nombre}`);
    if (!cazada) { fallos += 1; ciegos.push(`${fichero} · ${nombre}`); }
  }
}
rmSync(DIR, { recursive: true, force: true });

// PUNTOS CIEGOS CONOCIDOS, al 24/12/2026. No son una excusa: son la medida de lo que el escáner de fuente NO puede ver, puesta por escrito para
// que un punto ciego NUEVO destaque en lugar de perderse entre los viejos.
//
// Los tres salen del mismo sitio: `quitaInterp`, al desenvolver una plantilla que contiene plantillas anidadas, se queda con los trozos entre
// comillas invertidas y pierde el texto que hay ENTRE ellos. Si se pierde o no depende de la profundidad de anidamiento, así que no se arregla
// con otra expresión regular: se arregla cambiando de dónde sale la verdad, y eso ya está hecho — `prueba-navegador-idioma.cjs` lee el DOM
// pintado y no deduce nada. Las dos pantallas afectadas, «Fiabilidad de los tests» y el radar del COMPOSITE, están entre las 27 rutas que ese
// guardia recorre, así que su texto SÍ se vigila; lo que no se vigila es la cuenta por fichero de esos dos.
//
// Para quitar una línea de aquí hay dos caminos: traducir el fichero entero (y entonces deja de importar) o reescribir el extractor con un parser
// de verdad. Lo que no vale es ampliar esta lista sin decir por qué.
const CIEGOS_CONOCIDOS = new Set([
  'pages-fiabilidad.js · detrás de auto-cerrada',
  'pages-fiabilidad.js · celda de tabla',
  'pages-radar.js · celda de tabla',
]);
const nuevos = ciegos.filter((c) => !CIEGOS_CONOCIDOS.has(c));
const arreglados = [...CIEGOS_CONOCIDOS].filter((c) => !ciegos.includes(c));
if (nuevos.length) console.log(`\nPUNTO CIEGO NUEVO (${nuevos.length}):\n  ` + nuevos.join('\n  '));
if (arreglados.length) console.log(`\nYa no están ciegos — bórralos de CIEGOS_CONOCIDOS:\n  ` + arreglados.join('\n  '));
if (!nuevos.length && !arreglados.length) console.log(`\nSin puntos ciegos nuevos (${CIEGOS_CONOCIDOS.size} conocidos y declarados)`);
process.exit(nuevos.length || arreglados.length ? 1 : 0);
