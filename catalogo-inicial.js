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
import { RM_EST_TESTS, pairFactor } from './isohold.js';
import { ISO_PAIRS } from './catalogo-definicion.js';

import { mismoTest } from './nombres.js';
import { HIP_TEST, ESCALA_ROM, ESCALA_IMPINGEMENT, ESCALA_TOBILLO } from './hip.js';
import { TOBILLO_TEST, TOBILLO_VARIABLE } from './tobillo.js';
import { ANKLE_TESTS, BLOCKS, CATALOG_TABLES, ELY_TEST, ELY_VARIABLE, GROIN_TESTS, HDS, HIP_VARIABLES, ISO_EXPLOSIVE, ISO_HOLD_TESTS, ISO_PUSH, JURDAN_TEST, JURDAN_VARIABLES, KNEE_ISO_TESTS, LOAD_NOTE, LOWER_IS_BETTER, MANIFESTATIONS, MAXISO, NOMBRE_INDICE_ATERRIZAJE, OLD_RFD_NOTE, ORDEN_REVISADO, PERIMETERS, PERIMETERS_TEST, RM_BILATERALES, RM_TESTS, SIN_DIRECCION, SQUAT_JUMP_NUEVAS, TESTS, TESTS_POSTERIORES, TOE_TOUCH_TEST, VARIABLES_BY_TEST, VARIABLES_RETIRADAS, ZONES, v, RENOMBRES_CATALOGO, nombresDe, esNombre, MAX_LOAD_NAME, RM_EST_NAME } from './catalogo-definicion.js';

export const CATALOG_SEED_VERSION = 32; // 32 (27/12/2026): los nombres del catálogo que quedaban en castellano pasan a inglés («Perímetros» → «Perimeters»,
// «Carga máxima (kg)» → «Max load (kg)», «1RM estimado (kg)» → «Estimated 1RM (kg)», los dos bloques y el FÉMUR de los JURDAN), y se corrige la errata «THIGHT» → «THIGH». // 31 (24/12/2026): el bloque 'perimetros' pasa a llamarse «Datos antropométricos» también en la base de datos, que seguía diciendo «Perímetros» desde el 10/11. // 30 (24/12/2026): índice de aterrizaje del SL CMJ (artículo de Aspetar) y retirada de la asimetría cruda que sustituye. // 29 (15/12/2026): «Carga externa (kg)» de los Iso-Hold pasa a «External Load (kg)». 28 (14/12/2026): las relativas y «Peak Force asimetría (%)» pasaron al inglés. // 26 (12/12/2026): se asegura «CON IMPULSE 100ms» del Squat Jump, que el COMPOSITE pasa a puntuar al 25 %.
// 25 (10/12/2026): // 25 (10/12/2026): el Squat Jump gana la potencia de pico relativa, el impulso concéntrico y los dos impulsos por pierna

const NOMBRES_VIEJOS = { perimetros: ['Perímetros'] };
async function ensureNombresDeBloque(db, counts = {}) {
  let n = 0;
  for (const b of BLOCKS) {
    const fila = await db.blocks.get(b.key);
    // Los nombres viejos son los de la cadena anterior (NOMBRES_VIEJOS) MÁS los de la tabla central: el bloque «perimetros» ha tenido tres nombres
    // («Perímetros» → «Datos antropométricos» → «Anthropometric data») y hay que reconocerlos todos, o una base que se quedó en el primero no migra.
    const viejos = [...(NOMBRES_VIEJOS[b.key] ?? []), ...nombresDe(b.name).slice(1)];
    if (fila && fila.name !== b.name && viejos.some((v) => String(v).trim().toLowerCase() === String(fila.name).trim().toLowerCase())) {
      await db.blocks.update(b.key, { name: b.name }); n++;
    }
  }
  if (n) { counts.bloquesRenombrados = n; await audit(db, 'catalogo-bloques-renombrados', { bloques: n }); }
  return n;
}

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
    await ensureIndiceAterrizaje(db, ts, counts);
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
async function ensurePerimeters(db, ts, counts) {
  const lc = (x) => String(x ?? '').trim().toLowerCase();
  let t = (await db.tests.toArray()).find((x) => esNombre(x.name, PERIMETERS_TEST) && x.blockKey === 'perimetros');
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
    const load = vars.find((x) => esNombre(x.name, loadName));
    // `esNombre` y no `lc`: si la variable ya existe con su NOMBRE VIEJO, esto tiene que encontrarla y NO crear una segunda. Con una comparación
    // exacta, traducir el nombre habría duplicado la variable en toda base ya sembrada.
    if (!load || vars.some((x) => esNombre(x.name, name))) return;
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
  for (const e of RM_EST_TESTS) { const t = tByName(e.test); if (t) await make(t, MAX_LOAD_NAME, RM_EST_NAME, 'RM_EST', HDS, { factor: e.factor, massFactor: e.massFactor }, e.nota); }
}


