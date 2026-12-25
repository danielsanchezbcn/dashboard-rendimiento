// Knee / Ankle Iso-Push frente a los perímetros de su segmento, el ratio entre los dos iso-push, el eje del gráfico longitudinal y el sentido de las
// medidas de flexibilidad (29/11/2026). Lo que se vigila: que cada iso-push lleve SUS perímetros y no los del otro, que el ratio no se invente un
// número cuando falta una de las dos medidas, que la referencia del ratio solo cuente a quien tiene las dos, que el eje del gráfico siga saliendo del
// rango de TODA la base, y que «menor flexibilidad en la X» señale la pierna correcta en cada variable (el psoas va al revés que los demás).
import 'fake-indexeddb/auto';
import { createDb, initDb } from './db.js';
import { PERIMETERS } from './catalogo-definicion.js';
import { seedInitialCatalog } from './catalogo-inicial.js';
import { listCatalog } from './catalogo.js';
import { claveIso, esIsoConPerimetros, variableRelativa, perimetrosDe, testPareja, ratioIso, entradasRatio, evaluaRatio, bandaDeRatio, tramoDeRatio, esHallazgoRatio, ladoDelTramo, TRAMOS_RATIO, textoTramosRatio, ratioIsoTodos, ordenarRatio, ORDENES_RATIO, PERIMETROS_ISO, KNEE_ISO, ANKLE_ISO } from './iso-perimetros.js';
import { ejeLongitudinal, rangoGlobal } from './percentiles.js';
import { sentidoFlexibilidad, ladoMenosFlexible, textoMenosFlexible, JURDAN_HAMS, JURDAN_RECTO } from './ely.js';

let failed = 0;
const check = (n, ok, d = '') => { console.log(`${ok ? 'OK  ' : 'FAIL'} ${n} ${ok ? '' : d}`); if (!ok) failed++; };
const cerca = (a, b, e = 1e-9) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) < e;

// ---- Qué pantallas llevan estos cuadros
check('el knee iso-push los lleva', claveIso({ name: KNEE_ISO }) === 'knee' && esIsoConPerimetros({ name: KNEE_ISO }));
check('el ankle iso-push los lleva', claveIso({ name: ANKLE_ISO }) === 'ankle');
check('el nombre sin «Run-Specific» también vale (el usuario puede renombrarlo)', claveIso({ name: 'Knee Iso-Push' }) === 'knee');
check('el iso-HOLD del tobillo no los lleva: es otro test', claveIso({ name: 'Ankle Iso-Hold 20 s' }) === null);
check('ningún otro test los lleva', !esIsoConPerimetros({ name: 'CMJ' }) && !esIsoConPerimetros({ name: 'Run-Specific Hip Iso-Push' }));

// ---- Los perímetros que pidió el usuario, y solo esos
check('al knee le tocan los tres del muslo', PERIMETROS_ISO.knee.join('|') === 'MIDDLE THIGHT PERIMETER|10 CM ABOVE PATELLA PERIMETER|5 CM ABOVE PATELLA PERIMETER');
check('al ankle le toca solo el máximo del gemelo', PERIMETROS_ISO.ankle.join('|') === 'MAXIMUM CALF PERIMETER');
check('el perímetro del pliegue glúteo no entra en ninguno de los dos', ![...PERIMETROS_ISO.knee, ...PERIMETROS_ISO.ankle].includes(PERIMETERS[0]));
check('todos los nombres existen en el catálogo de perímetros', [...PERIMETROS_ISO.knee, ...PERIMETROS_ISO.ankle].every((n) => PERIMETERS.includes(n)));

const db = createDb('isoperim-' + Math.random());
await initDb(db); await seedInitialCatalog(db);
const cat = await listCatalog(db);
const knee = cat.tests.find((t) => t.name === KNEE_ISO);
const ankle = cat.tests.find((t) => t.name === ANKLE_ISO);
check('los dos iso-push están en el catálogo', !!knee && !!ankle);

