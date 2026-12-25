// prueba-paleta.test.mjs (22/12/2026) — LOS DOS SITIOS DONDE VIVE EL COLOR DE UN GRÁFICO NO PUEDEN SEPARARSE.
//
// Por qué hay dos. Un gráfico de lienzo (Chart.js) no puede leer una variable CSS: el color le llega como texto desde JavaScript, y por
// eso está en `colores.js`. Un gráfico SVG pintado con clases sí la lee, y al exportarlo a PNG `copiar.js` copia el estilo ya calculado,
// así que viaja bien; por eso está en `style.css`. Los dos caminos hacen falta. Lo que no puede pasar es que alguien cambie uno y se
// olvide del otro: ese es el fallo que ya tuvo este dashboard con el radar, que llevaba #fec900 escrito a mano y se habría quedado con
// el amarillo viejo sin que nadie se enterase.
//
// Esta prueba lee la hoja de estilos de verdad y la compara valor a valor con la paleta. Si fallan, dicen QUÉ color y DÓNDE.
import { readFileSync } from 'node:fs';
import { PALETAS, BANDAS_HEX, FV, PAL, BANDA_HEX, setModoGraficos, modoGraficos } from './colores.js';

let fails = 0;
const check = (n, ok, extra = '') => { console.log(`${ok ? 'OK  ' : 'FAIL'} ${n}${extra ? ' ' + extra : ''}`); if (!ok) fails++; };

const css = readFileSync(new URL('./style.css', import.meta.url), 'utf8');
const norm = (v) => String(v).trim().toLowerCase().replace(/\s+/g, '');

// ---- El bloque del modo blanco: se busca por su selector, no por número de línea.
const bloque = (() => {
  const i = css.indexOf('html.graficos-claros .scatter');
  if (i < 0) return null;
  const j = css.indexOf('}', i);
  return j < 0 ? null : css.slice(i, j);
})();
check('la hoja tiene el bloque del modo blanco de los gráficos', !!bloque);

const varDe = (nombre) => {
  const m = new RegExp(`${nombre}\\s*:\\s*([^;]+);`).exec(bloque ?? '');
  return m ? norm(m[1]) : null;
};

if (bloque) {
  const B = PALETAS.blanco;
  const pares = [['--text', B.texto], ['--bg', B.fondo], ['--surface', B.fondo], ['--side-l', B.izq], ['--side-r', B.der], ['--muted', B.muted], ['--line', B.rejilla]];
  for (const [v, esperado] of pares) check(`modo blanco: ${v} coincide con colores.js`, varDe(v) === norm(esperado), `${varDe(v)} vs ${norm(esperado)}`);
  const bandas = ['rojo', 'naranja', 'amarillo-suave', 'amarillo', 'verde-suave', 'verde'];
  bandas.forEach((k, i) => check(`modo blanco: --b${i + 1} es la banda «${k}»`, varDe(`--b${i + 1}`) === norm(BANDAS_HEX.blanco[k]), `${varDe(`--b${i + 1}`)} vs ${norm(BANDAS_HEX.blanco[k])}`));
}

// ---- El modo negro: los lados ya estaban en la hoja desde noviembre y siguen siendo los de los informes VALD.
{
  const m = /--side-l:\s*([^;]+);\s*--side-r:\s*([^;]+);/.exec(css);
  check('modo negro: --side-l y --side-r siguen siendo el azul y el naranja de colores.js',
    !!m && norm(m[1]) === norm(PALETAS.negro.izq) && norm(m[2]) === norm(PALETAS.negro.der), m ? `${m[1].trim()} / ${m[2].trim()}` : 'no están');
}

// ---- Las dos paletas describen exactamente los mismos conceptos. Un color que exista solo en un modo es un gráfico que se rompe al cambiar.
{
  const a = Object.keys(PALETAS.negro).sort().join(','), b = Object.keys(PALETAS.blanco).sort().join(',');
  check('las dos paletas tienen las mismas claves', a === b, a === b ? '' : `negro: ${a} · blanco: ${b}`);
  const ba = Object.keys(BANDAS_HEX.negro).sort().join(','), bb = Object.keys(BANDAS_HEX.blanco).sort().join(',');
  check('las dos rampas de banda tienen las mismas claves', ba === bb);
  check('las seis bandas del modo blanco son seis colores DISTINTOS (si no, deja de haber seis niveles)',
    new Set(Object.values(BANDAS_HEX.blanco)).size === 6, Object.values(BANDAS_HEX.blanco).join(' '));
}

