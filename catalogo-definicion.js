// catalogo-definicion.js — QUÉ CONTIENE el catálogo: bloques, manifestaciones, zonas, tests y sus variables, más las consultas de
// agrupación y orden que usan las pantallas.
//
// 24/12/2026: sale de `catalogo-inicial.js`, que tenía 731 líneas y mezclaba tres cosas: qué contiene el catálogo, cómo se pone al día una
// base existente y quién orquesta las dos. El motivo del reparto no es el tamaño, es el ACOPLAMIENTO: siete módulos importaban
// `catalogo-inicial.js` solo para leer una constante —`PERIMETERS`, `ELY_TEST`, `GRUPOS_NME`— y con ella se traían de dependencia las
// seiscientas líneas que REESCRIBEN la base de datos del usuario. Un módulo que necesita un nombre de test no debe depender de eso.
// Aquí no hay una sola línea que escriba: son datos y funciones puras.
import { mismoTest } from './nombres.js';
import { HIP_TEST, ESCALA_ROM, ESCALA_IMPINGEMENT } from './hip.js';
import { TOBILLO_TEST } from './tobillo.js';

export const BLOCKS = [
  { key: 'fuerza', name: 'Strength manifestations' },
  // 24/12/2026: se llamaba «Perímetros». El 10/11/2026 Dani pidió renombrar esa pestaña del perfil a «Datos antropométricos» («antes
  // Perímetros»), pero el cambio se hizo SOLO en la barra de pestañas, que llevaba el nombre escrito a mano, y nunca llegó a la fila de la
  // base de datos: el editor de catálogo siguió diciendo «Perímetros». Dos nombres para el mismo bloque durante mes y medio. Ahora la barra
  // lee el nombre del catálogo, así que el nombre bueno tiene que estar AQUÍ, que es de donde sale.
  { key: 'perimetros', name: 'Anthropometric data' },
  { key: 'nme', name: 'NME' },
];

// ---------- Nombres del catálogo que se tradujeron, y cómo se buscan (27/12/2026) ----------
//
// El usuario, viendo «Perímetros» en la propuesta de intervención: «aquí dice perímetros en castellano». No era una cadena del código: era el nombre
// de un registro de SU base de datos, así que no bastaba con cambiarlo aquí. Y renombrar el dato a secas habría roto SIETE sitios, porque estos
// nombres no son solo etiquetas: se usan como CLAVE DE BÚSQUEDA (la importación del Excel de antropometría busca su test por nombre, el muñeco de
// ángulos enlaza sus medidas por nombre, el alta manual de carga busca su variable por nombre…). Sin la copia de seguridad que él mandó no se habría
// visto hasta que le fallara la importación.
//
// De ahí esta tabla: VIEJO → NUEVO, en un solo sitio, y un comparador que la usa. La migración renombra los datos leyendo de aquí y las búsquedas
// aceptan los dos nombres leyendo de aquí, así que no hay forma de traducir un nombre y olvidarse de un buscador. Aceptar el viejo no es cortesía:
// una base que no se haya migrado todavía, o una copia antigua restaurada, siguen trayendo el nombre de antes.
export const RENOMBRES_CATALOGO = {
  blocks: {
    'Manifestaciones de la fuerza': 'Strength manifestations',
    'Datos antropométricos': 'Anthropometric data',
  },
  tests: { 'Perímetros': 'Perimeters' },
  variables: {
    'Carga máxima (kg)': 'Max load (kg)',
    '1RM estimado (kg)': 'Estimated 1RM (kg)',
    // 27/12/2026, erratas que el usuario mandó corregir al verlas: «THIGHT» por «THIGH», con una T de más, en dos perímetros. Entran por la misma
    // puerta que las traducciones porque el problema es idéntico: su Excel de antropometría trae las cabeceras con la errata, y la importación casa
    // la columna POR NOMBRE. Aceptando el nombre viejo, sus ficheros de siempre siguen importando sin que él tenga que tocarlos.
    'THIGHT PERIMETER (1 CM UNDER FOLD GLUTE)': 'THIGH PERIMETER (1 CM UNDER FOLD GLUTE)',
    'MIDDLE THIGHT PERIMETER': 'MIDDLE THIGH PERIMETER',
    'JURDAN PSOAS (THIGH ANGLE = FÉMUR vs HORIZONTAL)': 'JURDAN PSOAS (THIGH ANGLE = FEMUR vs HORIZONTAL)',
    'JURDAN RECTUS FEMORIS (FÉMUR vs TIBIA)': 'JURDAN RECTUS FEMORIS (FEMUR vs TIBIA)',
  },
};
const TODOS_LOS_RENOMBRES = { ...RENOMBRES_CATALOGO.blocks, ...RENOMBRES_CATALOGO.tests, ...RENOMBRES_CATALOGO.variables };
const normNombre = (s) => String(s ?? '').trim().toLowerCase();
// Todos los nombres por los que responde una cosa: el actual y los que tuvo antes.
export const nombresDe = (nuevo) => [nuevo, ...Object.entries(TODOS_LOS_RENOMBRES).filter(([, n]) => normNombre(n) === normNombre(nuevo)).map(([v]) => v)];
// El comparador que deben usar TODAS las búsquedas por nombre de catálogo. Ignora mayúsculas y espacios de los extremos, como ya hacían.
export const esNombre = (valor, nuevo) => nombresDe(nuevo).some((n) => normNombre(n) === normNombre(valor));

