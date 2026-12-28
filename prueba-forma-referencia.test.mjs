// prueba-forma-referencia.test.mjs (22/12/2026) — LA FORMA DE LA INSIGNIA DICE CONTRA QUÉ REFERENCIA ESTÁ MEDIDO EL PERCENTIL.
//
// Redondo = contra toda La Liga. Recto = contra su posición. Lo pidió el usuario y se aprobó sobre la pantalla real.
//
// Por qué hace falta una prueba y no basta con la hoja de estilos. El fallo que esto evita es silencioso: si alguien dibuja un
// percentil POSICIONAL y se olvida de decirlo, la insignia sale redonda —que es el radio por defecto de `.band`— y queda afirmando
// que está medida contra toda La Liga. No da error, no se ve raro, y el número miente sobre su propia referencia. Así que lo que se
// comprueba aquí es que NINGUNA insignia se dibuje sin declarar su referencia.
import { readFileSync, readdirSync } from 'node:fs';

let fails = 0;
const check = (n, ok, extra = '') => { console.log(`${ok ? 'OK  ' : 'FAIL'} ${n}${extra ? ' ' + extra : ''}`); if (!ok) fails++; };
const lee = (f) => readFileSync(new URL('./' + f, import.meta.url), 'utf8');

const CLASES = ['nu-ref-liga', 'nu-ref-pos'];

// Insignias que llevan la clase `.band` y NO son percentiles: no entran en la convención, y cada una dice por qué.
// Si mañana una de estas pasa a enseñar un percentil, hay que sacarla de aquí, no añadir la excepción y olvidarse. Y si deja de dibujar
// insignias `.band`, también sale: la lista mide lo que hay, no lo que hubo.
const NO_SON_PERCENTILES = {
  // 23/12/2026: `asim-ui.js` sale de esta lista porque ya no dibuja una insignia `.band`. El grado de asimetría pasó a `.grado-band`
  // —fondo negro, letra de color— justamente para que no se confunda con un percentil, así que no necesita excepción: no se parece.
  // Esa misma tarde salen también `pages-cohen.js` y las PÍLDORAS de `pages-fatiga.js`, por el mismo motivo y a petición del usuario: lo que
  // el dashboard concluye no puede tener la forma de una posición en la distribución. La lista se queda con dos entradas, y las dos son
  // elementos que NO pueden confundirse con un percentil.
  'pages-deficits.js': 'círculo de hallazgo por criterio clínico, sin número (`band-solo`): vive dentro de la columna de percentil y se distingue por no llevar número',
  'pages-fatiga.js': 'el panel grande de estado de Load Monitoring, que no es una insignia ni es redondo (`fatiga-estado-banda`)',
  'vista-percentiles.js': 'es el propio componente `Banda`, que recibe la forma por parámetro',
};

// ---- La hoja de estilos define las dos formas, y son DISTINTAS.
{
  const css = lee('style.css');
  const radio = (clase) => { const m = new RegExp(`\\.band\\.${clase}\\s*\\{[^}]*border-radius:\\s*([^;}]+)`).exec(css); return m ? m[1].trim() : null; };
  const liga = radio('nu-ref-liga'), pos = radio('nu-ref-pos');
  check('la hoja define la forma redonda de «toda La Liga»', liga !== null, String(liga));
  check('la hoja define la forma recta de «su posición»', pos !== null, String(pos));
  check('las dos formas son distintas (si no, la convención no dice nada)', liga !== null && pos !== null && liga !== pos, `${liga} vs ${pos}`);
}

