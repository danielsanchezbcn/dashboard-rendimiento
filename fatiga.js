// fatiga.js — LOAD MONITORING: estado de fatiga de un jugador comparando cada sesión de CMJ con SU PROPIA normalidad.
// Lógica pura: ni base de datos ni interfaz (como cohen.js).
//
// DE DÓNDE SALE (3/12/2026). El usuario pidió recrear el método de su Excel «CMJ_FATIGA_XAVI_RECHE.xlsx», con sus palabras: «El concepto que
// quiero sí q es tal cual el q hace este excel», y añadió «desconozco si los cálculos de este excel son los apropiados, deberíamos crear nuestro
// "lenguaje" para sustituir sus iconos». Así que el CONCEPTO es suyo y los CÁLCULOS están revisados, con los cambios anotados abajo uno por uno.
//
// QUÉ HACE EL EXCEL, exactamente (descifrado de sus fórmulas y de su formato condicional oculto):
//   · Hoja «db_cmj»: la exportación de ForceDecks intento a intento. Hoja «td_cmj»: una tabla dinámica de UN jugador, con sus sesiones por filas
//     (el valor de la sesión es la media de sus intentos) y, arriba, cinco filas de resumen: Promedio, Desviación (STDEV.P), CV, CV*2 y SWC (0.2).
//   · Por cada sesión y variable: Z = (valor − promedio) ÷ desviación, con la fórmula «=IF(E11="","",(E11-E$2)/E$3)».
//   · Cinco iconos sobre esa Z, con los cortes −1, −0,5, −0,25 y +0,25. En la duración de la fase excéntrica los iconos van al revés y los cortes
//     son −0,25, +0,25, +0,5 y +1: es EXACTAMENTE la misma regla reflejada, porque en esa variable más es peor. No es una excepción, es la misma
//     regla aplicada a una variable de dirección contraria: aquí eso lo resuelve solo la dirección del catálogo.
//   · Las filas CV, CV*2 y SWC (0.2) están calculadas y NINGÚN icono las usa.
//   · La hoja «Calendari» etiqueta cada fecha como MD-1 o MD+1, y el método tampoco la usa.
//
// LOS CUATRO CAMBIOS, y por qué cada uno. Ninguno es estético: los tres primeros arreglan errores que se pueden demostrar con números.
//
// 1) LÍNEA BASE SIN LA SESIÓN QUE SE JUZGA («leave-one-out»). En el Excel el promedio y la desviación incluyen la propia sesión evaluada, así que
//    una sesión mala se mete en su propia referencia y se denuncia menos de lo que debería. Con pocas sesiones no es un matiz, es una rotura:
//    con desviación poblacional sobre n sesiones, |Z| NO PUEDE pasar de √(n−1) —comprobado por simulación, no de memoria—, de modo que
//      · con n = 2 sesiones, las dos salen con |Z| = 1 EXACTAMENTE, siempre, cualesquiera que sean los valores: la peor marca ALERT y la mejor
//        ABOVE, aunque las dos sesiones sean casi idénticas. En la propia hoja del Excel hay un jugador con 2 sesiones al que le pasa esto.
//      · con n = 3, |Z| no pasa de 1,41; con n = 4, de 1,73.
//    Aquí la referencia de cada sesión son LAS OTRAS sesiones del jugador, igual que la regla D28a del dashboard (el jugador evaluado no entra en
//    la referencia que lo juzga). Con eso la Z no tiene techo y una sesión mala sí puede destacar.
// 2) DESVIACIÓN CON n−1 en lugar de STDEV.P: es la desviación de una muestra (sus sesiones son una muestra de su normalidad, no la población
//    entera), y es la que ya usa el resto del dashboard —percentiles, Cohen, cambio longitudinal—. Mezclar las dos daría números que no cuadran
//    entre pantallas.
// 3) MÍNIMO DE SESIONES DE REFERENCIA. El Excel no pone ninguno y calcula Z con 2 sesiones. Los datos del usuario (481 sesiones de CMJ de 82
//    jugadores, 7/11/2026) tienen una MEDIANA DE 3 SESIONES por jugador: sin mínimo, casi toda la plantilla saldría con banderas inventadas.
//    Por debajo del mínimo esto no pinta banda: dice que aún no hay normalidad con la que comparar.
// 4) SÍNTESIS POR SESIÓN. El Excel deja ocho iconos y que el ojo decida. Eso no es neutral: con una línea base de 10 sesiones, un Z ≤ −1 aparece
//    por azar en ~18 % de las sesiones de una serie (es P(t) con la corrección por línea base, no el 15,9 % de la normal), así que
//    «al menos una de las ocho series en ALERT» ocurre en el 42-62 % de las sesiones NORMALES según la correlación entre series. Dicho claro:
//    leer las banderas una a una señalaría fatiga más de la mitad de las veces sin que haya pasado nada. La síntesis arregla eso.
//
// Y LA SÍNTESIS NO ES UNA MEDIA DE LAS OCHO. Medido sobre los datos reales de la propia hoja del Excel (11 jugadores, mediana de 17 sesiones cada
// uno, 119 sesiones con Z dentro del jugador), las ocho series no son ocho informaciones: son TRES.
//   · Bloque IMPULSO — RSI (FT:CT en su hoja), impulso concéntrico de 100 ms y sus dos piernas, y duración de la fase de deceleración (en
//     negativo): se mueven juntas con |r| entre 0,85 y 0,97. Cinco series que dicen casi lo mismo.
//   · Bloque ALTURA — la altura de salto va casi suelta: r entre 0,09 y 0,22 con TODAS las demás.
//   · Bloque ATERRIZAJE — las dos fuerzas de aterrizaje van juntas (r = 0,67) y casi no se relacionan con el impulso (r entre 0,06 y 0,19).
// Promediar las ocho daría al bloque de impulso cinco votos contra uno, y la síntesis sería casi solo «cómo va su impulso». Así que se promedia
// DENTRO de cada bloque y luego se promedian los bloques: un voto por información real. Aviso honesto: esas correlaciones son de la hoja de Xavi
// Reche (11 jugadores, 2023), no de los datos del usuario; se recalcularán sobre los suyos cuando importe las columnas por pierna.
//
// LO QUE NO SE PROMETE: nada de esto distingue fatiga de un mal día, de una sesión mal ejecutada o de un cambio de estrategia de salto. Es un
// detector de «esta sesión se sale de su normalidad», que es lo que el método puede dar.

