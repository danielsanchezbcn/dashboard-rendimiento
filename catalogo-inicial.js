// catalogo-inicial.js — catálogo inicial: SOLO lo que aportó el usuario (guía, «Catálogo inicial aportado por el usuario»,
// «Variables y unidades», «Relativización» y los PDF de exportación de VALD que subió el 7 de noviembre de 2026).
// No se inventan tests, variables, unidades, direcciones de interpretación ni fórmulas. Todo lo demás queda sin definir
// y se completa desde la pantalla del catálogo. La unidad es la que muestra el PDF; si el PDF no trae unidad
// (índices RSI), queda sin definir.
//
// Decisión de modelado (D4 y regla de la guía «no duplicar el test»): Run-Specific Iso-Push aparece en la lista de
// dos manifestaciones (Peak Force en Max Isometric Strength y 100 ms RFD en Explosive Strength). Es UN test con dos
// variables, cada una bajo su manifestación.

import { audit } from './db.js';
import { SW_FACTOR_DEFAULT, testUsage, PERFILES_POR_DEFECTO, pbCriterionOf, sinAsimetriaPorDefecto } from './catalogo.js';
import { ISO_PAIRS, RM_EST_TESTS, pairFactor } from './isohold.js';

import { mismoTest } from './nombres.js';
import { HIP_TEST, ESCALA_ROM, ESCALA_IMPINGEMENT, ESCALA_TOBILLO } from './hip.js';
import { TOBILLO_TEST, TOBILLO_VARIABLE } from './tobillo.js';

export const CATALOG_SEED_VERSION = 29; // 29 (15/12/2026): «Carga externa (kg)» de los Iso-Hold pasa a «External Load (kg)». 28 (14/12/2026): las relativas y «Peak Force asimetría (%)» pasaron al inglés. // 26 (12/12/2026): se asegura «CON IMPULSE 100ms» del Squat Jump, que el COMPOSITE pasa a puntuar al 25 %.
// 25 (10/12/2026): // 25 (10/12/2026): el Squat Jump gana la potencia de pico relativa, el impulso concéntrico y los dos impulsos por pierna

const BLOCKS = [
  { key: 'fuerza', name: 'Manifestaciones de la fuerza' },
  { key: 'perimetros', name: 'Perímetros' },
  { key: 'nme', name: 'NME' },
];

const MANIFESTATIONS = ['Max Isometric Strength', 'Heavy Dynamic Strength', 'Fast Dynamic Strength', 'Reactive Strength', 'Explosive Strength'];
const ZONES = ['Groin', 'Hip', 'Knee', 'Ankle'];

