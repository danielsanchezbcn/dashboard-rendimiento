// Control de idioma de la interfaz (11/12/2026, pedido del usuario: «quiero que todos los textos aparezcan en inglés»).
//
// POR QUÉ EXISTE ESTA PRUEBA. La primera tanda de traducción se dio por terminada y NO lo estaba: quedaban 25 textos en español en
// `pages-cohen.js` —incluida la línea «CMJ del … frente al SL CMJ del …», que sale en el propio cuadro que el usuario había enseñado— y una frase
// a medio traducir («the mean of this asymmetry es … y los límites …»). Ninguna prueba lo vio porque ninguna lo miraba: las suites comprueban que
// los textos DICEN lo que deben, no en qué idioma están. «¿Está hecho?» era una pregunta que no se podía contestar más que de palabra.
//
// Lo que hace: recorre los ficheros YA traducidos y falla si encuentra español en algo que llega a la pantalla. Cuando una fase nueva termina, su
// fichero se añade a TRADUCIDOS y a partir de ahí queda protegido. Es el equivalente lingüístico de la comprobación de geometría del cuadro
// unificado: mide el resultado en vez de confiar en que se hizo bien.
//
// QUÉ ES ESTA PRUEBA DESDE EL 24/12/2026, Y QUÉ NO. Ese día dejó de ser la autoridad sobre lo que el usuario ve, porque no podía serlo:
// deducía qué parte del código llega a la pantalla analizándolo con expresiones regulares, o sea, era un parser de htm escrito a mano. En una
// sola jornada acumuló CINCO agujeros, tres de ellos en `quitaInterp`, y el último fue el que zanjó la discusión: al desenvolver una plantilla
// con plantillas anidadas se perdía el texto que quedaba ENTRE los trozos, y que se perdiera o no dependía de la PROFUNDIDAD DE ANIDAMIENTO.
// Es decir, su cobertura cambiaba sola en cuanto alguien envolvía un bloque en otro condicional, sin que nada avisara.
//
// Quien dice ahora la verdad de lo que se ve es `prueba-navegador-idioma.cjs`: abre el dashboard y lee los nodos de texto del DOM PINTADO, sin
// interpretar marcado, así que no puede tener puntos ciegos de parsing. Esta prueba se queda con el papel que sí sabe hacer:
//   · CONTAR la deuda fichero por fichero, que es como se reparte el trabajo de traducir;
//   · y vigilar que un fichero ya terminado no vuelva a entrar en el presupuesto.
// Es completa (mira los 135 ficheros, se pinten o no) y aproximada (puede contar de más o de menos). El guardia del DOM es exacto y parcial
// (solo las pantallas que la suite visita). Por eso los dos números no coinciden ni deben coincidir, y por eso siguen existiendo los dos.
//
// Lo que NO mira, a propósito:
//   · Los comentarios del código y este tipo de notas: el usuario decidió que siguen en español, que es donde están los matices.
//   · Nombres de variables y de tests, que vienen del fichero de VALD y no se traducen.
//   · Desde el 24/12/2026 el cuerpo de las ayudas plegadas SÍ entra: dentro de un plegable hay mandos, no solo ayuda.
//
// Lo que NO PUEDE mirar, que es distinto de lo anterior y conviene tener delante:
//   · Texto que se arme de una forma que estas expresiones no reconozcan. Si pasa, esta prueba dirá que el fichero está limpio y el guardia del
//     DOM dirá que no. Cuando los dos discrepen, manda el del DOM, y el arnés `prueba-mutacion-idioma.mjs` dice cuál de las dos está ciega.
import { readFileSync, readdirSync } from 'node:fs';

let failed = 0;
const check = (n, ok, d = '') => { console.log(`${ok ? 'OK  ' : 'FAIL'} ${n} ${ok ? '' : d}`); if (!ok) failed++; };

// ---------- 24/12/2026: EL GUARDIA SE DA LA VUELTA ----------
//
// Hasta hoy esto era una LISTA BLANCA: solo se miraban los ficheros ya traducidos, y «lo que no está aquí no está protegido». Esa frase,
// escrita en este mismo archivo, resultó ser el agujero: la comprobación de «squad» EXISTÍA y encontraba los seis títulos de
// `vista-plantilla-variable.js` y `pages-asociaciones.js` en cuanto se le pedía, pero no corría sobre ellos porque no estaban en la lista.
// Un guardia que solo mira donde ya se ha trabajado no sirve para encontrar lo que se olvidó.
//
// Ahora se miran TODOS los ficheros de interfaz, y lo que falta por traducir vive en un PRESUPUESTO que solo puede bajar:
//   · un fichero que no está en el presupuesto debe tener CERO español visible (los nuevos nacen así, sin que nadie los apunte);
//   · un fichero del presupuesto no puede empeorar: si sube, falla;
//   · y si MEJORA, también falla, pidiendo que se baje el número. Es a propósito: así la cifra de deuda nunca miente.
// La consecuencia es que la deuda pasa de invisible a contable, y que traducir una pantalla consiste en bajar su número hasta borrarlo.