// ---------- Las cinco bandas ----------

// En el orden en que empeoran. El lenguaje lo eligió el usuario el 3/12/2026 entre tres opciones: «ALERT / LOW / SLIGHT / NORMAL / ABOVE», en
// mayúscula corta, para que hable igual que el NORMAL / MOD HIGH / HIGH de Cohen que ya tiene en asimetrías.
// Los cortes son los del Excel. La Z que entra aquí va YA ORIENTADA: negativa = peor que su normalidad, sea la variable de más-es-mejor o de
// menos-es-mejor. El borde exacto cae siempre en la banda MEJOR, como en el resto del dashboard.
export const BANDAS_FATIGA = [
  { clave: 'alert', titulo: 'ALERT', banda: 'rojo', rango: 'Z ≤ −1', texto: 'Muy por debajo de su normalidad' },
  { clave: 'low', titulo: 'LOW', banda: 'naranja', rango: '−1 < Z ≤ −0,5', texto: 'Claramente por debajo' },
  { clave: 'slight', titulo: 'SLIGHT', banda: 'amarillo', rango: '−0,5 < Z ≤ −0,25', texto: 'Algo por debajo' },
  { clave: 'normal', titulo: 'NORMAL', banda: 'verde-suave', rango: '−0,25 < Z < +0,25', texto: 'Dentro de su normalidad' },
  { clave: 'above', titulo: 'ABOVE', banda: 'verde', rango: 'Z ≥ +0,25', texto: 'Por encima de su normalidad' },
];
export const defBandaFatiga = (clave) => BANDAS_FATIGA.find((b) => b.clave === clave) ?? null;
export const BANDAS_AVISO = ['alert', 'low']; // las dos que se cuentan como aviso en la síntesis

// Margen para que un valor que cae EXACTAMENTE en un corte no cambie de banda por el error de coma flotante (0,1 + 0,2 ≠ 0,3).
const EPS = 1e-9;

