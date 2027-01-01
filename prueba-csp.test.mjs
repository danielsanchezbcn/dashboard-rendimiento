// prueba-csp.test.mjs — trinquete de la Content-Security-Policy (31/12/2026).
//
// La CSP es una regla dura de Dani: «default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'none'», sin
// eval, y no se relaja ni para medir. El problema es que una CSP no avisa cuando se afloja: se afloja y todo sigue funcionando, mejor incluso,
// porque deja pasar lo que antes bloqueaba. Nadie se entera hasta que algo que no debía poder salir a la red sale.
//
// Por eso esto no comprueba «que haya una CSP», sino que CADA página lleva EXACTAMENTE la que está escrita aquí. Cambiarla obliga a cambiar
// también este fichero, que es justo el momento en que alguien tiene que pararse a pensar si la relajación está justificada.
//
// Hallazgos de la auditoría del 31/12/2026 que lo motivan:
//   · `comprobar.html` era la única página SIN ninguna CSP, porque llevaba el script y el estilo en línea y `'self'` los habría bloqueado. Se
//     sacaron a `comprobar.js` y `comprobar.css` y ya lleva la misma que el dashboard.
//   · `angulos.html` corre con reglas más flojas, y las necesita: Tesseract compila WebAssembly, arranca su worker desde un blob y pide su
//     modelo por red. Cada relajación queda aquí escrita con su motivo, de modo que una quinta no puede colarse sin que esto falle.

import { readFileSync, readdirSync } from 'node:fs';

let fails = 0;
const check = (n, ok, d = '') => { console.log(`${ok ? 'OK  ' : 'FAIL'} ${n}${ok || !d ? '' : ` → ${d}`}`); if (!ok) fails++; };

const lee = (f) => readFileSync(new URL('./' + f, import.meta.url), 'utf8');
const cspDe = (html) => {
  const m = /<meta\s+http-equiv="Content-Security-Policy"\s+content="([^"]*)"/i.exec(html);
  if (!m) return null;
  return Object.fromEntries(m[1].split(';').map((d) => d.trim()).filter(Boolean)
    .map((d) => { const [k, ...v] = d.split(/\s+/); return [k, v.join(' ')]; }));
};

// La política del dashboard. Las tres páginas que no hacen OCR llevan esta y nada más.
const DASHBOARD = {
  'default-src': "'none'", 'script-src': "'self'", 'style-src': "'self'",
  'img-src': "'self' data:", 'font-src': "'self'", 'connect-src': "'none'",
  'base-uri': "'none'", 'form-action': "'none'",
};

// `angulos.html`: las cuatro relajaciones que el OCR necesita, cada una con su motivo. Ninguna más.
const ANGULOS = {
  ...DASHBOARD,
  'script-src': "'self' 'wasm-unsafe-eval'",   // Tesseract compila WebAssembly; sin esto el OCR no arranca
  'style-src-attr': "'unsafe-inline'",         // la herramienta coloca elementos con el atributo style
  'img-src': "'self' data: blob:",             // las fotos y los recortes del canvas son blobs
  'connect-src': "'self'",                     // Tesseract pide su modelo; solo a su propio origen, nunca fuera
  'worker-src': "'self' blob:",                // Tesseract arranca su worker desde un blob
};   // sin `frame-src`: cae en `default-src 'none'`, que es más estricto. No se añade por simetría con index.html.

const ESPERADO = {
  'index.html': { ...DASHBOARD, 'frame-src': "'self'" },
  'comprobar.html': DASHBOARD,
  'angulos.html': ANGULOS,
  'angulos-pruebas.html': null,   // se rellena abajo con la que tenga, si la tiene
};

// Toda página .html del proyecto tiene que estar contemplada aquí: una nueva sin entrada hace fallar esto, que es lo que se quiere.
const paginas = readdirSync(new URL('./', import.meta.url)).filter((f) => f.endsWith('.html')).sort();
for (const f of paginas) {
  if (!(f in ESPERADO)) { check(`«${f}» está contemplada en el trinquete de CSP`, false, 'página nueva: añade su política aquí y piensa qué necesita de verdad'); continue; }
  const csp = cspDe(lee(f));
  check(`«${f}» declara una Content-Security-Policy`, csp !== null, 'ninguna página puede ir sin ella');
  if (!csp) continue;
  const esperado = ESPERADO[f];
  if (!esperado) { check(`«${f}» tiene política (no se fija cuál: es una página de pruebas)`, true); continue; }
  for (const [k, v] of Object.entries(esperado)) check(`«${f}» · ${k} = ${v}`, csp[k] === v, `está «${csp[k] ?? '(ausente)'}»`);
  for (const k of Object.keys(csp)) if (!(k in esperado)) check(`«${f}» no añade directivas sin declarar`, false, `sobra «${k} ${csp[k]}»`);
}

// Lo que ninguna página puede hacer, diga lo que diga su lista de directivas.
for (const f of paginas) {
  const csp = cspDe(lee(f));
  if (!csp) continue;
  const todo = Object.values(csp).join(' ');
  check(`«${f}» no permite 'unsafe-eval'`, !/'unsafe-eval'/.test(todo), 'wasm-unsafe-eval sí, eval de JavaScript no');
  check(`«${f}» no permite scripts en línea`, !/'unsafe-inline'/.test(csp['script-src'] ?? ''), csp['script-src'] ?? '');
  check(`«${f}» no abre la red a dominios de fuera`, !/https?:/.test(csp['connect-src'] ?? ''), csp['connect-src'] ?? '');
}

// Y que no vuelva a aparecer un script o un estilo en línea, que es lo que dejó a `comprobar.html` sin política durante meses.
for (const f of paginas) {
  // Los comentarios HTML se quitan primero: `angulos.html` explica su propio montaje nombrando «<script src>» dentro de un comentario, y sin
  // esto el trinquete lo tomaba por un script en línea. Una prueba que da falsos positivos se acaba ignorando, que es peor que no tenerla.
  const html = lee(f).replace(/<!--[\s\S]*?-->/g, '');
  check(`«${f}» no lleva <script> en línea`, !/<script(?![^>]*\ssrc=)[^>]*>\s*\S/.test(html), 'un script en línea no pasa script-src \'self\'');
  check(`«${f}» no lleva <style> en línea`, !/<style[^>]*>\s*\S/.test(html), 'un estilo en línea no pasa style-src \'self\'');
}

console.log(fails ? `\n${fails} fallo(s)` : '\nTodo correcto');
process.exit(fails ? 1 : 0);
