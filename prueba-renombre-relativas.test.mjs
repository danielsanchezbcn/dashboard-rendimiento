// 14/12/2026, pedido del usuario: las variables relativas se llamaban «Peak Force relativo (BW)», con la palabra del medio en castellano y a la
// vista en los selectores y en los títulos de los gráficos. El nombre no vive en el código: vive en el catálogo del usuario, así que cambiar la
// semilla no arregla una base que ya existe. Esto comprueba la migración que las renombra, y lo que NO debe romperse al hacerlo: el id de la
// variable (sus sesiones cuelgan de él), la referencia de Natera (que busca por nombre) y el literal con el que el COMPOSITE la encuentra.
import 'fake-indexeddb/auto';
import { webcrypto } from 'node:crypto';
if (!globalThis.crypto?.subtle) globalThis.crypto = webcrypto;
import * as D from './db.js';
import * as I from './catalogo-inicial.js';
import { findNatera } from './natera.js';
import { CUALIDADES } from './composite.js';
import { LOAD_VARIABLE_NAMES } from './catalogo-definicion.js';

let failed = 0;
const check = (name, cond, extra = '') => { console.log(`${cond ? 'OK  ' : 'FAIL'} ${name} ${extra}`); if (!cond) failed++; };

let n = 0;
const fresh = async () => { const db = D.createDb('rr-' + ++n); await D.initDb(db); await I.seedInitialCatalog(db); return db; };
const buscar = async (db, nombre) => (await db.variables.toArray()).find((v) => v.name === nombre);

{
  const db = await fresh();
  const viejas = (await db.variables.toArray()).filter((v) => /relativo/i.test(v.name));
  check('una base nueva ya no siembra ningún nombre en castellano', viejas.length === 0, viejas.map((v) => v.name).join(', '));
  check('y sí siembra los nuevos', !!(await buscar(db, 'Relative Peak Force (BW)')) && !!(await buscar(db, 'Relative Peak Force (SW)')));
}

{
  // Una base como la del usuario antes de hoy: nombres antiguos y la semilla en la versión anterior.
  const db = await fresh();
  const v = await buscar(db, 'Relative Peak Force (BW)');
  const idAntes = v.id, testAntes = v.testId;
  await db.variables.update(v.id, { name: 'Peak Force relativo (BW)' });
  const meta = await db.meta.get('catalogSeeded');
  await db.meta.put({ key: 'catalogSeeded', value: { ...meta.value, version: 26 } });

  await I.seedInitialCatalog(db); // dispara la migración

  const tras = await db.variables.get(idAntes);
  check('la migración renombra la variable que ya existía', tras.name === 'Relative Peak Force (BW)', tras.name);
  check('conserva su id, así que sus sesiones no se sueltan', tras.id === idAntes && tras.testId === testAntes);
  check('no quedan nombres en castellano en la base migrada',
    (await db.variables.toArray()).filter((x) => /relativo/i.test(x.name)).length === 0);
  check('y la semilla queda en la versión nueva', (await db.meta.get('catalogSeeded')).value.version === I.CATALOG_SEED_VERSION,
    String((await db.meta.get('catalogSeeded')).value.version));
}

{
  // Natera busca la variable POR NOMBRE. Tiene que seguir encontrándola con el nombre nuevo y también con el viejo, porque una base que todavía
  // no haya migrado debe seguir mostrando su referencia en lugar de perderla en silencio.
  const db = await fresh();
  const tests = await db.tests.toArray();
  const knee = tests.find((t) => t.name === 'Run-Specific Knee Iso-Push');
  const hip = tests.find((t) => t.name === 'Run-Specific Hip Iso-Push');
  check('Natera encuentra la referencia con el nombre nuevo', !!findNatera(knee, { name: 'Relative Peak Force (BW)' }));
  check('…y sigue encontrándola con el nombre antiguo', !!findNatera(knee, { name: 'Peak Force relativo (BW)' }));
  check('la unidad tiene que cuadrar: el knee no es SW', findNatera(knee, { name: 'Relative Peak Force (SW)' }) === null);
  check('y el hip sí lo es', !!findNatera(hip, { name: 'Relative Peak Force (SW)' }) && findNatera(hip, { name: 'Relative Peak Force (BW)' }) === null);
  check('una variable que no es la relativa no trae referencia', findNatera(knee, { name: 'Peak Force' }) === null);
}

{
  // El COMPOSITE encuentra esta variable por su nombre escrito en el código: si la semilla y ese literal se separan, la puntuación se calcula
  // sin ella y, desde 0.72.0, la pantalla lo anuncia. Aquí se exige que sigan coincidiendo.
  const db = await fresh();
  const nombres = new Set((await db.variables.toArray()).map((v) => v.name));
  const enCodigo = new Set();
  for (const cu of CUALIDADES) for (const s of [...cu.scores, ...(cu.interp ?? [])]) if (s.variable) enCodigo.add(s.variable);
  const relativas = [...enCodigo].filter((x) => /^Relative |relativo/i.test(x));
  check('el COMPOSITE nombra alguna variable relativa', relativas.length > 0, relativas.join(', '));
  check('y todas existen en el catálogo con ese nombre exacto', relativas.every((x) => nombres.has(x)),
    relativas.filter((x) => !nombres.has(x)).join(', '));
}