// 9/11/2026: pruebas de cadera (aducción 0° y 45°, abducción 0°; valor único, el sistema asigna un lado) y de tobillo (inversión y eversión supina; por lado).
// Solo dos variables por test, como pidió el usuario: Peak Force (N) y Peak Force relativo. Cadera: N × longitud de pierna/palanca (m) ÷ masa (kg) = N·m/kg (fórmula de su Excel);
// tobillo: relativo al peso corporal (BW). Idempotente: crea solo lo que falte, por nombre.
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
    const carga = vars.find((x) => esNombre(x.name, MAX_LOAD_NAME));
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

// 24/12/2026 — EL ÍNDICE DE ATERRIZAJE DEL SL CMJ, y la retirada de la asimetría cruda que sustituye.
//
// Fuente: Cohen y cols., «Single vs double leg countermovement jump tests: not half an apple!» (Aspetar). La pierna que salta más alto cae desde más
// arriba y recibe más fuerza por pura física: parte de la asimetría de aterrizaje no es estrategia, es la diferencia de altura. El artículo propone
// dividir la fuerza de aterrizaje por la altura saltada de la MISMA pierna.
//
// Medido en la base del usuario (69 jugadores con SL CMJ): al ajustar, 27 de 69 cambian de grado de Cohen. Decisión suya del 24/12/2026, literal:
// «Índice pasa a ser la variable». Así que aquí pasan dos cosas, y la segunda es la que importa:
//   1. Se crea la variable calculada (al vuelo, nunca guardada: `expandRelative` en relativos.js).
//   2. A «PEAK LANDING FORCE / BM» se le marca `excluirAsimetrias`, de modo que su asimetría cruda deja de graduarse y de salir en los cuadros. El
//      VALOR por pierna se conserva intacto: es el dato importado y es la fuente del índice. Solo deja de generarse su asimetría.
// Lo segundo se hace solo si el usuario no ha tocado esa casilla a mano (el campo sería ya un booleano suyo). Y es reversible desde el Catálogo, como
// cualquier otra: esto es una decisión, no un dogma.
//
// SOLO el SL CMJ. En el CMJ bilateral la exportación del usuario no trae fuerza de aterrizaje ni altura POR PIERNA —solo el total y la asimetría ya
// calculada—, así que ahí el índice no se puede construir y la asimetría cruda sigue siendo la única que hay. Se arregla añadiendo esas columnas a su
// perfil de exportación de ForceDecks, no con código.
async function ensureIndiceAterrizaje(db, ts, counts) {
  const lc = (x) => String(x ?? '').trim().toLowerCase();
  const t = (await db.tests.toArray()).find((x) => lc(x.name) === 'sl cmj');
  if (!t) return;
  const vars = await db.variables.where('testId').equals(t.id).toArray();
  const fuerza = vars.find((x) => lc(x.name) === 'peak landing force / bm' && x.kind === 'raw');
  const altura = vars.find((x) => lc(x.name) === 'jh (imp-mom)' && x.kind === 'raw');
  if (!fuerza || !altura) return;
  if (!vars.some((x) => lc(x.name) === lc(NOMBRE_INDICE_ATERRIZAJE))) {
    const order = ((await db.variables.orderBy('order').last())?.order ?? 0) + 1;
    const formula = { op: 'LANDING_IDX', operands: [fuerza.id, altura.id], params: {}, text: '' };
    // Sin dirección a propósito: el artículo asocia más fuerza de aterrizaje a un aterrizaje más rígido y lo liga a riesgo en un contexto concreto
    // (mujeres, drop jump, post-ACL). Para una plantilla sana eso no está establecido, así que la variable tiene percentil pero no entra en el
    // Personal Best ni en el COMPOSITE. Su ASIMETRÍA sí se trata como todas: menos es mejor.
    const id = await db.variables.add({ testId: t.id, name: NOMBRE_INDICE_ATERRIZAJE, unit: 'N/kg/cm', sides: 'LR', direction: null,
      manifestationId: fuerza.manifestationId, kind: 'derived', formula, formulaVersion: 1, notes: '', archived: false, order, createdAt: ts, updatedAt: ts });
    await db.formulaHistory.add({ variableId: id, version: 1, formula, at: ts, reason: 'Índice de aterrizaje ajustado por altura (24/12/2026)' });
    counts.variablesAnadidas = (counts.variablesAnadidas ?? 0) + 1;
    if (counts.tests !== undefined) counts.variables = (counts.variables ?? 0) + 1;
  }
  if (typeof fuerza.excluirAsimetrias !== 'boolean') {
    await db.variables.update(fuerza.id, { excluirAsimetrias: true, updatedAt: ts });
    counts.asimetriaCrudaRetirada = (counts.asimetriaCrudaRetirada ?? 0) + 1;
  }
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
  // 27/12/2026 — los que faltaban, leídos de `RENOMBRES_CATALOGO` para que no existan DOS listas de renombrados que mantener en paralelo: la
  // misma tabla que usan las búsquedas para aceptar el nombre viejo es la que dice qué renombrar. Incluye las erratas «THIGHT» → «THIGH», que el
  // usuario mandó corregir el mismo día, y «Carga máxima (kg)», que el 14/12 había decidido dejar en castellano y hoy pide traducir.
  ...Object.entries(RENOMBRES_CATALOGO.variables).map(([viejo, nuevo]) => [viejo.trim().toLowerCase(), nuevo]),
];
// Los NOMBRES DE TEST no se renombraban nunca: hasta hoy no había ninguno en castellano. «Perímetros» lo era, y se ve en la propuesta de
// intervención, que escribe el nombre del test tal cual. Misma prudencia que en los bloques: solo se toca si el nombre guardado coincide
// exactamente con el viejo conocido, de modo que un test que el usuario haya renombrado a mano se queda como él lo dejó.
async function renombraTests(db, ts, res) {
  const lc = (x) => String(x ?? '').trim().toLowerCase();
  let n = 0;
  for (const t of await db.tests.toArray()) {
    const par = Object.entries(RENOMBRES_CATALOGO.tests).find(([viejo]) => lc(t.name) === lc(viejo));
    if (!par) continue;
    // Si ya hay otro test con el nombre destino, no se crea un choque de nombres: se deja y que lo resuelva él en el Catálogo.
    const otros = await db.tests.toArray();
    if (otros.some((x) => x.id !== t.id && lc(x.name) === lc(par[1]))) continue;
    await db.tests.update(t.id, { name: par[1], updatedAt: ts });
    n++;
  }
  res.testsRenombrados = n;
}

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
    await renombraTests(db, ts, res);
    // 0 bis) El nombre del bloque «perimetros», que el 10/11 se cambió solo en la barra de pestañas y nunca en la fila de la base.
    await ensureNombresDeBloque(db, res);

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
    await ensureIndiceAterrizaje(db, ts, res);
    res.direccionesAsignadas = await defaultDirections(db, ts);
    await db.meta.put({ key: 'catalogSeeded', value: { ...(cur?.value ?? {}), version: CATALOG_SEED_VERSION, actualizadoEn: ts } });
    await audit(db, 'catalogo-inicial-actualizado', { version: CATALOG_SEED_VERSION, ...res });
  });
  return res;
}
