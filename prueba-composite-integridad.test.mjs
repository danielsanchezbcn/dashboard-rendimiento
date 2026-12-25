// El COMPOSITE se une al catálogo por NOMBRE de test, y el catálogo lo edita el usuario: puede renombrar un test, archivarlo o borrarlo.
// Hasta el 14/12/2026 eso se omitía en silencio —la puntuación seguía saliendo, repartiendo el peso entre lo que sí tenía dato—, así que un
// perfil incompleto era indistinguible de uno completo. `testsDelComposite` devuelve ahora `faltan` y la pantalla lo anuncia.
// Estas pruebas fijan ese contrato: con el catálogo intacto no falta nada, y cada forma de romper la unión aparece en la lista.
import 'fake-indexeddb/auto';
import { webcrypto } from 'node:crypto';
if (!globalThis.crypto?.subtle) globalThis.crypto = webcrypto;
import * as D from './db.js';
import * as C from './catalogo.js';
import * as I from './catalogo-inicial.js';
import { testsDelComposite } from './composite.js'; // 24/12/2026: lógica pura, movida fuera de la pantalla
import { testsNecesarios } from './composite.js';

let failed = 0;
const check = (name, cond, extra = '') => { console.log(`${cond ? 'OK  ' : 'FAIL'} ${name} ${extra}`); if (!cond) failed++; };

let n = 0;
const fresh = async () => {
  const db = D.createDb('ci-' + ++n);
  await D.initDb(db);
  await I.seedInitialCatalog(db);
  return db;
};
// Argumentos mínimos: sin sesiones ni jugadores, `faltan` depende solo de que el test exista en el catálogo.
const faltanDe = async (db) => {
  const catalog = await C.listCatalog(db);
  return testsDelComposite({ catalog, allSessions: [], players: [], records: [], positions: [], anth: [], minN: 8 }).faltan;
};
const buscar = async (db, nombre) => (await db.tests.toArray()).find((t) => t.name === nombre);

{
  const db = await fresh();
  const faltan = await faltanDe(db);
  check('con el catálogo recién sembrado no falta ningún test', faltan.length === 0, faltan.join(', '));
}

{
  const db = await fresh();
  const t = await buscar(db, 'CMJ');
  await C.updateTest(db, t.id, { name: 'CMJ bilateral' });
  const faltan = await faltanDe(db);
  check('renombrar «CMJ» lo deja en la lista de los que faltan', faltan.includes('CMJ'), faltan.join(', '));
  check('y no arrastra a los demás tests', faltan.length === 1, faltan.join(', '));
}

{
  const db = await fresh();
  const t = await buscar(db, 'Squat Jump');
  await db.tests.update(t.id, { archived: true });
  const faltan = await faltanDe(db);
  check('archivar un test también cuenta como que falta', faltan.includes('Squat Jump'), faltan.join(', '));
}

{
  // Los dos Drop Jump no los nombra ningún descriptor (la altura la elige el jugador), pero el Composite los carga igual: si no están, se avisa.
  const db = await fresh();
  const t = await buscar(db, 'DL Drop Jump 30 cm');
  await db.tests.update(t.id, { archived: true });
  const faltan = await faltanDe(db);
  check('un Drop Jump ausente también se anuncia', faltan.includes('DL Drop Jump 30 cm'), faltan.join(', '));
}

{
  // La lista que se comprueba sale de las propias cualidades: si mañana una cualidad nombra un test nuevo, esta prueba lo cubre sin tocarla.
  const db = await fresh();
  const catalog = await C.listCatalog(db);
  const nombres = catalog.tests.map((t) => t.name);
  const sinCatalogo = testsNecesarios().filter((x) => !nombres.includes(x));
  check('todos los tests que nombran las cualidades existen en el catálogo inicial', sinCatalogo.length === 0, sinCatalogo.join(', '));
}

console.log(failed ? `\n${failed} comprobaciones han fallado` : '\nTodas las comprobaciones han pasado');
process.exit(failed ? 1 : 0);