const relK = variableRelativa(cat.variables, knee.id), relA = variableRelativa(cat.variables, ankle.id);
check('la medida relativa del knee es su Relative Peak Force (BW)', relK?.name === 'Relative Peak Force (BW)' && relK.unit === 'BW' && relK.formula.op === 'REL_BW');
check('…y la del ankle también', relA?.name === 'Relative Peak Force (BW)' && relA.formula.op === 'REL_BW');
check('se busca por la fórmula, no por el nombre (renombrarla no deja el cuadro vacío)',
  variableRelativa([{ testId: 9, name: 'Lo que sea', formula: { op: 'REL_BW' } }], 9)?.name === 'Lo que sea');
check('una variable absoluta no se confunde con la relativa', variableRelativa([{ testId: 9, name: 'Peak Force', formula: null }], 9) === null);

const pk = perimetrosDe(cat, 'knee'), pa = perimetrosDe(cat, 'ankle');
check('el knee trae sus tres perímetros, en el orden pedido', pk.variables.map((v) => v.name).join('|') === PERIMETROS_ISO.knee.join('|'), JSON.stringify(pk.variables.map((v) => v.name)));
check('el ankle trae solo el del gemelo', pa.variables.map((v) => v.name).join('|') === 'MAXIMUM CALF PERIMETER');
check('no falta ninguno en un catálogo recién sembrado', !pk.faltan.length && !pa.faltan.length, JSON.stringify([pk.faltan, pa.faltan]));
check('si falta uno se dice cuál, y los demás siguen saliendo',
  (() => { const sin = { ...cat, variables: cat.variables.filter((v) => v.name !== '5 CM ABOVE PATELLA PERIMETER') }; const r = perimetrosDe(sin, 'knee'); return r.variables.length === 2 && r.faltan.join() === '5 CM ABOVE PATELLA PERIMETER'; })());
check('los perímetros van SIN dirección: su color dice posición, no «mejor/peor»', pk.variables.every((v) => (v.direction ?? null) === null), JSON.stringify(pk.variables.map((v) => v.direction)));
check('la medida del iso-push sí tiene dirección «más alto es mejor»', relK.direction === 'higher');
check('desde el knee, la pareja del ratio es el ankle, y al revés', testPareja(cat, 'knee')?.id === ankle.id && testPareja(cat, 'ankle')?.id === knee.id);

// ---- El ratio
const r1 = ratioIso({ L: 4, R: 3 }, { L: 2, R: 2 });
check('el ratio es knee ÷ ankle, pierna por pierna', cerca(r1.L.value, 2) && cerca(r1.R.value, 1.5));
check('…y guarda los dos términos para poder enseñarlos', r1.L.knee === 4 && r1.L.ankle === 2);
const r2 = ratioIso({ L: 4, R: null }, { L: null, R: 2 });
check('sin la medida del ankle no hay ratio, y se dice cuál falta', !r2.L.defined && /ankle/.test(r2.L.reason));
check('sin la del knee, igual', !r2.R.defined && /knee/.test(r2.R.reason));
check('un ankle de 0 no se divide: se explica en vez de devolver infinito', !ratioIso({ L: 4 }, { L: 0 }).L.defined && /0/.test(ratioIso({ L: 4 }, { L: 0 }).L.reason));

// Referencia del ratio: una entrada por jugador y pierna, solo de quien tiene las dos medidas y sin sintéticos.
const players = {};
const ses = { knee: [], ankle: [] };
const vK = { id: 101, testId: 1, sides: 'LR' }, vA = { id: 201, testId: 2, sides: 'LR' };
for (let i = 1; i <= 6; i++) {
  players[i] = { id: i, jerseyName: 'P' + i, synthetic: i === 6 };
  ses.knee.push({ id: i, playerId: i, testId: 1, status: 'valid', date: '2026-10-01', values: { 101: { L: 4 + i * 0.1, R: 4 } } });
  if (i !== 3) ses.ankle.push({ id: 100 + i, playerId: i, testId: 2, status: 'valid', date: '2026-10-01', values: { 201: { L: 2, R: 2 } } });
}
const ent = entradasRatio({ kneeSessions: ses.knee, kneeVar: vK, ankleSessions: ses.ankle, ankleVar: vA, players });
check('la referencia del ratio junta las dos piernas en una sola distribución', ent.length === 8, String(ent.length));
check('el jugador al que le falta el ankle no entra', !ent.some((e) => e.playerId === 3));
check('el jugador sintético tampoco', !ent.some((e) => e.playerId === 6));
const evR = evaluaRatio(ent, { playerId: 1, value: 2.05, minN: 4 });
check('el ratio se evalúa sin dirección: el color dice la posición en La Liga', evR.positional === true && evR.band !== null && evR.percentilePerf === evR.percentileStat);
check('el propio jugador no entra en su referencia', evR.n === ent.filter((e) => e.playerId !== 1).length);
check('con muestra insuficiente no hay color', evaluaRatio(ent, { playerId: 1, value: 2, minN: 50 }).band === null);

