// Cuadro Normative Benchmarking UNIFICADO de CMJ + SL CMJ (6/12/2026). Este módulo NO calcula ningún dato: solo empareja las variables de los dos
// tests y las coloca. Por eso las pruebas van justo sobre eso —el emparejamiento— y sobre que las columnas que se dibujan son las MISMAS que devuelve
// `columnasNormativas`, la función que alimenta también el cuadro normal y Déficits. Si un número de este cuadro no coincidiera con el del cuadro
// normal, el fallo solo podría estar aquí.
import 'fake-indexeddb/auto';
import { createDb, initDb } from './db.js';
import { seedInitialCatalog } from './catalogo-inicial.js';
import { listCatalog } from './catalogo.js';
import { columnasNormativas } from './normativo.js'; // 24/12/2026: lógica pura, movida fuera de la pantalla
import { parejaNormativa, claveVar, variablesUnificadas, filasUnificadas, PAREJA } from './pages-normativo-unificado.js';

let failed = 0;
const check = (n, ok, d = '') => { console.log(`${ok ? 'OK  ' : 'FAIL'} ${n} ${ok ? '' : d}`); if (!ok) failed++; };

const db = createDb('nu-' + Math.random());
await initDb(db); await seedInitialCatalog(db);
const cat = await listCatalog(db);
const cmj = cat.tests.find((t) => t.name === 'CMJ');
const sl = cat.tests.find((t) => t.name === 'SL CMJ');
const otro = cat.tests.find((t) => t.name !== 'CMJ' && t.name !== 'SL CMJ' && !t.archived);
check('el catálogo trae los dos tests de la pareja', !!cmj && !!sl, `${!!cmj} ${!!sl}`);

// --- la pareja ---
const pB = parejaNormativa(cmj, cat), pU = parejaNormativa(sl, cat);
check('desde CMJ: bilateral = CMJ y unilateral = SL CMJ', pB?.bil.id === cmj.id && pB?.uni.id === sl.id);
check('desde CMJ: «el otro» es el SL CMJ y esBil es cierto', pB?.otro.id === sl.id && pB?.esBil === true);
check('desde SL CMJ: la pareja es la MISMA (mismo bilateral y mismo unilateral)', pU?.bil.id === cmj.id && pU?.uni.id === sl.id);
check('desde SL CMJ: «el otro» es el CMJ y esBil es falso', pU?.otro.id === cmj.id && pU?.esBil === false);
check('un test que no es de la pareja no activa el cuadro unificado', parejaNormativa(otro, cat) === null, otro?.name);
check('sin test o sin catálogo no hay pareja', parejaNormativa(null, cat) === null && parejaNormativa(cmj, null) === null);
check('si falta el compañero en el catálogo, no hay pareja (cada test sigue con su cuadro normal)', parejaNormativa(cmj, { tests: [cmj], variables: cat.variables }) === null);
check('un compañero ARCHIVADO no cuenta', parejaNormativa(cmj, { tests: [cmj, { ...sl, archived: true }], variables: cat.variables }) === null);
check('la pareja declarada es CMJ + SL CMJ', PAREJA.join('|') === 'CMJ|SL CMJ', PAREJA.join('|'));
// El emparejamiento de tests va por `mismoTest`, así que no depende de cómo estén escritos en el Catálogo.
// `mismoTest` iguala «Single-Leg» con «SL», colapsa espacios y quita acentos (no quita puntos: «s.l. cmj» NO es el mismo test, y así debe ser).
const catRaro = { ...cat, tests: cat.tests.map((t) => (t.id === sl.id ? { ...t, name: '  Single-Leg   CMJ ' } : t)) };
check('el nombre del test se normaliza: «Single-Leg CMJ» sigue siendo el SL CMJ', parejaNormativa(cmj, catRaro)?.uni.id === sl.id);

// --- la clave de emparejamiento de variables ---
check('la clave normaliza mayúsculas y espacios de sobra', claveVar('  ECC   DECEL  RFD ') === 'ecc decel rfd');
check('la clave de null o undefined es cadena vacía, no revienta', claveVar(null) === '' && claveVar(undefined) === '');

