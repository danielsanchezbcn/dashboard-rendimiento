// generar-manifiesto.mjs — regenera `manifiesto.json`, la lista con la que `comprobar.html` verifica lo publicado.
// Uso:  node generar-manifiesto.mjs            (toma la versión de db.js)
//       node generar-manifiesto.mjs 10i-0.12.0 (fuerza una versión)
// Dos listas:
//   · "archivos": huella SHA-256 (16 primeros caracteres) y tamaño. Todo el código publicable.
//   · "grandes":  solo tamaño, porque medir su huella obligaría a descargar ~19 MB cada vez que se abre `comprobar.html`.
//                 `bytes: null` = no hay tamaño de referencia (el modelo de IA lo sube el usuario a mano).
// `prueba-manifiesto.test.mjs` comprueba que el resultado está al día y que no se queda ningún archivo fuera, e IMPORTA de aquí la regla de
// qué se publica: el 24/12/2026 esa regla estaba escrita dos veces, aquí y allí, y al añadir un archivo nuevo solo se cambió una. La prueba
// falló por una discrepancia entre dos copias de la misma lista, que es el fallo que este dashboard lleva todo el mes persiguiendo. Por eso
// este archivo exporta `noSePublica` y solo genera el manifiesto cuando se le llama directamente, no cuando alguien lo importa.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { APP_VERSION } from './db.js';
import { IMAGENES } from './metaforas.js';

const version = process.argv[2] || APP_VERSION;

const GRANDES = [
  { a: 'pose_landmarker_full.task', para: 'la detección automática de puntos en las fotos (Jurdan y AKET)' },
  { a: 'vision_wasm_internal.wasm', para: 'la detección automática de puntos' },
  { a: 'vision_wasm_nosimd_internal.wasm', para: 'la detección automática en navegadores sin SIMD' },
  { a: 'eng.traineddata.gz', para: 'el OCR de las fotos de antropometría' },
];

// 11/12/2026: entran `woff2` y `txt` porque la tipografía Barlow Condensed se publica con la aplicación. Si no estuvieran en el manifiesto,
// `comprobar.html` no avisaría de que falta subirlas y el dashboard caería a Arial Narrow sin decir por qué.
// No se publican: se generan al construir `libs.js`, o solo sirven para desarrollar.
// 24/12/2026: `idioma-deteccion.mjs` tampoco se publica. Es el detector de español que comparten los dos guardias de idioma, y no lo
// importa ninguna pantalla: vive aquí y no en `prueba-` porque no es una prueba, es la biblioteca que usan dos.
const noSePublica = (f) => ['libs-fuente.js', 'fflate-sync.js', 'package.json', 'package-lock.json', 'manifiesto.json', 'generar-manifiesto.mjs', 'idioma-deteccion.mjs', 'idioma-deuda.mjs'].includes(f)
  || /^prueba-|\.(md|cjs)$/.test(f) || /^(dump-stores|probe-)/.test(f);

// Las metáforas visuales del COMPOSITE (4/12/2026) van a «grandes»: son ~6,8 MB de imágenes, así que comprobar su huella obligaría a descargarlas
// enteras cada vez que se abre `comprobar.html`. Con el tamaño basta para detectar lo que de verdad pasa, que es que un archivo no se haya subido.
// La lista sale de `metaforas.js`, que es la única fuente: añadir una imagen allí la mete aquí sola.
for (const im of IMAGENES) GRANDES.push({ a: im.archivo, para: `la metáfora visual «${im.titulo}» de ${im.grupoTitulo}` });

const grandesSet = new Set(GRANDES.map((g) => g.a));
const nombres = readdirSync('.')
  .filter((f) => statSync(f).isFile() && /\.(js|mjs|css|html|json|wasm|gz|task|woff2|txt)$/.test(f) && !noSePublica(f) && !grandesSet.has(f))
  .sort();

const archivos = {};
for (const n of nombres) {
  const buf = readFileSync('./' + n);
  archivos[n] = { bytes: buf.length, sha: createHash('sha256').update(buf).digest('hex').slice(0, 16) };
}
const grandes = GRANDES.map((g) => ({ a: g.a, bytes: existsSync('./' + g.a) ? statSync('./' + g.a).size : null, para: g.para }));

const txt = '{\n"version": ' + JSON.stringify(version) + ',\n"archivos": {\n'
  + nombres.map((n) => JSON.stringify(n) + ': {\n"bytes": ' + archivos[n].bytes + ',\n"sha": "' + archivos[n].sha + '"\n}').join(',\n')
  + '\n},\n"grandes": [\n' + grandes.map((g) => JSON.stringify(g)).join(',\n') + '\n]\n}\n';

const antes = existsSync('./manifiesto.json') ? JSON.parse(readFileSync('./manifiesto.json', 'utf8')) : { archivos: {} };
// Escribir y contar solo cuando se llama a este archivo directamente. Si lo IMPORTA una prueba (para reusar `noSePublica`), no debe
// tocar `manifiesto.json` ni escribir nada por la consola: una prueba que regenera lo que está comprobando no comprueba nada.
if (process.argv[1] && process.argv[1].endsWith('generar-manifiesto.mjs')) {
  writeFileSync('./manifiesto.json', txt);
  const nuevos = nombres.filter((n) => !antes.archivos[n]);
  const cambiados = nombres.filter((n) => antes.archivos[n] && antes.archivos[n].sha !== archivos[n].sha);
  console.log(`manifiesto.json · versión ${version} · ${nombres.length} archivos con huella · ${grandes.length} grandes`);
  console.log('nuevos:', nuevos.join(' ') || '(ninguno)');
  console.log('cambiados:', cambiados.join(' ') || '(ninguno)');
  console.log('grandes:', grandes.map((g) => g.a + ' = ' + (g.bytes ?? 'sin referencia')).join(' · '));
}

export { noSePublica };