// ---- Eje del gráfico longitudinal: el tope de arriba es el mejor resultado de TODA la base, no el de este jugador
const vGlob = { id: 5, testId: 1, sides: 'LR' };
const todas = [
  { id: 1, playerId: 1, testId: 1, status: 'valid', values: { 5: { L: 10, R: 12 } } },
  { id: 2, playerId: 2, testId: 1, status: 'valid', values: { 5: { L: 30, R: 40 } } },
  { id: 3, playerId: 3, testId: 1, status: 'excluded', values: { 5: { L: 99, R: 99 } } },
];
const g = rangoGlobal(todas, vGlob, { 1: { id: 1 }, 2: { id: 2 }, 3: { id: 3 } });
check('el rango global va del peor al mejor registrado, sin las sesiones excluidas', g.min === 10 && g.max === 40);
const eje = ejeLongitudinal({ global: g, valores: [11, 12] });
check('el eje de un jugador con 11–12 abarca igualmente el 10 y el 40 de la plantilla', eje.lo === 10 && eje.hi === 40);
check('…con un margen del 6 % para que los extremos no queden pegados al borde', cerca(eje.pad, 1.8) && cerca(eje.min, 8.2) && cerca(eje.max, 41.8));
const conRef = ejeLongitudinal({ global: g, valores: [11, 55] });
check('una línea de referencia que se sale del rango global amplía el eje: una referencia que no cabe no sirve', conRef.hi === 55);
check('sin rango global se usa lo que haya', ejeLongitudinal({ global: { defined: false }, valores: [3, 7] }).lo === 3);
check('con un solo valor en toda la base el eje no se queda en una raya', (() => { const e = ejeLongitudinal({ global: { defined: true, min: 5, max: 5 }, valores: [5] }); return e.max > e.min && cerca(e.pad, 0.5); })());
check('sin ningún dato no se inventa un eje', ejeLongitudinal({ global: { defined: false }, valores: [] }).defined === false);

// ---- Sentido de las medidas de flexibilidad (respuesta literal del usuario, 29/11/2026)
check('en el jurdan hams, más grados es más flexible', sentidoFlexibilidad({ name: JURDAN_HAMS }) === true);
check('en el jurdan rectus femoris, más grados es más flexible', sentidoFlexibilidad({ name: JURDAN_RECTO }) === true);
check('en jurdan results, más grados es más flexible', sentidoFlexibilidad({ name: 'JURDAN RESULTS' }) === true);
check('en el jurdan psoas, más grados es MENOS flexible (el único al revés)', sentidoFlexibilidad({ name: 'JURDAN PSOAS (THIGH ANGLE = FÉMUR vs HORIZONTAL)' }) === false);
check("en el passive ely's, más centímetros es menos flexible", sentidoFlexibilidad({ name: "PASSIVE ELY'S TEST" }) === false);
check('una variable que no es de flexibilidad no tiene sentido definido', sentidoFlexibilidad({ name: 'Peak Force' }) === null);

check('hams 42 izq / 45 der: la menos flexible es la izquierda', ladoMenosFlexible({ name: JURDAN_HAMS }, 42, 45) === 'L');
check('rectus 128 izq / 135 der: la menos flexible es la izquierda', textoMenosFlexible({ name: JURDAN_RECTO }, 128, 135) === 'menor flexibilidad en la izquierda');
check('psoas 20 izq / 30 der: la menos flexible es la DERECHA (va al revés)', textoMenosFlexible({ name: 'JURDAN PSOAS (THIGH ANGLE = FÉMUR vs HORIZONTAL)' }, 20, 30) === 'menor flexibilidad en la derecha');
check("ely's 18 izq / 9 der: la menos flexible es la izquierda (más centímetros, peor)", textoMenosFlexible({ name: "PASSIVE ELY'S TEST" }, 18, 9) === 'menor flexibilidad en la izquierda');
check('con los dos iguales no se señala ninguna pierna', textoMenosFlexible({ name: JURDAN_HAMS }, 40, 40) === 'sin diferencia entre piernas');
check('con una pierna sin medir no se señala nada', textoMenosFlexible({ name: JURDAN_HAMS }, 40, NaN) === null && ladoMenosFlexible({ name: JURDAN_HAMS }, 40, null) === undefined);
check('en una variable sin sentido definido no se escribe un lado inventado', textoMenosFlexible({ name: 'Peak Force' }, 10, 20) === null);

