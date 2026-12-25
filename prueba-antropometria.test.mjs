// Importación del libro de antropometrías del club (29/11/2026). Lo que se vigila: que la fecha se guarde, que la altura sea la definitiva y
// sobrescriba, que una celda vacía NO se convierta en un 0, y que «borrar lo anterior» borre exactamente lo que dice y nada más.
import 'fake-indexeddb/auto';
import { createDb, initDb } from './db.js';
import { PERIMETERS } from './catalogo-definicion.js';
import { seedInitialCatalog } from './catalogo-inicial.js';
import { listCatalog } from './catalogo.js';
import { addManualSession } from './alta-manual.js';
import { parseAntropometria, agruparPorJugador, testPerimetros, commitAntropometria, fechaIso, RANGO_ALTURA_M } from './antropometria-excel.js';

let failed = 0;
const check = (n, ok, d = '') => { console.log(`${ok ? 'OK  ' : 'FAIL'} ${n} ${ok ? '' : d}`); if (!ok) failed++; };

// ---- Fechas: la hoja las trae como fecha de Excel y a veces como texto
check('una fecha de Excel se lee', fechaIso(new Date(Date.UTC(2026, 9, 22))) === '2026-10-22');
check('una fecha en texto ISO se lee', fechaIso('2026-10-22') === '2026-10-22');
check('una fecha española se lee', fechaIso('22/10/2026') === '2026-10-22');
check('una celda vacía no inventa fecha', fechaIso('') === null && fechaIso(null) === null && fechaIso('qué tal') === null);

// ---- La hoja del club, tal cual
const P = PERIMETERS;
const hoja = [
  [null, null, null, null, 'PERÍMETROS (cm)'],
  ['TEMPORADA', 'FECHA', 'NOM', 'ALTURA (m)', 'LATERALIDAD',
    `${P[0]} RIGHT`, `${P[1]} RIGHT`, `${P[2]} RIGHT`, `${P[3]} RIGHT`, `${P[4]} RIGHT`,
    `${P[0]} LEFT`, `${P[1]} LEFT`, `${P[2]} LEFT`, `${P[3]} LEFT`, `${P[4]} LEFT`],
  [null, new Date(Date.UTC(2026, 9, 22)), 'JASTIN', 1.77, null, 61.2, 58.5, null, null, 38.6, null, null, null, null, null],
  [null, new Date(Date.UTC(2026, 8, 23)), 'JASTIN', 1.77, null, 59.6, 57.1, null, null, 38, null, null, null, null, null],
  [null, new Date(Date.UTC(2026, 9, 22)), 'ABDUL MUMIN', 1.87, null, 57.7, 54.4, null, null, 38.2, 57, 54, null, null, 38],
  [null, null, 'SIN FECHA', 1.8, null, 50, null, null, null, null, null, null, null, null, null],
  [null, new Date(Date.UTC(2026, 9, 22)), 'RARO', 3.4, null, 'x', null, null, null, 5, null, null, null, null, null],
  [null, new Date(Date.UTC(2026, 10, 2)), 'ABDUL MUMIN', 1.88, null, 58, null, null, null, null, null, null, null, null, null],
];
const p = parseAntropometria(hoja);
check('se reconoce la cabecera y las diez columnas de perímetro', p.ok && p.cols.length === 10, JSON.stringify(p.cols?.length));
check('se leen las filas con nombre', p.filas.length === 6, JSON.stringify(p.filas.map((f) => f.name)));
const fila = (n) => p.filas.find((f) => f.name === n);
check('la altura en metros se guarda en centímetros', fila('JASTIN').altura === 177 && fila('ABDUL MUMIN').altura === 187);
check('los perímetros se leen con su lado', fila('ABDUL MUMIN').perimetros[P[0]].R === 57.7 && fila('ABDUL MUMIN').perimetros[P[0]].L === 57);
check('una celda vacía no se convierte en 0', fila('JASTIN').perimetros[P[2]] === undefined && fila('JASTIN').nPerim === 3);
check('una fila sin fecha se marca y no se importa', fila('SIN FECHA').vacia === true && /fecha/.test(fila('SIN FECHA').incidencias[0]));
check('una altura imposible se señala y no se guarda', fila('RARO').altura === null && fila('RARO').incidencias.some((x) => /altura/.test(x) && /plausible/.test(x)));
check('un perímetro que no es número se señala y no se guarda', fila('RARO').perimetros[P[0]] === undefined && fila('RARO').incidencias.some((x) => /no es un número/.test(x)));
check('un perímetro imposible se señala', fila('RARO').incidencias.some((x) => /5 cm está fuera/.test(x)));
check(`el rango de altura admitido es ${RANGO_ALTURA_M.join('–')} m`, RANGO_ALTURA_M[0] === 1.3 && RANGO_ALTURA_M[1] === 2.3);

