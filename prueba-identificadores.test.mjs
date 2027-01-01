// prueba-identificadores.test.mjs (01/01/2027) — TRINQUETE: NINGÚN FICHERO PUEDE USAR UN NOMBRE QUE NO HA DECLARADO NI IMPORTADO.
//
// Por qué existe. El 01/01/2027 «Team-Wide Analysis» se cayó en el dashboard de Dani con «SIN_DATOS is not defined»:
// vista-plantilla-variable.js usaba una constante que solo estaba declarada dentro de pages-composite.js y que nadie exportaba. Ni las pruebas
// unitarias ni las de navegador lo vieron, porque ese nombre solo se evalúa al abrir una variable con dos lados: una rama que los datos
// sintéticos no tocaban. Un fallo así no se caza visitando pantallas, porque siempre quedará una rama sin visitar; se caza LEYENDO el código.
// Esta prueba lo lee, y lee TODOS los ficheros del dashboard, no solo el que falló.
//
// Cómo. Se usa la regla «no-undef» de ESLint, que es exactamente este problema y está probada por medio mundo, en vez de escribir un analizador
// propio. ESLint es solo herramienta de desarrollo: no viaja en el zip ni se sube a GitHub.
//
// Dos formas de cargar código conviven en el dashboard, y la prueba respeta las dos:
//   · MÓDULOS (index.html y comprobar.html, con type="module"): cada fichero es un mundo cerrado y todo lo de fuera entra por un import.
//   · SCRIPTS CLÁSICOS (angulos.html y angulos-pruebas.html): los ficheros comparten un único ámbito global, así que lo que declara uno está
//     a disposición de los demás de SU MISMA página. La lista de cada familia se lee del propio HTML, de modo que si algún día se añade o se
//     quita un <script src>, la prueba se entera sola.
//
// El número solo puede BAJAR. Si sube, es que se ha colado otro nombre sin declarar.

import { readdirSync, readFileSync } from 'node:fs';
import { Linter } from 'eslint';
import globals from 'globals';

const MAXIMO_NOMBRES_SIN_DECLARAR = 0;

// Librerías de terceros: vienen compiladas o minificadas y no son código nuestro, así que no se juzgan.
const DE_TERCEROS = new Set([
  'libs.js', 'libs-fuente.js', 'fflate-sync.js',
  'ocr-core.js', 'ocr-worker.js', 'ocr-tesseract.js',
  'vision_wasm_internal.js', 'vision_wasm_nosimd_internal.js',
]);

const linter = new Linter();
const delNavegador = { ...globals.browser, ...globals.worker };
const configDe = (sourceType, extra = []) => ({
  languageOptions: {
    ecmaVersion: 2023,
    sourceType,
    globals: { ...delNavegador, ...Object.fromEntries(extra.map((n) => [n, 'readonly'])) },
  },
  rules: { 'no-undef': 'error' },
});

// Las familias de scripts clásicos, leídas de los HTML: los <script src="…"> que NO llevan type="module".
const familias = new Map();
for (const html of readdirSync('.').filter((f) => f.endsWith('.html'))) {
  const texto = readFileSync(html, 'utf8');
  const clasicos = [...texto.matchAll(/<script\b([^>]*)\bsrc="([^"]+\.js)"([^>]*)>/g)]
    .filter((m) => !/type\s*=\s*"module"/.test(m[1] + m[3]))
    .map((m) => m[2])
    .filter((f) => !f.includes('/') && !DE_TERCEROS.has(f));
  if (clasicos.length) familias.set(html, clasicos);
}
const enAlgunaFamilia = new Set([...familias.values()].flat());

// Todo lo demás que corre en el navegador son módulos. Fuera quedan las pruebas y el generador de manifiesto, que corren en Node.
const modulos = readdirSync('.')
  .filter((f) => f.endsWith('.js') && !f.startsWith('prueba-') && !DE_TERCEROS.has(f) && !enAlgunaFamilia.has(f))
  .sort();

const hallazgos = [];
const anotar = (fichero, mensajes, donde) => {
  for (const m of mensajes) {
    if (m.fatal) { hallazgos.push(`${fichero}:${m.line} no se ha podido leer (${m.message})`); continue; }
    if (m.ruleId === 'no-undef') hallazgos.push(`${fichero}:${m.line} ${m.message}${donde ? ` [${donde}]` : ''}`);
  }
};

for (const f of modulos) anotar(f, linter.verify(readFileSync(f, 'utf8'), configDe('module'), f), '');

for (const [html, ficheros] of familias) {
  // Primera pasada: qué declara en su raíz cada fichero de la familia. Eso es lo que los demás de la misma página pueden usar.
  const compartidos = [];
  for (const f of ficheros) {
    linter.verify(readFileSync(f, 'utf8'), configDe('script'), f);
    const global = linter.getSourceCode()?.scopeManager?.globalScope;
    for (const v of global?.variables ?? []) if (v.defs.length) compartidos.push(v.name);
  }
  // Segunda pasada: ahora sí, con el ámbito compartido de esa página.
  for (const f of ficheros) anotar(f, linter.verify(readFileSync(f, 'utf8'), configDe('script', compartidos), f), html);
}

let fallos = 0;
const comprobar = (texto, ok, detalle = '') => {
  if (ok) { return; }
  fallos += 1;
  console.log(`FAIL  ${texto}${detalle ? ` · ${detalle}` : ''}`);
};

comprobar('Se han leído los módulos del dashboard', modulos.length > 50, `${modulos.length} módulos`);
comprobar('Se han leído las familias de scripts clásicos', familias.size >= 2, `${familias.size} familias`);
comprobar(
  `Ningún fichero usa un nombre sin declarar (máximo permitido ${MAXIMO_NOMBRES_SIN_DECLARAR})`,
  hallazgos.length <= MAXIMO_NOMBRES_SIN_DECLARAR,
  `${hallazgos.length} hallazgos:\n      ${hallazgos.join('\n      ')}`,
);
// El trinquete solo baja: si el número real es menor que el máximo, hay que bajar el máximo en el mismo cambio.
comprobar(
  'El máximo del trinquete está al día (si han bajado los hallazgos, baja el número en este fichero)',
  hallazgos.length >= MAXIMO_NOMBRES_SIN_DECLARAR,
  `hallazgos ${hallazgos.length} < máximo ${MAXIMO_NOMBRES_SIN_DECLARAR}`,
);

if (fallos) { console.log(`\n${fallos} fallo(s) en prueba-identificadores`); process.exit(1); }
console.log(`OK prueba-identificadores · ${modulos.length} módulos y ${familias.size} familias de scripts, ${hallazgos.length} nombres sin declarar`);