export const MAX_LOAD_NAME = 'Max load (kg)';
export const ISO_PAIRS = {
  'Hip Iso-Hold 20 s': 'Run-Specific Hip Iso-Push',
  'Knee Iso-Hold 20 s': 'Run-Specific Knee Iso-Push',
  'Ankle Iso-Hold 20 s': 'Run-Specific Ankle Iso-Push',
  'Seated Calf Raise Iso-Hold 20 s': 'Seated Calf Raise Iso-Push',
};

export const RM_EST_NAME = 'Estimated 1RM (kg)';

// Los nombres por los que se reconoce la variable de carga que el usuario escribe a mano (no viene de VALD). Vivía en `isohold.js` hasta el
// 27/12/2026, pero es una lista de nombres y aquí es donde viven los nombres; allí obligaba a un ciclo de importación. Lleva los nuevos y los
// viejos, como ya hacía con «Carga externa (kg)»: una base sin migrar o una copia antigua restaurada traen el de antes.
export const LOAD_VARIABLE_NAMES = ['External Load (kg)', 'Carga externa (kg)', ...nombresDe(MAX_LOAD_NAME)];
export const PERIMETERS_TEST = 'Perimeters';

// Renombrado de bloques ya sembrados. El sembrado de arriba solo INSERTA los que faltan, así que una base existente se quedaría con el nombre
// viejo para siempre. Se renombra únicamente si la fila conserva EXACTAMENTE el nombre que puso la aplicación: si Dani la renombró a mano,
// manda el suyo y no se toca. Es la única escritura en datos de esta entrega.

export const MANIFESTATIONS = ['Max Isometric Strength', 'Heavy Dynamic Strength', 'Fast Dynamic Strength', 'Reactive Strength', 'Explosive Strength'];
export const ZONES = ['Groin', 'Hip', 'Knee', 'Ankle'];

// Tests por zona y manifestación (lista del usuario). Los dos Run-Specific Iso-Push de cada zona se declaran una sola vez.
export const TESTS = [
  ['Hip', 'Max Isometric Strength', ['Run-Specific Hip Iso-Push', 'Hip Iso-Hold 20 s', 'Supine Isometric 90°/90° Leg Curl Test', 'Standing Isometric 90°/20° Hamstring Test']],
  ['Hip', 'Heavy Dynamic Strength', ['Nordic Hamstring Exercise', 'Hamstring Bridge 30 cm 8RM', 'Single-Leg Knee Flexion 8RM', 'RDL Force–Velocity Profile', 'Hip Thrust Force–Velocity Profile']],
  ['Knee', 'Max Isometric Strength', ['Run-Specific Knee Iso-Push', 'Knee Iso-Hold 20 s', 'Seated Isometric 90°/90° Knee Extension Test']],
  ['Knee', 'Heavy Dynamic Strength', ['Double-Leg Leg Press 45° 8RM', 'Single-Leg Leg Press 45° 8RM', 'RFESS 45° 8RM', 'Back Squat Force–Velocity Profile', 'Trap Bar Squat Force–Velocity Profile']],
  ['Ankle', 'Max Isometric Strength', ['Run-Specific Ankle Iso-Push', 'Ankle Iso-Hold 20 s', 'Seated Calf Raise Iso-Hold 20 s', 'Seated Calf Raise Iso-Push', 'Supine Isometric Ankle Inversion', 'Supine Isometric Ankle Eversion']],
  ['Ankle', 'Heavy Dynamic Strength', ['Single-Leg Standing Calf Raise 12RM', 'Single-Leg Seated Calf Raise 6RM']],
  ['Groin', 'Max Isometric Strength', ['Hip Adduction 0° (Long Lever)', 'Hip Abduction 0° (Long Lever)', 'Hip Adduction 45° (Short Lever)']],
  [null, 'Fast Dynamic Strength', ['CMJ', 'SL CMJ', 'Squat Jump']],
  [null, 'Reactive Strength', ['Double-Leg Hop Test', 'SL Hop Test', 'DL Drop Jump 30 cm', 'SL Drop Jump 30 cm', 'DL Drop Jump 45 cm']],
];

// Variables por test (PDF de VALD del 7 de noviembre de 2026): nombre, unidad y tipo de valor. Sin direcciones ni fórmulas.
// «single» = un valor por repetición; «LR» = un valor por lado. Las asimetrías de VALD ([% L,R]) llevan unidad %.
export const v = (name, unit = null, sides = 'single') => ({ name, unit, sides });
const asym = (name) => v(name, '%');