const g = agruparPorJugador(p.filas);
const gg = Object.fromEntries(g.map((x) => [x.name, x]));
check('se agrupa por jugador, y el que no deja ningún dato aprovechable se queda fuera', g.length === 2 && !!gg['JASTIN'] && !!gg['ABDUL MUMIN'] && !gg['RARO'], JSON.stringify(g.map((x) => x.name)));
check('JASTIN tiene sus dos mediciones', gg['JASTIN'].mediciones.length === 2);
check('la altura definitiva es la de la fecha más reciente', gg['ABDUL MUMIN'].altura === 188 && gg['ABDUL MUMIN'].alturaFecha === '2026-11-02');
check('…y se guarda que había varias distintas, para poder avisar', gg['ABDUL MUMIN'].alturasDistintas.join() === '187,188');

// ---- Guardado
const db = createDb('antro-' + Math.random());
await initDb(db); await seedInitialCatalog(db);
const cat = await listCatalog(db);
const perim = testPerimetros(cat);
check('el test «Perímetros» está con sus cinco variables', !!perim && Object.keys(perim.porNombre).length === 5);
const now = new Date().toISOString();
const pid = await db.players.add({ jerseyName: 'ABDUL MUMIN', active: true, createdAt: now });
// Datos anteriores del jugador: una medición vieja y una altura vieja.
await addManualSession(db, { playerId: pid, testId: perim.test.id, date: '2024-01-15', valores: { [perim.porNombre[P[0]].id]: { L: 50, R: 50 } } });
await db.anthropometry.add({ playerId: pid, date: '2024-01-15', height: { value: 185, unit: 'cm' } });
const otro = await db.players.add({ jerseyName: 'OTRO', active: true, createdAt: now });
await addManualSession(db, { playerId: otro, testId: perim.test.id, date: '2024-02-15', valores: { [perim.porNombre[P[0]].id]: { L: 51, R: 51 } } });

// a) conservando lo anterior
const r1 = await commitAntropometria(db, { catalog: cat, borrarAnterior: false, items: [{ ...gg['ABDUL MUMIN'], playerId: pid }] });
check('se crean las mediciones con su fecha', r1.creadas === 2, JSON.stringify(r1));
const ses = await db.sessions.where('playerId').equals(pid).toArray();
check('la medición vieja sigue ahí', ses.length === 3 && ses.some((s) => s.date === '2024-01-15'), String(ses.length));
check('cada medición guarda su fecha', ses.map((s) => s.date).sort().join() === '2024-01-15,2026-10-22,2026-11-02');
check('los valores guardados son los leídos', ses.find((s) => s.date === '2026-10-22').values[perim.porNombre[P[0]].id].R === 57.7);
const anth1 = await db.anthropometry.where('playerId').equals(pid).toArray();
check('la altura es la definitiva y la anterior desaparece', anth1.length === 1 && anth1[0].height.value === 188 && anth1[0].height.unit === 'cm' && anth1[0].date === '2026-11-02', JSON.stringify(anth1));
check('importar dos veces no duplica las mediciones', (await commitAntropometria(db, { catalog: cat, borrarAnterior: false, items: [{ ...gg['ABDUL MUMIN'], playerId: pid }] })).duplicadas === 2);

// b) borrando lo anterior
const r2 = await commitAntropometria(db, { catalog: cat, borrarAnterior: true, items: [{ ...gg['ABDUL MUMIN'], playerId: pid }] });
const ses2 = await db.sessions.where('playerId').equals(pid).toArray();
check('al borrar lo anterior quedan solo las mediciones del fichero', ses2.length === 2 && ses2.every((s) => s.date !== '2024-01-15'), JSON.stringify(ses2.map((s) => s.date)));
check('se dice cuántas se borraron', r2.borradasSesiones === 3, JSON.stringify(r2));
check('la altura sigue siendo la del fichero', (await db.anthropometry.where('playerId').equals(pid).toArray()).length === 1);
check('a los demás jugadores no se les toca nada', (await db.sessions.where('playerId').equals(otro).toArray()).length === 1);

// c) un jugador sin vincular no escribe nada
const antes = (await db.sessions.toArray()).length;
const r3 = await commitAntropometria(db, { catalog: cat, borrarAnterior: true, items: [{ ...gg['JASTIN'], playerId: null }] });
check('un jugador sin vincular se omite y no borra nada', r3.omitidas === 1 && r3.creadas === 0 && (await db.sessions.toArray()).length === antes);

process.exit(failed ? 1 : 0);