// ---- Legibilidad sobre papel: lo que se imprime tiene que verse. Contraste mínimo 3:1 contra el blanco (criterio de gráficos de WCAG).
{
  const lum = (hex) => {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const contraste = (hex) => 1.05 / (lum(hex) + 0.05);
  const solidos = Object.entries(PALETAS.blanco).filter(([, v]) => /^#[0-9a-f]{6}$/i.test(v) && v.toLowerCase() !== '#ffffff');
  const flojos = solidos.filter(([, v]) => contraste(v) < 3);
  check('modo blanco: todos los colores sólidos llegan a 3:1 sobre papel blanco', flojos.length === 0, flojos.map(([k, v]) => `${k} ${v} = ${contraste(v).toFixed(1)}:1`).join(' · '));
  const flojasB = Object.entries(BANDAS_HEX.blanco).filter(([, v]) => contraste(v) < 3);
  check('modo blanco: las seis bandas llegan a 3:1 sobre papel blanco', flojasB.length === 0, flojasB.map(([k, v]) => `${k} ${v} = ${contraste(v).toFixed(1)}:1`).join(' · '));
}

// ---- PAL lee el modo activo. Es la razón de ser del Proxy: una copia tomada al importar se quedaría congelada.
{
  const antes = modoGraficos();
  check('al arrancar, el modo es negro', antes === 'negro');
  const amarilloNegro = PAL.laLiga, bandaNegro = BANDA_HEX.rojo;
  setModoGraficos('blanco');
  check('PAL cambia de verdad al pasar a blanco', PAL.laLiga === PALETAS.blanco.laLiga && PAL.laLiga !== amarilloNegro, `${amarilloNegro} → ${PAL.laLiga}`);
  check('BANDA_HEX cambia de verdad al pasar a blanco', BANDA_HEX.rojo === BANDAS_HEX.blanco.rojo && BANDA_HEX.rojo !== bandaNegro);
  check('un valor que no existe sigue siendo undefined y no revienta', PAL.inventado === undefined);
  setModoGraficos('cualquier-cosa');
  check('un modo desconocido cae en negro, no en indefinido', modoGraficos() === 'negro' && PAL.laLiga === amarilloNegro);
  setModoGraficos(antes);
}

// ---- Nadie vuelve a escribir un color a mano en un gráfico. Esto es lo que cazó el radar.
{
  const UNIFICADOS = ['pages-radar.js', 'pages-composite.js', 'pages-evolucion.js', 'pages-asociaciones.js', 'pages-relaciones.js', 'vista-percentiles.js', 'pages-cohen.js', 'pages-fv.js'];
  for (const f of UNIFICADOS) {
    // Se quitan los comentarios antes de mirar: un comentario que NOMBRA el color viejo («antes ponía #fec900») es documentación de por
    // qué se quitó, no un color escrito a mano. Si no se quitan, esta prueba prohíbe explicar sus propios hallazgos.
    const src = readFileSync(new URL('./' + f, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1');
    const hex = [...src.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0]).filter((h) => !/^#[0-9a-fA-F]{1,2}$/.test(h));
    check(`${f} no escribe ningún color a mano`, hex.length === 0, hex.join(' '));
  }
}

// ---- Los cuadros de LIENZO tienen que volver a dibujarse al cambiar de modo. Es el fallo que se coló en el primer intento: Chart.js
// guarda los colores DENTRO de la configuración con la que se creó, así que un cambio de CSS no le llega. Si alguien quita esa
// dependencia del efecto, el gráfico se queda con el texto blanco sobre fondo blanco y desaparece sin dar ningún error.
{
  // 24/12/2026: el componente de lienzo salió de 'pages-evolucion.js' a 'grafico-config.js' al repartir aquel fichero. El guardia sigue al código.
  for (const f of ['grafico-config.js', 'pages-fv.js']) {
    const src = readFileSync(new URL('./' + f, import.meta.url), 'utf8');
    check(`${f}: el gráfico de lienzo se reconstruye cuando cambia el modo de color`, /modoGraficos\(\)\s*\]/.test(src));
  }
}

// ---- La paleta del perfil carga-velocidad: cinco sesiones distinguibles entre sí en los dos modos.
{
  for (const modo of ['negro', 'blanco']) {
    check(`perfil F-V (${modo}): las cinco series son cinco colores distintos`, new Set(FV[modo].serie).size === 5, FV[modo].serie.join(' '));
  }
  check('perfil F-V: las dos versiones tienen los mismos conceptos', Object.keys(FV.negro).sort().join() === Object.keys(FV.blanco).sort().join());
}

console.log(fails ? `\n${fails} fallo(s)` : '\nTodo correcto');
process.exit(fails ? 1 : 0);
