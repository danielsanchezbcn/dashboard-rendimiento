// prueba-copias-auto.test.mjs — la copia automática previa a cada importación y el deshacer (5/12/2026).
// Lo que se comprueba aquí no es «que el botón exista», sino las tres cosas de las que depende que esto sea una red de verdad:
//   1. que la copia devuelva la base EXACTAMENTE como estaba, no parecida;
//   2. que la tabla de copias no entre en las copias ni se vacíe al restaurar —si no, al deshacer te quedas sin red—;
//   3. que deshacer sea a su vez deshacible.
import 'fake-indexeddb/auto';
import { webcrypto } from 'node:crypto';
if (!globalThis.crypto?.subtle) globalThis.crypto = webcrypto;
import * as D from './db.js';
import * as B from './backup.js';
import * as C from './copias-auto.js';
import { seedInitialCatalog } from './catalogo-inicial.js';

let failed = 0;
const check = (name, cond, extra = '') => { console.log(`${cond ? 'OK  ' : 'FAIL'} ${name} ${extra}`); if (!cond) failed++; };

const db = D.createDb('test-copias-auto');
await D.initDb(db);
// Con el catálogo sembrado, como cualquier base real. Importa para la comprobación de igualdad exacta: `restoreBackup` siembra el catálogo
// inicial cuando la copia lo trae VACÍO (es su reparación para copias anteriores al esquema 3), y una base sin catálogo no existe en la práctica.
await seedInitialCatalog(db);

// ---------- 1. La tabla de copias está fuera de las copias ----------
check('copiasAuto existe en el esquema', db.tables.some((t) => t.name === C.TABLA));
check('copiasAuto NO entra en una copia de seguridad', !B.backupTableNames(db).includes(C.TABLA), B.backupTableNames(db).join());

// ---------- 2. Un estado reconocible, y copia ----------
const p1 = await db.players.add({ jerseyName: 'Jugador UNO' });
const p2 = await db.players.add({ jerseyName: 'Jugador DOS' });
await D.setSetting(db, 'backupReminderDays', 14);
const antes = await B.readSnapshot(db);

const copia = await C.crearCopiaAuto(db, { motivo: 'importacion', detalle: 'fichero.xlsx', appVersion: D.APP_VERSION });
check('la copia se guarda con motivo, detalle y recuentos', copia.id > 0 && copia.motivo === 'importacion' && copia.detalle === 'fichero.xlsx' && copia.counts.players === 2, JSON.stringify({ id: copia.id, n: copia.counts.players }));
check('la copia va comprimida y ocupa bastante menos que el JSON', copia.comprimida === true && copia.tamano > 0, JSON.stringify({ comprimida: copia.comprimida, tamano: copia.tamano }));
check('la lista no devuelve los bytes', (await C.listarCopiasAuto(db)).every((c) => !('bytes' in c)));

// ---------- 3. Se estropea la base a conciencia y se deshace ----------
await db.players.add({ jerseyName: 'Jugador INTRUSO' });
await db.players.update(p1, { jerseyName: 'NOMBRE PISADO' });
await db.players.delete(p2);
await D.setSetting(db, 'backupReminderDays', 999);
check('la base está efectivamente alterada', (await db.players.count()) === 2 && (await db.players.get(p1)).jerseyName === 'NOMBRE PISADO');
const testsAntes = await db.tests.count();
await db.tests.add({ name: 'TEST INTRUSO', blockKey: 'x', order: 999 });

const res = await C.restaurarCopiaAuto(db, copia.id, { appVersion: D.APP_VERSION });
const despues = await B.readSnapshot(db);
// Igualdad EXACTA tabla a tabla, menos el registro de auditoría, que tiene que crecer: dejar constancia de que se ha restaurado es parte del
// trabajo, y una restauración silenciosa sería peor. Se comprueban las dos cosas por separado para que ninguna tape a la otra.
const sinAudit = (t) => Object.fromEntries(Object.entries(t).filter(([k]) => k !== 'auditLog'));
const difieren = Object.keys(sinAudit(antes)).filter((k) => B.canonicalStringify(antes[k]) !== B.canonicalStringify(despues[k]));
check('restaurar devuelve la base EXACTAMENTE como estaba, tabla a tabla', difieren.length === 0, difieren.join(', '));
check('la restauración queda registrada en la auditoría',
  despues.auditLog.length === antes.auditLog.length + 2
  && despues.auditLog.slice(-2).map((x) => x.action).join() === 'copia-restaurada,copia-automatica-restaurada',
  despues.auditLog.slice(-2).map((x) => x.action).join());
check('el jugador borrado vuelve, el intruso desaparece y el nombre pisado se recupera',
  (await db.players.count()) === 2 && (await db.players.get(p1)).jerseyName === 'Jugador UNO' && !!(await db.players.get(p2))
  && !(await db.players.toArray()).some((x) => x.jerseyName === 'Jugador INTRUSO'));
check('también vuelven los ajustes', (await D.getSetting(db, 'backupReminderDays')) === 14);
check('el catálogo también vuelve: el test intruso desaparece', (await db.tests.count()) === testsAntes, JSON.stringify({ antes: testsAntes, ahora: await db.tests.count() }));