// --- qué variables entran y cómo se emparejan ---
const varsDe = (t) => cat.variables.filter((v) => v.testId === t.id);
const sesionesCon = (t) => { // una sesión con TODAS las variables del test, para que `hasData` las dé por buenas
  const values = {};
  for (const v of varsDe(t)) values[v.id] = v.sides === 'LR' ? { L: 10, R: 11 } : { S: 10 };
  return [{ id: t.id * 1000, playerId: 1, testId: t.id, date: '2026-11-01', time: '', values, reps: {}, status: 'valid' }];
};
const sesB = sesionesCon(cmj), sesU = sesionesCon(sl);
const filasVar = variablesUnificadas({ catalog: cat, testBil: cmj, testUni: sl, sesionesBil: sesB, sesionesUni: sesU });
const conAmbas = filasVar.filter((f) => f.vBil && f.vUni);
const soloB = filasVar.filter((f) => f.vBil && !f.vUni);
const soloU = filasVar.filter((f) => !f.vBil && f.vUni);
check('las 15 variables que comparten los dos tests se emparejan en una sola fila', conAmbas.length === 15, String(conAmbas.length));
check('las variables emparejadas se llaman exactamente igual en los dos tests', conAmbas.every((f) => claveVar(f.vBil.name) === claveVar(f.vUni.name)));
check('cada variable aparece en UNA sola fila (ninguna duplicada)', new Set(filasVar.map((f) => f.clave)).size === filasVar.length, String(filasVar.length));
// 24/12/2026: son CUATRO desde que el SL CMJ tiene el índice de aterrizaje ajustado por altura, que el CMJ no puede tener porque su exportación no
// trae fuerza ni altura por pierna.
check('las variables que solo tiene el SL CMJ ocupan su fila, con el CMJ vacío', soloU.length === 4, soloU.map((f) => f.vUni.name).join(', '));
check('las variables de asimetría de VALD (solo CMJ) NO entran si no están seleccionadas', soloB.every((f) => !/asym/i.test(f.vBil.name)), soloB.map((f) => f.vBil.name).join(', '));
check('«CON IMPULSE 100ms PER LIMB» (solo CMJ, por piernas) sí entra', soloB.some((f) => /per limb/i.test(f.vBil.name)));
check('las filas del CMJ van primero y las del SL CMJ solo al final', filasVar.findIndex((f) => !f.vBil) > filasVar.findLastIndex((f) => f.vBil));
// Una variable de asimetría entra solo cuando es la seleccionada: mismo criterio que el cuadro normal.
const asym = varsDe(cmj).find((v) => /asym/i.test(v.name));
const conAsym = variablesUnificadas({ catalog: cat, testBil: cmj, testUni: sl, sesionesBil: sesB, sesionesUni: sesU, selectedId: asym.id });
check('la variable de asimetría seleccionada SÍ aparece', conAsym.some((f) => f.vBil?.id === asym.id));
check('y no arrastra a las demás variables de asimetría', conAsym.filter((f) => f.vBil && /asym/i.test(f.vBil.name)).length === 1);
check('sin sesiones no entra ninguna variable (hasData manda)', variablesUnificadas({ catalog: cat, testBil: cmj, testUni: sl, sesionesBil: [], sesionesUni: [] }).length === 0);

