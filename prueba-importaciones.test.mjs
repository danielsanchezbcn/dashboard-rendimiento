// Detecta nombres exportados por otros módulos de la aplicación que se usan en un archivo sin importarlos ni definirlos (error que solo salta al ejecutar).
import fs from 'node:fs';
const files = fs.readdirSync('.').filter((f) => f.endsWith('.js') && !/^(libs|libs-fuente)\.js$/.test(f));
const src = Object.fromEntries(files.map((f) => [f, fs.readFileSync(f, 'utf8').replace(/\/\/.*$/gm, '').replace(/`(?:[^`\\]|\\.)*`/gs, (m) => m)]));
const exportsOf = {};
for (const f of files) for (const m of src[f].matchAll(/export\s+(?:async\s+)?(?:function\*?|const|let|class)\s+([A-Za-z_$][\w$]*)/g)) (exportsOf[m[1]] ??= []).push(f);
const problems = [];
for (const f of files) {
  const s = src[f];
  const imported = new Set([...s.matchAll(/import\s*\{([^}]*)\}\s*from/g)].flatMap((m) => m[1].split(',').map((x) => x.trim().split(/\s+as\s+/).pop()).filter(Boolean)));
  for (const [name, owners] of Object.entries(exportsOf)) {
    if (name.length < 5 || owners.includes(f) || imported.has(name)) continue;
    const declared = new RegExp(`\\b(?:const|let|var|function|class)\\s+${name.replace(/\$/g, '\\$')}\\b|[\\(,]\\s*${name.replace(/\$/g, '\\$')}\\s*[,)=]|\\{[^}]*\\b${name.replace(/\$/g, '\\$')}\\b[^}]*\\}\\s*=`).test(s);
    if (declared) continue;
    if (new RegExp(`(?<![\\w$.'"#/-])${name.replace(/\$/g, '\\$')}\\s*\\(`).test(s) || new RegExp(`<\\$\\{${name}\\}`).test(s)) problems.push(`${f} usa ${name} (de ${owners.join(', ')}) sin importarlo`);
  }
}
console.log((problems.length ? 'FAIL ' : 'OK   ') + 'ningún módulo usa funciones exportadas de otro sin importarlas' + (problems.length ? ': ' + problems.join(' ; ') : ''));

// 3/12/2026 — espacios que se traga el salto de línea. En las plantillas `html` de htm, cortar la línea JUSTO detrás de una etiqueta de cierre en
// línea (</strong>, </em>, </a>…) y seguir con una palabra en la siguiente deja el texto PEGADO: se vio en una captura, «su magnitudcon las
// bandas». No lo detecta ninguna comprobación de sintaxis, porque el código es válido; solo se ve leyendo la pantalla. La regla es simple: si una
// línea acaba en una de esas etiquetas y la siguiente empieza por una palabra, falta un espacio.
// Solo en los ficheros que usan htm (`html` de libs.js). En una cadena de HTML normal, un salto de línea SÍ cuenta como espacio al renderizar,
// así que ahí no hay nada que arreglar: el fichero de los ángulos, por ejemplo, construye HTML a mano y está bien como está.
// 4/12/2026: la regla miraba UN SOLO SENTIDO del corte —etiqueta al final de la línea, palabra al principio de la siguiente— y por eso dejó pasar
// «de la plantilla,<strong>MOD HIGH</strong>», que es el corte CONTRARIO: palabra al final y etiqueta al principio. Lo vio una captura de pantalla,
// no la prueba. htm se come el espacio en los dos sentidos, así que ahora se comprueban los dos.
const CIERRA_EN_LINEA = /<\/(strong|em|b|i|a|abbr|small|span|code|tspan)>\s*$/;
const ABRE_EN_LINEA = /^<(strong|em|b|i|a|abbr|small|span|code|tspan)[\s>]/;
const PALABRA = /[A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9,.;:)»!?]$/;
const EMPIEZA_PALABRA = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ(«¡¿0-9]/;
const pegados = [];
for (const f of files) {
  const crudo = fs.readFileSync(f, 'utf8');
  if (!/import\s*\{[^}]*\bhtml\b[^}]*\}\s*from\s*'\.\/libs\.js'/.test(crudo)) continue;
  const lineas = crudo.split('\n');
  for (let i = 0; i < lineas.length - 1; i++) {
    const a = lineas[i], b = lineas[i + 1].trim();
    const corta = (
      // …</strong>\n  palabra
      (CIERRA_EN_LINEA.test(a) && EMPIEZA_PALABRA.test(b))
      // …palabra\n  <strong>…   ← el que faltaba
      || (PALABRA.test(a.trimEnd()) && ABRE_EN_LINEA.test(b))
    );
    if (corta) pegados.push(`${f}:${i + 1} «…${a.trim().slice(-30)}» + «${b.slice(0, 30)}…»`);
  }
}
console.log((pegados.length ? 'FAIL ' : 'OK   ') + 'ningún texto se queda pegado por cortar la línea detrás de una etiqueta en línea' + (pegados.length ? ': ' + pegados.join(' ; ') : ''));

// 4/12/2026 — Una variable CSS que no existe NO da error: `var(--fondo)` simplemente no pinta nada, y el cuadro se queda sin fondo ni borde. Pasó al
// escribir el visor de las metáforas visuales, con `--linea`, `--texto` y `--fondo` en vez de `--line`, `--text` y `--surface`, y lo vio una captura
// de pantalla, no la red de pruebas. Esto lo caza sin mirar: toda variable que se usa tiene que estar definida en la propia hoja.
const css = fs.readFileSync('style.css', 'utf8');
const definidas = new Set([...css.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]));
const huerfanas = [...new Set([...css.matchAll(/var\(\s*(--[\w-]+)/g)].map((m) => m[1]))].filter((v) => !definidas.has(v));
console.log((huerfanas.length ? 'FAIL ' : 'OK   ') + 'toda variable CSS que se usa está definida en la hoja' + (huerfanas.length ? ': ' + huerfanas.join(' ') : ''));

// 5/12/2026 — LA ESCALA DE LETRA DE LOS CUADROS, EN UN SOLO SITIO. El usuario pidió unificar la letra de todos los gráficos de Team-Wide y
// señaló el ranking como el correcto. El ranking era el correcto por un motivo estructural: era el único que NO llevaba el tamaño escrito dentro
// del SVG. Los otros tres lo llevaban a mano y por eso había cinco tamaños distintos (9, 9,5, 10, 10,5 y 11 px) para los mismos tres papeles.
// Esto impide que vuelva a entrar un tamaño a mano en el código de los cuadros, que es por donde se desharía la unificación.
const CUADROS = 'pages-asociaciones.js';
const codigo = fs.readFileSync(CUADROS, 'utf8');
const aMano = [...codigo.matchAll(/font-size\s*=\s*["'][^"']+["']/g)].map((m) => m[0]);
console.log((aMano.length ? 'FAIL ' : 'OK   ') + `ningún cuadro de Team-Wide escribe el tamaño de letra a mano (${CUADROS})` + (aMano.length ? ': ' + aMano.join(' ; ') : ''));
const ESCALA = ['--g-etiqueta', '--g-valor', '--g-eje', '--g-rotulo'];
const faltan = ESCALA.filter((v) => !new RegExp(`${v}\\s*:\\s*[\\d.]+px`).test(css));
console.log((faltan.length ? 'FAIL ' : 'OK   ') + 'la escala de letra de los cuadros está definida en la hoja' + (faltan.length ? ': faltan ' + faltan.join(', ') : ''));

process.exit(problems.length || pegados.length || huerfanas.length || aMano.length || faltan.length ? 1 : 0);