// El detector de español vive en `idioma-deteccion.mjs`, compartido con el guardia que lee el DOM pintado. Aquí solo se decide QUÉ
// fragmentos del código son texto visible; si una frase es española lo dice ese módulo, una sola vez para los dos.
import { ACENTO, EXCEPCIONES, NOMBRES_PROPIOS, PERMITIDO, esEspanol } from './idioma-deteccion.mjs';
// Las listas de la deuda viven en `idioma-deuda.mjs`, compartidas con el arnés de mutación que comprueba que este guardia no está ciego.
import { FICHEROS, TRADUCIDOS_HISTORICO, PENDIENTES } from './idioma-deuda.mjs';


// Las cadenas del código, EN ORDEN y emparejando cada comilla consigo misma. Hacerlo con una expresión por tipo de comilla no vale: si una cadena
// corta se descarta por longitud, la siguiente comilla se empareja con la que no toca y se lee como texto el CÓDIGO que hay en medio
// («'rojo', desde: -Infinity, texto: 'below 1.10'» salía como si fuera una frase en español).
function literales(src) {
  const out = [];
  for (const m of src.matchAll(/(['"`])((?:\\.|[^\\\n])*?)\1/g)) out.push(m[2]);
  return out;
}

// Quita las interpolaciones `${...}` antes de leer el marcado. ESTE ERA EL AGUJERO de la primera versión: el escáner descartaba todo fragmento que
// llevara `$`, `{` o `}`, y como casi cualquier frase de la interfaz lleva un valor interpolado dentro, en la práctica no miraba el texto visible.
// Así se le escapó el párrafo de apertura del cuadro de Cohen, que estaba medio en inglés y medio en español a la vista de cualquiera.
function quitaInterp(t) {
  let out = t;
  for (let i = 0; i < 8; i++) {
    const antes = out;
    // Si la interpolación lleva marcado dentro (`${cond ? html`<p>…</p>` : null}`, que en htm es lo más común), se DESENVUELVE en vez de
    // borrarse: borrarla dejaba ciego al guardia justo en el texto visible condicional, que es casi todo. Si no, se sustituye por un hueco.
    out = out.replace(/\$\{([^{}]*)\}/g, (m, c) => {
      // 24/12/2026, EL TERCER AGUJERO DEL MISMO SITIO, y el que explica los otros dos. Al desenvolver una interpolación con marcado
      // dentro se devolvía su contenido ENTERO: el texto de la plantilla y también el código de alrededor. Y como el código trae la
      // etiqueta `html`, el operador `??` y el nombre del parámetro, el filtro de «esto es código» de más abajo descartaba el fragmento
      // completo. Resultado: todo el texto visible que comparte nodo con una plantilla anidada —`${x ?? html`…`}`, la forma más común
      // de un texto condicional en este código— era INVISIBLE para el guardia. Así se escapó el párrafo de resultado de las
      // importaciones, en español, dentro de un módulo que esta misma prueba daba por limpio.
      //
      // Lo primero que intenté fue quitar la etiqueta, y luego el operador: dos parches, y detrás apareció el nombre del parámetro.
      // La regla de verdad es esta: dentro de una interpolación el usuario ve EL TEXTO DE LA PLANTILLA y nada más. El código de
      // alrededor no se ve, así que se tira. Cuando el bucle llega a esta interpolación, las de dentro ya están aplanadas.
      if (/[`<]/.test(c)) { const plantillas = c.match(/`[^`]*`/g); return ` ${plantillas ? plantillas.join(' ') : c} `; }
      // Sin marcado dentro, lo que el usuario VE de esa interpolación son sus cadenas: `${lado === 'L' ? 'izquierda' : 'derecha'}` pinta
      // «izquierda» o «derecha». Antes se sustituía por un hueco y esas palabras no las miraba nadie: así se escapó «DSI izquierda» de una
      // pantalla dada por traducida. Las claves internas en español («fuerza», «cualidad») siguen exentas porque van fuera del marcado.
      // 24/12/2026: pero un literal que es el ARGUMENTO de una llamada no se ve. `${q('mejora')}` pinta un número, no la palabra «mejora»: esa
      // cadena es una clave interna. La diferencia con el ternario de arriba es que ahí la cadena ES el valor de la expresión y aquí es lo que
      // entra en la función. Se quitan las llamadas con una sola cadena por argumento ANTES de recoger las cadenas visibles.
      const sinLlamadas = c.replace(/\b[\w$.]+\s*\(\s*(['"])(?:\\.|(?!\1)[^\n])*\1\s*\)/g, ' ');
      const cadenas = [...sinLlamadas.matchAll(/'((?:\\.|[^'\n])*)'|"((?:\\.|[^"\n])*)"/g)].map((x) => x[1] ?? x[2]).filter(Boolean);
      return cadenas.length ? ` ${cadenas.join(' ')} ` : ' ';
    });
    if (out === antes) break;
  }
  return out;
}
const quitaComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
// 24/12/2026, decisión de Dani: el CUERPO de una ayuda plegada entra en el alcance, como todo lo demás.
//
// Hasta hoy se recortaba: el `titulo` de un `Desplegable` y el `<summary>` de un `<details class="notas">` se miraban, y su cuerpo no.
// La razón era que una ayuda plegada no se ve sin abrirla. Pero dentro de esos cuerpos no solo hay ayuda: hay TABLAS, MENÚS, un campo de
// confirmación y un botón de borrado definitivo («Delete this test's sessions»). Un mando no deja de ser un mando por estar plegado, y el
// resultado era un título en inglés con los mandos en español debajo: exactamente la pantalla mixta que esta fase viene a quitar.
//
// Quitar el recorte no es relajar nada: AMPLÍA el alcance. Descubrió 367 textos que antes no se contaban (1.335 → 1.702), repartidos en los
// ficheros que seguían pendientes; sus techos suben por eso, y eso es lo contrario de una regresión. La función de recorte se ha borrado
// entera en vez de dejarla sin usar: una función que no recorta nada y se sigue llamando invita a volver a encenderla sin querer.
// «La Liga» es un nombre propio, no una señal de idioma: se quita del texto ANTES de juzgarlo. Antes se exoneraba la frase entera, y así
// pasaban inadvertidas todas las frases en español que mencionaban la competición, que en este dashboard son muchas.
// Los NOMBRES de los bloques del propio dashboard son nombres propios, igual que «La Liga»: una frase inglesa que manda al usuario a la pestaña
// «Déficits» tiene que escribirla tal como está en pantalla. Se quitan antes de juzgar el idioma, por la misma razón y de la misma manera.
// Cuando la fase B traduzca esos nombres, la prosa que los cita los seguirá; mientras tanto, citarlos no convierte la frase en española.
// No ciega al guardia: una frase de verdad en español que además mencione un bloque sigue teniendo sus tildes y sus palabras funcionales.
// El texto que se lee en pantalla: lo que hay entre una etiqueta y la siguiente, más los atributos que el usuario ve (títulos de desplegable,
// textos alternativos, tooltips de columna).
function marcado(src) {
  const limpio = quitaInterp(src);
  const out = [];
  // El `>` de una flecha `=>` (o de un `>=`) no abre marcado: si se cuenta, se lee como texto el CÓDIGO que viene detrás.
  // 24/12/2026, DOS fallos en esta sola línea, y los dos cegaban al guardia en sitios enteros.
  //
  //   1. Decía `[\\s=…]`, con DOS barras: en una expresión regular eso no es «un espacio», es «una barra o la letra s». Así que excluía la
  //      letra «s» —el texto detrás de `</details>` o `</tbody>` no se leía— y NO excluía el espacio, de modo que un `x > y` del código sí
  //      abría marcado y había que descartarlo después a mano. Ahora es `\s` de verdad.
  //   2. El `/` también estaba excluido, para que una división o una flecha no se leyeran como etiqueta. Pero `/>` cierra una etiqueta
  //      AUTO-CERRADA y el texto que viene detrás SÍ se ve: en htm es el patrón de todas las casillas, `<input ... /> Agrupar por similitud`.
  //      Así se escapó esa casilla, en un fichero que esta prueba daba por traducido. Fuera de la lista: la flecha `=>` la sigue parando el
  //      `=`, y un `a/b>c` que se cuele lo descarta el filtro de «esto es código» de más abajo.
  for (const m of limpio.matchAll(/(?<![\s=!<>+*-])>([^<>]{5,}?)</g)) out.push(m[1].replace(/\s+/g, ' ').trim());
  for (const m of limpio.matchAll(/(?:titulo|title|aria-label|alt|placeholder)\s*=\s*(['"])((?:\\.|(?!\1)[^\n])*)\1/g)) out.push(m[2].replace(/\s+/g, ' ').trim());
  // También los atributos cuyo valor es una plantilla: `aria-label=${`Carga ${i} (kg)`}`. Sin esto se escapaba el texto que lee
  // un lector de pantalla, y con él los selectores de la suite de navegador.
  for (const m of src.matchAll(/(?:titulo|title|aria-label|alt|placeholder)\s*=\s*\$\{`([^`]*)`\}/g)) out.push(quitaInterp(m[1]).replace(/\s+/g, ' ').trim());
  // Y lo que lleva punto y coma, llaves o palabras clave de JS es código, no una frase de la pantalla.
  // Código, no frase: llaves, flechas, palabras clave de JS o un cierre de llamada. OJO: el punto y coma NO vale como señal,
  // porque la prosa inglesa lo usa («…latest measurement; the mean and the SD are computed…») y filtrarlo cegaba al guardia.
  // Las comillas invertidas que deja el desenvolvido NO descartan el fragmento: se limpian, porque si no se perdía el texto visible
  // que vive dentro de una plantilla anidada.
  return out.map((x) => x.replace(/`/g, ' ').replace(/\s+/g, ' ').trim())
    // Primero se descarta lo que es código sin discusión: un objeto («fecha: null»), una plantilla («html`…`»), una llamada.
    // Un ARRAY DE CLAVES («'edicion', 'asimetrias', 'deficits'») no es una frase: es código. Se reconoce por la coma entre dos comillas,
    // que en prosa no aparece. Hizo falta al arreglar el desenvolvido de arriba: con la etiqueta `html` fuera, estos arrays empezaron a
    // llegar hasta aquí y se leían como texto visible en español.
    .filter((x) => x.length >= 5 && !/'\s*,\s*'/.test(x) && !/\$\{|[{}]|=>|\b(?:function|const|return|let|var|html)\b|:\s*(?:null|true|false|\d)|\);|\}\)/.test(x))
    // Y después se limpian los IDENTIFICADORES que el desenvolvido deja dentro de una frase buena («fechas.map(fmtDay)»), para
    // juzgar la prosa y no el código: si no, cualquier párrafo con un valor interpolado se marcaba por el nombre de su variable.
    .map((x) => x.replace(/\b[\w$]+(?:\.[\w$]+)+/g, ' ').replace(/\s+/g, ' ').trim())
    .filter((x) => x.length >= 5);
}
function textosVisibles(fichero) {
  const src = quitaComentarios(readFileSync(fichero, 'utf8'));
  const hallados = [];
  // OJO con el detector: la primera versión usaba una sola clase de comillas para abrir y cerrar, así que casaba el CÓDIGO que hay entre dos
  // cadenas distintas («'rojo', desde: -Infinity, hasta: 1.1, texto: 'below 1.10'») y marcaba «desde/hasta» como español. Cada comilla se empareja
  // ahora consigo misma. Una prueba que señala lo que no es acaba por ignorarse, que es peor que no tenerla.
  for (const g of literales(src)) {
    const t = g.trim();
    // Si la cadena ES marcado (una plantilla `html` de una sola línea, por ejemplo), se analiza como marcado en vez de descartarse. Esto era un
    // agujero: la regla que saltaba «trozos de marcado» se estaba saltando plantillas completas con todo su texto visible dentro.
    if (/<\w|<\$\{|="/.test(t)) { for (const v of marcado(t)) if (esEspanol(v)) hallados.push(v); continue; }
    // Una clave de ruta («jugador-${id}»), un nombre de fichero o un objeto de código recortado por el escáner no son texto de pantalla:
    // se quitan las interpolaciones y se descarta lo que tiene forma de código.
    const u = quitaInterp(t).replace(/\s+/g, ' ').trim();
    // Si queda una plantilla o una interpolación sin cerrar, lo que el escáner tiene delante son IDENTIFICADORES del código en español
    // (`fechas.length`, `asimetria: asim`), no texto de pantalla.
    if (/[`]|\$\{/.test(u) || /:\s*(?:null|true|false|html|\d)/.test(u) || /\.csv|\.png|\.json/.test(u)) continue;
    if (u.length >= 5 && !/^[./#_]/.test(u) && esEspanol(u)) hallados.push(u);
  }
  for (const g of marcado(src)) {
    if (esEspanol(g)) hallados.push(g);
  }
  return [...new Set(hallados)];
}

let totalRestos = 0;
const muestra = (r) => `${r.length}: ${r.slice(0, 4).map((x) => `«${x.slice(0, 80)}»`).join(' | ')}`;
for (const f of FICHEROS) {
  const restos = textosVisibles(f);
  totalRestos += restos.length;
  const techo = PENDIENTES[f];
  if (techo === undefined) {
    check(`${f}: sin texto en español en lo que se ve`, restos.length === 0, muestra(restos));
  } else if (restos.length === 0) {
    check(`${f}: traducido del todo — bórralo del presupuesto`, false, `techo ${techo}, restos 0`);
  } else if (restos.length > techo) {
    check(`${f}: no empeora (techo ${techo})`, false, `ha subido a ${muestra(restos)}`);
  } else if (restos.length < techo) {
    check(`${f}: ha mejorado — baja el techo a ${restos.length}`, false, `techo ${techo} · ${muestra(restos)}`);
  } else {
    check(`${f}: pendiente de traducir, sin empeorar (${techo})`, true);
  }
}
const deuda = Object.values(PENDIENTES).reduce((a, b) => a + b, 0);
console.log(`\n     deuda de idioma: ${totalRestos} textos visibles en español, en ${Object.keys(PENDIENTES).length} ficheros de ${FICHEROS.length}\n`);
check('la deuda declarada coincide con la real', totalRestos === deuda, `declarada ${deuda}, real ${totalRestos}`);

// Una frase a medio traducir es el fallo más difícil de ver a ojo: el principio está en inglés y el final en español. Se busca a propósito.
for (const f of FICHEROS) {
  const src = quitaComentarios(readFileSync(f, 'utf8'));
  const mezcladas = [];
  for (const g of [...literales(src), ...marcado(src)]) {
    if (g.length < 20 || PERMITIDO.some((x) => x.test(g))) continue;
    // Lo que va entre «» es un NOMBRE citado, no traducción: este código usa las comillas angulares para nombrar tarjetas, columnas de VALD
    // y ajustes («Interlimb Asymmetry Over Time», «CARGA», «Muestra mínima»). Una frase española que cita una tarjeta ya traducida no es una
    // frase a medias: es una frase pendiente que nombra algo. Se quitan las citas antes de buscar inglés, y NO antes de buscar la tilde, que
    // es lo que sigue contando esa frase en el presupuesto de su fichero.
    const ingles = /\b(?:the|and|with|from|this|that|of|for|is|are|than|both|leg|squad|asymmetry|percentile)\b/i.test(g.replace(/«[^»]*»/g, ' '));
    // Los nombres propios del dashboard («Déficits», «Antropometría») llevan tilde y no hacen española la frase que los cita: se quitan
    // antes de mirar, igual que en esEspanol. Si no, toda frase inglesa que mande a una pestaña del dashboard salía como frase a medias.
    if (ingles && ACENTO.test(g.replace(NOMBRES_PROPIOS, ' '))) mezcladas.push(g);
  }
  check(`${f}: ninguna frase a medias (inglés y español en la misma)`, mezcladas.length === 0, mezcladas.slice(0, 2).map((x) => `«${x.slice(0, 100)}»`).join(' | '));
}

// ---------- Un nombre, un dato (23/12/2026) ----------
//
// «Squad» era un nombre que no existe en la base de datos de Dani: la referencia construida con todos los jugadores se llama P50 La Liga. La
// palabra se había colado en una treintena de textos visibles —tablas, títulos emergentes, conclusiones— y hacía parecer que el dashboard
// comparaba contra dos grupos distintos cuando siempre compara contra el mismo. Este guardia vigila que no vuelva.
{
  // 24/12/2026: la pantalla de ajustes se llamaba de TRES maneras en el texto visible —«Settings» en seis sitios, «Configuración» en uno y
// «Ajustes» en otro—, y dos de los tres los escribí hoy. Mandar al usuario a una pestaña con un nombre que no es el suyo es el mismo fallo
// que tenía «Squad»: un dato, un nombre. «Settings» es el que ya estaba en seis sitios, así que es el que queda. En los COMENTARIOS se la
// sigue llamando «Ajustes», que es interno y no se ve.
const PROHIBIDAS = [[/\bsquad\b/i, 'squad (el dato se llama La Liga)'],
  [/\b(?:en|in|de) Ajustes\b|«Ajustes»/, 'Ajustes (esa pantalla se llama Settings en el texto visible)'],
  [/\b(?:en|in|de) Configuración\b|«Configuración»/, 'Configuración (esa pantalla se llama Settings en el texto visible)'], [/\bteam median\b/i, 'team median (es P50 La Liga)'], [/\bgroup median\b/i, 'group median (es P50 La Liga)'],
  // 26/12/2026 — dos nombres más que no deben volver.
  //   · «measurement margin» / «measurement error»: Dani, literal, «‘Measurement margin’ no me dice nada» y antes «la palabra margen no me
  //     parece claro lo que quiere decir». La franja se llama «repeat range», un valor dentro «a repeat could erase it» y un test sin datos
  //     «no reliability data». Vivía en diez ficheros, así que sin valla vuelve sola en el primero que se toque.
  //   · «team mean»: el grupo se llama La Liga en todo el dashboard y `pages-cohen.js` lo llamaba «team». Un grupo, un nombre.
  [/\bmeasurement (?:margin|error)\b/i, 'measurement margin/error (la franja se llama repeat range)'],
  [/\bteam (?:mean|distribution)\b/i, 'team mean (ese grupo se llama La Liga)']];
  const culpables = [];
  for (const f of FICHEROS) {
    const src = quitaComentarios(readFileSync(f, 'utf8'));
    for (const g of [...literales(src), ...marcado(src)]) {
      for (const [re, nombre] of PROHIBIDAS) if (re.test(g)) culpables.push(`${f}: ${nombre}`);
    }
  }
  check('ningún texto visible usa un nombre que no existe en la base de datos', culpables.length === 0, [...new Set(culpables)].slice(0, 4).join(' | '));
}

// ---------- LA VALLA DE LAS CLAVES INTERNAS (24/12/2026) ----------
//
// Dani preguntó si había que traducir también «las rutas de nombres que están en segundo plano vinculados a español»: las claves internas
// («fuerza», «perimetros», «edicion», «mod-alta», «amarillo»…). La respuesta razonada fue que NO se traducen, porque `blockKey: 'fuerza'`
// está estampado en cada registro de test de su base de datos: renombrarlas obliga a reescribir sus datos, invalida los ajustes guardados y
// no cambia NADA de lo que se ve, porque esas palabras no salen en ninguna pantalla. Un identificador no tiene idioma.
//
// Pero esa decisión solo es buena si se sostiene, y la única forma de sostenerla es ésta: en vez de renombrarlas, se VALLAN. Esta prueba
// demuestra que ninguna clave interna llega nunca a la pantalla. Si alguna se asoma —un `${clave}` pintado en vez de su rótulo— salta aquí.
{
  // Claves que son identificadores y nada más. Se dejan fuera las que SÍ son texto legítimo: «NME» es el nombre del bloque, y las palabras
  // de las bandas de Cohen («NORMAL», «HIGH») son su rótulo publicado.
  const CLAVES = new Set(['fuerza', 'perimetros', 'edicion', 'asimetrias', 'deficits', 'intervencion', 'mod-alta',
    'amarillo', 'verde-suave', 'verde', 'rojo', 'profundidad', 'velocidad', 'izq', 'der', 'sin-dato', 'hist']);
  // La forma de este fallo es MUY concreta: un `${clave}` pintado donde debería ir su rótulo, así que el texto visible ES la clave entera.
  // Buscar la clave DENTRO de una frase no vale: «Manifestaciones de la fuerza» y «Velocidad mínima de bajada» contienen la palabra sin
  // que nada se haya asomado, y además ya las cuenta el guardia de idioma de arriba. Una prueba que señala lo que no es acaba ignorándose.
  const asomadas = [];
  for (const f of FICHEROS) {
    const src = quitaComentarios(readFileSync(f, 'utf8'));
    for (const g of marcado(src)) {
      const limpio = g.trim().replace(/^[\s(\[·|]+|[\s)\]·|,.;:]+$/g, '').toLowerCase();
      if (CLAVES.has(limpio)) asomadas.push(`${f}: «${limpio}» pintada tal cual`);
    }
  }
  check('ninguna clave interna se pinta en pantalla', asomadas.length === 0, [...new Set(asomadas)].slice(0, 5).join(' | '));
  // Autoprueba: la valla tiene que SALTAR con una clave asomada y CALLAR con la frase que la contiene. Sin esto no sabríamos si la prueba
  // pasa porque está todo bien o porque no mira nada.
  const salta = (txt) => marcado(txt).some((g) => CLAVES.has(g.trim().replace(/^[\s(\[·|]+|[\s)\]·|,.;:]+$/g, '').toLowerCase()));
  check('la valla salta si una clave se asoma', salta('html`<span class="tab">${bloque}</span>`'.replace('${bloque}', 'perimetros')));
  check('y calla con la frase que contiene la palabra', !salta('html`<h3>Manifestaciones de la fuerza</h3>`') && !salta('html`<p>Velocidad mínima de bajada</p>`'));
}

// ---------- Un solo motor de formato (23/12/2026) ----------
//
// Había seis copias de `nf` con tres decimales por defecto distintos (0, 1 y 2) y dos copias del formato de decimales fijos, además de una fecha
// escrita con `toLocaleDateString`, que no rellena con ceros. Leer `nf(x)` no decía qué salía por pantalla. Las pantallas conservan su nombre y
// sus decimales, pero la implementación es una. Esto vigila que no vuelva a aparecer otra.
{
  const propios = [];
  for (const f of readdirSync('.')) {
    // 31/12/2026 — `comprobar.js` se exceptúa por la misma razón que es co-dueño en `prueba-procedencia.test.mjs`: es la página de diagnóstico y
    // no importa NADA del dashboard, para poder decirte qué le pasa cuando el dashboard no carga. Tomar el formateador de `util.js` haría que un
    // fallo ahí dejara muda justo a la página que tiene que explicarlo.
    if (!f.endsWith('.js') || f === 'util.js' || f === 'fechas.js' || f === 'libs.js' || f === 'comprobar.js') continue;
    const txt = quitaComentarios(readFileSync(f, 'utf8'));
    if (/toLocaleString\('es-ES'/.test(txt)) propios.push(`${f}: formato de número propio`);
    if (/toLocaleDateString/.test(txt)) propios.push(`${f}: formato de fecha propio`);
  }
  check('ninguna pantalla formatea números o fechas por su cuenta', propios.length === 0, propios.slice(0, 4).join(' | '));

  // 24/12/2026: la COMA decimal es la del dashboard entero («7,36 %», «0,5 SD»), y al traducir se colaron puntos ingleses. El mismo
  // «mean + 0,5 SD» aparecía con coma en una pantalla y con punto en cinco, que es el mismo fallo que tenía «Squad» pero en número.
  // Se mira solo el número pegado a una UNIDAD, que es donde la mezcla se ve y donde un punto no puede ser nunca código.
  const puntos = [];
  for (const f of FICHEROS) {
    for (const g of [...literales(quitaComentarios(readFileSync(f, 'utf8'))), ...marcado(quitaComentarios(readFileSync(f, 'utf8')))]) {
      const m = g.match(/\d\.\d+ ?(?:SD|cm|kg|m\/s|%)/);
      if (m) puntos.push(`${f}: «${m[0]}» en «${g.slice(0, 60)}»`);
    }
  }
  check('los números con unidad llevan coma decimal, no punto', puntos.length === 0, [...new Set(puntos)].slice(0, 4).join(' | '));
}

// La propia lista tiene que estar viva: si alguien la vacía, la prueba pasaría sin comprobar nada.
// El guardia tiene que seguir mirando TODA la interfaz: si alguien vaciara la lista o se llevara los ficheros fuera, pasaría sin comprobar nada.
check('el guardia mira todos los ficheros de interfaz', FICHEROS.length >= 100, String(FICHEROS.length));
check('los ficheros ya traducidos siguen estando entre los vigilados', TRADUCIDOS_HISTORICO.every((f) => FICHEROS.includes(f)), TRADUCIDOS_HISTORICO.filter((f) => !FICHEROS.includes(f)).join(', '));
// Lo que ya estaba traducido no puede caer en el presupuesto: sería traducir hacia atrás.
check('ningún fichero ya traducido ha entrado en el presupuesto', TRADUCIDOS_HISTORICO.every((f) => PENDIENTES[f] === undefined), TRADUCIDOS_HISTORICO.filter((f) => PENDIENTES[f] !== undefined).join(', '));
// Las excepciones se cuentan: si esta lista empieza a crecer, es que se está usando para no traducir.
check('las excepciones siguen siendo pocas y justificadas', EXCEPCIONES.length <= 2, String(EXCEPCIONES.length));
check('el detector reconoce español cuando lo hay', esEspanol('La pierna menos fuerte es la de menor perímetro') && esEspanol('No hay sesiones válidas'));
// Español sin una sola tilde ni palabra funcional: el caso que se coló el 24/12/2026 en dos textos dados por traducidos.
check('…y también español sin tildes ni palabras funcionales',
  esEspanol('Mejora (reliable change)') && esEspanol('12 legs empeoran') && esEspanol('mejora · empeora'),
  JSON.stringify(['Mejora (reliable change)', '12 legs empeoran', 'mejora · empeora'].map((x) => [x, esEspanol(x)])));
// Y el reverso, que es deliberado: una palabra suelta en minúsculas es una CLAVE interna («mejora», «fuerza»), no un texto de pantalla.
// Quien vigila que una clave no se asome a la pantalla es la comprobación de CLAVES de más abajo, no este detector.
check('…pero una palabra suelta en minúsculas sigue siendo una clave, no un texto', !esEspanol('mejora') && !esEspanol('fuerza'));
// El ternario pinta su cadena; el argumento de una llamada, no. Las dos reglas conviven en el mismo desenvolvido.
check('el desenvolvido lee la cadena de un ternario y no la clave de una llamada',
  /izquierda/.test(quitaInterp("${lado === 'L' ? 'izquierda' : 'derecha'}")) && !/mejora/.test(quitaInterp("${q('mejora')} better")),
  JSON.stringify([quitaInterp("${lado === 'L' ? 'izquierda' : 'derecha'}"), quitaInterp("${q('mejora')} better")]));
// Autoprueba del párrafo de arriba: citar un bloque no hace española una frase inglesa, y seguir siendo española no depende de la cita.
check('un nombre de columna de VALD no hace española una frase inglesa',
  !esEspanol('the percentile of con impulse 100 ms is compared with that of con peak power'));
check('…pero «con» como preposición sigue contando',
  esEspanol('la media se calcula con el valor de cada sesión'));
check('citar un bloque del dashboard no hace española una frase inglesa',
  !esEspanol('they have their own block in Déficits') && !esEspanol('Fill the length in on the Antropometría page'));
check('…y una frase española que cita un bloque sigue marcada',
  esEspanol('Rellena la longitud en Antropometría del jugador') && esEspanol('tienen su propio bloque en Déficits'));
check('y no marca inglés por un «no» o un «la»', !esEspanol('No appreciable asymmetry') && !esEspanol('no data') && !esEspanol('Percentile 50 of 84 La Liga players'));

// Las dos regresiones que este guardia NO vio en su primera versión, convertidas en autoprueba. Si alguien vuelve a excluir el texto con
// interpolaciones, o vuelve a contar el `>` de una flecha como marcado, estas dos líneas se encienden antes que los ficheros.
const CASO_MEZCLA = 'html`<p class="muted">More asymmetry is worse. Una asimetría en la deceleración no es lo mismo que una en el empuje${x ? ` (${y})` : \'\'}; la media se calcula con el Personal Average.</p>`';
const CASO_CODIGO = 'const f = xs.map((x) => ({ desde: x.a, hasta: x.b })); // semianchura del eje';
// 24/12/2026: y el cuerpo de una ayuda plegada se mira igual que el resto. Mientras se recortaba, este caso salía limpio.
const CASO_PLEGADO = 'html`<${Desplegable} titulo="Criteria for this panel"><p>Las bandas se calculan sobre la plantilla entera.</p><//>`';
const CASO_DETALLE = 'html`<details class="notas"><summary>How it is calculated</summary><p>Cada jugador es su propio control.</p></details>`';
// Autoprueba de la regla de las citas: una frase española que CITA una tarjeta en inglés no es una frase a medias; mezclar los dos idiomas
// FUERA de las citas sigue saltando. Es la misma expresión que usa el bucle de arriba.
const mezcla = (g) => /\b(?:the|and|with|from|this|that|of|for|is|are|than|both|leg|squad|asymmetry|percentile)\b/i.test(g.replace(/«[^»]*»/g, ' ')) && ACENTO.test(g.replace(NOMBRES_PROPIOS, ' '));
check('citar una tarjeta en inglés no convierte la frase en una frase a medias',
  !mezcla('El percentil sigue en «Interlimb Asymmetry Over Time» y en «Benchmark-Contextualized Positioning».'));
check('…pero mezclar los dos idiomas fuera de las citas sigue saltando',
  mezcla('More asymmetry is worse. Una asimetría en la deceleración no es lo mismo.'));
check('el guardia ve el texto visible aunque lleve valores interpolados y etiquetas dentro',
  marcado(CASO_MEZCLA).some((g) => esEspanol(g)), JSON.stringify(marcado(CASO_MEZCLA)).slice(0, 160));
// Autoprueba del agujero del 24/12/2026: el texto de una casilla va DETRÁS de la etiqueta auto-cerrada, y durante meses no lo vio nadie.
const CASO_CASILLA = 'html`<label class="check"><input type="checkbox" checked=${v} /> Agrupar por similitud</label>`';
check('el guardia ve el texto que va detrás de una etiqueta auto-cerrada',
  marcado(CASO_CASILLA).some((g) => esEspanol(g)), JSON.stringify(marcado(CASO_CASILLA)).slice(0, 160));
// Y el reverso: una flecha de función no abre marcado, que es por lo que el `/` estaba excluido.
check('…y una flecha de función sigue sin abrir marcado',
  !marcado('const f = (x) => x.valor; const g = (y) => y.otro;').some((g) => esEspanol(g)),
  JSON.stringify(marcado('const f = (x) => x.valor; const g = (y) => y.otro;')).slice(0, 160));
check('el cuerpo de una ayuda plegada entra en el alcance (Desplegable)',
  marcado(CASO_PLEGADO).some((g) => esEspanol(g)), JSON.stringify(marcado(CASO_PLEGADO)).slice(0, 160));
check('…y el de un details.notas también',
  marcado(CASO_DETALLE).some((g) => esEspanol(g)), JSON.stringify(marcado(CASO_DETALLE)).slice(0, 160));
check('y no confunde el código de una flecha con marcado', !marcado(CASO_CODIGO).some((g) => esEspanol(g)), JSON.stringify(marcado(CASO_CODIGO)).slice(0, 160));

console.log(failed ? `\n${failed} FALLO(S)` : '\nTodo correcto');
process.exit(failed ? 1 : 0);
