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
const listaJs = () => readdirSync(new URL('./', import.meta.url)).filter((f) => f.endsWith('.js') && f !== 'libs.js');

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

// ---------- UN TRAZO DE PUNTOS SIN SU «cap» ES UNA LÍNEA INVISIBLE (29/12/2026) ----------
//
// Caso real: el radar del COMPOSITE dejaba de pintar el P50 La Liga por posición. No fallaba nada; simplemente no estaba. `convenio.js` define ese
// trazo como `dash: [0,03, 2,5]` con `cap: 'round'`: la marca mide casi cero y es el remate redondo el que la convierte en un punto del grosor de
// la línea. `pages-composite.js` copiaba color, grosor y trazo, y se dejaba el `cap`, así que SVG dibujaba la marca con el corte recto por defecto
// —0,11 px— y la referencia desaparecía de un gráfico de marketing sin que nadie se enterase.
//
// Se comprueban las dos mitades: que el convenio declare el remate donde hace falta, y que ninguna pantalla que dibuja estos trazos lo tire.
{
  const { REFERENCIAS, estiloRef } = await import('./convenio.js');
  for (const [k, r] of Object.entries(REFERENCIAS)) {
    if (!r.dash) continue;
    const e = estiloRef(k, 3.6);
    // La marca se mide en veces el grosor: por debajo de 0,5 no se ve nada si el remate es recto.
    if (r.dash[0] >= 0.5) continue;
    check(`«${k}» dibuja puntos (marca de ${e.dash[0]} px) y declara el remate redondo que los hace visibles`, r.cap === 'round', `cap = ${r.cap ?? '(ninguno)'}`);
  }

  // Que cada pantalla lo DIBUJE se comprueba sobre el SVG real, en la batería de navegador («Radar COMPOSITE: …»). Un grep del código no vale
  // aquí: con que la palabra «cap» aparezca en cualquier parte del fichero, pasaría, y el trazo seguiría saliendo invisible.
}

// ---------- TRINQUETE: NADIE VUELVE A MONTAR A MANO EL TRAZO DE UNA REFERENCIA (29/12/2026) ----------
//
// El mismo defecto mordió dos veces —Evolución el 23/12 y el radar del COMPOSITE el 29/12— porque cada pantalla cogía el estilo del convenio y
// volvía a escribir sus atributos uno a uno. Las dos veces se arregló la copia que fallaba, no el copia-y-pega, así que la tercera estaba
// esperando. Esto cierra la clase entera: el trazo sale de `trazoRef`, que devuelve los atributos ya montados, y nadie más los lista.
//
// El número solo puede BAJAR. Si al tocar una pantalla sube, no es que la prueba esté mal: es que ha vuelto el patrón que ya ha fallado dos veces.
{
  const PERMITIDOS = new Set([
    // Chart.js dibuja en canvas y pide el trazo como lista de números, no como atributos de SVG. Es la única excepción legítima, y son los dos
    // ficheros del gráfico de líneas: el que arma las opciones y el que las pasa a Chart.js.
    'pages-evolucion.js', 'grafico-config.js',
  ]);
  const MAXIMO_MONTAJES_A_MANO = 0;

  const ficheros = listaJs().filter((f) => f !== 'convenio.js' && !PERMITIDOS.has(f));
  const culpables = [];
  for (const f of ficheros) {
    const src = lee(f);
    // Montar el trazo a mano = sacar las piezas sueltas de un estilo del convenio. `trazoRef` no da piezas: da los atributos hechos.
    if (!/estiloRef\s*\(/.test(src)) continue;
    // Preciso a propósito: solo cuenta si la pieza se saca de un estilo del CONVENIO. Un `.dash` de un objeto propio de la pantalla no es el
    // patrón que falla, y una prueba que marque esos deja de merecer confianza y acaba ignorándose.
    const nombres = new Set([...src.matchAll(/(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:\([^)]*\)\s*=>\s*)?estiloRef\s*\(/g)].map((m) => m[1]));
    const piezas = [
      ...[...src.matchAll(/estiloRef\s*\([^)]*\)\s*\.(dashSvg|dash|cap)\b/g)].map((m) => m[1]),
      ...[...nombres].flatMap((n) => [...src.matchAll(new RegExp(`\\b${n}\\s*(?:\\(\\))?\\.(dashSvg|dash|cap)\\b`, 'g'))].map((m) => m[1])),
      ...[...src.matchAll(/const\s*\{[^}]*\b(dashSvg|dash|cap)\b[^}]*\}\s*=\s*estiloRef\s*\(/g)].map((m) => m[1]),
    ];
    if (piezas.length) culpables.push(`${f}: ${[...new Set(piezas)].join(', ')}`);
  }
  check(`ninguna pantalla monta a mano el trazo de una referencia (tope ${MAXIMO_MONTAJES_A_MANO})`,
    culpables.length <= MAXIMO_MONTAJES_A_MANO, culpables.join(' · ') || '(ninguna)');

  // Y que `trazoRef` dé SIEMPRE los cuatro atributos, también el que se olvidaba.
  const { REFERENCIAS, trazoRef } = await import('./convenio.js');
  for (const k of Object.keys(REFERENCIAS)) {
    const t = trazoRef(k, 3);
    check(`«${k}»: el trazo sale con sus cuatro atributos, remate incluido`,
      t && 'stroke' in t && 'stroke-width' in t && 'stroke-dasharray' in t && 'stroke-linecap' in t && t['stroke-linecap'] != null, JSON.stringify(t));
  }
}

console.log(fails ? `\n${fails} fallo(s)` : '\nTodo correcto');
process.exit(fails ? 1 : 0);