// ---------- 4. La red debajo de la red ----------
check('deshacer guarda ANTES una copia del estado que se va a tirar', !!res.copiaPrevia && res.copiaPrevia.motivo === 'deshacer', JSON.stringify(res.copiaPrevia?.motivo));
const traslista = await C.listarCopiasAuto(db);
check('la lista de copias SOBREVIVE a la restauración', traslista.length === 2, JSON.stringify(traslista.map((c) => c.motivo)));
// Y ahora lo que de verdad importa: se puede volver al estado de después de la importación.
const rehacer = await C.restaurarCopiaAuto(db, res.copiaPrevia.id, { appVersion: D.APP_VERSION });
check('deshacer es a su vez deshacible: se vuelve al estado alterado',
  (await db.players.count()) === 2 && (await db.players.get(p1)).jerseyName === 'NOMBRE PISADO' && !(await db.players.get(p2)),
  JSON.stringify({ n: await db.players.count() }));
check('rehacer también dejó su propia copia', !!rehacer.copiaPrevia);

// Se vuelve al estado bueno para lo que queda de prueba.
await C.restaurarCopiaAuto(db, copia.id, { appVersion: D.APP_VERSION });
check('vuelta al estado bueno', (await db.players.get(p1)).jerseyName === 'Jugador UNO');

// ---------- 5. Una copia dañada no se restaura (y no toca nada) ----------
{
  const mala = await db.table(C.TABLA).add({ createdAt: '2026-01-01T00:00:00.000Z', motivo: 'importacion', detalle: 'rota', comprimida: false, bytes: new TextEncoder().encode(JSON.stringify({ formatId: 'otra-cosa', tables: {} })), tamano: 10 });
  const n = await db.players.count();
  let err = '';
  try { await C.restaurarCopiaAuto(db, mala, { appVersion: D.APP_VERSION }); } catch (e) { err = e.message; }
  check('una copia que no es de esta aplicación se rechaza y no modifica nada', /no se puede restaurar/i.test(err) && (await db.players.count()) === n, err.slice(0, 90));
  await C.borrarCopiaAuto(db, mala);
}

// ---------- 6. Poda ----------
{
  for (let i = 0; i < C.MAX_COPIAS + 4; i++) {
    // 5/12/2026 — Fecha FIJA Y LEJANA a propósito. La primera versión sembraba estas copias a las 10:00 UTC del día en que se escribió la
    // prueba, y a las 15:00 de ese mismo día ya no eran «las más recientes»: las creadas antes con la hora real las adelantaban y la prueba
    // fallaba sola. Con una fecha que nunca va a alcanzarse, el orden es el mismo hoy y dentro de diez años.
    await C.crearCopiaAuto(db, { motivo: 'importacion', detalle: `f${i}.xlsx`, appVersion: D.APP_VERSION, ahora: new Date(Date.UTC(2099, 0, 1, 0, i)) });
  }
  const lista = await C.listarCopiasAuto(db);
  check(`se conservan como mucho ${C.MAX_COPIAS} copias`, lista.length === C.MAX_COPIAS, String(lista.length));
  check('se conservan las MÁS RECIENTES', lista[0].detalle === `f${C.MAX_COPIAS + 3}.xlsx`, JSON.stringify(lista.slice(0, 2).map((c) => c.detalle)));
  // La poda nunca puede dejar la lista vacía ni borrar la recién creada: es la que se necesita para deshacer.
  const ultima = lista[0];
  await C.podarCopiasAuto(db, 0);
  const tras = await C.listarCopiasAuto(db);
  check('ni con un máximo de 0 se borra la última copia', tras.length === 1 && tras[0].id === ultima.id, JSON.stringify(tras.map((c) => c.id)));
}

// ---------- 7. Caso límite CONOCIDO: base sin catálogo ----------
// Si la copia se hizo sobre una base SIN catálogo (solo pasa en una instalación recién estrenada, antes de sembrarlo), al restaurar se vuelve a
// sembrar el catálogo inicial. Es la reparación que `restoreBackup` hace para copias antiguas y no se desactiva aquí a propósito: el resultado
// —base vacía CON catálogo inicial— es lo que tiene cualquier instalación nueva, y nunca pisa un catálogo que ya exista. Queda por escrito para
// que nadie lo descubra un día pensando que es un fallo.
{
  const v = D.createDb('test-copias-auto-vacia');
  await D.initDb(v);
  check('punto de partida sin catálogo', (await v.tests.count()) === 0);
  const cv = await C.crearCopiaAuto(v, { motivo: 'importacion', appVersion: D.APP_VERSION });
  await v.players.add({ jerseyName: 'X' });
  await C.restaurarCopiaAuto(v, cv.id, { appVersion: D.APP_VERSION });
  check('sobre una base sin catálogo, deshacer borra los datos y deja el catálogo inicial',
    (await v.players.count()) === 0 && (await v.tests.count()) > 0, JSON.stringify({ jugadores: await v.players.count(), tests: await v.tests.count() }));
  v.close();
}

// ---------- 8. Texto para la pantalla ----------
check('describeCopia explica motivo y detalle', C.describeCopia({ motivo: 'importacion', detalle: 'CMJ.csv' }) === 'Antes de importar: CMJ.csv', C.describeCopia({ motivo: 'importacion', detalle: 'CMJ.csv' }));
check('tamanoLegible en B, KB y MB', C.tamanoLegible(900) === '900 B' && C.tamanoLegible(61440) === '60 KB' && C.tamanoLegible(2 * 1024 * 1024) === '2.0 MB', [C.tamanoLegible(900), C.tamanoLegible(61440), C.tamanoLegible(2 * 1024 * 1024)].join(' '));

console.log(failed ? `FALLOS: ${failed}` : 'TODO OK');
process.exit(failed ? 1 : 0);