// Clasifica una Z ya orientada. Devuelve la clave de la banda, o null si la Z no es un número.
export function bandaFatiga(z) {
  if (!Number.isFinite(z)) return null;
  if (z <= -1 + EPS) return 'alert';
  if (z <= -0.5 + EPS) return 'low';
  if (z <= -0.25 + EPS) return 'slight';
  if (z < 0.25 - EPS) return 'normal';
  return 'above';
}

// ---------- Línea base ----------

// Media y desviación típica MUESTRAL (n−1) de una lista de valores. Igual que mediaSd de cohen.js, repetida aquí a propósito: este módulo no
// depende de aquel, y si algún día cambia la banda de Cohen no debe moverse la línea base de fatiga.
export function lineaBase(valores) {
  const xs = (valores ?? []).filter((v) => Number.isFinite(v));
  const n = xs.length;
  if (n < 2) return { n, media: n === 1 ? xs[0] : null, sd: null, cv: null };
  const media = xs.reduce((a, b) => a + b, 0) / n;
  const sd = Math.sqrt(xs.reduce((a, b) => a + (b - media) ** 2, 0) / (n - 1));
  // CV solo tiene sentido si la media no pasa por cero ni es negativa (una variable que puede ser negativa no tiene CV interpretable).
  const cv = media > 0 && Number.isFinite(sd) ? sd / media : null;
  return { n, media, sd, cv };
}

// Sesiones de referencia mínimas (las OTRAS, sin contar la que se juzga). Cinco es el valor por defecto, y el usuario puede subirlo en la
// pantalla. Por qué cinco y no dos: con cinco, la desviación ya se estima con un error relativo de ~1/√(2·(n−1)) ≈ 35 %, que es mucho pero
// permite una lectura orientativa; con dos o tres la Z está acotada por construcción (ver nota 1 de arriba) y no significa nada. Por debajo de
// diez la banda se marca como orientativa en pantalla, no se oculta: el usuario decide.
export const MIN_BASE = 5;
export const BASE_FIABLE = 10;

// QUÉ SESIONES FORMAN LA REFERENCIA. Dos lecturas, las dos defendibles, que responden a preguntas distintas:
//   · 'anteriores' (por defecto) — solo las sesiones PREVIAS. Responde «ese día, con lo que se sabía entonces, estaba fuera de lo suyo?». Es lo que
//     hace de verdad un sistema de monitorización, no mira al futuro, y es lo que describió el usuario: «a medida de ir acumulando su normalidad».
//     Precio: las primeras sesiones de cada jugador no tienen banda hasta que acumula el mínimo.
//   · 'todas' — todas las demás, antes y después. Es lo que hace el Excel (su promedio abarca la columna entera). Más estable y mejor para mirar
//     atrás, pero usa información que ese día no existía, así que no sirve para juzgar si el método HABRÍA avisado.
// En la ÚLTIMA sesión, que es la que se mira hoy, las dos dan exactamente lo mismo: no hay sesiones posteriores.
export const MODOS_BASE = [
  { clave: 'anteriores', titulo: 'Solo las sesiones anteriores', nota: 'Sin mirar al futuro: es la lectura de monitorización.' },
  { clave: 'todas', titulo: 'Todas sus demás sesiones', nota: 'Como el Excel. Más estable, pero usa sesiones posteriores a la que juzga.' },
];
export const MODO_BASE = 'anteriores';

// Z de una sesión contra las otras sesiones del jugador. valores = la serie completa EN ORDEN CRONOLÓGICO; i = índice de la sesión que se juzga.
// La sesión evaluada nunca entra en su propia referencia (regla D28a del dashboard). Devuelve la Z y la línea base usada, para poder comprobar el
// número a mano en pantalla.
export function zLeaveOneOut(valores, i, { minBase = MIN_BASE, modo = MODO_BASE } = {}) {
  const xs = valores ?? [];
  if (!Number.isFinite(xs[i])) return { z: null, base: { n: 0, media: null, sd: null, cv: null }, suficiente: false, razon: 'Esta sesión no tiene valor.' };
  const otros = xs.filter((v, k) => k !== i && (modo === 'todas' || k < i) && Number.isFinite(v));
  const base = lineaBase(otros);
  if (base.n < minBase) return { z: null, base, suficiente: false, razon: `Hacen falta ${minBase} sesiones de referencia y hay ${base.n}${modo === 'anteriores' ? ' antes de esta' : ''}.` };
  if (!Number.isFinite(base.sd) || base.sd <= 0) return { z: null, base, suficiente: false, razon: 'Sus otras sesiones tienen todas el mismo valor: no hay variabilidad con la que comparar.' };
  return { z: (xs[i] - base.media) / base.sd, base, suficiente: true, razon: null };
}