{
  // La asimetría del 90°/20° es el mismo caso: nombre del catálogo en castellano. A diferencia de las relativas, no la busca por nombre ningún
  // módulo (comprobado el 14/12/2026), así que lo único que hay que garantizar es que la semilla y la migración digan lo mismo.
  const db = await fresh();
  check('una base nueva siembra «Peak Force Asymmetry (%)»', !!(await buscar(db, 'Peak Force Asymmetry (%)')));
  check('y ya no «Peak Force asimetría (%)»', !(await buscar(db, 'Peak Force asimetría (%)')));

  const v = await buscar(db, 'Peak Force Asymmetry (%)');
  const idAntes = v.id;
  await db.variables.update(v.id, { name: 'Peak Force asimetría (%)' });
  const meta = await db.meta.get('catalogSeeded');
  await db.meta.put({ key: 'catalogSeeded', value: { ...meta.value, version: 27 } });
  await I.seedInitialCatalog(db);
  const tras = await db.variables.get(idAntes);
  check('la migración también la renombra, conservando su id', tras.name === 'Peak Force Asymmetry (%)' && tras.id === idAntes, tras.name);
  check('y no queda ningún nombre en castellano en el catálogo',
    (await db.variables.toArray()).filter((x) => /relativo|asimetr/i.test(x.name)).length === 0,
    (await db.variables.toArray()).filter((x) => /relativo|asimetr/i.test(x.name)).map((x) => x.name).join(', '));
}

{
  // Los cuatro Iso-Hold de 20 s (15/12/2026). A diferencia de la asimetría, esta variable SÍ la busca por nombre `isohold.js`, que es por donde se
  // da de alta la carga a mano, así que lo que hay que garantizar es que el alta la siga encontrando: con el nombre nuevo y con el antiguo.
  const db = await fresh();
  const todas = await db.variables.toArray();
  check('una base nueva siembra «External Load (kg)» en los cuatro Iso-Hold',
    todas.filter((v) => v.name === 'External Load (kg)').length === 4,
    String(todas.filter((v) => v.name === 'External Load (kg)').length));
  check('y no queda ninguna «Carga externa (kg)»', !todas.some((v) => v.name === 'Carga externa (kg)'));
  // 27/12/2026 — esta comprobación decía lo CONTRARIO: «Carga máxima (kg) de los RM NO se toca», porque el 14/12 el usuario decidió dejar ese
  // nombre en castellano. Hoy, al ver «Perimeters» en la propuesta de intervención, cambia de criterio: «no recuerdo por qué decidí conservar en
  // castellano, probablemente me daba miedo que cambiarlo supusiese errores, pero prefiero en inglés, como todo». El miedo estaba justificado —hoy
  // aparecieron NUEVE sitios que buscan estas variables por nombre—, y por eso el renombrado va acompañado de una tabla de alias: las búsquedas
  // aceptan el nombre viejo además del nuevo. La decisión vieja queda escrita aquí para que no parezca que se ignoró.
  check('«Carga máxima (kg)» pasa a «Max load (kg)» en los siete RM', todas.filter((v) => v.name === 'Max load (kg)').length === 7,
    String(todas.filter((v) => v.name === 'Max load (kg)').length));
  check('…y no queda ninguna en castellano', !todas.some((v) => v.name === 'Carga máxima (kg)' || v.name === '1RM estimado (kg)'));

  const v = todas.find((x) => x.name === 'External Load (kg)');
  await db.variables.update(v.id, { name: 'Carga externa (kg)' });
  const meta = await db.meta.get('catalogSeeded');
  await db.meta.put({ key: 'catalogSeeded', value: { ...meta.value, version: 28 } });
  await I.seedInitialCatalog(db);
  const tras = await db.variables.get(v.id);
  check('la migración la renombra conservando su id', tras.name === 'External Load (kg)' && tras.id === v.id, tras.name);
  check('sin duplicarla dentro de su test',
    (await db.variables.where('testId').equals(v.testId).toArray()).filter((x) => x.name === 'External Load (kg)').length === 1);
  check('el alta manual de carga la encuentra con el nombre nuevo', LOAD_VARIABLE_NAMES.includes('External Load (kg)'));
  check('…y también con el antiguo, para una base sin migrar', LOAD_VARIABLE_NAMES.includes('Carga externa (kg)'));
}


console.log(failed ? `\n${failed} comprobaciones han fallado` : '\nTodas las comprobaciones han pasado');
process.exit(failed ? 1 : 0);
