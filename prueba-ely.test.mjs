// «Passive Ely's Test» (28/11/2026): texto por pierna en lugar de resultado, asimetría en centímetros y la pareja de correlación con el Jurdan.
// Lo que se vigila: que un texto NUNCA acabe dentro de `values` (sería una cadena donde cada cuenta del dashboard espera un número) y que esa
// pierna quede fuera del percentil, de la asimetría y de Déficits, sin desaparecer de la pantalla.
import 'fake-indexeddb/auto';
import { createDb, initDb } from './db.js';
import { GRUPOS_NME, ELY_TEST, ELY_VARIABLE } from './catalogo-definicion.js';
import { seedInitialCatalog } from './catalogo-inicial.js';
import { listCatalog } from './catalogo.js';
import { addManualSession } from './alta-manual.js';
import { leerHoja, commitHip, testHip, PERFIL_ELY, resumenFila } from './hip-excel.js';
import { admiteTexto, textoDe, datosEly, sesionMasCercana, JURDAN_HAMS, JURDAN_RECTO } from './ely.js';
import { buildReference, evaluate } from './percentiles.js';
import { esDiferenciaAbsoluta, unidadAsimetria } from './catalogo.js';

let failed = 0;
const check = (n, ok, d = '') => { console.log(`${ok ? 'OK  ' : 'FAIL'} ${n} ${ok ? '' : d}`); if (!ok) failed++; };

const db = createDb('ely-' + Math.random());
await initDb(db); await seedInitialCatalog(db);
const cat = await listCatalog(db);
const ely = testHip(cat, PERFIL_ELY);
const V = ely?.porClave?.ely;
check('el test «Passive Ely\'s Test» está en NME con su variable en cm', !!V && V.unit === 'cm' && ely.test.blockKey === 'nme');
check('más centímetros es PEOR: la variable lleva dirección «más bajo es mejor»', V.direction === 'lower');
check('entra en los percentiles y en el déficit por percentil (a diferencia de la cadera y el tobillo)', V.excluirDeficits === false);
check('entra en Asimetrías, pero en centímetros y no en porcentaje (29/11/2026)', V.excluirAsimetrias === false && esDiferenciaAbsoluta(V) === true && unidadAsimetria(V) === 'cm');
check('admite texto por pierna', admiteTexto(V) === true);
check('ningún otro test de NME admite texto', cat.variables.filter((v) => v.testId !== ely.test.id && admiteTexto(v)).length === 0);

// Las dos columnas de NME, tal como las pidió el usuario.
check('NME se agrupa en Flexibility y Range of Motion', GRUPOS_NME.map(([g]) => g).join(' | ') === 'Flexibility | Range of Motion');
check('Flexibility: Jurdan, Toe-Touch y Passive Ely\'s', GRUPOS_NME[0][1].join(', ') === "Jurdan Test, Toe-Touch Test, Passive Ely's Test", GRUPOS_NME[0][1].join(', '));
check('Range of Motion: Hip y el dorsiflexión de tobillo', GRUPOS_NME[1][1].join(', ') === 'Hip, Weight Bearing Ankle Dorsiflexion', GRUPOS_NME[1][1].join(', '));
check('los cinco sub-apartados de NME están repartidos, ninguno se queda fuera',
  new Set(GRUPOS_NME.flatMap(([, ms]) => ms)).size === cat.tests.filter((t) => t.blockKey === 'nme').length, String(cat.tests.filter((t) => t.blockKey === 'nme').length));

const now = new Date().toISOString();
const pid = await db.players.add({ jerseyName: 'MUMIN', active: true, createdAt: now });
await addManualSession(db, { playerId: pid, testId: ely.test.id, date: '2026-11-28', valores: { [V.id]: { L: 'LCA', R: 8.5 } }, nota: 'Rodilla operada.' });
const ses = (await db.sessions.where('playerId').equals(pid).toArray()).find((s) => s.testId === ely.test.id);
check('el texto NO se guarda dentro de los valores', ses.values[V.id].L === undefined && ses.values[V.id].R === 8.5, JSON.stringify(ses.values[V.id]));
check('el texto se guarda aparte, en su sitio', ses.textos[V.id].L === 'LCA' && textoDe(ses, V.id, 'L') === 'LCA', JSON.stringify(ses.textos));
check('ningún valor de la sesión es una cadena', Object.values(ses.values).every((o) => Object.values(o).every((x) => typeof x === 'number')));

const d = datosEly(V, ses);
check('la pierna con texto se enseña como texto y sin valor', d.L.texto === 'LCA' && d.L.valor === null);
check('la otra pierna conserva su medida', d.R.valor === 8.5 && d.R.texto === null);
check('con una pierna sin medida no hay asimetría (no se inventa)', d.asimetria.defined === false);
check('la anotación de la valoración se guarda', d.nota === 'Rodilla operada.');

// La pierna con texto no entra en la referencia de La Liga.
for (let i = 0; i < 12; i++) { const id = await db.players.add({ jerseyName: `P${i}`, active: true, createdAt: now });
  await addManualSession(db, { playerId: id, testId: ely.test.id, date: '2026-11-28', valores: { [V.id]: { L: 5 + i, R: 5 + i } } }); }