// ---- Ninguna insignia se dibuja sin declarar su referencia.
{
  const ficheros = readdirSync(new URL('.', import.meta.url)).filter((f) => f.endsWith('.js') && !f.startsWith('prueba-'));
  const sinDeclarar = [];
  for (const f of ficheros) {
    const src = lee(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1');
    // Llamadas al componente: <${Banda} … />
    for (const m of src.matchAll(/<\$\{Banda\}([^>]*?)\/>/g)) {
      if (!/forma=/.test(m[1])) sinDeclarar.push(`${f}: <\${Banda}${m[1].slice(0, 40)}…`);
    }
    // Insignias escritas a mano: class="band band-…"
    if (NO_SON_PERCENTILES[f]) continue;
    for (const m of src.matchAll(/'band band-'[^`]{0,120}/g)) {
      if (!CLASES.some((c) => m[0].includes(c))) sinDeclarar.push(`${f}: ${m[0].slice(0, 60)}…`);
    }
  }
  check('toda insignia de percentil declara su referencia', sinDeclarar.length === 0, sinDeclarar.join(' · '));
}

// ---- Las dos filas de Normative Benchmarking usan cada una la suya, y no la misma.
{
  const src = lee('pages-normativo.js');
  check('Normative Benchmarking: la fila de toda La Liga pide la forma redonda', /celdaPercentil\(l\.ev, 'nu-ref-liga'\)/.test(src));
  check('Normative Benchmarking: la fila de la posición pide la forma recta', /celdaPercentil\(cp\.lado\[sd\]\.ev, 'nu-ref-pos'\)/.test(src));
  const uni = lee('pages-normativo-unificado.js');
  check('CMJ + SL CMJ unificado: los dos percentiles de la misma celda declaran referencias distintas',
    /nu-ref-pos/.test(uni) && /nu-ref-liga/.test(uni));
  // La que manda la elige el filtro «Referencia», así que la forma NO puede salir de ahí: tiene que salir de refPos.
  check('la forma sale de QUÉ referencia es, no de cuál manda', /refPos \? 'nu-ref-pos' : 'nu-ref-liga'/.test(uni));
}

// ---- Lo que el dashboard CONCLUYE lleva la insignia de veredicto, no la de percentil (23/12/2026).
//
// Un percentil sitúa al jugador dentro de una distribución; un veredicto es una conclusión del propio dashboard. Compartían el relleno de color
// y la forma redonda, así que en una captura parecían la misma escala. Estos son los sitios que se convirtieron: si alguno vuelve a `.band`,
// esta prueba lo dice.
{
  const VEREDICTOS = {
    'pages-fatiga.js': ['grado-band g-${d.banda}', "grado-band g-${sr.clase === 'ideal'", 'grado-band g-${b.banda}'],
    // 27/12/2026: estas dos insignias vivían en `pages-cohen.js` y se mudaron a `vista-compensacion.js` al sacar «Compensation or capacity?»
    // a la capa de componentes compartidos. La comprobación sigue siendo la misma y sobre el mismo código: solo cambia dónde vive.
    'vista-compensacion.js': ["'grado-band g-' + banda", "'grado-band g-' + x.def_veredicto.banda"],
  };
  for (const [f, trozos] of Object.entries(VEREDICTOS)) {
    const src = lee(f);
    for (const t of trozos) check(`${f}: «${t.slice(0, 34)}…» usa la insignia de veredicto`, src.includes(t), '');
  }
  // Y la hoja sigue dando a esa insignia los seis colores de banda, no solo tres: si falta uno, un veredicto saldría sin color.
  const css = lee('style.css');
  for (const c of ['g-verde', 'g-verde-suave', 'g-amarillo', 'g-amarillo-suave', 'g-naranja', 'g-rojo']) {
    check(`la hoja define el veredicto «${c}»`, new RegExp(`\\.grado-band\\.${c}\\b`).test(css));
  }
}

// La lista de excepciones no puede crecer en silencio: si un fichero deja de existir o de llevar insignias, sobra de la lista.
{
  for (const [f, motivo] of Object.entries(NO_SON_PERCENTILES)) {
    let src = '';
    try { src = lee(f); } catch { /* el fichero ya no está */ }
    check(`la excepción «${f}» sigue existiendo y sigue dibujando insignias (${motivo})`, /'band band-'|band band-/.test(src));
  }
}

console.log(fails ? `\n${fails} fallo(s)` : '\nTodo correcto');
process.exit(fails ? 1 : 0);