// ---- Las sesiones reales llegan hasta el cuadro: un jugador con iso-push y perímetros tiene valor en las dos filas
const pid = await db.players.add({ jerseyName: 'ISO', active: true, referenceWeight: { value: 80, unit: 'kg' }, createdAt: new Date().toISOString() });
const peakK = cat.variables.find((v) => v.testId === knee.id && v.name === 'Peak Force');
const perimTest = cat.tests.find((t) => t.blockKey === 'perimetros');
const vMuslo = pk.variables[0];
// El iso-push no admite alta manual (sus datos vienen de VALD), así que la sesión se escribe directamente, como hace el importador.
const ahora = new Date().toISOString();
const sesion = (testId, date, values) => db.sessions.add({ playerId: pid, testId, protocolId: null, date, time: '', values, reps: {}, status: 'valid', excludedReason: '', source: 'prueba', createdAt: ahora, updatedAt: ahora });
await sesion(knee.id, '2026-10-01', { [peakK.id]: { L: 3000, R: 3100 } });
await sesion(perimTest.id, '2026-10-05', { [vMuslo.id]: { L: 55, R: 56 } });
const sesKnee = await db.sessions.where('testId').equals(knee.id).toArray();
const sesPerim = await db.sessions.where('testId').equals(perimTest.id).toArray();
check('la sesión del iso-push se guarda con su Peak Force', sesKnee.length === 1 && sesKnee[0].values[peakK.id].R === 3100);
check('la del perímetro se guarda en el test de Perímetros, con su propia fecha', sesPerim.length === 1 && sesPerim[0].date === '2026-10-05');
check('son dos tests distintos: el cuadro cruza dos fechas y por eso cada fila lleva la suya', sesKnee[0].date !== sesPerim[0].date);

// ---- Criterio de color del ratio (30/11/2026, SEGUNDA versión, decisión del usuario: el ratio es un equilibrio, con zona buena en el centro y
// salida por los dos lados. Verde 1,30–1,50 · amarillo 1,20–1,29 o 1,51–1,60 · naranja 1,10–1,19 o 1,61–1,70 · rojo <1,10 o >1,70.)
check('la zona verde es 1,30–1,50, con los dos extremos dentro', bandaDeRatio(1.3) === 'verde' && bandaDeRatio(1.39) === 'verde' && bandaDeRatio(1.5) === 'verde');
check('pasarse por arriba también sale del verde: 1,51 ya es amarillo', bandaDeRatio(1.51) === 'amarillo' && bandaDeRatio(1.6) === 'amarillo');
check('y seguir subiendo empeora igual que bajar: 1,61 naranja y 1,71 rojo', bandaDeRatio(1.61) === 'naranja' && bandaDeRatio(1.7) === 'naranja' && bandaDeRatio(1.71) === 'rojo' && bandaDeRatio(2.5) === 'rojo');
check('por debajo: 1,20–1,29 amarillo, 1,10–1,19 naranja, menos de 1,10 rojo',
  bandaDeRatio(1.29) === 'amarillo' && bandaDeRatio(1.2) === 'amarillo' && bandaDeRatio(1.19) === 'naranja' && bandaDeRatio(1.1) === 'naranja' && bandaDeRatio(1.09) === 'rojo' && bandaDeRatio(0.9) === 'rojo');
check('el criterio es simétrico: alejarse lo mismo del centro por arriba o por abajo da el mismo color',
  bandaDeRatio(1.25) === bandaDeRatio(1.55) && bandaDeRatio(1.15) === bandaDeRatio(1.65) && bandaDeRatio(1.0) === bandaDeRatio(1.8));