// CMJ. 3/12/2026: el usuario cambia su plantilla de exportación de ForceDecks (fichero «CMJ.csv» de ese día) y el ORDEN de esta lista es el orden
// en el que quiere ver las variables, como siempre. Los cambios de esa exportación:
//   · entra «CON IMPULSE 100ms PER LIMB», el impulso concéntrico de 100 ms por pierna (columnas «… [N s] (L)» y «(R)»);
//   · deja de enviar la asimetría de ese impulso ya calculada: ahora la calcula el dashboard a partir de las dos piernas, con la fórmula D25
//     (derecha − izquierda) ÷ la mayor × 100. Comprobado sobre las 481 sesiones que están en los dos ficheros, el antes y el después: la mediana
//     de la diferencia es 0,06 puntos y el máximo 0,65, y el lado solo cambia en 2 sesiones cuya asimetría es prácticamente cero. O sea, la serie
//     histórica no se mueve, y de hecho gana precisión (VALD mandaba la asimetría con dos cifras significativas: «11 R», «20 R»);
//   · deja de enviar ECC PEAK VELOCITY: la variable SE QUEDA aquí, al final, porque tiene datos históricos que no hay que perder; simplemente los
//     ficheros nuevos no la traerán y el importador avisará de que falta.
// Por qué «PER LIMB» es una variable aparte y no el bilateral repartido: medido sobre las 497 filas de su propio fichero, el valor bilateral
// dividido por la suma de las dos piernas da 0,619 ± 0,047 —ni 1 ni 0,5—, y hay filas donde el bilateral es MENOR que cada pierna por separado
// (132,6 frente a 101,4 y 102,2). No son la misma medida, así que no se mezclan.
// La fuerza de aterrizaje por pierna NO entra: ForceDecks solo le deja exportar 20 variables y prefiere seguir enviando su asimetría ya calculada.
const CMJ_VARIABLES = [
  v('ECC DECEL PHASE DURATION', 's'), v('CONCENTRIC DURATION', 'ms'), v('CONTRACTION TIME', 'ms'), v('DEPTH', 'cm'), v('RSI MOD', 'm/s'),
  v('COM STIFFNESS', 'N/m'), v('ECC DECEL RFD', 'N/s/kg'), asym('ECC DECEL RFD ASYM'), v('CON IMPULSE 100ms', 'N s'),
  { ...v('CON IMPULSE 100ms PER LIMB', 'N s', 'LR'), notes: 'Impulso concéntrico de los primeros 100 ms POR PIERNA, de las columnas «… [N s] (L)» y «(R)» de ForceDecks. No es el bilateral repartido: es otra medida (ver el comentario del código). Añadida el 3/12/2026.' },
  asym('CON IMPULSE 100ms ASYM'), v('CON PEAK POWER/BM', 'W/kg'), v('CON IMPULSE', 'N s'), asym('CON IMPULSE ASYM'),
  v('JH (imp-mom)', 'cm'), v('FORCE AT 0 VELOCITY', 'N/kg'), v('ECC DECELERATION IMPULSE', 'N s'), asym('ECC DECEL IMPULSE ASYM'),
  v('ECC PEAK POWER/BM', 'W/kg'), asym('PEAK LANDING FORCE ASYM'),
  v('ECC PEAK VELOCITY', 'm/s'), // al final: ya no se exporta, se conserva por los datos históricos
];

// SL CMJ: un valor por lado (izquierdo y derecho), sin asimetrías. Takeoff Peak Force y Peak Landing Force van relativos a la masa (N/kg),
// como en las exportaciones CSV de VALD del 7/11/2026 (el PDF mostraba N): las exportaciones son el formato desde el que se cargan los datos.
// 3/12/2026: el usuario cambia también la exportación del SL CMJ (fichero «SL_CMJ.csv» de ese día). Entran CON IMPULSE y ECC DECELERATION IMPULSE,
// y el orden de esta lista es el de su fichero, que es el que quiere ver. TAKEOFF PEAK FORCE / BM se queda al final: ya no la exporta, pero tiene
// datos históricos. Las columnas «(Asym)(%)» del fichero no se importan: la asimetría la calcula el dashboard a partir de las dos piernas.
const SL_CMJ_VARIABLES = [
  ['ECC DECEL PHASE DURATION', 's'], ['CONCENTRIC DURATION', 'ms'], ['CONTRACTION TIME', 'ms'], ['DEPTH', 'cm'], ['RSI MOD', 'm/s'],
  ['COM STIFFNESS', 'N/m'], ['ECC DECEL RFD', 'N/s/kg'], ['CON IMPULSE 100ms', 'N s'], ['CON PEAK POWER/BM', 'W/kg'], ['CON IMPULSE', 'N s'],
  ['CONCENTRIC PEAK FORCE / BM', 'N/kg'], ['JH (imp-mom)', 'cm'], ['FORCE AT 0 VELOCITY', 'N/kg'], ['ECC DECELERATION IMPULSE', 'N s'],
  ['ECC PEAK POWER/BM', 'W/kg'], ['ECC PEAK VELOCITY', 'm/s'], ['PEAK LANDING FORCE / BM', 'N/kg'],
  ['TAKEOFF PEAK FORCE / BM', 'N/kg'], // al final: ya no se exporta, se conserva por los datos históricos
].map(([n, u]) => v(n, u, 'LR'));