// ---------- Las ocho series y sus tres bloques ----------

// Los bloques salen de la correlación MEDIDA en los datos reales (ver la cabecera). El orden es el de lectura: primero lo que más se mueve con la
// fatiga según su propio Excel, la altura aparte, y el aterrizaje al final.
export const BLOQUES_FATIGA = [
  { clave: 'impulso', titulo: 'Impulso y tiempos', nota: 'Sus cinco series se mueven juntas (|r| 0,85–0,97): cuentan como UNA información, no como cinco.' },
  { clave: 'altura', titulo: 'Altura de salto', nota: 'Va casi suelta del resto (r 0,09–0,22): cuenta como información propia.' },
  { clave: 'aterrizaje', titulo: 'Aterrizaje', nota: 'Apenas se relaciona con el impulso (r 0,06–0,19), así que aporta información propia. Hoy solo con la asimetría: detecta que una pierna se descuelgue, no que bajen las dos.' },
];
export const defBloqueFatiga = (clave) => BLOQUES_FATIGA.find((b) => b.clave === clave) ?? null;

// Las ocho series que pidió el usuario, literalmente: «RSI, JH, Con Imp100, Con Imp 100 left y right, Eccentric duration, Peak Landing Force
// Left y Right». Donde el Excel usa FT:CT el usuario usa RSI MOD —decisión suya del 1/12/2026— y VALD documenta FT:CT como «comparable a
// RSImod», así que la sustitución es coherente.
// `lado` es 'S' para las bilaterales y 'L'/'R' para las de pierna. `variable` es el NOMBRE en el catálogo; si no existe o no tiene datos, la
// serie aparece como «sin datos» y no rompe nada.
// LA FUERZA DE ATERRIZAJE, y por qué no está por piernas. El 3/12/2026 el usuario avisó: «Con Peak Landing no puedo pasarte los datos por separado
// porque solo me deja 20 variables, seguiré pasándote la asimetría ya calculada». Así que de ese bloque solo hay la ASIMETRÍA, y se vigila esa, en
// MAGNITUD (cuanto más asimétrico, peor: dirección «menos es mejor»). Hay que ser honesto con lo que eso detecta y lo que no:
//   · SÍ detecta que una pierna se descuelgue de la otra, que es la mitad del motivo por el que él metía las dos piernas;
//   · NO detecta que las DOS bajen juntas, porque la asimetría se queda igual. Esa parte se pierde hasta que ForceDecks le deje exportar más
//     columnas, o hasta que decida cambiar una variable del fichero por la fuerza de aterrizaje bilateral.
export const TEST_FATIGA = 'CMJ';
export const VAR_CI100_PIERNA = 'CON IMPULSE 100ms PER LIMB';
export const VAR_PLF_ASIM = 'PEAK LANDING FORCE ASYM';
export const SERIES_FATIGA = [
  { clave: 'rsi', variable: 'RSI MOD', lado: 'S', etiqueta: 'RSI modificado', corto: 'RSI mod', bloque: 'impulso', nota: 'Refleja los cambios: es la serie que antes se mueve.' },
  { clave: 'ci100', variable: 'CON IMPULSE 100ms', lado: 'S', etiqueta: 'Impulso concéntrico 100 ms', corto: 'Imp. con. 100 ms', bloque: 'impulso', nota: 'Métrica clave de rendimiento.' },
  { clave: 'ci100-l', variable: VAR_CI100_PIERNA, lado: 'L', etiqueta: 'Impulso concéntrico 100 ms · izquierda', corto: 'Imp. 100 ms izq.', bloque: 'impulso' },
  { clave: 'ci100-r', variable: VAR_CI100_PIERNA, lado: 'R', etiqueta: 'Impulso concéntrico 100 ms · derecha', corto: 'Imp. 100 ms der.', bloque: 'impulso' },
  { clave: 'eccdur', variable: 'ECC DECEL PHASE DURATION', lado: 'S', etiqueta: 'Duración de la fase de deceleración', corto: 'Dur. deceleración', bloque: 'impulso' },
  { clave: 'jh', variable: 'JH (imp-mom)', lado: 'S', etiqueta: 'Altura de salto', corto: 'Altura', bloque: 'altura' },
  // La única del bloque de aterrizaje: se vigila su MAGNITUD y la dirección se fija aquí porque las asimetrías no llevan dirección en el catálogo.
  { clave: 'plf-asym', variable: VAR_PLF_ASIM, lado: 'S', etiqueta: 'Asimetría de la fuerza de aterrizaje', corto: 'Asim. aterrizaje', bloque: 'aterrizaje', magnitud: true, direccion: 'lower' },
];

