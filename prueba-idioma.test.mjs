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
// Lo que NO mira, a propósito:
//   · Los comentarios del código y este tipo de notas: el usuario decidió que siguen en español, que es donde están los matices.
//   · El contenido de los `Desplegable` (las ayudas plegadas): quedaron fuera del alcance que eligió, por eso se recortan antes de mirar.
//   · Nombres de variables y de tests, que vienen del fichero de VALD y no se traducen.
import { readFileSync, readdirSync } from 'node:fs';

let failed = 0;
const check = (n, ok, d = '') => { console.log(`${ok ? 'OK  ' : 'FAIL'} ${n} ${ok ? '' : d}`); if (!ok) failed++; };

// Ficheros cuya interfaz ya está en inglés. AÑADIR AQUÍ cada fichero al terminar su fase: lo que no está en esta lista no está protegido.
const TRADUCIDOS = [
  // Fase 1 (11/12/2026): los bloques de análisis.
  'iso-perimetros.js', 'pages-isoperim.js', 'comparacion-saltos.js', 'pages-cohen.js',
  'pages-asimetrias.js', 'pages-deficits.js', 'cohen.js', 'asim-ui.js', 'dominancia.js',
  // Fase 2 (11/12/2026): Normative Benchmarking, COMPOSITE, percentiles, radar, DSI/EUR, evolución y perfil carga-velocidad.
  'pages-normativo.js', 'pages-normativo-unificado.js', 'pages-composite.js', 'composite.js', 'pages-cualidad.js',
  'vista-percentiles.js', 'percentiles.js', 'pages-radar.js', 'radar.js', 'pages-dsieur.js', 'dsieur.js', 'grupo.js',
  'pages-evolucion.js', 'evolucion.js', 'pages-fv.js', 'fuerzavelocidad.js',
  // 12/12/2026: «Specific Intervention Proposal» nace ya en inglés, así que entra en el guardia desde el primer día.
  'intervencion.js', 'pages-intervencion.js',
  // 17/12/2026: «Profile by position» nace en inglés —vive dentro de la ficha del jugador, que ya lo está— y entra en el guardia desde el primer día.
  'perfil-posicion.js', 'vista-perfil-posicion.js', 'pages-perfil-posicion.js',
  // 23/12/2026: el contexto de las asimetrías y la carta del jugador. Entran el mismo día en que se escriben, y no por gusto: el cuadro
  // métrica a métrica se entregó con un «sin referencia de plantilla» en medio de una pantalla en inglés, y ninguna prueba lo vio porque
  // estos ficheros no estaban en la lista. Lo que no está aquí no está protegido.
  'asimetria-contexto.js', 'asimetria-metricas.js', 'asimetrias.js', 'excentrica.js', 'carta.js', 'carta-vista.js',
];

