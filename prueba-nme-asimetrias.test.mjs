// Asimetrías de los tests clínicos de NME en DIFERENCIA ABSOLUTA (29/11/2026). Lo que se vigila: que la diferencia y el umbral de cada test salgan
// de un solo sitio, que la cadera no mande nada a Déficits (no hay umbral acordado) y que el Toe-Touch no entre nunca.
import 'fake-indexeddb/auto';
import { createDb, initDb } from './db.js';
import { grupoNme, ordenNme, GRUPOS_NME, ORDEN_GRUPOS_NME } from './catalogo-definicion.js';
import { seedInitialCatalog } from './catalogo-inicial.js';
import { listCatalog } from './catalogo.js';
import { addManualSession } from './alta-manual.js';
import { asimetriasNme, deficitsAsimetriaNme, TESTS_ASIMETRIA, textoDiferencia, textoMayor, textoValorLado, esTestConAsimetriaNme } from './nme-asimetrias.js';
import { esDiferenciaAbsoluta, unidadAsimetria, asimetriaLR } from './catalogo.js';
import { UMBRAL_ASIMETRIA_CM } from './tobillo.js';

let failed = 0;
const check = (n, ok, d = '') => { console.log(`${ok ? 'OK  ' : 'FAIL'} ${n} ${ok ? '' : d}`); if (!ok) failed++; };

// ---- Umbrales, tal como los dio el usuario
const u = Object.fromEntries(TESTS_ASIMETRIA.map((d) => [d.clave, d]));
check('Jurdan: 10 grados o más', u.jurdan.umbral === 10 && u.jurdan.unidad === '°');
check("Passive Ely's: 3 cm o más", u.ely.umbral === 3 && u.ely.unidad === 'cm');
check('Dorsiflexión de tobillo: 3 cm o más', u.tobillo.umbral === 3 && u.tobillo.unidad === 'cm');
check('…y es el mismo número que usa el módulo del tobillo', u.tobillo.umbral === UMBRAL_ASIMETRIA_CM);
check('Hip: se enseña en puntos pero sin umbral (no lo ha pedido)', u.hip.umbral === null && u.hip.unidad === 'puntos');
check('el Toe-Touch no está en la lista: no tiene dos piernas', !TESTS_ASIMETRIA.some((d) => /toe/i.test(d.titulo)));
check('se reconoce un test de NME con asimetría y uno que no', esTestConAsimetriaNme({ name: 'Hip' }) && !esTestConAsimetriaNme({ name: 'Toe-Touch Test' }) && !esTestConAsimetriaNme({ name: 'Countermovement Jump' }));

const db = createDb('nmeasim-' + Math.random());
await initDb(db); await seedInitialCatalog(db);
const cat = await listCatalog(db);
const t = (re) => cat.tests.find((x) => x.blockKey === 'nme' && re.test(x.name));
const v = (testId, re) => cat.variables.find((x) => x.testId === testId && re.test(x.name));
const jur = t(/^jurdan/i), hip = t(/^hip$/i), ely = t(/ely/i), tob = t(/dorsiflex/i), toe = t(/toe/i);

// ---- Las variables llevan escrito que se miden en diferencia absoluta, y con qué unidad
check('el Jurdan va en grados', esDiferenciaAbsoluta(v(jur.id, /RECTUS/i)) && unidadAsimetria(v(jur.id, /RECTUS/i)) === '°');
check("Ely's va en centímetros", esDiferenciaAbsoluta(v(ely.id, /ELY/i)) && unidadAsimetria(v(ely.id, /ELY/i)) === 'cm');
check('el tobillo va en centímetros', esDiferenciaAbsoluta(v(tob.id, /DORSIFLEX/i)) && unidadAsimetria(v(tob.id, /DORSIFLEX/i)) === 'cm');
check('los grados de cadera van en puntos', esDiferenciaAbsoluta(v(hip.id, /FLEXION/i)) && unidadAsimetria(v(hip.id, /FLEXION/i)) === 'puntos');
check('un test de fuerza sigue yendo en porcentaje', !esDiferenciaAbsoluta(cat.variables.find((x) => x.unit === 'N')));
check('la diferencia es right − left y no un porcentaje', asimetriaLR(v(ely.id, /ELY/i), 6, 9) === 3 && asimetriaLR(v(ely.id, /ELY/i), 9, 6) === -3);