// Orienta una Z según la dirección de la variable en el CATÁLOGO: si menos es mejor (la duración de la fase de deceleración, por ejemplo), se le
// da la vuelta, de modo que una Z negativa siempre signifique «peor que su normalidad». Esto es lo que hace que la inversión de iconos del Excel
// salga sola, sin caso especial.
// Si la variable no tiene dirección, no se orienta y se devuelve null: una banda sin dirección sería una banda inventada.
export function orientar(z, direccion) {
  if (!Number.isFinite(z)) return null;
  if (direccion === 'higher') return z;
  if (direccion === 'lower') return -z;
  return null;
}

// ---------- Una serie completa ----------

// puntos = [{ fecha, valor }] en orden cronológico. Devuelve una celda por punto con su Z orientada y su banda.
// `magnitud` para las series de asimetría: lo que se vigila es |valor|, porque un 10 % a la izquierda y un 10 % a la derecha son la misma
// desviación de la simetría; el signo solo dice de qué lado, y promediar valores con signo cancelaría los cambios de lado (el mismo error que
// ya se corrigió en `asimetriaCalculada` el 1/12/2026).
export function serieFatiga({ puntos = [], direccion = null, minBase = MIN_BASE, magnitud = false, modo = MODO_BASE } = {}) {
  const valores = puntos.map((p) => (magnitud && Number.isFinite(p.valor) ? Math.abs(p.valor) : p.valor));
  return puntos.map((p, i) => {
    const { z, base, suficiente, razon } = zLeaveOneOut(valores, i, { minBase, modo });
    const zo = suficiente ? orientar(z, direccion) : null;
    return {
      fecha: p.fecha, sessionId: p.sessionId ?? null, valor: valores[i], crudo: p.valor, bruto: z, z: zo, banda: bandaFatiga(zo), base,
      suficiente: suficiente && zo !== null,
      razon: suficiente && zo === null ? 'La variable no tiene dirección «mejor/peor» en el catálogo: sin ella no se puede decir si subir es bueno.' : razon,
      fiable: base.n >= BASE_FIABLE,
    };
  });
}

// ---------- Síntesis de una sesión ----------

// celdas = [{ clave, bloque, z }] de UNA sesión (solo las que tienen Z). Promedia dentro de cada bloque y luego los bloques entre sí: un voto por
// información real, no por serie (ver la cabecera). Devuelve también los avisos por si se quiere leer el detalle.
export function sintesisSesion(celdas = []) {
  const utiles = celdas.filter((c) => Number.isFinite(c.z));
  const bloques = BLOQUES_FATIGA.map((b) => {
    const xs = utiles.filter((c) => c.bloque === b.clave).map((c) => c.z);
    return { clave: b.clave, titulo: b.titulo, n: xs.length, z: xs.length ? xs.reduce((a, x) => a + x, 0) / xs.length : null };
  });
  const conDato = bloques.filter((b) => Number.isFinite(b.z));
  const z = conDato.length ? conDato.reduce((a, b) => a + b.z, 0) / conDato.length : null;
  const avisos = utiles.filter((c) => BANDAS_AVISO.includes(bandaFatiga(c.z)));
  return {
    z, banda: bandaFatiga(z), bloques, bloquesConDato: conDato.length, series: utiles.length,
    avisos: avisos.length, clavesAviso: avisos.map((c) => c.clave),
  };
}