// Squat Jump. 10/12/2026: el usuario manda su exportación nueva («SQUAT JUMP.csv») y se añaden las cuatro variables que traía el fichero y no
// estaban. Se llaman EXACTAMENTE igual que sus equivalentes del CMJ, para que los percentiles, COMPOSITE y los gráficos las traten igual.
// «Countermovement Depth» viene en el fichero pero NO se añade: vale 0,0 en las 87 filas, porque un salto desde sentadilla no tiene
// contramovimiento. Una variable que siempre vale cero no informa de nada y además ensuciaría su propia distribución de percentiles.
// El orden importa: `JH (imp-mom)` va primero porque es la que el usuario quiere ver por defecto (ver DEFECTO_POR_TEST en relativos.js).
const SQUAT_JUMP_VARIABLES = [v('JH (imp-mom)', 'cm'), v('RSI MOD', 'm/s'), v('CON PEAK POWER/BM', 'W/kg'), v('CON IMPULSE', 'N s'),
  v('CON IMPULSE PER LIMB', 'N s', 'LR'), v('CON IMPULSE 100ms', 'N s'), v('CON IMPULSE 100ms PER LIMB', 'N s', 'LR'), v('CON RFD 100ms', 'N/s')];
// Las que se añaden a una base que YA existe (las cuatro nuevas del 10/12/2026). La lista de arriba solo se usa al sembrar un catálogo vacío.
// 12/12/2026: entra también «CON IMPULSE 100ms». Está en la lista de siembra desde antes, pero el COMPOSITE la usa ahora con un 25 % en
// Explosive / Snappy, y si una base antigua no la tuviera, esa fila resolvería a nada y su peso se repartiría EN SILENCIO entre las otras. Ya
// pasó una vez. Como la comprobación es por nombre y es idempotente, en una base que ya la tenga no hace nada.
export const SQUAT_JUMP_NUEVAS = [v('CON PEAK POWER/BM', 'W/kg'), v('CON IMPULSE', 'N s'), v('CON IMPULSE PER LIMB', 'N s', 'LR'),
  v('CON IMPULSE 100ms', 'N s'), v('CON IMPULSE 100ms PER LIMB', 'N s', 'LR')];

const HOP_VARIABLES = [
  v('MEAN RSI (FLIGHT TIME / CONTACT TIME)'), v('MEAN JUMP HEIGHT (Flight Time) (cm)', 'cm'), v('MEAN CONTACT TIME', 'ms'),
  v('MEAN PEAK FORCE', 'N'), asym('MEAN PEAK FORCE ASYMMETRY'), v('MEAN IMPULSE', 'N s'), asym('MEAN IMPULSE ASYMMETRY'),
  v('MEAN ACTIVE STIFFNESS', 'N/m'), asym('MEAN ACTIVE STIFFNESS ASYMMETRY'), v('MEAN LANDING RFD', 'N/s'), asym('MEAN LANDING RFD ASYMMETRY'),
];

// Drop Jump: el PDF no indica la altura; se aplican las mismas variables a 30 y 45 cm (como en la lista anterior del usuario).
// Atención: el tiempo de contacto del Drop Jump está en segundos y el del Hop Test en milisegundos (así lo muestran los PDF).
const DROP_JUMP_VARIABLES = [
  v('RSI (FLIGHT TIME / CONTACT TIME)'), v('JUMP HEIGHT (Flight Time - cm)', 'cm'), v('CONTACT TIME', 's'),
  v('ECCENTRIC IMPULSE', 'N s'), asym('ECCENTRIC IMPULSE ASYMMETRY'), v('PEAK POWER / BM', 'W/kg'), v('CONCENTRIC IMPULSE', 'N s'), asym('CONCENTRIC IMPULSE ASYMMETRY'),
  v('ACTIVE STIFFNESS', 'N/m'), asym('ACTIVE STIFFNESS ASYMMETRY'), asym('DROP LANDING RFD ASYMMETRY'), asym('PEAK DROP LANDING FORCE ASYMMETRY'),
];

// Single-Leg Hop Test y Single-Leg Drop Jump 30 cm (fichero definitivo de VALD del usuario, 14/11/2026): un valor POR PIERNA, así que la asimetría
// la calcula el dashboard a partir de izquierda y derecha —como en el SL CMJ— y no hacen falta variables de asimetría propias.
// Las variables son las equivalentes de sus pruebas de dos piernas, con el mismo nombre, unidad y dirección, para que se lean igual.
const SL_HOP_VARIABLES = [
  v('MEAN RSI (FLIGHT TIME / CONTACT TIME)', null, 'LR'), v('MEAN JUMP HEIGHT (Flight Time) (cm)', 'cm', 'LR'), v('MEAN CONTACT TIME', 'ms', 'LR'),
  v('MEAN PEAK POWER', 'W', 'LR'), v('MEAN PEAK FORCE', 'N', 'LR'), v('MEAN ACTIVE STIFFNESS', 'N/m', 'LR'), v('MEAN LANDING RFD', 'N/s', 'LR'),
];
const SL_DROP_JUMP_VARIABLES = [
  v('RSI (FLIGHT TIME / CONTACT TIME)', null, 'LR'), v('JUMP HEIGHT (Flight Time - cm)', 'cm', 'LR'), v('CONTACT TIME', 's', 'LR'),
  v('ECCENTRIC IMPULSE', 'N s', 'LR'), v('CONCENTRIC IMPULSE', 'N s', 'LR'), v('ACTIVE STIFFNESS', 'N/m', 'LR'),
  // «Drop Landing» llega del fichero con unidad [s] pero con valores de dos y tres cifras, así que no está claro qué mide: se guarda el número tal cual
  // y se deja SIN dirección (no entra en los percentiles de rendimiento ni en Déficits) hasta que el usuario lo confirme.
  v('DROP LANDING', 's', 'LR'),
];
// Variables que tienen que quedarse SIN dirección «mejor/peor» aunque el catálogo asigne «más alto es mejor» por defecto a las que no la tienen.
export const SIN_DIRECCION = ['DROP LANDING'];