// Tests por zona y manifestación (lista del usuario). Los dos Run-Specific Iso-Push de cada zona se declaran una sola vez.
const TESTS = [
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
const v = (name, unit = null, sides = 'single') => ({ name, unit, sides });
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
const SQUAT_JUMP_NUEVAS = [v('CON PEAK POWER/BM', 'W/kg'), v('CON IMPULSE', 'N s'), v('CON IMPULSE PER LIMB', 'N s', 'LR'),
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
const SIN_DIRECCION = ['DROP LANDING'];

// D5 (6 a 8/11/2026). Nordic: nombres como la tabla Premier para que se enlacen las referencias; la asimetría se guarda CON SIGNO (todas las asimetrías llevan signo).
// RM e Iso-Hold: la carga la introduce el usuario (no viene de VALD). Las variables calculadas (MVIC, %PIMA, %BW/%SW, 1RM estimado) se crean en ensureDerived.
const HDS = 'Heavy Dynamic Strength';
const MAXISO = 'Max Isometric Strength';
const NORDIC_VARIABLES = [
  { name: 'Max Force', unit: 'N', sides: 'LR', manifestation: HDS },
  { name: 'Max Force Asymmetry', unit: '%', sides: 'single', manifestation: HDS, notes: 'Con signo. La referencia Premier del Nordic se compara en valor absoluto. La convención de signo no está verificada frente a la de la app de origen (D25).' },
  { name: 'Torque', unit: 'Nm', sides: 'LR', manifestation: HDS },
];
const RM_TESTS = ['Hamstring Bridge 30 cm 8RM', 'Single-Leg Knee Flexion 8RM', 'Double-Leg Leg Press 45° 8RM', 'Single-Leg Leg Press 45° 8RM', 'RFESS 45° 8RM', 'Single-Leg Standing Calf Raise 12RM', 'Single-Leg Seated Calf Raise 6RM'];
const LOAD_NOTE = 'Carga que introduces tú, no viene de VALD (D5).';
const MAX_LOAD = [{ name: 'Carga máxima (kg)', unit: 'kg', sides: 'single', manifestation: HDS, notes: LOAD_NOTE + ' Carga máxima movilizada hasta el momento; sin Personal Average (decidido el 8/11/2026).' }];
// 23/11/2026 (petición del usuario): el Leg Press 45° 8RM se mide bilateral y por pierna, en sus dos tests de siempre. En el unilateral la carga va POR
// PIERNA, para que la asimetría salga sola; los dos tests reciben además un «%BW» calculado (ver ensureLegPress).
export const LEG_PRESS_BILATERAL = 'Double-Leg Leg Press 45° 8RM';
export const LEG_PRESS_UNILATERAL = 'Single-Leg Leg Press 45° 8RM';
const MAX_LOAD_LR = [{ name: 'Carga máxima (kg)', unit: 'kg', sides: 'LR', manifestation: HDS, notes: LOAD_NOTE + ' Carga máxima movilizada por pierna hasta el momento; sin Personal Average.' }];
const HOLD_LOAD = [{ name: 'External Load (kg)', unit: 'kg', sides: 'single', manifestation: MAXISO, notes: LOAD_NOTE + ' Carga externa añadida con la que se han trabajado 3 series de 20 s; sin Personal Average.' }];
// Tests cuyo ORDEN de variables se ha revisado y hay que renumerar en las bases que ya existen (3/12/2026).
const ORDEN_REVISADO = ['CMJ', 'SL CMJ'];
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
const VARIABLES_RETIRADAS = [
  ['SL Hop Test', 'MEAN RSI (JUMP HEIGHT / CONTACT TIME)'], ['SL Hop Test', 'MEAN IMPULSE'],
  ['SL Drop Jump 30 cm', 'RSI (JUMP HEIGHT / CONTACT TIME)'],
];

// Run-Specific Iso-Push: Peak Force (N), relativo (SW en Hip, BW en Knee y Ankle) y asimetría; RFD at 100 ms sin unidad ni fórmula.
const ISO_PUSH = {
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
const ISO_EXPLOSIVE = [
  { name: 'RFD at 100 ms', unit: 'N/s', sides: 'LR', manifestation: 'Explosive Strength', notes: 'Fórmula relativa pendiente de definir por el usuario.' },
  { name: 'Force at 100 ms', unit: 'N', sides: 'LR', manifestation: 'Explosive Strength', notes: '' },
];
const OLD_RFD_NOTE = 'Unidad y fórmula relativa pendientes de definir por el usuario.';
const ISO_HOLD_TESTS = ['Hip Iso-Hold 20 s', 'Knee Iso-Hold 20 s', 'Ankle Iso-Hold 20 s', 'Seated Calf Raise Iso-Hold 20 s'];

export const CATALOG_TABLES = ['blocks', 'manifestations', 'zones', 'tests', 'protocols', 'variables', 'formulaHistory'];

// Guarda en los tests y variables actuales los ajustes de comportamiento (criterio del PB, tabla de columnas, exclusiones de Asimetrías) que antes se deducían del nombre.
// Solo rellena lo que NO existe (undefined): lo que el usuario haya puesto, incluido «PB clásico» (null) o «no» (false), no se toca. Se puede ejecutar cuantas veces haga falta.
export async function ensurePerfiles(db) {
  const tests = await db.tests.toArray(), vars = await db.variables.toArray();
  let nt = 0, nv = 0;
  for (const t of tests) {
    const d = PERFILES_POR_DEFECTO[String(t.name ?? '').trim().toLowerCase()];
    const patch = {};
    if (d?.pb && t.pbCriterioVariableId === undefined) { const c = pbCriterionOf(t, vars); if (c) patch.pbCriterioVariableId = c.id; }
    if ((d?.panel || t.blockKey === 'perimetros') && t.panelColumnas === undefined) patch.panelColumnas = true;
    if (d?.sinAsimetrias && t.excluirAsimetrias === undefined) patch.excluirAsimetrias = true;
    if (Object.keys(patch).length) { await db.tests.update(t.id, patch); nt++; }
  }
  for (const v of vars) if (v.excluirAsimetrias === undefined && sinAsimetriaPorDefecto(v.name)) { await db.variables.update(v.id, { excluirAsimetrias: true }); nv++; }
  if (nt || nv) await audit(db, 'catalogo-perfiles-guardados', { tests: nt, variables: nv });
  return { tests: nt, variables: nv };
}

export async function seedInitialCatalog(db) {
  const r = await sembrarCatalogo(db);
  try { r.perfiles = await ensurePerfiles(db); } catch (e) { r.perfilesError = String(e?.message ?? e); } // no debe impedir que la aplicación arranque: sin esto se usan los valores por defecto
  return r;
}

async function sembrarCatalogo(db) {
  const prev = await db.meta.get('catalogSeeded');
  if (prev) return { sembrado: false, ...(await migrateCatalog(db, prev)) };
  const counts = { tests: 0, variables: 0 };
  await db.transaction('rw', [...CATALOG_TABLES.map((n) => db.table(n)), db.meta, db.auditLog], async () => {
    if (await db.meta.get('catalogSeeded')) return;
    const ts = new Date().toISOString();
    const source = 'inicial';
    // Si ya hay algo (por ejemplo, el usuario creó elementos antes de que se sembrara), no se mezcla: solo se completan los bloques.
    const empty = (await db.manifestations.count()) + (await db.zones.count()) + (await db.tests.count()) === 0;
    for (const [i, b] of BLOCKS.entries()) if (!(await db.blocks.get(b.key))) await db.blocks.put({ key: b.key, name: b.name, order: i + 1, archived: false });
    if (empty) {
      const manId = {};
      for (const [i, name] of MANIFESTATIONS.entries()) manId[name] = await db.manifestations.add({ name, blockKey: 'fuerza', order: i + 1, archived: false, createdAt: ts, source });
      const zoneId = {};
      for (const [i, name] of ZONES.entries()) zoneId[name] = await db.zones.add({ name, order: i + 1, archived: false, createdAt: ts, source });
      let order = 0;
      const addVar = async (testId, v) => {
        const formula = v.formula ?? null;
        const id = await db.variables.add({
          testId, name: v.name, unit: v.unit ?? null, sides: v.sides ?? null, direction: null, manifestationId: v.manifestationId ?? null,
          kind: v.kind ?? 'raw', formula, formulaVersion: formula ? 1 : 0, notes: v.notes ?? '', archived: false, order: ++order, createdAt: ts, updatedAt: ts, source,
        });
        if (formula) await db.formulaHistory.add({ variableId: id, version: 1, formula, at: ts, reason: 'Catálogo inicial' });
        counts.variables++;
        return id;
      };
      const testIds = {};
      let torder = 0;
      for (const [zone, man, names] of TESTS) {
        for (const name of names) {
          const id = await db.tests.add({ name, blockKey: 'fuerza', manifestationId: manId[man], zoneId: zone ? zoneId[zone] : null, notes: '', archived: false, order: ++torder, createdAt: ts, updatedAt: ts, source });
          testIds[name] = id;
          counts.tests++;
        }
      }
      for (const [name, cfg] of Object.entries(ISO_PUSH)) {
        const t = testIds[name];
        const peak = await addVar(t, { name: 'Peak Force', unit: 'N', sides: 'LR', manifestationId: manId['Max Isometric Strength'] });
        const params = cfg.rel === 'REL_SW' ? { factor: cfg.factor ?? SW_FACTOR_DEFAULT } : {};
        await addVar(t, { name: cfg.relName, unit: cfg.relUnit, sides: 'LR', kind: 'derived', manifestationId: manId['Max Isometric Strength'], notes: cfg.relNotes ?? '', formula: { op: cfg.rel, operands: [peak], params, text: '' } });
        await addVar(t, { name: 'Peak Force Asymmetry (%)', unit: '%', sides: 'single', kind: 'derived', manifestationId: manId['Max Isometric Strength'], formula: { op: 'ASIMETRIA', operands: [peak], params: {}, text: '' } });
        for (const e of ISO_EXPLOSIVE) await addVar(t, { name: e.name, unit: e.unit, sides: e.sides, manifestationId: manId[e.manifestation], notes: e.notes });
      }
      for (const [test, vars] of Object.entries(VARIABLES_BY_TEST)) for (const x of vars) if (testIds[test]) await addVar(testIds[test], { ...x, manifestationId: x.manifestation ? manId[x.manifestation] : x.manifestationId });
      await ensureDerived(db, ts, counts);
      await ensureRM(db, ts, counts);
      await ensureGroinAnkle(db, ts, counts);
    }
    await ensurePerimeters(db, ts, counts);
    await ensureJurdan(db, ts, counts);
    await ensureToeTouch(db, ts, counts);
    await ensureHip(db, ts, counts);
    await ensureTobillo(db, ts, counts);
    await ensureEly(db, ts, counts);
    await ensureSquatJump(db, ts, counts);
    await abrirAsimetriasNme(db, counts);
    await ensureNordicRelative(db, ts, counts);
    counts.direccionesAsignadas = await defaultDirections(db, ts);
    await db.meta.put({ key: 'catalogSeeded', value: { version: CATALOG_SEED_VERSION, at: ts, vacioAlSembrar: empty } });
    await audit(db, 'catalogo-inicial-cargado', { version: CATALOG_SEED_VERSION, ...counts });
  });
  return { sembrado: true, ...counts };
}


// 7 de noviembre de 2026 (D50): el usuario indica «Personal Best: más alto es mejor». Las variables SIN dirección pasan a «Más alto es mejor»,
// salvo las asimetrías (unidad %, con signo: un «mejor» no tiene sentido). Nunca se toca una dirección ya definida. Cada ejecución queda en el registro.
// Solo el TIEMPO de contacto (suelo) es «más bajo es mejor». El RSI también lleva «CONTACT TIME» en el nombre («FLIGHT TIME / CONTACT TIME») y es «más alto es mejor» (9/11/2026).
// Direcciones confirmadas por el usuario el 9/11/2026: «más bajo es mejor» en tiempo de contacto, duraciones, profundidad y velocidad excéntrica pico (valores negativos);
// «más alto es mejor» en COM STIFFNESS, FORCE AT 0 VELOCITY y las rigideces activas (Hop Test y Drop Jump), que son también el valor por defecto.
// 14/11/2026: el usuario cambia DEPTH (CMJ y SL CMJ) a «más alto es mejor»: el valor es negativo, así que −40 cm (muy profundo) queda en un percentil
// más bajo que −20 cm. Sale por tanto de esta lista. Sigue entrando en Déficits: bajar en exceso es lo que quiere detectar.
export const LOWER_IS_BETTER = /^((mean )?contact time|ecc decel phase duration|concentric duration|contraction time|ecc peak velocity)$/i;
async function defaultDirections(db, ts) {
  const all = await db.variables.toArray();
  const perim = new Set((await db.tests.toArray()).filter((t) => ['perimetros', 'nme'].includes(t.blockKey)).map((t) => t.id)); // perímetros y NME: sin dirección definida por el usuario
  const todo = all.filter((v) => (v.direction ?? null) === null && v.unit !== '%' && !perim.has(v.testId) && !SIN_DIRECCION.includes(String(v.name ?? '').toUpperCase()));
  for (const v of todo) await db.variables.update(v.id, { direction: LOWER_IS_BETTER.test(v.name) ? 'lower' : 'higher', updatedAt: ts }); // tiempo de contacto: más bajo es mejor (D50)
  if (todo.length) await audit(db, 'catalogo-direccion-por-defecto', { cantidad: todo.length, direccion: 'higher', excepciones: 'contact time = lower', excluye: 'asimetrias (%)' });
  return todo.length;
}

// 9/11/2026: los 5 perímetros que indica el usuario, en el bloque Perímetros como UN test con 5 variables (nombres tal como los escribió el usuario).
// Confirmado por el usuario: se miden por lado (izquierdo y derecho), en cm y con una medición por sesión. Sin dirección («más alto es mejor» no está definido): percentil estadístico sin color.
export const PERIMETERS_TEST = 'Perímetros';
export const PERIMETERS = [
  'THIGHT PERIMETER (1 CM UNDER FOLD GLUTE)', 'MIDDLE THIGHT PERIMETER', '10 CM ABOVE PATELLA PERIMETER', '5 CM ABOVE PATELLA PERIMETER', 'MAXIMUM CALF PERIMETER',
];
async function ensurePerimeters(db, ts, counts) {
  const lc = (x) => String(x ?? '').trim().toLowerCase();
  let t = (await db.tests.toArray()).find((x) => lc(x.name) === lc(PERIMETERS_TEST) && x.blockKey === 'perimetros');
  if (!t) {
    const torder = (await db.tests.orderBy('order').last())?.order ?? 0;
    const id = await db.tests.add({ name: PERIMETERS_TEST, blockKey: 'perimetros', manifestationId: null, zoneId: null, notes: 'Perímetros por lado (cm), una medición por sesión.', archived: false, order: torder + 1, createdAt: ts, updatedAt: ts, source: 'inicial' });
    t = await db.tests.get(id);
    counts.tests = (counts.tests ?? 0) + 1;
  }
  const existing = await db.variables.where('testId').equals(t.id).toArray();
  let order = (await db.variables.orderBy('order').last())?.order ?? 0;
  for (const name of PERIMETERS) {
    if (existing.some((x) => lc(x.name) === lc(name))) continue;
    await db.variables.add({ testId: t.id, name, unit: 'cm', sides: 'LR', direction: null, manifestationId: null, kind: 'raw', formula: null, formulaVersion: 0, notes: '', archived: false, order: ++order, createdAt: ts, updatedAt: ts, source: 'inicial' });
    counts.variables = (counts.variables ?? 0) + 1; counts.perimetrosAnadidos = (counts.perimetrosAnadidos ?? 0) + 1;
  }
}

// 9/11/2026: primer sub-apartado de NME = «Jurdan Test» (Excel del usuario, hoja NME). Un test con las variables de su cabecera, tal como las escribió.
// Sin dirección (no la indicó). Los ángulos, en grados. El Toe-Touch es otro sub-apartado de NME (ensureToeTouch). Idempotente.
// Para añadir más tests de medida de ángulos basta con crearlos en el bloque NME (pantalla del catálogo); el importador y la ficha del jugador ya los admiten.
export const JURDAN_TEST = 'Jurdan Test';
export const JURDAN_VARIABLES = [
  { name: 'JURDAN HAMS (SHIN ANGLE = TIBIA vs HORIZONTAL)', unit: '°', sides: 'LR', notes: '' },
  { name: 'JURDAN PSOAS (THIGH ANGLE = FÉMUR vs HORIZONTAL)', unit: '°', sides: 'LR', notes: '' },
  { name: 'JURDAN RECTUS FEMORIS (FÉMUR vs TIBIA)', unit: '°', sides: 'LR', notes: '' },
  { name: 'JURDAN RESULTS', unit: '°', sides: 'LR', notes: 'Izquierda = Hams izquierdo − Psoas derecho («LEFT SHIN vs RIGHT THIGH»); Derecha = Hams derecho − Psoas izquierdo («RIGHT SHIN vs LEFT THIGH»). Se importa el valor calculado en el Excel.' },
];
async function ensureJurdan(db, ts, counts) {
  const lc = (x) => String(x ?? '').trim().toLowerCase();
  let man = (await db.manifestations.toArray()).find((m) => lc(m.name) === lc(JURDAN_TEST) && m.blockKey === 'nme');
  if (!man) {
    const morder = (await db.manifestations.orderBy('order').last())?.order ?? 0;
    const id = await db.manifestations.add({ name: JURDAN_TEST, blockKey: 'nme', order: morder + 1, archived: false, createdAt: ts, source: 'inicial' });
    man = await db.manifestations.get(id);
  }
  let t = (await db.tests.toArray()).find((x) => lc(x.name) === lc(JURDAN_TEST) && x.blockKey === 'nme');
  if (!t) {
    const torder = (await db.tests.orderBy('order').last())?.order ?? 0;
    const id = await db.tests.add({ name: JURDAN_TEST, blockKey: 'nme', manifestationId: man.id, zoneId: null, notes: 'Primer test del bloque NME (rango de movimiento).', archived: false, order: torder + 1, createdAt: ts, updatedAt: ts, source: 'inicial' });
    t = await db.tests.get(id);
    counts.tests = (counts.tests ?? 0) + 1;
  }
  const existing = await db.variables.where('testId').equals(t.id).toArray();
  let order = (await db.variables.orderBy('order').last())?.order ?? 0;
  for (const v of JURDAN_VARIABLES) {
    if (existing.some((x) => lc(x.name) === lc(v.name))) continue;
    await db.variables.add({ testId: t.id, name: v.name, unit: v.unit, sides: v.sides, direction: null, manifestationId: man.id, kind: 'raw', formula: null, formulaVersion: 0, notes: v.notes, archived: false, order: ++order, createdAt: ts, updatedAt: ts, source: 'inicial' });
    counts.variables = (counts.variables ?? 0) + 1; counts.jurdanAnadidas = (counts.jurdanAnadidas ?? 0) + 1;
  }
}

// 10/11/2026: Toe-Touch Test, otro sub-apartado de NME (distancia dedos-suelo, en cm: lo confirmó el usuario). Escala que anota en su Excel: mano plana −10, metacarpo −5, dedos 0.
// Sin dirección «mejor/peor» (no la indicó). Idempotente.
export const TOE_TOUCH_TEST = 'Toe-Touch Test';
async function ensureToeTouch(db, ts, counts) {
  const lc = (x) => String(x ?? '').trim().toLowerCase();
  let man = (await db.manifestations.toArray()).find((m) => lc(m.name) === lc(TOE_TOUCH_TEST) && m.blockKey === 'nme');
  if (!man) {
    const morder = (await db.manifestations.orderBy('order').last())?.order ?? 0;
    const id = await db.manifestations.add({ name: TOE_TOUCH_TEST, blockKey: 'nme', order: morder + 1, archived: false, createdAt: ts, source: 'inicial' });
    man = await db.manifestations.get(id);
  }
  let t = (await db.tests.toArray()).find((x) => lc(x.name) === lc(TOE_TOUCH_TEST) && x.blockKey === 'nme');
  if (!t) {
    const torder = (await db.tests.orderBy('order').last())?.order ?? 0;
    const id = await db.tests.add({ name: TOE_TOUCH_TEST, blockKey: 'nme', manifestationId: man.id, zoneId: null, notes: 'Distancia dedos-suelo (cm).', archived: false, order: torder + 1, createdAt: ts, updatedAt: ts, source: 'inicial' });
    t = await db.tests.get(id);
    counts.tests = (counts.tests ?? 0) + 1;
  }
  const existing = await db.variables.where('testId').equals(t.id).toArray();
  if (existing.some((x) => lc(x.name) === 'toe-touch test')) return;
  const order = (await db.variables.orderBy('order').last())?.order ?? 0;
  await db.variables.add({ testId: t.id, name: 'TOE-TOUCH TEST', unit: 'cm', sides: 'single', direction: null, manifestationId: man.id, kind: 'raw', formula: null, formulaVersion: 0, notes: 'Distancia dedos-suelo. Escala del usuario: mano plana −10, metacarpo −5, dedos 0.', archived: false, order: order + 1, createdAt: ts, updatedAt: ts, source: 'inicial' });
  counts.variables = (counts.variables ?? 0) + 1;
}

// 27/11/2026: «Hip», tercer sub-apartado de NME (exploración clínica de la cadera, Excel «GENERICO.xlsx» del usuario). Son grados clínicos ordinales
// y un test dicotómico, no medidas continuas: van SIN dirección «mejor/peor», fuera de Asimetrías (el grado de una pierna frente al de la otra no es un
// porcentaje de asimetría) y fuera del déficit por percentil, porque su déficit se decide por CRITERIO en el bloque Hip de Déficits (ver hip.js).
// El nombre del impingement va con la grafía correcta en inglés («IMPINGEMENT»); el importador acepta además la del Excel («IMPIGMENT»). Idempotente.
export const HIP_VARIABLES = [
  { clave: 'impingement', name: 'IMPINGEMENT', sides: 'LR', escala: ESCALA_IMPINGEMENT, notes: '«+» = test positivo (hay limitación); «✓» = realizado y negativo; sin dato = no explorado. Se guarda 1 = positivo, 0 = negativo.' },
  { clave: 'ri-supina', name: 'HIP INTERNAL ROTATION · SUPINE POSITION', sides: 'LR', escala: ESCALA_ROM, notes: 'Déficit de rango articular, 0 a 3 (solo enteros). En supino, el déficit se anota como compromiso articular.' },
  { clave: 'ri-prona', name: 'HIP INTERNAL ROTATION · PRONE POSITION', sides: 'LR', escala: ESCALA_ROM, notes: 'Déficit de rango articular, 0 a 3 (solo enteros). En prono, el déficit se anota como de origen muscular.' },
  { clave: 're-supina', name: 'HIP EXTERNAL ROTATION · SUPINE POSITION', sides: 'LR', escala: ESCALA_ROM, notes: 'Déficit de rango articular, 0 a 3 (solo enteros). En supino, el déficit se anota como compromiso articular.' },
  { clave: 're-prona', name: 'HIP EXTERNAL ROTATION · PRONE POSITION', sides: 'LR', escala: ESCALA_ROM, notes: 'Déficit de rango articular, 0 a 3 (solo enteros). En prono, el déficit se anota como de origen muscular.' },
  { clave: 'flexion', name: 'HIP FLEXION', sides: 'LR', escala: ESCALA_ROM, notes: 'Déficit de rango articular, 0 a 3 (solo enteros). Sin anotación de origen (decisión del usuario).' },
  { clave: 'bent-knee-over', name: 'BENT KNEE OVER', sides: 'single', escala: ESCALA_ROM, notes: 'Un único valor bilateral, no se anota por pierna. Déficit de rango articular, 0 a 3 (solo enteros). Sin anotación de origen.' },
];
async function ensureHip(db, ts, counts) {
  const lc = (x) => String(x ?? '').trim().toLowerCase();
  let man = (await db.manifestations.toArray()).find((m) => lc(m.name) === lc(HIP_TEST) && m.blockKey === 'nme');
  if (!man) {
    const morder = (await db.manifestations.orderBy('order').last())?.order ?? 0;
    const id = await db.manifestations.add({ name: HIP_TEST, blockKey: 'nme', order: morder + 1, archived: false, createdAt: ts, source: 'inicial' });
    man = await db.manifestations.get(id);
  }
  let t = (await db.tests.toArray()).find((x) => lc(x.name) === lc(HIP_TEST) && x.blockKey === 'nme');
  if (!t) {
    const torder = (await db.tests.orderBy('order').last())?.order ?? 0;
    const id = await db.tests.add({ name: HIP_TEST, blockKey: 'nme', manifestationId: man.id, zoneId: null, notes: 'Exploración clínica de la cadera: impingement y déficit de rango articular (0 a 3).', archived: false, order: torder + 1, createdAt: ts, updatedAt: ts, source: 'inicial' });
    t = await db.tests.get(id);
    counts.tests = (counts.tests ?? 0) + 1;
  }
  const existing = await db.variables.where('testId').equals(t.id).toArray();
  let order = (await db.variables.orderBy('order').last())?.order ?? 0;
  for (const v of HIP_VARIABLES) {
    if (existing.some((x) => lc(x.name) === lc(v.name))) continue;
    await db.variables.add({ testId: t.id, name: v.name, unit: '', sides: v.sides, direction: null, manifestationId: man.id, kind: 'raw', formula: null, formulaVersion: 0,
      escala: v.escala, excluirAsimetrias: /imping|impig/i.test(v.name), excluirDeficits: true, notes: v.notes, archived: false, order: ++order, createdAt: ts, updatedAt: ts, source: 'inicial' });
    counts.variables = (counts.variables ?? 0) + 1; counts.hipAnadidas = (counts.hipAnadidas ?? 0) + 1;
  }
}

// 28/11/2026: «Weight Bearing Ankle Dorsiflexion», cuarto sub-apartado de NME. Medida continua en centímetros, pero evaluada por criterio clínico y
// con código de color, no por percentil de La Liga (decisión del usuario): va sin dirección «mejor/peor», fuera de Asimetrías —su asimetría se mide en
// centímetros, no en porcentaje— y fuera del déficit por percentil. Sus cortes y su regla viven en tobillo.js. Idempotente.
async function ensureTobillo(db, ts, counts) {
  const lc = (x) => String(x ?? '').trim().toLowerCase();
  let man = (await db.manifestations.toArray()).find((m) => lc(m.name) === lc(TOBILLO_TEST) && m.blockKey === 'nme');
  if (!man) {
    const morder = (await db.manifestations.orderBy('order').last())?.order ?? 0;
    const id = await db.manifestations.add({ name: TOBILLO_TEST, blockKey: 'nme', order: morder + 1, archived: false, createdAt: ts, source: 'inicial' });
    man = await db.manifestations.get(id);
  }
  let t = (await db.tests.toArray()).find((x) => lc(x.name) === lc(TOBILLO_TEST) && x.blockKey === 'nme');
  if (!t) {
    const torder = (await db.tests.orderBy('order').last())?.order ?? 0;
    const id = await db.tests.add({ name: TOBILLO_TEST, blockKey: 'nme', manifestationId: man.id, zoneId: null, notes: 'Test de la estocada en carga: distancia del dedo gordo a la pared, en centímetros.', archived: false, order: torder + 1, createdAt: ts, updatedAt: ts, source: 'inicial' });
    t = await db.tests.get(id);
    counts.tests = (counts.tests ?? 0) + 1;
  }
  const existing = await db.variables.where('testId').equals(t.id).toArray();
  if (!existing.some((x) => lc(x.name) === lc(TOBILLO_VARIABLE))) {
    const order = ((await db.variables.orderBy('order').last())?.order ?? 0) + 1;
    await db.variables.add({ testId: t.id, name: TOBILLO_VARIABLE, unit: 'cm', sides: 'LR', direction: null, manifestationId: man.id, kind: 'raw', formula: null, formulaVersion: 0,
      escala: ESCALA_TOBILLO, excluirAsimetrias: false, excluirDeficits: true,
      notes: 'Distancia en centímetros. Déficit por debajo de 9 cm; asimetría en centímetros, con 2 cm o más a Déficits. Sin percentil de La Liga: se evalúa por criterio.',
      archived: false, order, createdAt: ts, updatedAt: ts, source: 'inicial' });
    counts.variables = (counts.variables ?? 0) + 1;
  }
}

// 28/11/2026: «Passive Ely's Test», quinto sub-apartado de NME. A diferencia de la cadera y del tobillo, este SÍ entra en los percentiles de La Liga
// (decisión del usuario), así que lleva dirección: más centímetros es PEOR (más tensión del recto femoral), y su déficit lo decide el percentil, como
// el resto del dashboard. Queda fuera de la asimetría en porcentaje porque el usuario la quiere en centímetros, en su propio cuadro.
// `textoPorLado` permite escribir un texto en una pierna en lugar del resultado («LCA» cuando esa rodilla ha tenido una lesión y la medida no es
// relevante): esa pierna no tiene valor, no entra en el percentil, ni en la asimetría, ni en Déficits, y se ve el texto.
export const ELY_TEST = "Passive Ely's Test";
export const ELY_VARIABLE = "PASSIVE ELY'S TEST";
// 10/12/2026: las cuatro variables nuevas del Squat Jump en una base que ya existe. Idempotente: añade solo las que falten, por nombre, y no
// toca ninguna sesión ya importada. Las variables nuevas nacen vacías y se llenan al reimportar el CSV, que es lo que hace el usuario.
async function ensureSquatJump(db, ts, counts) {
  const lc = (x) => String(x ?? '').trim().toLowerCase();
  const t = (await db.tests.toArray()).find((x) => lc(x.name) === 'squat jump' && !x.archived);
  if (!t) return;
  const existing = await db.variables.where('testId').equals(t.id).toArray();
  for (const nv of SQUAT_JUMP_NUEVAS) {
    if (existing.some((x) => lc(x.name) === lc(nv.name))) continue;
    const order = ((await db.variables.orderBy('order').last())?.order ?? 0) + 1;
    await db.variables.add({ testId: t.id, name: nv.name, unit: nv.unit, sides: nv.sides, direction: null, manifestationId: t.manifestationId, kind: 'raw', formula: null, formulaVersion: 0,
      textoPorLado: false, excluirAsimetrias: false, excluirDeficits: false,
      notes: 'Añadida el 10/12/2026 con la exportación nueva de ForceDecks. Mismo nombre que su equivalente del CMJ.',
      archived: false, order, createdAt: ts, updatedAt: ts, source: 'inicial' });
    counts.variables = (counts.variables ?? 0) + 1;
  }
}

async function ensureEly(db, ts, counts) {
  const lc = (x) => String(x ?? '').trim().toLowerCase();
  let man = (await db.manifestations.toArray()).find((m) => lc(m.name) === lc(ELY_TEST) && m.blockKey === 'nme');
  if (!man) {
    const morder = (await db.manifestations.orderBy('order').last())?.order ?? 0;
    const id = await db.manifestations.add({ name: ELY_TEST, blockKey: 'nme', order: morder + 1, archived: false, createdAt: ts, source: 'inicial' });
    man = await db.manifestations.get(id);
  }
  let t = (await db.tests.toArray()).find((x) => lc(x.name) === lc(ELY_TEST) && x.blockKey === 'nme');
  if (!t) {
    const torder = (await db.tests.orderBy('order').last())?.order ?? 0;
    const id = await db.tests.add({ name: ELY_TEST, blockKey: 'nme', manifestationId: man.id, zoneId: null, notes: 'Distancia talón-glúteo en centímetros: cuanto mayor, más tensión del recto femoral.', archived: false, order: torder + 1, createdAt: ts, updatedAt: ts, source: 'inicial' });
    t = await db.tests.get(id);
    counts.tests = (counts.tests ?? 0) + 1;
  }
  const existing = await db.variables.where('testId').equals(t.id).toArray();
  if (!existing.some((x) => lc(x.name) === lc(ELY_VARIABLE))) {
    const order = ((await db.variables.orderBy('order').last())?.order ?? 0) + 1;
    await db.variables.add({ testId: t.id, name: ELY_VARIABLE, unit: 'cm', sides: 'LR', direction: 'lower', manifestationId: man.id, kind: 'raw', formula: null, formulaVersion: 0,
      textoPorLado: true, excluirAsimetrias: false, excluirDeficits: false,
      notes: 'Más centímetros es peor. Percentil de La Liga como el resto de tests; asimetría en centímetros (diferencia entre piernas). Admite un texto por pierna («LCA») cuando la medida no es relevante.',
      archived: false, order, createdAt: ts, updatedAt: ts, source: 'inicial' });
    counts.variables = (counts.variables ?? 0) + 1;
  }
}

// Agrupación de los sub-apartados de NME en dos columnas (28/11/2026, pedido del usuario). Es solo para la pantalla: no cambia el catálogo.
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
async function abrirAsimetriasNme(db, counts) {
  const tests = (await db.tests.toArray()).filter((t) => t.blockKey === 'nme' && /^(hip|passive ely's test|weight bearing ankle dorsiflexion)$/i.test(String(t.name ?? '').trim()));
  for (const t of tests) {
    for (const v of await db.variables.where('testId').equals(t.id).toArray()) {
      if (v.excluirAsimetrias !== true) continue;
      if (/imping|impig/i.test(v.name)) continue;
      await db.variables.update(v.id, { excluirAsimetrias: false, updatedAt: new Date().toISOString() });
      counts.asimetriasAbiertas = (counts.asimetriasAbiertas ?? 0) + 1;
    }
  }
}

// Variables calculadas del Iso-Hold y del 1RM estimado (D5). Idempotente: crea solo las que falten, por nombre, a partir de la variable de carga del test.
// El factor del «peso del sistema» sale de la variable relativa del Iso-Push emparejado (Hip 0,29 SW; Knee y Ankle BW; talones sentado SW con su factor).
async function ensureDerived(db, ts, counts) {
  const lc = (x) => String(x ?? '').trim().toLowerCase();
  const tests = await db.tests.toArray();
  const mans = await db.manifestations.toArray();
  // Por NOMBRE NORMALIZADO (`mismoTest`), no letra a letra: si el usuario renombra un test quitándole «Run-Specific» o pasando «Double-Leg» a «DL»,
  // las futuras actualizaciones del catálogo tienen que seguir encontrándolo (14/11/2026).
  const tByName = (n) => tests.find((t) => mismoTest(t.name, n));
  const manId = (n) => mans.find((m) => lc(m.name) === lc(n))?.id ?? null;
  let order = (await db.variables.orderBy('order').last())?.order ?? 0;
  const make = async (test, loadName, name, op, manifestation, params = {}, notes = '') => {
    const vars = await db.variables.where('testId').equals(test.id).toArray();
    const load = vars.find((x) => lc(x.name) === lc(loadName));
    if (!load || vars.some((x) => lc(x.name) === lc(name))) return;
    const formula = { op, operands: [load.id], params, text: '' };
    const unit = op === 'RM_EST' || op === 'ISO_MVIC' ? 'kg' : '%';
    const id = await db.variables.add({ testId: test.id, name, unit, sides: 'single', direction: 'higher', manifestationId: manId(manifestation), kind: 'derived', formula, formulaVersion: 1, notes, archived: false, order: ++order, createdAt: ts, updatedAt: ts, source: 'inicial' });
    await db.formulaHistory.add({ variableId: id, version: 1, formula, at: ts, reason: 'Catálogo inicial (D5)' });
    counts.variablesAnadidas = (counts.variablesAnadidas ?? 0) + 1;
    counts.variables = (counts.variables ?? 0) + (counts.tests !== undefined ? 1 : 0);
    return id;
  };
  for (const [holdName, pushName] of Object.entries(ISO_PAIRS)) {
    const hold = tByName(holdName), push = tByName(pushName);
    if (!hold) continue;
    await make(hold, 'External Load (kg)', 'MVIC iso-push (kg)', 'ISO_MVIC', MAXISO, {}, `Calculada con el Personal Average de «${pushName}» y la masa de cada sesión de Iso-Push (D5).`);
    await make(hold, 'External Load (kg)', '%PIMA', 'ISO_PIMA', MAXISO, {}, 'Carga externa ÷ MVIC iso-push (kg). La sigla se conserva como la escribe el usuario.');
    // Todos los iso-hold usan %BW (14/11/2026, decisión del usuario): el %SW del talón sentado salía en miles por ciento, porque comparaba una carga
    // de decenas de kilos con el 5 % de la masa corporal. Con el peso corporal como referencia los cuatro iso-hold se leen y se comparan igual.
    await make(hold, 'External Load (kg)', '%BW', 'ISO_LOAD_BW', MAXISO, {}, 'Carga externa ÷ masa corporal; masa medida más cercana a hoy.');
  }
  // Cada test con 1RM estimado trae sus propios parámetros (25/11/2026): de pie participa toda la masa corporal y sentado solo el 5 %.
  for (const e of RM_EST_TESTS) { const t = tByName(e.test); if (t) await make(t, 'Carga máxima (kg)', '1RM estimado (kg)', 'RM_EST', HDS, { factor: e.factor, massFactor: e.massFactor }, e.nota); }
}


// 9/11/2026: pruebas de cadera (aducción 0° y 45°, abducción 0°; valor único, el sistema asigna un lado) y de tobillo (inversión y eversión supina; por lado).
// Solo dos variables por test, como pidió el usuario: Peak Force (N) y Peak Force relativo. Cadera: N × longitud de pierna/palanca (m) ÷ masa (kg) = N·m/kg (fórmula de su Excel);
// tobillo: relativo al peso corporal (BW). Idempotente: crea solo lo que falte, por nombre.
export const GROIN_TESTS = ['Hip Adduction 0° (Long Lever)', 'Hip Abduction 0° (Long Lever)', 'Hip Adduction 45° (Short Lever)'];
export const ANKLE_TESTS = ['Supine Isometric Ankle Inversion', 'Supine Isometric Ankle Eversion'];
// 12/11/2026: el test de extensión de rodilla sentado 90°/90° se quedó sin variables en el catálogo inicial. Lleva las mismas que los iso del tobillo
// (Peak Force por lado en N y su relativa al peso corporal), que es lo que recoge el Excel del usuario (columnas LEFT y RIGHT).
export const KNEE_ISO_TESTS = ['Seated Isometric 90°/90° Knee Extension Test'];
async function ensureGroinAnkle(db, ts, counts) {
  const lc = (x) => String(x ?? '').trim().toLowerCase();
  const tests = await db.tests.toArray();
  const man = (await db.manifestations.toArray()).find((m) => lc(m.name) === lc(MAXISO))?.id ?? null;
  let order = (await db.variables.orderBy('order').last())?.order ?? 0;
  const bump = () => { counts.variablesAnadidas = (counts.variablesAnadidas ?? 0) + 1; counts.variables = (counts.variables ?? 0) + (counts.tests !== undefined ? 1 : 0); };
  for (const [names, single] of [[GROIN_TESTS, true], [ANKLE_TESTS, false], [KNEE_ISO_TESTS, false]]) {
    for (const name of names) {
      const t = tests.find((x) => mismoTest(x.name, name));
      if (!t) continue;
      const vars = await db.variables.where('testId').equals(t.id).toArray();
      let peak = vars.find((x) => lc(x.name) === 'peak force');
      const sides = single ? 'single' : 'LR';
      if (!peak) {
        const id = await db.variables.add({ testId: t.id, name: 'Peak Force', unit: 'N', sides, direction: 'higher', manifestationId: man, kind: 'raw', formula: null, formulaVersion: 0, notes: '', archived: false, order: ++order, createdAt: ts, updatedAt: ts, source: 'inicial' });
        peak = { id }; bump();
      }
      const relName = single ? 'Relative Peak Force (N·m/kg)' : 'Relative Peak Force (BW)';
      if (!vars.some((x) => lc(x.name) === lc(relName))) {
        const formula = { op: single ? 'REL_LEVER' : 'REL_BW', operands: [peak.id], params: {}, text: '' };
        const id = await db.variables.add({ testId: t.id, name: relName, unit: single ? 'N·m/kg' : 'BW', sides, direction: 'higher', manifestationId: man, kind: 'derived', formula, formulaVersion: 1, notes: single ? 'Peak Force (N) × longitud de pierna / palanca (m) ÷ masa corporal (kg).' : '', archived: false, order: ++order, createdAt: ts, updatedAt: ts, source: 'inicial' });
        await db.formulaHistory.add({ variableId: id, version: 1, formula, at: ts, reason: 'Catálogo inicial (9/11/2026)' });
        bump();
      }
    }
  }
}

// 10/11/2026: Nordic Hamstring Exercise — «Max Force relativo (BW)»: fuerza máxima de cada pierna (N) ÷ (masa corporal × 9,80665), igual que el Peak Force relativo de los Iso-Push.
// La variable absoluta (N) se conserva (las referencias de la Premier y los umbrales publicados son absolutos). Se muestra primero la relativa. Idempotente, por nombre.
// Leg Press 45° 8RM (23/11/2026, petición del usuario): medida bilateral y medida por pierna, las dos con su valor relativo al peso del jugador.
// 1) En el test unilateral la carga pasa a registrarse POR PIERNA. Solo se cambia si NO hay ningún valor guardado: con datos no se puede saber de qué
//    pierna eran, así que se deja como está y se avisa en el recuento (el usuario decide entonces qué hacer con esas sesiones).
// 2) Los dos tests reciben «%BW» calculado (LOAD_BW: carga ÷ masa × 100, con la masa más cercana a la fecha de la sesión o el peso de referencia).
// Idempotente: crea solo lo que falte, por nombre normalizado, así que un test renombrado por el usuario sigue recibiéndolo.
// Tests de RM de Heavy Dynamic Strength (24/11/2026, petición del usuario: «todos funcionarán igual, se importarán igual y querré visualizarlos de la
// misma forma»). Estructura única para TODOS ellos, y para los que se añadan en el futuro:
//   · «Carga máxima (kg)» POR PIERNA en todos menos en el Double-Leg Leg Press, que es el único bilateral (criterio del usuario del 24/11/2026).
//   · «%BW» calculado (LOAD_BW: carga ÷ masa × 100, masa de la fecha de la sesión o peso de referencia), con los mismos lados que la carga.
//   · En los 12RM, el «1RM estimado (kg)» sigue a la carga: si ella va por pierna, él también.
// Solo se cambia a por pierna si NO hay ningún valor guardado: con datos no se puede saber de qué pierna eran, así que se deja como está y se avisa en el
// recuento. Idempotente y por nombre normalizado, así que un test renombrado por el usuario sigue recibiéndolo.
export const RM_BILATERALES = [LEG_PRESS_BILATERAL];
async function ensureRM(db, ts, counts) {
  const lc = (x) => String(x ?? '').trim().toLowerCase();
  const tests = await db.tests.toArray();
  const mans = await db.manifestations.toArray();
  const manId = mans.find((m) => lc(m.name) === lc(HDS))?.id ?? null;
  let order = (await db.variables.orderBy('order').last())?.order ?? 0;
  for (const nombre of RM_TESTS) {
    const t = tests.find((x) => mismoTest(x.name, nombre));
    if (!t) continue;
    const porPierna = !RM_BILATERALES.some((n) => mismoTest(n, nombre));
    let vars = await db.variables.where('testId').equals(t.id).toArray();
    const carga = vars.find((x) => lc(x.name) === lc('Carga máxima (kg)'));
    if (!carga) continue;
    if (porPierna && carga.sides !== 'LR') {
      const sesiones = await db.sessions.where('testId').equals(t.id).toArray();
      const conDatos = sesiones.some((s) => s.values?.[carga.id] && Object.keys(s.values[carga.id]).length);
      if (conDatos) counts.rmCargaConDatos = (counts.rmCargaConDatos ?? 0) + 1;
      else { await db.variables.update(carga.id, { sides: 'LR', notes: `${LOAD_NOTE} Carga máxima movilizada por pierna hasta el momento; sin Personal Average.`, updatedAt: ts }); counts.rmPorPierna = (counts.rmPorPierna ?? 0) + 1; }
    }
    const lados = (await db.variables.get(carga.id)).sides; // los lados REALES tras el posible cambio: lo derivado tiene que seguirlos
    const bw = vars.find((x) => lc(x.name) === '%bw');
    if (bw) { if (bw.sides !== lados) await db.variables.update(bw.id, { sides: lados, updatedAt: ts }); }
    else {
      const formula = { op: 'LOAD_BW', operands: [carga.id], params: {}, text: '' };
      const id = await db.variables.add({
        testId: t.id, name: '%BW', unit: '%', sides: lados, direction: 'higher', manifestationId: manId, kind: 'derived', formula, formulaVersion: 1,
        notes: 'Carga ÷ masa corporal × 100. Masa medida más cercana a la fecha de la sesión, o peso de referencia.', archived: false, order: ++order, createdAt: ts, updatedAt: ts, source: 'inicial',
      });
      await db.formulaHistory.add({ variableId: id, version: 1, formula, at: ts, reason: 'Tests de RM relativos al peso (23/11/2026)' });
      counts.variablesAnadidas = (counts.variablesAnadidas ?? 0) + 1;
      counts.variables = (counts.variables ?? 0) + (counts.tests !== undefined ? 1 : 0); // al sembrar, el recuento informado tiene que cuadrar con la base
    }
    vars = await db.variables.where('testId').equals(t.id).toArray();
    const rm1 = vars.find((x) => x.formula?.op === 'RM_EST');
    if (rm1 && rm1.sides !== lados) await db.variables.update(rm1.id, { sides: lados, updatedAt: ts });
  }
}

async function ensureNordicRelative(db, ts, counts) {
  const lc = (x) => String(x ?? '').trim().toLowerCase();
  const t = (await db.tests.toArray()).find((x) => lc(x.name) === lc('Nordic Hamstring Exercise'));
  if (!t) return;
  const vars = await db.variables.where('testId').equals(t.id).toArray();
  const mf = vars.find((x) => lc(x.name) === 'max force' && x.kind === 'raw');
  if (!mf || vars.some((x) => ['max force relativo (bw)', 'relative max force (bw)'].includes(lc(x.name)))) return;
  let order = (await db.variables.orderBy('order').last())?.order ?? 0;
  const formula = { op: 'REL_BW', operands: [mf.id], params: {}, text: '' };
  const id = await db.variables.add({ testId: t.id, name: 'Relative Max Force (BW)', unit: 'BW', sides: 'LR', direction: 'higher', manifestationId: mf.manifestationId ?? null, kind: 'derived', formula, formulaVersion: 1, notes: 'Max Force (N) ÷ (masa corporal × 9,80665), por pierna. Añadida el 10/11/2026 a petición del usuario.', archived: false, order: ++order, createdAt: ts, updatedAt: ts, source: 'inicial' });
  await db.formulaHistory.add({ variableId: id, version: 1, formula, at: ts, reason: 'Catálogo inicial (10/11/2026)' });
  counts.variablesAnadidas = (counts.variablesAnadidas ?? 0) + 1; counts.variables = (counts.variables ?? 0) + (counts.tests !== undefined ? 1 : 0);
}

// Actualiza un catálogo ya cargado con una versión anterior de la semilla, sin pisar nada que el usuario haya editado:
// solo rellena unidades y tipos de valor que estén sin definir, añade las variables que falten, mueve los Iso-Hold a
// Max Isometric Strength si siguen en la manifestación antigua y elimina el duplicado «Run-Specific Ankle Iso-Hold 20 s»
// si no tiene variables, protocolos ni datos. Se ejecuta una sola vez (versión de la semilla en la tabla meta).
// 14/12/2026, pedido del usuario: las variables relativas se llamaban «Peak Force relativo (BW)» y la palabra del medio estaba en castellano, a la
// vista en los selectores y en los títulos de los gráficos. El nombre vive en el catálogo del usuario, no en el código, así que no basta con cambiar
// la semilla: hay que renombrar las que ya existen en su base. Se renombran por nombre exacto y se conserva el id, de modo que ni las sesiones ni el
// historial se mueven; lo que sí hay que mantener en pie es el literal con el que el COMPOSITE busca esta variable (`composite.js`, `kneeRel`).
const RENOMBRES_CASTELLANO = [
  ['peak force relativo (sw)', 'Relative Peak Force (SW)'],
  ['peak force relativo (bw)', 'Relative Peak Force (BW)'],
  ['peak force relativo (n·m/kg)', 'Relative Peak Force (N·m/kg)'],
  ['max force relativo (bw)', 'Relative Max Force (BW)'],
  ['peak force asimetría (%)', 'Peak Force Asymmetry (%)'],
  ['carga externa (kg)', 'External Load (kg)'], // 15/12/2026: los cuatro Iso-Hold de 20 s. «Carga máxima (kg)» de los RM se queda, por decisión del usuario // 14/12/2026: misma clase que las relativas, nombre del catálogo en castellano
];
async function renombraCastellano(db, ts, res) {
  const lc = (x) => String(x ?? '').trim().toLowerCase();
  let n = 0;
  for (const v of await db.variables.toArray()) {
    const par = RENOMBRES_CASTELLANO.find(([viejo]) => lc(v.name) === viejo);
    if (!par) continue;
    // Si en el mismo test ya existe otra con EXACTAMENTE el nombre destino de ESTA, no se crea un duplicado: se deja como está y que lo resuelva el
    // usuario en el Catálogo. Mirar si alguna hermana tiene «algún» nombre nuevo sería demasiado amplio: en el 90°/20° conviven la asimetría y la
    // relativa, y esa comprobación saltaba el renombrado de la asimetría por culpa de su vecina (14/12/2026).
    const hermanas = await db.variables.where('testId').equals(v.testId).toArray();
    if (hermanas.some((x) => x.id !== v.id && lc(x.name) === lc(par[1]))) continue;
    await db.variables.update(v.id, { name: par[1], updatedAt: ts });
    n++;
  }
  res.nombresRenombrados = n;
}

async function migrateCatalog(db, prev) {
  if ((prev.value?.version ?? 1) >= CATALOG_SEED_VERSION) return { migrado: false };
  const res = { migrado: true, variablesAnadidas: 0, unidadesRellenadas: 0, unidadesAlineadas: 0, direccionesAsignadas: 0, isoHoldMovidos: 0, duplicadoEliminado: false, duplicadoConservado: false };
  const dataTables = db.tables.filter((t) => ['sessions'].includes(t.name)); // testUsage consulta las sesiones
  await db.transaction('rw', [...CATALOG_TABLES.map((n) => db.table(n)), db.meta, db.auditLog, ...dataTables], async () => {
    const cur = await db.meta.get('catalogSeeded');
    if ((cur?.value?.version ?? 1) >= CATALOG_SEED_VERSION) { res.migrado = false; return; }
    const ts = new Date().toISOString();
    const lc = (x) => String(x ?? '').trim().toLowerCase();
    const mans = await db.manifestations.toArray();
    const manByName = (n) => mans.find((m) => lc(m.name) === lc(n));
    let tests = await db.tests.toArray();
    const testByName = (n) => tests.find((t) => lc(t.name) === lc(n));

    // 0) Nombres del catálogo que quedaban en castellano. Va ANTES que todo lo demás a propósito: los pasos `ensure*` de más abajo añaden las
    // variables que faltan, así que si el renombrado fuera después verían el nombre viejo, crearían una segunda variable con el nombre nuevo y
    // acabaríamos con las dos (14/12/2026).
    await renombraCastellano(db, ts, res);

    // 1) Iso-Hold → Max Isometric Strength (solo si siguen en la manifestación antigua)
    const heavy = manByName('Heavy Dynamic Strength');
    const maxIso = manByName('Max Isometric Strength');
    if (heavy && maxIso) {
      for (const n of ISO_HOLD_TESTS) {
        const t = testByName(n);
        if (t && t.manifestationId === heavy.id) { await db.tests.update(t.id, { manifestationId: maxIso.id, updatedAt: ts }); res.isoHoldMovidos++; }
      }
    }
    // 2) Duplicado de Ankle Iso-Hold
    const dup = testByName('Run-Specific Ankle Iso-Hold 20 s');
    if (dup) {
      const keep = testByName('Ankle Iso-Hold 20 s');
      const u = await testUsage(db, dup.id);
      if (u.variables || u.protocols || u.datos) res.duplicadoConservado = true;
      else if (keep) { await db.tests.delete(dup.id); if (keep.archived) await db.tests.update(keep.id, { archived: false, updatedAt: ts }); res.duplicadoEliminado = true; }
      else { await db.tests.update(dup.id, { name: 'Ankle Iso-Hold 20 s', archived: false, updatedAt: ts }); res.duplicadoEliminado = true; }
      tests = await db.tests.toArray();
    }
    // 2 bis) Tests que no existían cuando se sembró esta base (14/11/2026: SL Hop Test y SL Drop Jump 30 cm). Se crean en su manifestación,
    // y el paso siguiente les añade las variables. Si el usuario ya los había creado a mano (con ese nombre o uno equivalente), no se duplican.
    for (const nombre of TESTS_POSTERIORES) {
      if (tests.some((t) => mismoTest(t.name, nombre))) continue;
      const fila = TESTS.find(([, , nombres]) => nombres.some((n) => mismoTest(n, nombre)));
      const man = fila ? manByName(fila[1]) : null;
      const zona = fila && fila[0] ? (await db.zones.toArray()).find((z) => lc(z.name) === lc(fila[0])) : null;
      const torder = (await db.tests.orderBy('order').last())?.order ?? 0;
      await db.tests.add({ name: nombre, blockKey: 'fuerza', manifestationId: man?.id ?? null, zoneId: zona?.id ?? null, notes: '', archived: false, order: torder + 1, createdAt: ts, updatedAt: ts, source: 'inicial' });
      res.testsAnadidos = (res.testsAnadidos ?? 0) + 1;
    }
    if (res.testsAnadidos) tests = await db.tests.toArray();

    // 3) Variables y unidades
    let order = (await db.variables.orderBy('order').last())?.order ?? 0;
    // también por nombre normalizado: un test renombrado por el usuario sigue recibiendo sus variables nuevas (el bloque del duplicado de Ankle,
    // más arriba, sí compara letra a letra a propósito: «Run-Specific Ankle Iso-Hold 20 s» y «Ankle Iso-Hold 20 s» normalizan igual).
    const apply = async (testName, specs) => {
      const t = tests.find((x) => mismoTest(x.name, testName));
      if (!t) return;
      const existing = await db.variables.where('testId').equals(t.id).toArray();
      for (const sp of specs) {
        const found = existing.find((x) => lc(x.name) === lc(sp.name));
        if (found) {
          const patch = {};
          if ((found.unit ?? null) === null && sp.unit) { patch.unit = sp.unit; res.unidadesRellenadas++; }
          // Seguimiento de la petición del usuario («actualiza también las unidades» según los PDF de VALD): una variable de la semilla
          // cuya unidad escribió el usuario a mano y difiere de la definitiva se alinea, y cada cambio queda en el registro de auditoría.
          else if (found.source === 'inicial' && found.kind === 'raw' && sp.unit && found.unit !== sp.unit) {
            patch.unit = sp.unit; res.unidadesAlineadas++;
            await audit(db, 'catalogo-unidad-alineada', { variableId: found.id, test: testName, variable: found.name, antes: found.unit, despues: sp.unit });
          }
          if ((found.sides ?? null) === null && sp.sides) patch.sides = sp.sides;
          if (sp.notes !== undefined && found.notes === OLD_RFD_NOTE) patch.notes = sp.notes;
          if (Object.keys(patch).length) await db.variables.update(found.id, { ...patch, updatedAt: ts });
        } else {
          const man = sp.manifestation ? manByName(sp.manifestation) : null;
          await db.variables.add({ testId: t.id, name: sp.name, unit: sp.unit ?? null, sides: sp.sides ?? null, direction: null, manifestationId: man?.id ?? null, kind: 'raw', formula: null, formulaVersion: 0, notes: sp.notes ?? '', archived: false, order: ++order, createdAt: ts, updatedAt: ts, source: 'inicial' });
          res.variablesAnadidas++;
        }
      }
    };
    for (const [name, specs] of Object.entries(VARIABLES_BY_TEST)) await apply(name, specs);

    // 3/12/2026 — ORDEN de las variables del CMJ y del SL CMJ. El usuario cambió su plantilla de exportación y, como siempre, el orden de su
    // fichero es el orden en el que quiere verlas. En una base ya existente las variables nuevas se habían añadido al final, así que hay que
    // renumerar; en una base nueva la semilla ya las crea en orden y esto no cambia nada.
    // Cómo se renumera sin tocar nada más: se toman los números de orden que ESAS variables ya ocupaban, se ordenan, y se reparten en la nueva
    // secuencia. Así ninguna otra variable de ningún otro test se mueve de sitio, y el cambio es el mínimo posible.
    const reordenar = async (testName, specs) => {
      const t = tests.find((x) => mismoTest(x.name, testName));
      if (!t) return;
      const vs = await db.variables.where('testId').equals(t.id).toArray();
      if (vs.length < 2) return;
      const pos = (x) => { const i = specs.findIndex((sp) => lc(sp.name) === lc(x.name)); return i < 0 ? specs.length : i; };
      // Las que no están en la lista (creadas por el usuario o calculadas) van después, conservando su orden relativo.
      const nuevo = [...vs].sort((a, b) => pos(a) - pos(b) || (a.order ?? 0) - (b.order ?? 0) || a.id - b.id);
      const huecos = vs.map((x) => x.order ?? 0).sort((a, b) => a - b);
      for (const [i, x] of nuevo.entries()) if ((x.order ?? 0) !== huecos[i]) { await db.variables.update(x.id, { order: huecos[i], updatedAt: ts }); res.reordenadas = (res.reordenadas ?? 0) + 1; }
    };
    for (const name of ORDEN_REVISADO) await reordenar(name, VARIABLES_BY_TEST[name] ?? []);

    // 3 ter) Los iso-hold dejan de usar %SW y pasan todos a %BW (14/11/2026, decisión del usuario). Son variables calculadas, no hay datos que migrar.
    for (const x of (await db.variables.toArray()).filter((y) => y.formula?.op === 'ISO_LOAD_SW')) {
      await db.variables.update(x.id, { name: '%BW', formula: { ...x.formula, op: 'ISO_LOAD_BW', params: {} }, notes: 'Carga externa ÷ masa corporal; masa medida más cercana a hoy.', updatedAt: ts });
      res.isoHoldABW = (res.isoHoldABW ?? 0) + 1;
    }

    // 3 bis) Variables de una versión anterior que ya no corresponden (14/11/2026). Sin ningún dato se borran; con datos se archivan, para no perder nada.
    for (const [testName, varName] of VARIABLES_RETIRADAS) {
      const t = tests.find((x) => mismoTest(x.name, testName));
      if (!t) continue;
      const sesiones = await db.sessions.where('testId').equals(t.id).toArray();
      for (const x of (await db.variables.where('testId').equals(t.id).toArray()).filter((y) => lc(y.name) === lc(varName) && y.source === 'inicial')) {
        if (sesiones.some((ses) => ses.values?.[x.id] && Object.keys(ses.values[x.id]).length)) { await db.variables.update(x.id, { archived: true, updatedAt: ts }); res.variablesArchivadas = (res.variablesArchivadas ?? 0) + 1; }
        else { await db.variables.delete(x.id); res.variablesRetiradas = (res.variablesRetiradas ?? 0) + 1; }
      }
    }
    const maxIsoId = maxIso?.id ?? null;
    for (const [name, cfg] of Object.entries(ISO_PUSH)) {
      const t = testByName(name);
      if (t && (await db.variables.where('testId').equals(t.id).count()) === 0) {
        const mk = async (x) => {
          const formula = x.formula ?? null;
          const id = await db.variables.add({ testId: t.id, name: x.name, unit: x.unit ?? null, sides: x.sides ?? null, direction: null, manifestationId: x.manifestationId ?? null, kind: x.kind ?? 'raw', formula, formulaVersion: formula ? 1 : 0, notes: x.notes ?? '', archived: false, order: ++order, createdAt: ts, updatedAt: ts, source: 'inicial' });
          if (formula) await db.formulaHistory.add({ variableId: id, version: 1, formula, at: ts, reason: 'Catálogo inicial' });
          res.variablesAnadidas++;
          return id;
        };
        const peak = await mk({ name: 'Peak Force', unit: 'N', sides: 'LR', manifestationId: maxIsoId });
        await mk({ name: cfg.relName, unit: cfg.relUnit, sides: 'LR', kind: 'derived', manifestationId: maxIsoId, notes: cfg.relNotes ?? '', formula: { op: cfg.rel, operands: [peak], params: cfg.rel === 'REL_SW' ? { factor: cfg.factor ?? SW_FACTOR_DEFAULT } : {}, text: '' } });
        await mk({ name: 'Peak Force Asymmetry (%)', unit: '%', sides: 'single', kind: 'derived', manifestationId: maxIsoId, formula: { op: 'ASIMETRIA', operands: [peak], params: {}, text: '' } });
        for (const e of ISO_EXPLOSIVE) await mk({ name: e.name, unit: e.unit, sides: e.sides, manifestationId: manByName(e.manifestation)?.id ?? null, notes: e.notes });
      } else await apply(name, ISO_EXPLOSIVE);
    }
    // 9/11/2026: direcciones que el usuario confirma como «más bajo es mejor» (duraciones, profundidad, velocidad excéntrica pico) en lo ya sembrado.
    const aBajo = (await db.variables.toArray()).filter((v) => v.source === 'inicial' && v.kind === 'raw' && LOWER_IS_BETTER.test(v.name) && v.direction !== 'lower');
    for (const v of aBajo) await db.variables.update(v.id, { direction: 'lower', updatedAt: ts });
    if (aBajo.length) await audit(db, 'catalogo-direcciones-confirmadas', { cantidad: aBajo.length, a: 'lower', variables: [...new Set(aBajo.map((v) => v.name))] });
    res.direccionesBajo = aBajo.length;
    // 9/11/2026: corrección de un error mío (D50): los RSI heredaron «más bajo es mejor» por llevar «CONTACT TIME» en el nombre. Se pasan a «más alto» (lo pidió el usuario).
    const rsiMal = (await db.variables.toArray()).filter((v) => v.source === 'inicial' && v.direction === 'lower' && /\bRSI\b/i.test(v.name));
    for (const v of rsiMal) await db.variables.update(v.id, { direction: 'higher', updatedAt: ts });
    if (rsiMal.length) await audit(db, 'catalogo-direccion-rsi-corregida', { cantidad: rsiMal.length, de: 'lower', a: 'higher' });
    res.rsiCorregidos = rsiMal.length;
    // 14/11/2026: DEPTH pasa a «más alto es mejor» en las bases ya sembradas (decisión del usuario, ver LOWER_IS_BETTER).
    const depthAlto = (await db.variables.toArray()).filter((v) => v.source === 'inicial' && /^depth$/i.test(String(v.name ?? '').trim()) && v.direction !== 'higher');
    for (const v of depthAlto) await db.variables.update(v.id, { direction: 'higher', updatedAt: ts });
    if (depthAlto.length) await audit(db, 'catalogo-direccion-depth', { cantidad: depthAlto.length, de: 'lower', a: 'higher' });
    res.depthAlto = depthAlto.length;
    await ensureDerived(db, ts, res);
    await ensureRM(db, ts, res);
    await ensureGroinAnkle(db, ts, res);
    await ensurePerimeters(db, ts, res);
    await ensureJurdan(db, ts, res);
    await ensureToeTouch(db, ts, res);
    await ensureHip(db, ts, res);
    await ensureTobillo(db, ts, res);
    await ensureEly(db, ts, res);
    await ensureSquatJump(db, ts, res);
    await abrirAsimetriasNme(db, res);
    await ensureNordicRelative(db, ts, res);
    res.direccionesAsignadas = await defaultDirections(db, ts);
    await db.meta.put({ key: 'catalogSeeded', value: { ...(cur?.value ?? {}), version: CATALOG_SEED_VERSION, actualizadoEn: ts } });
    await audit(db, 'catalogo-inicial-actualizado', { version: CATALOG_SEED_VERSION, ...res });
  });
  return res;
}