// Palabras que delatan español en una frase. Se exigen DOS pistas o un acento, para no marcar por un «no» o un «la» que también existen en inglés
// («no data», «la liga»). Las tildes y la eñe son prueba suficiente por sí solas.
const ACENTO = /[áéíóúñ¡¿]/;
const PISTAS = /\b(?:de|la|el|los|las|que|con|sin|por|una|del|para|como|cada|hay|son|este|esta|desde|hasta|sobre|entre|cuando|aunque|porque|pero|más|menos|solo|todas|todos)\b/gi;
// Excepciones: cadenas que parecen españolas pero no lo son o no se traducen.
const INGLES = /\b(?:impulse|power|velocity|height|depth|stiffness|duration|rfd|asym|concentric|eccentric|landing|takeoff|braking|contraction|contact|flight|time|rate|index|ratio|score|profile|bodyweight|reps|session|sessions|the|of|and|to|in|is|are|for|with|not|this|that|by|on|at|from|vs|per|same|day|days|than|its|each|both|only|all|data|left|right|leg|side|jump|test|force|mean|peak|band|value|level|phase|player|squad|group)\b/i;
// Lo que NO es una frase visible: clases y claves (aunque lleven espacios al borde), nombres de
// variable de VALD en mayusculas (CON IMPULSE, ECC DECEL...) y trozos de codigo con operadores.
// Un nombre de variable de VALD («CON IMPULSE 100ms», «ECC DECEL RFD») no es una frase: todas sus
// palabras de tres letras o mas van en mayusculas. Las unidades cortas (ms, cm, kg) no cuentan.
function todoMayusculas(g) {
  const palabras = g.match(/[A-Za-z\u00C0-\u017F]{3,}/g) ?? [];
  return palabras.length > 0 && palabras.every((p) => p === p.toUpperCase());
}
// Palabras españolas que NO tienen homógrafo en inglés. Son prueba suficiente por sí solas: sin esto, las etiquetas cortas sin tilde
// («Cualidad», «Fecha», «Carga», «Cancelar», «Jugador») se escapaban del guardia, y son justo las que más se ven.
// Una lista de clases CSS («num asim-grado»): todo en minúscula y al menos una palabra con guion. Una frase en español no cumple eso.
const CLASES = /^(?=.*-)[a-z0-9-]+(?: [a-z0-9-]+)*$/;
// EXCEPCIONES, con su motivo. No es una alfombra para esconder trabajo pendiente: cada línea dice por qué ese texto sigue en español.
//   · «CARGA» y «VMP» son los rótulos literales de las filas del Excel del usuario: si se traducen, el mensaje deja de decirle qué buscar.
//   · Los seis nombres de bloque de la ficha del jugador están PENDIENTES de su decisión: dos de ellos («Manifestaciones de la fuerza» y
//     «Datos antropométricos») están sembrados en el catálogo, que es dato suyo y editable, así que renombrarlos toca su base de datos.
//     Se cambian los seis juntos cuando lo decida, o ninguno: media barra de pestañas en inglés es peor que la barra entera en español.
const EXCEPCIONES = [
  /«CARGA»|«VMP»/,
  /^(?:Edición|Manifestaciones de la fuerza|Datos antropométricos|Asimetrías|Déficits|Sin manifestación)$/,
];
const VOCES = /\b(?:izquierda|izquierdo|derecha|derecho|ambas|ambos|sano|lesionado|estimado|estimada|estimadas|estimados|diferencia|diferencias|resultado|resultados|valoracion|valoraci\u00f3n|promedio|cambio|cambios|tendencia|periodo|muestra|descargar|descarga|imagen|imagenes|im\u00e1genes|excluir|excluida|excluidas|incluir|reincorporar|acciones|origen|hora|motivo|opcional|medida|medidas|bloque|bloques|exploracion|exploraci\u00f3n|observaciones|molestia|hallazgo|hallazgos|casillas|pulsa|quitar|nuevo|nueva|protocolo|guardada|guardadas|corregida|sustituye|definitiva|definitivamente|fusion|fusi\u00f3n|jugador|jugadores|puesto|cualidad|cualidades|fecha|fechas|valor|valores|lado|lados|pierna|piernas|peso|pesos|carga|cargas|cancelar|anadir|a\u00f1adir|eliminar|borrar|guardar|exportar|importar|ordenar|mostrar|ocultar|buscar|editar|estado|posicion|posici\u00f3n|posiciones|puntuacion|puntuaci\u00f3n|referencia|referencias|sesion|sesi\u00f3n|sesiones|asimetria|asimetr\u00eda|asimetrias|asimetr\u00edas|percentil|evolucion|evoluci\u00f3n|umbral|umbrales|plantilla|altura|salto|saltos|fuerza|derecha|izquierda|siguiente|resumen|ficha|temporada|copia|copias|prueba|pruebas|repeticion|repetici\u00f3n|repeticiones|grado|grados|ninguno|ninguna|ningun|ning\u00fan|escribe|elige|calculando|corregir|confirmar|pendiente|acuerdo|ejercicio|recta|mediana)\b/i;
const CITA = /\bet al\.\s*\d{4}/;  // «Conceição et al. 2016»: una cita no se traduce.
const PERMITIDO = [CITA, /&&|\|\||=>|===|\?\?/, 
  /^[a-z0-9-]+$/, CLASES,                        // claves internas: 'sin-dato', 'mod-alta'…
                               // nombre propio de la competición
  /^\s*[\d.,\s%·–-]+\s*$/,               // solo números y símbolos
  /<|="/,                                // trozos de marcado que el escáner recorta entre dos comillas de un atributo
];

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
      if (/[`<]/.test(c)) return ` ${c} `;
      // Sin marcado dentro, lo que el usuario VE de esa interpolación son sus cadenas: `${lado === 'L' ? 'izquierda' : 'derecha'}` pinta
      // «izquierda» o «derecha». Antes se sustituía por un hueco y esas palabras no las miraba nadie: así se escapó «DSI izquierda» de una
      // pantalla dada por traducida. Las claves internas en español («fuerza», «cualidad») siguen exentas porque van fuera del marcado.
      const cadenas = [...c.matchAll(/'((?:\\.|[^'\n])*)'|"((?:\\.|[^"\n])*)"/g)].map((x) => x[1] ?? x[2]).filter(Boolean);
      return cadenas.length ? ` ${cadenas.join(' ')} ` : ' ';
    });
    if (out === antes) break;
  }
  return out;
}
const quitaComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
// Recorta el contenido de cada `Desplegable` (ayuda plegada), que queda fuera de alcance.
// Un `<details class="notas">` es un desplegable aunque no use el componente: su CUERPO queda fuera de alcance igual que el de
// `Desplegable`, pero su `<summary>` se lee sin abrir nada, así que se conserva para que el guardia lo siga mirando.
function quitaDetails(t) {
  return t.replace(/<details[^>]*>([\s\S]*?)<\/details>/g, (m, c) => {
    const su = c.match(/<summary[^>]*>([\s\S]*?)<\/summary>/);
    return su ? `<p>${su[1]}</p>` : ' ';
  });
}
function quitaAyudas(t) {
  t = quitaDetails(t);
  const out = []; let i = 0;
  for (;;) {
    const j = t.indexOf('<${Desplegable}', i);
    if (j < 0) { out.push(t.slice(i)); break; }
    // Se conserva la ETIQUETA de apertura: su `titulo` se lee en pantalla sin desplegar nada, así que entra en el alcance.
    const cab = t.indexOf('>', j);
    out.push(t.slice(i, cab < 0 ? j : cab + 1));
    const k = t.indexOf('<//>', j);
    i = k > 0 ? k + 4 : t.length;
  }
  return out.join('');
}
// «La Liga» es un nombre propio, no una señal de idioma: se quita del texto ANTES de juzgarlo. Antes se exoneraba la frase entera, y así
// pasaban inadvertidas todas las frases en español que mencionaban la competición, que en este dashboard son muchas.
const esEspanol = (g0) => {
  const g = g0.replace(/La Liga/g, ' ').replace(/\s+/g, ' ').trim();
  if (EXCEPCIONES.some((re) => re.test(g))) return false;
  if (PERMITIDO.some((re) => re.test(g))) return false;
  if (todoMayusculas(g)) return false;
  if (VOCES.test(g)) return true;
  if (ACENTO.test(g)) return true;
  const pistas = (g.match(PISTAS) ?? []).length;
  if (!/\s/.test(g)) return false;
  // Dos pistas bastan. Con una sola, lo damos por español solo si NO hay ninguna palabra
  // funcional inglesa: asi se cazan los restos cortos tipo «sin dato» sin marcar frases inglesas.
  return pistas >= 2 || (pistas === 1 && !INGLES.test(g));
};
// El texto que se lee en pantalla: lo que hay entre una etiqueta y la siguiente, más los atributos que el usuario ve (títulos de desplegable,
// textos alternativos, tooltips de columna).
function marcado(src) {
  const limpio = quitaInterp(src);
  const out = [];
  // El `>` de una flecha `=>` (o de un `>=`) no abre marcado: si se cuenta, se lee como texto el CÓDIGO que viene detrás.
  for (const m of limpio.matchAll(/(?<![\\s=!<>+*/-])>([^<>]{5,}?)</g)) out.push(m[1].replace(/\s+/g, ' ').trim());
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
    .filter((x) => x.length >= 5 && !/\$\{|[{}]|=>|\b(?:function|const|return|let|var|html)\b|:\s*(?:null|true|false|\d)|\);|\}\)/.test(x))
    // Y después se limpian los IDENTIFICADORES que el desenvolvido deja dentro de una frase buena («fechas.map(fmtDay)»), para
    // juzgar la prosa y no el código: si no, cualquier párrafo con un valor interpolado se marcaba por el nombre de su variable.
    .map((x) => x.replace(/\b[\w$]+(?:\.[\w$]+)+/g, ' ').replace(/\s+/g, ' ').trim())
    .filter((x) => x.length >= 5);
}
function textosVisibles(fichero) {
  const src = quitaAyudas(quitaComentarios(readFileSync(fichero, 'utf8')));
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
for (const f of TRADUCIDOS) {
  const restos = textosVisibles(f);
  totalRestos += restos.length;
  check(`${f}: sin texto en español en lo que se ve`, restos.length === 0, `${restos.length}: ${restos.slice(0, 4).map((x) => `«${x.slice(0, 80)}»`).join(' | ')}`);
}
check('la fase terminada no deja ni un resto', totalRestos === 0, String(totalRestos));

// Una frase a medio traducir es el fallo más difícil de ver a ojo: el principio está en inglés y el final en español. Se busca a propósito.
for (const f of TRADUCIDOS) {
  const src = quitaAyudas(quitaComentarios(readFileSync(f, 'utf8')));
  const mezcladas = [];
  for (const g of [...literales(src), ...marcado(src)]) {
    if (g.length < 20 || PERMITIDO.some((x) => x.test(g))) continue;
    const ingles = /\b(?:the|and|with|from|this|that|of|for|is|are|than|both|leg|squad|asymmetry|percentile)\b/i.test(g);
    if (ingles && ACENTO.test(g)) mezcladas.push(g);
  }
  check(`${f}: ninguna frase a medias (inglés y español en la misma)`, mezcladas.length === 0, mezcladas.slice(0, 2).map((x) => `«${x.slice(0, 100)}»`).join(' | '));
}

// ---------- Un nombre, un dato (23/12/2026) ----------
//
// «Squad» era un nombre que no existe en la base de datos de Dani: la referencia construida con todos los jugadores se llama P50 La Liga. La
// palabra se había colado en una treintena de textos visibles —tablas, títulos emergentes, conclusiones— y hacía parecer que el dashboard
// comparaba contra dos grupos distintos cuando siempre compara contra el mismo. Este guardia vigila que no vuelva.
{
  const PROHIBIDAS = [[/\bsquad\b/i, 'squad (el dato se llama La Liga)'], [/\bteam median\b/i, 'team median (es P50 La Liga)'], [/\bgroup median\b/i, 'group median (es P50 La Liga)']];
  const culpables = [];
  for (const f of TRADUCIDOS) {
    const src = quitaAyudas(quitaComentarios(readFileSync(f, 'utf8')));
    for (const g of [...literales(src), ...marcado(src)]) {
      for (const [re, nombre] of PROHIBIDAS) if (re.test(g)) culpables.push(`${f}: ${nombre}`);
    }
  }
  check('ningún texto visible usa un nombre que no existe en la base de datos', culpables.length === 0, [...new Set(culpables)].slice(0, 4).join(' | '));
}

// ---------- Un solo motor de formato (23/12/2026) ----------
//
// Había seis copias de `nf` con tres decimales por defecto distintos (0, 1 y 2) y dos copias del formato de decimales fijos, además de una fecha
// escrita con `toLocaleDateString`, que no rellena con ceros. Leer `nf(x)` no decía qué salía por pantalla. Las pantallas conservan su nombre y
// sus decimales, pero la implementación es una. Esto vigila que no vuelva a aparecer otra.
{
  const propios = [];
  for (const f of readdirSync('.')) {
    if (!f.endsWith('.js') || f === 'util.js' || f === 'fechas.js' || f === 'libs.js') continue;
    const txt = quitaComentarios(readFileSync(f, 'utf8'));
    if (/toLocaleString\('es-ES'/.test(txt)) propios.push(`${f}: formato de número propio`);
    if (/toLocaleDateString/.test(txt)) propios.push(`${f}: formato de fecha propio`);
  }
  check('ninguna pantalla formatea números o fechas por su cuenta', propios.length === 0, propios.slice(0, 4).join(' | '));
}

// La propia lista tiene que estar viva: si alguien la vacía, la prueba pasaría sin comprobar nada.
check('la lista de ficheros protegidos no está vacía', TRADUCIDOS.length >= 27, String(TRADUCIDOS.length));
// Las excepciones se cuentan: si esta lista empieza a crecer, es que se está usando para no traducir.
check('las excepciones siguen siendo pocas y justificadas', EXCEPCIONES.length <= 2, String(EXCEPCIONES.length));
check('el detector reconoce español cuando lo hay', esEspanol('La pierna menos fuerte es la de menor perímetro') && esEspanol('No hay sesiones válidas'));
check('y no marca inglés por un «no» o un «la»', !esEspanol('No appreciable asymmetry') && !esEspanol('no data') && !esEspanol('Percentile 50 of 84 La Liga players'));

// Las dos regresiones que este guardia NO vio en su primera versión, convertidas en autoprueba. Si alguien vuelve a excluir el texto con
// interpolaciones, o vuelve a contar el `>` de una flecha como marcado, estas dos líneas se encienden antes que los ficheros.
const CASO_MEZCLA = 'html`<p class="muted">More asymmetry is worse. Una asimetría en la deceleración no es lo mismo que una en el empuje${x ? ` (${y})` : \'\'}; la media se calcula con el Personal Average.</p>`';
const CASO_CODIGO = 'const f = xs.map((x) => ({ desde: x.a, hasta: x.b })); // semianchura del eje';
check('el guardia ve el texto visible aunque lleve valores interpolados y etiquetas dentro',
  marcado(CASO_MEZCLA).some((g) => esEspanol(g)), JSON.stringify(marcado(CASO_MEZCLA)).slice(0, 160));
check('y no confunde el código de una flecha con marcado', !marcado(CASO_CODIGO).some((g) => esEspanol(g)), JSON.stringify(marcado(CASO_CODIGO)).slice(0, 160));

console.log(failed ? `\n${failed} FALLO(S)` : '\nTodo correcto');
process.exit(failed ? 1 : 0);