// D5 (6 a 8/11/2026). Nordic: nombres como la tabla Premier para que se enlacen las referencias; la asimetría se guarda CON SIGNO (todas las asimetrías llevan signo).
// RM e Iso-Hold: la carga la introduce el usuario (no viene de VALD). Las variables calculadas (MVIC, %PIMA, %BW/%SW, 1RM estimado) se crean en ensureDerived.
export const HDS = 'Heavy Dynamic Strength';
export const MAXISO = 'Max Isometric Strength';
const NORDIC_VARIABLES = [
  { name: 'Max Force', unit: 'N', sides: 'LR', manifestation: HDS },
  { name: 'Max Force Asymmetry', unit: '%', sides: 'single', manifestation: HDS, notes: 'Con signo. La referencia Premier del Nordic se compara en valor absoluto. La convención de signo no está verificada frente a la de la app de origen (D25).' },
  { name: 'Torque', unit: 'Nm', sides: 'LR', manifestation: HDS },
];
export const RM_TESTS = ['Hamstring Bridge 30 cm 8RM', 'Single-Leg Knee Flexion 8RM', 'Double-Leg Leg Press 45° 8RM', 'Single-Leg Leg Press 45° 8RM', 'RFESS 45° 8RM', 'Single-Leg Standing Calf Raise 12RM', 'Single-Leg Seated Calf Raise 6RM'];
export const LOAD_NOTE = 'Carga que introduces tú, no viene de VALD (D5).';
const MAX_LOAD = [{ name: MAX_LOAD_NAME, unit: 'kg', sides: 'single', manifestation: HDS, notes: LOAD_NOTE + ' Carga máxima movilizada hasta el momento; sin Personal Average (decidido el 8/11/2026).' }];
// 23/11/2026 (petición del usuario): el Leg Press 45° 8RM se mide bilateral y por pierna, en sus dos tests de siempre. En el unilateral la carga va POR
// PIERNA, para que la asimetría salga sola; los dos tests reciben además un «%BW» calculado (ver ensureLegPress).
export const LEG_PRESS_BILATERAL = 'Double-Leg Leg Press 45° 8RM';
export const LEG_PRESS_UNILATERAL = 'Single-Leg Leg Press 45° 8RM';
const MAX_LOAD_LR = [{ name: MAX_LOAD_NAME, unit: 'kg', sides: 'LR', manifestation: HDS, notes: LOAD_NOTE + ' Carga máxima movilizada por pierna hasta el momento; sin Personal Average.' }];
const HOLD_LOAD = [{ name: 'External Load (kg)', unit: 'kg', sides: 'single', manifestation: MAXISO, notes: LOAD_NOTE + ' Carga externa añadida con la que se han trabajado 3 series de 20 s; sin Personal Average.' }];
// Tests cuyo ORDEN de variables se ha revisado y hay que renumerar en las bases que ya existen (3/12/2026).
export const ORDEN_REVISADO = ['CMJ', 'SL CMJ'];
// 4/12/2026: se exporta para que las pruebas puedan comprobar contra el catálogo DE VERDAD en lugar de contra una lista copiada a mano. Una lista
// copiada no es una guarda: si alguien renombra una variable aquí, la copia sigue pasando y el fallo aparece en pantalla, no en la prueba.
export const VARIABLES_BY_TEST = {
  'Nordic Hamstring Exercise': NORDIC_VARIABLES,
  // 24/11/2026: en los RM la carga va POR PIERNA en todos menos en el Double-Leg Leg Press, que es el único bilateral (criterio del usuario).
  ...Object.fromEntries(RM_TESTS.map((n) => [n, MAX_LOAD_LR])),
  [LEG_PRESS_BILATERAL]: MAX_LOAD, // va después del reparto anterior: el único con carga de valor único
  ...Object.fromEntries(Object.keys(ISO_PAIRS).map((n) => [n, HOLD_LOAD])),
  CMJ: CMJ_VARIABLES,
  'SL CMJ': SL_CMJ_VARIABLES,
  'Squat Jump': SQUAT_JUMP_VARIABLES,
  'Double-Leg Hop Test': HOP_VARIABLES,
  'DL Drop Jump 30 cm': DROP_JUMP_VARIABLES,
  'DL Drop Jump 45 cm': DROP_JUMP_VARIABLES,
  'SL Hop Test': SL_HOP_VARIABLES,
  'SL Drop Jump 30 cm': SL_DROP_JUMP_VARIABLES,
};