const now = new Date().toISOString();
const pid = await db.players.add({ jerseyName: 'ASIM', active: true, createdAt: now });
await addManualSession(db, { playerId: pid, testId: jur.id, date: '2026-11-20', valores: {
  [v(jur.id, /RECTUS/i).id]: { L: 120, R: 132 },  // 12° → entra
  [v(jur.id, /HAMS/i).id]: { L: 40, R: 45 },      // 5° → no entra
} });
await addManualSession(db, { playerId: pid, testId: ely.id, date: '2026-11-20', valores: { [v(ely.id, /ELY/i).id]: { L: 5, R: 8 } } }); // 3 cm → entra
await addManualSession(db, { playerId: pid, testId: tob.id, date: '2026-11-20', valores: { [v(tob.id, /DORSIFLEX/i).id]: { L: 11, R: 9.5 } } }); // 1,5 cm → no
await addManualSession(db, { playerId: pid, testId: hip.id, date: '2026-11-20', valores: {
  [v(hip.id, /^HIP FLEXION$/i).id]: { L: 0, R: 3 },
  [v(hip.id, /IMPINGEMENT/i).id]: { L: 0, R: 1 },
} });
await addManualSession(db, { playerId: pid, testId: toe.id, date: '2026-11-20', valores: { [cat.variables.find((x) => x.testId === toe.id).id]: { S: -5 } } });
const mias = await db.sessions.where('playerId').equals(pid).toArray();

const todas = asimetriasNme({ catalog: cat, sessions: mias });
check('salen los cuatro tests con dos piernas, nunca el Toe-Touch', todas.map((b) => b.def.clave).join() === 'jurdan,hip,ely,tobillo', todas.map((b) => b.def.clave).join());
const porClave = Object.fromEntries(todas.map((b) => [b.def.clave, b]));
check('Jurdan: una fila por variable del test, también las no medidas (así no desaparecen en silencio)',
  porClave.jurdan.filas.length === 4 && porClave.jurdan.filas.filter((f) => f.diferencia !== null).length === 2, JSON.stringify(porClave.jurdan.filas.map((f) => [f.variable.name.slice(0, 12), f.diferencia])));
check('Jurdan: 12° supera el umbral y 5° no', porClave.jurdan.filas.filter((f) => f.supera).map((f) => f.diferencia).join() === '12', JSON.stringify(porClave.jurdan.filas.map((f) => [f.diferencia, f.supera])));
check("Ely's: 3 cm exactos SÍ entran", porClave.ely.filas[0].diferencia === 3 && porClave.ely.filas[0].supera === true);
check('tobillo: 1,5 cm no entra', porClave.tobillo.filas[0].diferencia === 1.5 && porClave.tobillo.filas[0].supera === false);
check('cadera: se calcula la diferencia en puntos, pero nunca supera (no hay umbral)', porClave.hip.filas.some((f) => f.diferencia === 3) && porClave.hip.filas.every((f) => f.supera === false));
check('cadera: el impingement no genera fila de asimetría', !porClave.hip.filas.some((f) => /IMPINGEMENT/i.test(f.variable.name)), JSON.stringify(porClave.hip.filas.map((f) => f.variable.name)));
check('se dice qué pierna tiene el valor mayor', porClave.ely.filas[0].mayor === 'R' && textoMayor(porClave.ely.filas[0]) === 'mayor en la derecha');
check('la diferencia se escribe con su unidad', textoDiferencia(porClave.ely.filas[0]) === '3 cm' && textoDiferencia(porClave.jurdan.filas.find((f) => f.supera)) === '12 °');

const def = deficitsAsimetriaNme({ catalog: cat, sessions: mias });
check('a Déficits solo van las que superan su umbral', def.map((b) => `${b.def.clave}:${b.filas.length}`).join() === 'jurdan:1,ely:1', def.map((b) => `${b.def.clave}:${b.filas.length}`).join());
check('la cadera no manda nada a Déficits', !def.some((b) => b.def.clave === 'hip'));

// Una pierna con texto («LCA») no genera una diferencia inventada: se dice por qué.
const pid2 = await db.players.add({ jerseyName: 'LCA', active: true, createdAt: now });
await addManualSession(db, { playerId: pid2, testId: ely.id, date: '2026-11-20', valores: { [v(ely.id, /ELY/i).id]: { L: 'LCA', R: 8 } } });
const conTexto = asimetriasNme({ catalog: cat, sessions: await db.sessions.where('playerId').equals(pid2).toArray() })[0];
check('con una pierna anotada como texto no hay diferencia, y se dice el motivo', conTexto.filas[0].diferencia === null && /LCA/.test(conTexto.filas[0].motivo) && conTexto.filas[0].supera === false, JSON.stringify(conTexto.filas[0].motivo));
check('…y por tanto no llega a Déficits', !deficitsAsimetriaNme({ catalog: cat, sessions: await db.sessions.where('playerId').equals(pid2).toArray() }).length);