const todas = await db.sessions.toArray();
const players = Object.fromEntries((await db.players.toArray()).map((p) => [p.id, p]));
const refL = buildReference({ sessions: todas, variable: V, side: 'L', players });
const refR = buildReference({ sessions: todas, variable: V, side: 'R', players });
check('la pierna con texto no aporta valor a la referencia', refL.length === 12 && refR.length === 13, `${refL.length} / ${refR.length}`);
const ev = evaluate([...refL, ...refR], { playerId: pid, value: 8.5, direction: V.direction, minN: 10 });
check('el percentil se calcula con la dirección «más bajo es mejor»', ev.percentilePerf !== null && ev.percentilePerf === 100 - ev.percentileStat, JSON.stringify([ev.percentileStat, ev.percentilePerf]));

// Un texto demasiado largo se rechaza en vez de guardarse a medias.
let err = '';
try { await addManualSession(db, { playerId: pid, testId: ely.test.id, date: '2026-11-29', valores: { [V.id]: { L: 'x'.repeat(60) } } }); } catch (e) { err = e.message; }
check('una anotación demasiado larga se rechaza con su motivo', /demasiado larga/.test(err), err);
// Y en un test que NO admite texto, sigue siendo un error.
const tob = cat.tests.find((t) => /dorsiflex/i.test(t.name));
const vTob = cat.variables.find((v) => v.testId === tob.id);
err = '';
try { await addManualSession(db, { playerId: pid, testId: tob.id, date: '2026-11-29', valores: { [vTob.id]: { L: 'LCA' } } }); } catch (e) { err = e.message; }
check('en el tobillo, un texto sigue siendo un error (solo Ely\'s lo admite)', /escribe un número/.test(err), err);

// ---- La hoja del usuario
const hoja = [
  ['PLAYER', "PASSIVE ELY'S TEST", null],
  [null, 'LEFT', 'RIGHT'],
  ['NEW PLAYER', null, null],
  ['SERGI PUIG', 6.5, 6.5],
  ['A. MUMIN', 'LCA', 8.5],
  ['MATE', 16.5, 9.5],
];
const h = leerHoja(hoja);
check('la hoja de Ely\'s se reconoce sola', h.ok && h.perfil.clave === 'ely', String(h.perfil?.clave));
check('con cabecera de DOS filas no se pierde la primera fila de datos', h.filas[0].name === 'NEW PLAYER' && h.filas.length === 4, JSON.stringify(h.filas.map((f) => f.name)));
check('la fila sin datos se marca como vacía', h.filas[0].vacia === true);
check('«LCA» se lee como texto, no como error', h.filas.find((f) => f.name === 'A. MUMIN').textos.ely.L === 'LCA' && h.filas.find((f) => f.name === 'A. MUMIN').incidencias.length === 0);
check('la medida de la otra pierna se lee igual', h.filas.find((f) => f.name === 'A. MUMIN').valores.ely.R === 8.5);
check('una fila con texto cuenta como fila con dato', h.filas.find((f) => f.name === 'A. MUMIN').vacia === false);
check('el resumen de la importación enseña el texto', /LCA\/8\.5/.test(resumenFila(h.filas.find((f) => f.name === 'A. MUMIN').valores, PERFIL_ELY, h.filas.find((f) => f.name === 'A. MUMIN').textos)),
  resumenFila(h.filas.find((f) => f.name === 'A. MUMIN').valores, PERFIL_ELY, h.filas.find((f) => f.name === 'A. MUMIN').textos));

const pid2 = await db.players.add({ jerseyName: 'MUMIN2', active: true, createdAt: now });
const r = await commitHip(db, { catalog: cat, perfil: PERFIL_ELY, date: '2026-11-30', items: [{ name: 'A. MUMIN', playerId: pid2, valores: h.filas.find((f) => f.name === 'A. MUMIN').valores, textos: h.filas.find((f) => f.name === 'A. MUMIN').textos }] });
check('la importación crea la valoración', r.creadas === 1, JSON.stringify(r));
const sImp = (await db.sessions.where('playerId').equals(pid2).toArray())[0];
check('lo importado guarda el texto donde toca y el número donde toca', sImp.textos[V.id].L === 'LCA' && sImp.values[V.id].R === 8.5, JSON.stringify([sImp.textos, sImp.values]));

// ---- La pareja del Jurdan
const jur = cat.tests.find((t) => /jurdan/i.test(t.name));
const vRF = cat.variables.find((v) => v.testId === jur.id && v.name === JURDAN_RECTO);
const vHA = cat.variables.find((v) => v.testId === jur.id && v.name === JURDAN_HAMS);
check('las dos variables del Jurdan que se enseñan al lado existen con ese nombre', !!vRF && !!vHA);
await addManualSession(db, { playerId: pid, testId: jur.id, date: '2026-11-20', valores: { [vRF.id]: { L: 120, R: 125 } } });
await addManualSession(db, { playerId: pid, testId: jur.id, date: '2026-11-28', valores: { [vRF.id]: { L: 128, R: 135 } } });
const mias = await db.sessions.where('playerId').equals(pid).toArray();
check('se coge la valoración del Jurdan del MISMO día cuando la hay', sesionMasCercana(mias, jur.id, '2026-11-28').date === '2026-11-28');
check('si no la hay, la ÚLTIMA de ese test («latest en los dos», 29/11/2026)', sesionMasCercana(mias, jur.id, '2026-11-21').date === '2026-11-28');
check('…también cuando la fecha pedida es anterior a todas', sesionMasCercana(mias, jur.id, '2026-01-01').date === '2026-11-28');
check('sin fecha de referencia, la más reciente', sesionMasCercana(mias, jur.id, null).date === '2026-11-28');
check('sin ninguna valoración de ese test, no se inventa nada', sesionMasCercana(mias, 99999, '2026-11-28') === null);

process.exit(failed ? 1 : 0);