// Tests que aparecen en versiones posteriores del catálogo: hay que CREARLOS en las bases que ya estaban sembradas, no solo añadir sus variables.
export const TESTS_POSTERIORES = ['SL Hop Test', 'SL Drop Jump 30 cm'];

// Variables que creó la versión 13 del catálogo para esos dos tests y que el fichero definitivo de VALD (14/11/2026) no trae: se retiran.
export const VARIABLES_RETIRADAS = [
  ['SL Hop Test', 'MEAN RSI (JUMP HEIGHT / CONTACT TIME)'], ['SL Hop Test', 'MEAN IMPULSE'],
  ['SL Drop Jump 30 cm', 'RSI (JUMP HEIGHT / CONTACT TIME)'],
];

// Run-Specific Iso-Push: Peak Force (N), relativo (SW en Hip, BW en Knee y Ankle) y asimetría; RFD at 100 ms sin unidad ni fórmula.
export const ISO_PUSH = {
  'Run-Specific Hip Iso-Push': { rel: 'REL_SW', relName: 'Relative Peak Force (SW)', relUnit: 'SW' },
  'Run-Specific Knee Iso-Push': { rel: 'REL_BW', relName: 'Relative Peak Force (BW)', relUnit: 'BW' },
  'Run-Specific Ankle Iso-Push': { rel: 'REL_BW', relName: 'Relative Peak Force (BW)', relUnit: 'BW' },
  // 7 de noviembre de 2026: las mismas variables se aplican a estos dos tests. Hip → SW (29 %); el calf raise sentado usa otra variante de SW (5 % del peso corporal).
  'Supine Isometric 90°/90° Leg Curl Test': { rel: 'REL_SW', relName: 'Relative Peak Force (SW)', relUnit: 'SW' },
  'Seated Calf Raise Iso-Push': { rel: 'REL_SW', relName: 'Relative Peak Force (SW)', relUnit: 'SW', factor: 0.05, relNotes: 'SW de este test = 5 % del peso corporal (variante indicada por el usuario el 7/11; sin fuente verificada).' },
  // 25/11/2026: el isométrico de isquios de pie 90°/20° (código SLHNTI de VALD) recibe las mismas variables que el 90°/90°, con el relativo al SW del
  // 29 % elegido por el usuario. SW y BW son proporcionales (SW = 0,29 × masa), así que la elección cambia la escala del número, no el percentil.
  'Standing Isometric 90°/20° Hamstring Test': { rel: 'REL_SW', relName: 'Relative Peak Force (SW)', relUnit: 'SW' },
};

// Variables explosivas del Run-Specific Iso-Push (PDF de VALD): RFD at 100 ms (N/s) y Force at 100 ms (N); ambas en Explosive Strength.
export const ISO_EXPLOSIVE = [
  { name: 'RFD at 100 ms', unit: 'N/s', sides: 'LR', manifestation: 'Explosive Strength', notes: 'Fórmula relativa pendiente de definir por el usuario.' },
  { name: 'Force at 100 ms', unit: 'N', sides: 'LR', manifestation: 'Explosive Strength', notes: '' },
];
export const OLD_RFD_NOTE = 'Unidad y fórmula relativa pendientes de definir por el usuario.';
export const ISO_HOLD_TESTS = ['Hip Iso-Hold 20 s', 'Knee Iso-Hold 20 s', 'Ankle Iso-Hold 20 s', 'Seated Calf Raise Iso-Hold 20 s'];

export const CATALOG_TABLES = ['blocks', 'manifestations', 'zones', 'tests', 'protocols', 'variables', 'formulaHistory'];

// Guarda en los tests y variables actuales los ajustes de comportamiento (criterio del PB, tabla de columnas, exclusiones de Asimetrías) que antes se deducían del nombre.
// Solo rellena lo que NO existe (undefined): lo que el usuario haya puesto, incluido «PB clásico» (null) o «no» (false), no se toca. Se puede ejecutar cuantas veces haga falta.

export const LOWER_IS_BETTER = /^((mean )?contact time|ecc decel phase duration|concentric duration|contraction time|ecc peak velocity)$/i;


export const PERIMETERS = [
  'THIGH PERIMETER (1 CM UNDER FOLD GLUTE)', 'MIDDLE THIGH PERIMETER', '10 CM ABOVE PATELLA PERIMETER', '5 CM ABOVE PATELLA PERIMETER', 'MAXIMUM CALF PERIMETER',
];

export const JURDAN_TEST = 'Jurdan Test';
export const JURDAN_VARIABLES = [
  { name: 'JURDAN HAMS (SHIN ANGLE = TIBIA vs HORIZONTAL)', unit: '°', sides: 'LR', notes: '' },
  { name: 'JURDAN PSOAS (THIGH ANGLE = FEMUR vs HORIZONTAL)', unit: '°', sides: 'LR', notes: '' },
  { name: 'JURDAN RECTUS FEMORIS (FEMUR vs TIBIA)', unit: '°', sides: 'LR', notes: '' },
  { name: 'JURDAN RESULTS', unit: '°', sides: 'LR', notes: 'Izquierda = Hams izquierdo − Psoas derecho («LEFT SHIN vs RIGHT THIGH»); Derecha = Hams derecho − Psoas izquierdo («RIGHT SHIN vs LEFT THIGH»). Se importa el valor calculado en el Excel.' },
];

