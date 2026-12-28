// prueba-reglas-permanentes.test.mjs — las reglas que estaban escritas y no vigiladas (27/12/2026).
//
// POR QUÉ EXISTE ESTE FICHERO.
//
// El 27/12/2026 Dani señaló algo que no admite réplica: él no programa, así que no puede depender de él que las decisiones de ingeniería se
// respeten. Ese mismo día se incumplió una regla de arquitectura que llevaba escrita desde el 22/12 y no falló nada, porque nada la miraba.
//
// Así que se repasó `DECISIONES.md` entero —242 decisiones— buscando las que son INVARIANTES: reglas que tienen que seguir siendo verdad para
// siempre y que pueden dejar de cumplirse en silencio. La mayoría ya tenían prueba. Las de aquí no tenían ninguna.
//
// El criterio para entrar: que se pueda comprobar leyendo el código, y que su incumplimiento no haga fallar nada más. Las decisiones que son
// historia de lo que se construyó («el 10/11 se añadió tal pantalla») no entran: no pueden regresar.
import { readFileSync, readdirSync, statSync } from 'node:fs';

let failed = 0;
const check = (nombre, ok, detalle = '') => { console.log(`${ok ? 'OK  ' : 'FAIL'} ${nombre}${ok || !detalle ? '' : ` → ${detalle}`}`); if (!ok) failed++; };
const lee = (f) => readFileSync(f, 'utf8');
const propios = readdirSync('.').filter((f) => f.endsWith('.js'));

// ---------- Estructura plana (fase 1b): todo en la raíz, sin carpetas ----------
//
// No es una preferencia de orden: es la condición que hace que el dashboard se pueda publicar. Dani sube los ficheros por la web de GitHub, que
// los sube sueltos. Una carpeta no rompe ninguna prueba ni ningún cálculo — rompe la PUBLICACIÓN, y se descubre cuando la página ya está rota.
{
  const carpetas = readdirSync('.').filter((f) => !f.startsWith('.') && f !== 'node_modules' && statSync(f).isDirectory());
  const conJs = carpetas.filter((d) => { try { return readdirSync(d).some((x) => x.endsWith('.js')); } catch { return false; } });
  check('no hay módulos dentro de carpetas: la subida por la web de GitHub sube ficheros sueltos', conJs.length === 0, conJs.join(', '));

  // `fflate-sync.js` es la ÚNICA excepción y no viaja al navegador: es la entrada que esbuild empaqueta dentro de `libs.js`, y por eso puede
  // mirar a `node_modules`. Si alguna vez un módulo que sí se carga en la página importa con una barra, la página no encontrará el fichero.
  const ENTRADA_EMPAQUETADOR = 'fflate-sync.js';
  const conBarra = propios.filter((f) => f !== ENTRADA_EMPAQUETADOR && /from '\.\/[^']*\/[^']*'/.test(lee(f)));
  check('ningún módulo que se carga en la página importa desde una carpeta', conBarra.length === 0, conBarra.join(', '));
}

// ---------- D1: el código propio no se compila ----------
//
// «Lo que se lee es lo que se ejecuta.» Para una herramienta que se publica copiando ficheros, esto vale más que cualquier optimización: si un día
// hiciera falta un paso de compilación, Dani no podría publicar sin que alguien lo ejecutara por él.
{
  const idx = lee('index.html');
  check('la página carga el código como módulos, sin compilar', /<script[^>]*type=["']module["']/.test(idx));
  check('y no carga ningún empaquetado propio', !/src=["'][^"']*\.(bundle|min)\.js/.test(idx), idx.match(/src=["'][^"']+["']/g)?.join(' ') ?? '');

  // Los de terceros SÍ vienen empaquetados, y está bien: no son código nuestro. La lista es explícita a propósito, para que añadir un fichero
  // minificado nuevo obligue a justificarlo aquí en vez de colarse entre los demás.
  const DE_TERCEROS = ['libs.js', 'iconos.js', 'ocr-core.js', 'ocr-tesseract.js', 'ocr-worker.js', 'vision_wasm_internal.js', 'vision_wasm_nosimd_internal.js'];
  const minificado = (f) => { const s = lee(f); const n = s.split('\n').length; return n > 0 && s.length / n > 300; };
  const sospechosos = propios.filter((f) => !DE_TERCEROS.includes(f) && minificado(f));
  check('ningún módulo propio está minificado: el código que se publica es legible',
    sospechosos.length === 0, `${sospechosos.join(', ')} — si es de terceros, añádelo a DE_TERCEROS con su motivo`);
}

// ---------- D40: toda conclusión es determinista ----------
//
// Es la regla que sostiene la credibilidad de todo lo demás. Dani la dejó escrita el 7/11/2026 sin que hubiera todavía ninguna conclusión
// programada: «toda conclusión será determinista (reglas explícitas del usuario), nunca texto inventado».
//
// Lo que se comprueba es lo comprobable leyendo el código: que los módulos que CONCLUYEN no usen el azar, y que el texto no dependa del reloj.
// Dos jugadores con los mismos datos tienen que leer lo mismo, y el mismo jugador tiene que leer lo mismo hoy y mañana.
{
  const CONCLUYEN = ['intervencion.js', 'patrones.js', 'comparacion-saltos.js', 'cohen.js', 'ruido.js', 'hallazgos.js', 'iso-perimetros.js'];
  const conAzar = CONCLUYEN.filter((f) => /Math\.random/.test(lee(f)));
  check('ningún módulo que concluye usa el azar: los mismos datos dan el mismo texto', conAzar.length === 0, conAzar.join(', '));

  // El reloj sí aparece en `intervencion.js`, pero SOLO para sellar cuándo se guardó un texto del usuario. Lo que no puede es entrar en la
  // función que redacta: una conclusión que cambie de un día para otro sin que cambien los datos sería texto inventado con otro nombre.
  const int = lee('intervencion.js');
  const i = int.indexOf('export function textosAutomaticos');
  const cuerpo = i >= 0 ? int.slice(i, int.indexOf('\n}\n', i)) : '';
  check('la función que redacta las conclusiones no mira el reloj', i >= 0 && !/Date\.now|new Date\(/.test(cuerpo), i < 0 ? 'no se encontró textosAutomaticos' : '');
}

// ---------- D12b: «Max» no es el nombre de ningún indicador ----------
//
// Decisión del 5/11/2026: el Personal Best NO es la repetición más alta, y llamar «Max» a cualquiera de los dos los confunde. Hay nombres
// legítimos que empiezan por Max —«Max Isometric Strength» es una manifestación del catálogo, «MAXIMUM CALF PERIMETER» una variable— así que lo
// que se persigue es «Max» SOLO, como rótulo o como clave.
{
  const UI = propios.filter((f) => f.startsWith('pages-') || f.startsWith('vista-'));
  const malos = UI.filter((f) => />\s*Max\s*<|['"`]Max['"`]/.test(lee(f)));
  check('ninguna pantalla rotula un indicador como «Max»: o es Personal Best, o es Máxima repetición',
    malos.length === 0, malos.join(', '));
}

console.log(failed ? `\n${failed} comprobaciones han fallado` : '\nTodas las comprobaciones han pasado');
process.exit(failed ? 1 : 0);