// ---------- Lecturas de causa (14/12/2026, conceptos aportados por el usuario) ----------
// El método dice que una sesión se sale de la normalidad y POR DÓNDE; no dice por qué. Estas lecturas son lo que el usuario interpreta a partir de
// qué series se mueven juntas, y se muestran como hipótesis, nunca como diagnóstico. Dos avisos que no hay que perder de vista:
//   · El usuario pidió (14/12/2026) que salgan SIEMPRE que se cumpla el patrón, también en sesiones dentro de la normalidad. La síntesis por
//     bloques sigue siendo quien dice si la sesión se sale: estas frases explican una posible causa, no declaran fatiga por su cuenta.
//   · La Z que se mira aquí está ORIENTADA (negativa = peor que su normalidad). En la duración de la fase de deceleración, donde menos es mejor,
//     «aumenta la duración» —que es lo malo— es una Z BAJA, no alta. Escribir las reglas en bandas y no en el valor crudo evita ese tropiezo.
// Umbrales: las bandas que ya están en pantalla (decisión del usuario, 14/12/2026). Baja = LOW o ALERT · Normal = NORMAL · Alta = ABOVE.
const BAJA = ['low', 'alert'], NORMAL = ['normal'], ALTA = ['above'];
const enc = (b, conj) => !!b && conj.includes(b);

export const LECTURAS_FATIGA = [
  { clave: 'jh-sube', cuando: (b) => enc(b.jh, ALTA),
    texto: 'La altura de salto está por encima de su normalidad: efecto positivo del trabajo de alta velocidad.',
    matiz: 'Un jugador que se centra en este parámetro puede puntuar bien aquí mientras otras series delatan la fatiga.' },
  { clave: 'hsr', cuando: (b) => enc(b.jh, BAJA) && enc(b.eccdur, ALTA),
    texto: 'Baja la altura de salto y se acorta la fase de deceleración: la fatiga podría venir del trabajo de alta velocidad.' },
  { clave: 'central', cuando: (b) => enc(b.jh, BAJA) && enc(b.eccdur, NORMAL),
    texto: 'Baja la altura de salto con la fase de deceleración en su normalidad: apunta a fatiga central, por volumen o carga general.' },
  { clave: 'sin-dano', cuando: (b) => enc(b.eccdur, NORMAL),
    texto: 'La fase de deceleración está en su normalidad: no hay señal de daño mecánico por deceleraciones ni por carga excéntrica.' },
  { clave: 'no-recupera', cuando: (b) => enc(b.rsi, NORMAL) && enc(b.jh, NORMAL) && enc(b.eccdur, BAJA),
    texto: 'RSI y altura en su normalidad pero la fase de deceleración se alarga: no está recuperando de las deceleraciones ni de la carga excéntrica.' },
];

// El impulso concéntrico de 100 ms es, para el usuario, la métrica clave de rendimiento, así que la lectura lo nombra siempre que haya base para
// juzgarlo, y además dice DE DÓNDE sale (15/12/2026, pedido suyo): un bilateral que baja puede esconder una pierna que ha mejorado, y un bilateral
// en su normalidad puede estar tapando una pierna que se descuelga. Las dos cosas son hallazgos, y ninguna se ve mirando solo el número de arriba.
//
// Aviso que acompaña a esos dos casos y que no es un matiz menor: el valor bilateral NO es la suma de las piernas. Medido sobre las 497 filas del
// fichero del usuario, bilateral ÷ (izquierda + derecha) = 0,619 ± 0,047, y hay filas donde el bilateral es MENOR que cada pierna por separado. Son
// medidas distintas, así que pueden moverse en sentidos opuestos sin contradecirse: por eso la divergencia se presenta como información, no como
// un error de medida que haya que explicar.
const NO_ES_SUMA = 'El valor bilateral no es la suma de las dos piernas: son medidas distintas y pueden moverse en sentidos opuestos sin contradecirse.';
const TEXTO_BIPODAL = {
  alert: 'El impulso concéntrico de 100 ms —la métrica clave de rendimiento— está muy por debajo de su normalidad.',
  low: 'El impulso concéntrico de 100 ms —la métrica clave de rendimiento— está por debajo de su normalidad.',
  slight: 'El impulso concéntrico de 100 ms —la métrica clave de rendimiento— está algo por debajo de su normalidad.',
  normal: 'El impulso concéntrico de 100 ms —la métrica clave de rendimiento— está dentro de su normalidad.',
  above: 'El impulso concéntrico de 100 ms —la métrica clave de rendimiento— está por encima de su normalidad.',
};
const PIERNA = { L: 'izquierda', R: 'derecha' };