export const TOE_TOUCH_TEST = 'Toe-Touch Test';

export const HIP_VARIABLES = [
  { clave: 'impingement', name: 'IMPINGEMENT', sides: 'LR', escala: ESCALA_IMPINGEMENT, notes: '«+» = test positivo (hay limitación); «✓» = realizado y negativo; sin dato = no explorado. Se guarda 1 = positivo, 0 = negativo.' },
  { clave: 'ri-supina', name: 'HIP INTERNAL ROTATION · SUPINE POSITION', sides: 'LR', escala: ESCALA_ROM, notes: 'Déficit de rango articular, 0 a 3 (solo enteros). En supino, el déficit se anota como compromiso articular.' },
  { clave: 'ri-prona', name: 'HIP INTERNAL ROTATION · PRONE POSITION', sides: 'LR', escala: ESCALA_ROM, notes: 'Déficit de rango articular, 0 a 3 (solo enteros). En prono, el déficit se anota como de origen muscular.' },
  { clave: 're-supina', name: 'HIP EXTERNAL ROTATION · SUPINE POSITION', sides: 'LR', escala: ESCALA_ROM, notes: 'Déficit de rango articular, 0 a 3 (solo enteros). En supino, el déficit se anota como compromiso articular.' },
  { clave: 're-prona', name: 'HIP EXTERNAL ROTATION · PRONE POSITION', sides: 'LR', escala: ESCALA_ROM, notes: 'Déficit de rango articular, 0 a 3 (solo enteros). En prono, el déficit se anota como de origen muscular.' },
  { clave: 'flexion', name: 'HIP FLEXION', sides: 'LR', escala: ESCALA_ROM, notes: 'Déficit de rango articular, 0 a 3 (solo enteros). Sin anotación de origen (decisión del usuario).' },
  { clave: 'bent-knee-over', name: 'BENT KNEE OVER', sides: 'single', escala: ESCALA_ROM, notes: 'Un único valor bilateral, no se anota por pierna. Déficit de rango articular, 0 a 3 (solo enteros). Sin anotación de origen.' },
];

export const ELY_TEST = "Passive Ely's Test";
export const ELY_VARIABLE = "PASSIVE ELY'S TEST";
// 10/12/2026: las cuatro variables nuevas del Squat Jump en una base que ya existe. Idempotente: añade solo las que falten, por nombre, y no
// toca ninguna sesión ya importada. Las variables nuevas nacen vacías y se llenan al reimportar el CSV, que es lo que hace el usuario.

export const GRUPOS_NME = [
  ['Flexibility', [JURDAN_TEST, TOE_TOUCH_TEST, ELY_TEST]],
  ['Range of Motion', [HIP_TEST, TOBILLO_TEST]],
];
export const ORDEN_GRUPOS_NME = GRUPOS_NME.map(([g]) => g);