// --- las filas dibujadas llevan EXACTAMENTE las columnas calculadas, sin recalcular nada ---
const players = [{ id: 1, jerseyName: 'J1', active: true }];
const refData = (t, ses) => ({ sessions: ses, players, records: [], positions: [], minN: 10 });
const colsB = columnasNormativas({ player: players[0], test: cmj, catalog: cat, sessions: sesB, refData: refData(cmj, sesB), vars: filasVar.map((f) => f.vBil).filter(Boolean), base: 'last', f: {}, positionId: null });
const colsU = columnasNormativas({ player: players[0], test: sl, catalog: cat, sessions: sesU, refData: refData(sl, sesU), vars: filasVar.map((f) => f.vUni).filter(Boolean), base: 'last', f: {}, positionId: null });
const filas = filasUnificadas({ variables: filasVar, colsBil: colsB, colsUni: colsU });
check('hay una fila dibujada por cada variable', filas.length === filasVar.length);
check('la columna del CMJ de cada fila es LA MISMA que devolvió columnasNormativas (identidad, no copia)', filas.every((fi) => (fi.vBil ? fi.bil === colsB.find((c) => c.v.id === fi.vBil.id) : fi.bil === null)));
check('la columna del SL CMJ de cada fila es LA MISMA que devolvió columnasNormativas', filas.every((fi) => (fi.vUni ? fi.uni === colsU.find((c) => c.v.id === fi.vUni.id) : fi.uni === null)));
check('una fila sin variable en un test deja esa columna en null (celda vacía, nunca un dato del otro test)', filas.filter((fi) => !fi.vBil).every((fi) => fi.bil === null));
check('sin percentiles por posición, las columnas posicionales son null', filas.every((fi) => fi.bilPos === null && fi.uniPos === null));
check('el nombre y la unidad de la fila salen de la variable del test que la tiene', filas.every((fi) => fi.nombre && typeof fi.unidad === 'string'));
// El valor que se dibuja en la columna del SL CMJ es el del lado pedido, sin mezclarse con el otro.
const unaLR = filas.find((fi) => fi.uni && fi.uni.sides.length === 2);
check('la celda izquierda y la derecha del SL CMJ salen de lados distintos', unaLR && unaLR.uni.lado.L.x.value === 10 && unaLR.uni.lado.R.x.value === 11, JSON.stringify([unaLR?.uni.lado.L?.x?.value, unaLR?.uni.lado.R?.x?.value]));
check('la asimetría de la fila es la del SL CMJ, calculada por columnasNormativas', Number.isFinite(unaLR?.uni.asim));

// --- el cambio respecto a la medida anterior sale TAMBIÉN en las columnas del SL CMJ ---
// (6/12/2026: en los datos de prueba del navegador el SL CMJ solo tiene una sesión, así que allí no puede haber porcentaje. Aquí se le dan dos
// sesiones a propósito para demostrar que el porcentaje y el cambio en SD aparecen en la izquierda y en la derecha, no solo en la columna del CMJ.)
const slVars = cat.variables.filter((v) => v.testId === sl.id && v.sides === 'LR' && v.kind === 'raw' && !v.archived).slice(0, 1);
const dos = (dia, k) => ({ id: k + 1, playerId: 1, testId: sl.id, date: dia, time: '', values: Object.fromEntries(slVars.map((v) => [v.id, { L: 10 + k * 2, R: 12 + k * 2 }])), reps: {}, status: 'valid' });
const sesDos = [dos('2026-09-01', 0), dos('2026-10-01', 1)];
const colDos = columnasNormativas({ player: players[0], test: sl, catalog: cat, sessions: sesDos, refData: refData(sl, sesDos), vars: slVars, base: 'last', f: {}, positionId: null })[0];
check('con dos sesiones, la columna izquierda del SL CMJ trae el cambio en %', Number.isFinite(colDos.lado.L.vari), String(colDos.lado.L.vari));
check('con dos sesiones, la columna derecha del SL CMJ trae el cambio en %', Number.isFinite(colDos.lado.R.vari), String(colDos.lado.R.vari));
check('el cambio de la izquierda sale de SU propia pierna (10 → 12 = +20 %), no de la derecha', Math.abs(colDos.lado.L.vari - 20) < 1e-9, String(colDos.lado.L.vari));
check('el cambio de la derecha sale de SU propia pierna (12 → 14 = +16,67 %)', Math.abs(colDos.lado.R.vari - (100 * 2) / 12) < 1e-9, String(colDos.lado.R.vari));
check('con una sola sesión no hay cambio que enseñar (y no se inventa un 0 %)', columnasNormativas({ player: players[0], test: sl, catalog: cat, sessions: [sesDos[1]], refData: refData(sl, [sesDos[1]]), vars: slVars, base: 'last', f: {}, positionId: null })[0].lado.L.vari === null);

console.log(failed ? `\n${failed} FALLO(S)` : '\nTodo correcto');
process.exit(failed ? 1 : 0);