export function lecturasImpulso100(bandas = {}) {
  const bi = bandas.ci100, izq = bandas['ci100-l'], der = bandas['ci100-r'];
  if (!bi) return []; // sin base suficiente para el bilateral no se dice nada: la tabla ya lo marca como sin juzgar
  const out = [{ clave: 'ci100-bipodal', texto: TEXTO_BIPODAL[bi], matiz: null }];

  if (!izq && !der) {
    out.push({ clave: 'ci100-sin-piernas', matiz: null,
      texto: 'Todavía no hay historial suficiente por pierna para desglosar de dónde sale ese valor.' });
    return out;
  }
  const lados = [['L', izq], ['R', der]].filter(([, b]) => b);
  const arriba = lados.filter(([, b]) => enc(b, ALTA)).map(([l]) => PIERNA[l]);
  const abajo = lados.filter(([, b]) => enc(b, BAJA)).map(([l]) => PIERNA[l]);

  if (enc(bi, BAJA) && arriba.length) {
    out.push({ clave: 'ci100-divergencia', matiz: NO_ES_SUMA,
      texto: `La bajada no es general: la pierna ${arriba.join(' y la ')} está por encima de su normalidad${abajo.length ? `, y la ${abajo.join(' y la ')} por debajo` : ''}.` });
  } else if (enc(bi, BAJA) && abajo.length === 2) {
    out.push({ clave: 'ci100-ambas', matiz: null, texto: 'Bajan las dos piernas a la vez: la caída no sale de una sola.' });
  } else if (enc(bi, BAJA) && abajo.length === 1) {
    out.push({ clave: 'ci100-una', matiz: null, texto: `La que se descuelga es la pierna ${abajo[0]}; la otra se mantiene en su normalidad.` });
  } else if (!enc(bi, BAJA) && abajo.length) {
    out.push({ clave: 'ci100-oculto', matiz: NO_ES_SUMA,
      texto: `El valor bilateral no lo delata, pero la pierna ${abajo.join(' y la ')} está por debajo de su normalidad.` });
  }
  return out;
}

// Qué pierna evita al aterrizar. La serie de aterrizaje se vigila en MAGNITUD, así que el signo —que es el que dice el lado— se pierde por el
// camino y hay que leerlo del valor crudo de la sesión. Convenio del dashboard: la asimetría va con signo y la derecha es positiva, es decir,
// positivo = la derecha aterriza con MÁS fuerza. Y la que evita es la que recibe MENOS (decisión del usuario, 14/12/2026), o sea la contraria:
// positivo → evita la izquierda. Es una inversión fácil de equivocar, por eso va aquí con su prueba y no escrita en la pantalla.
export function ladoQueEvita(valorAsimetria) {
  if (!Number.isFinite(valorAsimetria) || valorAsimetria === 0) return null;
  return valorAsimetria > 0 ? 'L' : 'R';
}

// Lecturas aplicables a una sesión. `bandas` es la banda de cada serie por su clave; `plf` es el valor CON SIGNO de la asimetría de aterrizaje.
export function lecturasFatiga(bandas = {}, { plf = null } = {}) {
  // El impulso de 100 ms va primero: es la métrica que el usuario considera clave, y el desglose por pierna matiza todo lo que venga detrás.
  const out = [...lecturasImpulso100(bandas), ...LECTURAS_FATIGA.filter((l) => l.cuando(bandas)).map(({ clave, texto, matiz }) => ({ clave, texto, matiz: matiz ?? null }))];
  const lado = ladoQueEvita(plf);
  if (lado) out.push({ clave: 'aterrizaje', matiz: null,
    texto: `Al aterrizar descarga la pierna ${lado === 'L' ? 'izquierda' : 'derecha'}: recibe menos fuerza que la ${lado === 'L' ? 'derecha' : 'izquierda'}.` });
  return out;
}

