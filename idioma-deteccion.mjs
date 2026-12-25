// ¿Está esta frase en español? UNA sola definición, para los dos guardias que la necesitan.
//
// NACE EL 24/12/2026, Y NO POR ORDEN. Ese día el control de idioma acumuló CINCO agujeros, tres de ellos en la misma función: intentaba
// averiguar qué ve el usuario analizando el CÓDIGO FUENTE con expresiones regulares, es decir, era un parser de htm escrito a mano. El quinto
// agujero fue el que decidió la cosa: al desenvolver una plantilla con plantillas anidadas dentro se perdía el texto que quedaba ENTRE los
// trozos, y que se perdiera o no dependía de la PROFUNDIDAD DE ANIDAMIENTO. O sea: lo que el guardia alcanzaba a ver cambiaba solo con que
// alguien envolviera un bloque en otro condicional, sin que nada avisara. Eso no se parchea; se cambia de dónde sale la verdad.
//
// Desde entonces hay dos guardias con papeles distintos, y los dos preguntan aquí si una frase es española:
//   · `prueba-navegador.cjs` recorre el dashboard PINTADO y lee los nodos de texto del DOM. Es la autoridad sobre lo que se ve: no parsea nada,
//     así que no puede tener puntos ciegos de parsing. A cambio solo alcanza las pantallas y los estados que la prueba visita.
//   · `prueba-idioma.test.mjs` sigue leyendo el código fuente, pero ya solo para CONTAR la deuda por fichero y vigilar que un fichero terminado
//     no reabra. Es completo y aproximado, y en su cabecera está escrito qué no puede ver.
//
// Aquí dentro no se mira marcado ni código: entra una frase y sale un sí o un no. Lo que cada guardia considera «una frase» es asunto suyo.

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
// 24/12/2026: «mejora», «empeora» y sus familias NO llevan tilde y NO son palabras funcionales, así que ni ACENTO ni PISTAS las veían, y una
// palabra suelta ni siquiera llegaba a contar pistas (la línea `if (!/\s/.test(g)) return false`). Dos textos traducidos a medias se colaron
// enteros por ahí: «Mejora (real change)» y la leyenda «mejora · empeora». VOCES se comprueba ANTES de esa línea, así que es el sitio donde
// una sola palabra basta para delatar el español, igual que una tilde.
const VOCES = /\b(?:mejora|mejoran|mejorar|mejoras|mejorado|empeora|empeoran|empeorar|empeorado|aumenta|aumentan|disminuye|disminuyen|pierna|piernas|plantilla|izquierda|izquierdo|derecha|derecho|ambas|ambos|sano|lesionado|estimado|estimada|estimadas|estimados|diferencia|diferencias|resultado|resultados|valoracion|valoraci\u00f3n|promedio|cambio|cambios|tendencia|periodo|muestra|descargar|descarga|imagen|imagenes|im\u00e1genes|excluir|excluida|excluidas|incluir|reincorporar|acciones|origen|hora|motivo|opcional|medida|medidas|bloque|bloques|exploracion|exploraci\u00f3n|observaciones|molestia|hallazgo|hallazgos|casillas|pulsa|quitar|nuevo|nueva|protocolo|guardada|guardadas|corregida|sustituye|definitiva|definitivamente|fusion|fusi\u00f3n|jugador|jugadores|puesto|cualidad|cualidades|fecha|fechas|valor|valores|lado|lados|pierna|piernas|peso|pesos|carga|cargas|cancelar|anadir|a\u00f1adir|eliminar|borrar|guardar|exportar|importar|ordenar|mostrar|ocultar|buscar|editar|estado|posicion|posici\u00f3n|posiciones|puntuacion|puntuaci\u00f3n|referencia|referencias|sesion|sesi\u00f3n|sesiones|asimetria|asimetr\u00eda|asimetrias|asimetr\u00edas|percentil|evolucion|evoluci\u00f3n|umbral|umbrales|plantilla|altura|salto|saltos|fuerza|derecha|izquierda|siguiente|resumen|ficha|temporada|copia|copias|prueba|pruebas|repeticion|repetici\u00f3n|repeticiones|grado|grados|ninguno|ninguna|ningun|ning\u00fan|escribe|elige|calculando|corregir|confirmar|pendiente|acuerdo|ejercicio|recta|mediana)\b/i;
const CITA = /\bet al\.\s*\d{4}/;  // «Conceição et al. 2016»: una cita no se traduce.
const PERMITIDO = [CITA, /&&|\|\||=>|===|\?\?/, 
  /^[a-z0-9-]+$/, CLASES,                        // claves internas: 'sin-dato', 'mod-alta'…
  /^\s*[\d.,\s%·–-]+\s*$/,               // solo números y símbolos
  /<|="/,                                // trozos de marcado que el escáner recorta entre dos comillas de un atributo
];

// «con» es el prefijo de VALD para concentric («con impulse 100 ms», «con peak power»), y a la vez una palabra funcional española: dos nombres
// de columna en una frase inglesa bastaban para que el detector la diera por española. Se quita el «con» SOLO cuando le sigue una palabra de
// VALD, que es lo que lo convierte en nombre de dato y no en preposición.
const NOMBRES_PROPIOS = /\bLa Liga\b|\b(?:Déficits|Asimetrías|Edición|Antropometría|Catálogo|Ajustes|Configuración)\b|\bcon(?= (?:impulse|peak|mean|avg|rfd|p1|p2)\b)/gi;
const esEspanol = (g0) => {
  const g = g0.replace(NOMBRES_PROPIOS, ' ').replace(/\s+/g, ' ').trim();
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

export { ACENTO, PISTAS, INGLES, VOCES, CITA, PERMITIDO, EXCEPCIONES, CLASES, NOMBRES_PROPIOS, esEspanol, todoMayusculas };