// Agrupación de los tests de fuerza por ARTICULACIÓN (10/12/2026, pedido del usuario). «Max Isometric Strength» y «Heavy Dynamic Strength» dejan de
// ser dos apartados separados en «Asimetrías» y en «Déficits» y pasan a verse juntos, ordenados Ankle · Knee · Hip · Groin, que es como se
// interpretan las asimetrías de cada región. Es SOLO para esas dos pantallas: el catálogo no cambia, cada test conserva su manifestación y los menús,
// los percentiles y COMPOSITE siguen igual.
//
// Las decisiones dudosas las tomó el usuario, no yo (preguntadas el 10/12/2026):
//   · Los cinco multiarticulares (sentadilla, trap bar, las dos prensas y el RFESS) van en KNEE.
//   · Los isquiotibiales biarticulares (Nordic, leg curl 90/90, hamstring 90/20) van en HIP, no en Knee.
//   · La abducción de cadera va en GROIN, junto a las dos aducciones, porque se lee con ellas.
// «Single-Leg Knee Flexion 8RM» va en HIP (corregido por el usuario el 10/12/2026): es un ejercicio de isquiotibiales como los otros tres, así que
// sigue el mismo criterio. El agrupamiento es solo de pantalla: el test conserva su manifestación «Heavy Dynamic Strength» en el catálogo, igual que
// todos los demás.
// Dentro de cada articulación NO se separa isométrico de dinámico: el usuario dijo que el orden interno le da igual.
export const GRUPOS_FUERZA = [
  ['Ankle', ['Run-Specific Ankle Iso-Push', 'Ankle Iso-Hold 20 s', 'Seated Calf Raise Iso-Push', 'Seated Calf Raise Iso-Hold 20 s',
    'Supine Isometric Ankle Inversion', 'Supine Isometric Ankle Eversion', 'Single-Leg Standing Calf Raise 12RM', 'Single-Leg Seated Calf Raise 6RM']],
  ['Knee', ['Run-Specific Knee Iso-Push', 'Knee Iso-Hold 20 s', 'Seated Isometric 90°/90° Knee Extension Test',
    'Double-Leg Leg Press 45° 8RM', 'Single-Leg Leg Press 45° 8RM', 'RFESS 45° 8RM', 'Back Squat Force–Velocity Profile', 'Trap Bar Squat Force–Velocity Profile']],
  ['Hip', ['Run-Specific Hip Iso-Push', 'Hip Iso-Hold 20 s', 'RDL Force–Velocity Profile', 'Hip Thrust Force–Velocity Profile',
    'Hamstring Bridge 30 cm 8RM', 'Nordic Hamstring Exercise', 'Supine Isometric 90°/90° Leg Curl Test', 'Standing Isometric 90°/20° Hamstring Test',
    'Single-Leg Knee Flexion 8RM']],
  ['Groin', ['Hip Adduction 0° (Long Lever)', 'Hip Abduction 0° (Long Lever)', 'Hip Adduction 45° (Short Lever)']],
];
export const ORDEN_GRUPOS_FUERZA = GRUPOS_FUERZA.map(([g]) => g);
// Las dos manifestaciones que se funden en las cuatro articulaciones. Se nombran AQUÍ, junto a los grupos, porque la pantalla necesita saber cuáles
// son para colocar detrás de las articulaciones lo que no se haya podido clasificar: hoy el «ratio knee ÷ ankle», que es un pseudo-test sin
// articulación propia y debe salir pegado a ellas, no al final del bloque (pedido del usuario, 10/12/2026).
export const MANIFESTACIONES_UNIDAS = ['Max Isometric Strength', 'Heavy Dynamic Strength'];
// Se busca por NOMBRE DE TEST, no por manifestación: el objetivo es precisamente juntar dos manifestaciones distintas. `mismoTest` normaliza acentos,
// mayúsculas y las formas largas/cortas, así que da igual cómo esté escrito el test en el catálogo del usuario.
export const grupoFuerza = (nombreTest) => GRUPOS_FUERZA.find(([, ts]) => ts.some((n) => mismoTest(n, nombreTest)))?.[0] ?? null;
// Posición de un test dentro de su articulación: por el orden en que el usuario los listó. Lo que no esté clasificado, al final.
export const ordenFuerza = (nombreTest) => {
  for (const [gi, [, ts]] of GRUPOS_FUERZA.entries()) {
    const i = ts.findIndex((n) => mismoTest(n, nombreTest));
    if (i >= 0) return gi * 100 + i;
  }
  return 9999;
};

// 29/11/2026, pedido del usuario: estos dos grupos no son solo del menú. En «Asimetrías» y en «Déficits» los tests de NME salían cada uno en su
// propio apartado —porque en el catálogo cada test de NME tiene una manifestación con su mismo nombre— y en el orden en que estuvieran creados, así
// que Flexibility y Range of Motion aparecían mezclados. Estas dos funciones ponen el grupo y el orden en un SOLO sitio, para las tres pantallas.
const nrmNme = (x) => String(x ?? '').trim().toLowerCase();
export const grupoNme = (manifestacion) => GRUPOS_NME.find(([, ms]) => ms.some((m) => nrmNme(m) === nrmNme(manifestacion)))?.[0] ?? null;
// Posición de un test dentro de NME: primero por grupo y luego por el orden en que el usuario los listó dentro de su grupo. Lo que no esté, al final.
export const ordenNme = (manifestacion) => {
  for (const [gi, [, ms]] of GRUPOS_NME.entries()) {
    const i = ms.findIndex((m) => nrmNme(m) === nrmNme(manifestacion));
    if (i >= 0) return gi * 100 + i;
  }
  return 9999;
};

// 29/11/2026: el usuario quiere ver en «Asimetrías» todos los tests de NME menos el Toe-Touch. Las variables de cadera, tobillo y Ely's se crearon
// marcadas como excluidas de esa pestaña, así que aquí se les quita la marca a las que ya existan —menos al impingement, que es un test dicotómico:
// «positivo a la izquierda y negativo a la derecha» no es una asimetría de amplitud, es otro hallazgo—. Su asimetría va en diferencia absoluta.

export const GROIN_TESTS = ['Hip Adduction 0° (Long Lever)', 'Hip Abduction 0° (Long Lever)', 'Hip Adduction 45° (Short Lever)'];
export const ANKLE_TESTS = ['Supine Isometric Ankle Inversion', 'Supine Isometric Ankle Eversion'];
// 12/11/2026: el test de extensión de rodilla sentado 90°/90° se quedó sin variables en el catálogo inicial. Lleva las mismas que los iso del tobillo
// (Peak Force por lado en N y su relativa al peso corporal), que es lo que recoge el Excel del usuario (columnas LEFT y RIGHT).
export const KNEE_ISO_TESTS = ['Seated Isometric 90°/90° Knee Extension Test'];

export const RM_BILATERALES = [LEG_PRESS_BILATERAL];

export const NOMBRE_INDICE_ATERRIZAJE = 'LANDING FORCE PER CM JUMPED';