// Falsas alarmas MEDIDAS por simulación (3/12/2026), para que la pantalla pueda decir cuánto vale una bandera:
//   · una serie suelta en ALERT: ~18 % de las sesiones normales con 10 sesiones de referencia (24 % con 3, 17 % con 20).
//   · al menos una de las ocho en ALERT: 42-62 % de las sesiones normales, según la correlación entre series.
//   · la SÍNTESIS en ALERT: ~6 %, porque promediar por bloques reduce el ruido sin diluir la información.
export const FALSAS_ALERTAS = { serie: 0.18, algunaDeOcho: [0.42, 0.62], sintesis: 0.06 };
export const TEXTO_FALSAS_ALERTAS = 'Una bandera suelta vale poco: con una línea base de diez sesiones, un ALERT aparece por azar en el 18 % de las sesiones normales de cualquier serie, y «al menos una serie en ALERT» en el 42-62 % de ellas. La síntesis, que promedia por bloques, baja esa tasa al 6 %. Lee primero la síntesis y usa las series para saber POR DÓNDE.';

// ---------- Señal y ruido: ¿merece la pena vigilar esta serie? ----------

// El Excel calcula CV, CV*2 y SWC (0.2) y no los usa para nada. La razón por la que no los puede usar es que los saca de la MISMA desviación: el
// SWC (smallest worthwhile change) de Hopkins es 0,2 × la desviación ENTRE SUJETOS, y el CV es el ruido DENTRO del sujeto. Comparar 0,2 × SD con
// SD/media es comparar peras con manzanas, y de ahí que las filas quedaran muertas.
// Bien planteado, el criterio de la literatura (Kennedy y Drake, J Strength Cond Res 2021, «Improving the Signal-To-Noise Ratio When Monitoring
// Countermovement Jump Performance», doi 10.1519/JSC.0000000000002615, localizado en PubMed) es CV < SWC, y como los dos se dividen por la misma
// media se reduce a comparar DOS desviaciones distintas:
//     ruido del jugador (SD de sus sesiones)  <  0,2 × SD de la plantilla en esa variable
// «Bueno» si el ruido es menor que el SWC; «ideal» si es menor que la mitad. Si no llega, un cambio de esa serie en ese jugador no se distingue de
// su propio ruido, y su banda hay que leerla con pinzas. Esto NO bloquea la banda: informa.
export function senalRuido({ sdDentro, sdEntre } = {}) {
  if (!Number.isFinite(sdDentro) || !Number.isFinite(sdEntre) || sdDentro <= 0 || sdEntre <= 0) return { swc: null, ratio: null, clase: null };
  const swc = 0.2 * sdEntre;
  const ratio = swc / sdDentro; // > 1 = el cambio mínimo que importa es mayor que el ruido
  return { swc, ratio, clase: ratio >= 2 ? 'ideal' : ratio >= 1 ? 'bueno' : 'justo' };
}
export const TEXTO_SENAL_RUIDO = 'Compara el ruido del jugador (la desviación de sus propias sesiones) con el cambio más pequeño que merece la pena (0,2 × la desviación de la plantilla, el SWC de Hopkins). «Ideal» = el ruido es menos de la mitad del SWC; «bueno» = es menor; «justo» = es mayor, y entonces un cambio en esa serie no se distingue de su propia variabilidad.';

export const NOTA_FATIGA = 'Cada sesión se compara con las OTRAS sesiones de ese mismo jugador, no con la plantilla: lo que se mide es si HOY se sale de SU normalidad. La sesión que se juzga nunca entra en su propia referencia, y la desviación va con n−1.';
export const FUENTE_FATIGA = 'Método del Excel «CMJ_FATIGA_XAVI_RECHE», con la línea base, la desviación, el mínimo de sesiones y la síntesis corregidos (ver el documento del proyecto).';