check('no hay huecos entre tramos: cualquier ratio tiene color', [0.5, 1.05, 1.15, 1.25, 1.299, 1.35, 1.4999, 1.505, 1.55, 1.65, 1.705, 3].every((v) => bandaDeRatio(v) !== null));
check('los tramos se encadenan sin solaparse', TRAMOS_RATIO.every((t, i) => i === 0 || t.desde === TRAMOS_RATIO[i - 1].hasta));
check('sin ratio no hay color inventado', bandaDeRatio(null) === null && bandaDeRatio(NaN) === null && tramoDeRatio(undefined) === null);
check('el criterio se puede escribir en una línea, con los dos lados de cada color', /green: 1,30 to 1,50/.test(textoTramosRatio()) && /red: below 1,10 or above 1,70/.test(textoTramosRatio()));
// Lo que decide si una pierna entra en Déficits y hacia qué lado está desequilibrada.
check('entran en Déficits los naranjas y los rojos, de los dos lados, y no los amarillos ni los verdes',
  esHallazgoRatio(1.0) && esHallazgoRatio(1.15) && esHallazgoRatio(1.65) && esHallazgoRatio(1.9) && !esHallazgoRatio(1.25) && !esHallazgoRatio(1.4) && !esHallazgoRatio(1.55));
check('se sabe por qué lado se sale de la zona', ladoDelTramo(1.0) === 'bajo' && ladoDelTramo(1.4) === 'dentro' && ladoDelTramo(1.9) === 'alto' && ladoDelTramo(null) === null);

// ---- El ratio de toda la plantilla
const plantilla = { 1: { id: 1, jerseyName: 'A' }, 2: { id: 2, jerseyName: 'B' }, 3: { id: 3, jerseyName: 'C' }, 4: { id: 4, jerseyName: 'D', synthetic: true } };
const sesK = [1, 2, 3, 4].map((i) => ({ id: i, playerId: i, testId: 1, status: 'valid', date: '2026-10-01', values: { 101: { L: [3, 2.7, 2.4, 3][i - 1], R: 3 } } }));
const sesA = [1, 2, 4].map((i) => ({ id: 10 + i, playerId: i, testId: 2, status: 'valid', date: '2026-10-01', values: { 201: { L: 2, R: 2 } } }));
const todos = ratioIsoTodos({ kneeSessions: sesK, kneeVar: vK, ankleSessions: sesA, ankleVar: vA, players: plantilla });
const porPid = Object.fromEntries(todos.map((f) => [f.playerId, f]));
check('sale una fila por jugador con las dos medidas', todos.length === 3 && !porPid[3], JSON.stringify(todos.map((f) => f.playerId)));
check('el jugador sintético SÍ sale en la lista de la plantilla (no es una referencia estadística)', !!porPid[4]);
check('cada pierna lleva su ratio y su color', cerca(porPid[1].L.value, 1.5) && porPid[1].L.banda === 'verde' && cerca(porPid[2].L.value, 1.35) && porPid[2].L.banda === 'verde');
check('la pierna sin una de las dos medidas se queda vacía y dice por qué',
  (() => { const sin = ratioIsoTodos({ kneeSessions: sesK, kneeVar: vK, ankleSessions: sesA.filter((s) => s.playerId !== 1), ankleVar: vA, players: plantilla }); const f = sin.find((x) => x.playerId === 1); return !f || (!f.L.defined && /ankle/.test(f.L.reason)); })());
check('sin las variables relativas no se inventa nada', ratioIsoTodos({ kneeSessions: sesK, kneeVar: null, ankleSessions: sesA, ankleVar: vA, players: plantilla }).length === 0);

const nombre = (f) => plantilla[f.playerId].jerseyName;
check('se puede ordenar por jugador, de mayor a menor y de menor a mayor',
  ordenarRatio(todos, 'jugador', nombre).map(nombre).join() === 'A,B,D'
  && ordenarRatio(todos, 'bajo', nombre)[0].playerId === 2
  && ordenarRatio(todos, 'alto', nombre)[0].playerId !== 2, JSON.stringify(ordenarRatio(todos, 'bajo', nombre).map((f) => [nombre(f), f.L.value])));
check('los órdenes que ofrece la pantalla son los tres', ORDENES_RATIO.map(([k]) => k).join() === 'jugador,alto,bajo');

process.exit(failed ? 1 : 0);