// Con una sola pierna medida tampoco se inventa nada.
const pid3 = await db.players.add({ jerseyName: 'UNA', active: true, createdAt: now });
await addManualSession(db, { playerId: pid3, testId: tob.id, date: '2026-11-20', valores: { [v(tob.id, /DORSIFLEX/i).id]: { L: 7 } } });
const una = asimetriasNme({ catalog: cat, sessions: await db.sessions.where('playerId').equals(pid3).toArray() })[0];
check('con una sola pierna medida no hay diferencia', una.filas[0].diferencia === null && /falta la medida/.test(una.filas[0].motivo));

// Se mira la ÚLTIMA valoración de cada test, no una media.
await addManualSession(db, { playerId: pid, testId: ely.id, date: '2026-11-27', valores: { [v(ely.id, /ELY/i).id]: { L: 7, R: 7 } } });
const tras = asimetriasNme({ catalog: cat, sessions: await db.sessions.where('playerId').equals(pid).toArray() }).find((b) => b.def.clave === 'ely');
check('con una valoración nueva simétrica, la asimetría desaparece', tras.fecha === '2026-11-27' && tras.filas[0].diferencia === 0 && tras.filas[0].supera === false);

// La medida de cada pierna se escribe con coma decimal, como el resto del dashboard (29/11/2026: al quitar la columna «Diferencia» quedó a la vista
// que estas dos celdas pintaban el número en crudo, «10.5 cm»).
check('la medida de una pierna va con coma decimal', textoValorLado(10.5) === '10,5' && textoValorLado(7) === '7');
check('no se arrastran decimales de coma flotante', textoValorLado(0.1 + 0.2) === '0,3');
check('un valor negativo lleva el menos tipográfico, como en el resto del dashboard', textoValorLado(-5) === '−5');
check('sin medida no se escribe un 0', textoValorLado(null) === '—' && textoValorLado(NaN) === '—');

// ---- Grupos de NME (29/11/2026, pedido del usuario): en «Asimetrías» y en «Déficits» los tests de NME salían cada uno en su propio apartado —cada
// test tiene en el catálogo una manifestación con su mismo nombre— y además mezclados. Ahora el apartado es el grupo del usuario, y en su orden.
check('el Jurdan, el Toe-Touch y el Ely\'s son flexibilidad', ['jurdan test', "toe-touch test", "passive ely's test"].every((n) => grupoNme(n) === 'Flexibility'), JSON.stringify(['jurdan test', 'toe-touch test', "passive ely's test"].map(grupoNme)));
check('la cadera y el tobillo son rango de movimiento', grupoNme('hip') === 'Range of Motion' && grupoNme('weight bearing ankle dorsiflexion') === 'Range of Motion');
check('el grupo no depende de mayúsculas ni de espacios de más', grupoNme('  JURDAN TEST ') === 'Flexibility');
check('un test que no es de NME no tiene grupo', grupoNme('CMJ') === null && grupoNme(null) === null);
check('flexibilidad va antes que rango de movimiento', ORDEN_GRUPOS_NME.join() === 'Flexibility,Range of Motion');
check('dentro de NME, los de flexibilidad van seguidos y antes que los de rango',
  ["jurdan test", "toe-touch test", "passive ely's test", 'hip', 'weight bearing ankle dorsiflexion'].map(ordenNme).every((x, i, a) => i === 0 || x > a[i - 1]),
  JSON.stringify(["jurdan test", "toe-touch test", "passive ely's test", 'hip', 'weight bearing ankle dorsiflexion'].map(ordenNme)));
check('el orden dentro de cada grupo es el que escribió el usuario', ordenNme(GRUPOS_NME[0][1][0]) < ordenNme(GRUPOS_NME[0][1][2]) && ordenNme(GRUPOS_NME[1][1][0]) < ordenNme(GRUPOS_NME[1][1][1]));
check('lo que no esté en ningún grupo va al final, no en medio', ordenNme('lo que sea') > ordenNme(GRUPOS_NME[1][1][1]));

process.exit(failed ? 1 : 0);
