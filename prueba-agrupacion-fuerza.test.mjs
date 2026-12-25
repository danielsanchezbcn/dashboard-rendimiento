// Agrupación de los tests de fuerza por ARTICULACIÓN en «Asimetrías» y «Déficits» (10/12/2026, pedido del usuario). «Max Isometric Strength» y
// «Heavy Dynamic Strength» dejan de ser dos apartados y se ven juntos, ordenados Ankle · Knee · Hip · Groin.
import 'fake-indexeddb/auto';
import { createDb, initDb } from './db.js';
import { grupoFuerza, ordenFuerza, GRUPOS_FUERZA, ORDEN_GRUPOS_FUERZA } from './catalogo-definicion.js';
import { seedInitialCatalog } from './catalogo-inicial.js';
import { listCatalog } from './catalogo.js';
import { agrupaPorSub } from './pages-asimetrias.js';

let failed = 0;
const check = (n, ok, d = '') => { console.log(`${ok ? 'OK  ' : 'FAIL'} ${n} ${ok ? '' : d}`); if (!ok) failed++; };

const db = createDb('gf-' + Math.random());
await initDb(db); await seedInitialCatalog(db);
const cat = await listCatalog(db);
const mn = new Map(cat.manifestations.map((m) => [m.id, m.name]));
const mName = (t) => mn.get(t?.manifestationId) ?? '';
const LAS_DOS = ['Max Isometric Strength', 'Heavy Dynamic Strength'];
const dos = cat.tests.filter((t) => !t.archived && LAS_DOS.includes(mName(t)));

check('las dos manifestaciones que se unen traen 28 tests', dos.length === 28, String(dos.length));
check('TODOS están clasificados: ninguno se queda fuera de su articulación', dos.every((t) => grupoFuerza(t.name)), dos.filter((t) => !grupoFuerza(t.name)).map((t) => t.name).join(' · '));
// Lo contrario también importa: que la clasificación no se trague tests de OTRAS manifestaciones (CMJ, hop tests, NME…).
const intrusos = cat.tests.filter((t) => !t.archived && grupoFuerza(t.name) && !LAS_DOS.includes(mName(t)));
check('no arrastra tests de otras manifestaciones', intrusos.length === 0, intrusos.map((t) => `${t.name} (${mName(t)})`).join(' · '));
check('el orden de los grupos es Ankle · Knee · Hip · Groin', ORDEN_GRUPOS_FUERZA.join(' · ') === 'Ankle · Knee · Hip · Groin', ORDEN_GRUPOS_FUERZA.join(' · '));
check('ningún test aparece en dos articulaciones a la vez', GRUPOS_FUERZA.flatMap(([, ts]) => ts).length === new Set(GRUPOS_FUERZA.flatMap(([, ts]) => ts)).size);
// Las decisiones que tomó el usuario el 10/12/2026, escritas como prueba para que no se cambien por descuido.
check('los cinco multiarticulares van en Knee', ['Back Squat Force–Velocity Profile', 'Trap Bar Squat Force–Velocity Profile', 'Double-Leg Leg Press 45° 8RM', 'Single-Leg Leg Press 45° 8RM', 'RFESS 45° 8RM'].every((n) => grupoFuerza(n) === 'Knee'));
// 10/12/2026, corregido por el usuario: «Single-Leg Knee Flexion 8RM» entra con el resto de isquiotibiales, en Hip.
check('los isquiotibiales van en Hip, incluido el single-leg knee flexion', ['Nordic Hamstring Exercise', 'Supine Isometric 90°/90° Leg Curl Test', 'Standing Isometric 90°/20° Hamstring Test', 'Single-Leg Knee Flexion 8RM'].every((n) => grupoFuerza(n) === 'Hip'), ['Nordic Hamstring Exercise', 'Supine Isometric 90°/90° Leg Curl Test', 'Standing Isometric 90°/20° Hamstring Test', 'Single-Leg Knee Flexion 8RM'].map((n) => `${n}=${grupoFuerza(n)}`).join(' · '));
check('en Knee ya no queda ningún ejercicio de isquiotibiales', !GRUPOS_FUERZA.find(([g]) => g === 'Knee')[1].some((n) => /hamstring|knee flexion|leg curl|nordic/i.test(n)), GRUPOS_FUERZA.find(([g]) => g === 'Knee')[1].join(' · '));
// El agrupamiento es SOLO de pantalla: el test conserva su manifestación en el catálogo, como todos los demás.
check('«Single-Leg Knee Flexion 8RM» sigue siendo Heavy Dynamic Strength en el catálogo', mName(cat.tests.find((t) => t.name === 'Single-Leg Knee Flexion 8RM')) === 'Heavy Dynamic Strength', mName(cat.tests.find((t) => t.name === 'Single-Leg Knee Flexion 8RM')));
check('la abducción de cadera va en Groin, con las dos aducciones', ['Hip Adduction 0° (Long Lever)', 'Hip Abduction 0° (Long Lever)', 'Hip Adduction 45° (Short Lever)'].every((n) => grupoFuerza(n) === 'Groin'));
check('los gemelos dinámicos van en Ankle, con los iso de tobillo', ['Single-Leg Standing Calf Raise 12RM', 'Single-Leg Seated Calf Raise 6RM'].every((n) => grupoFuerza(n) === 'Ankle'));
// `mismoTest` iguala mayúsculas, acentos, espacios de sobra y las formas larga/corta («Single-Leg» = «SL»), pero NO cambia un guion por un espacio:
// «iso push» no es «Iso-Push». No pasa nada grave si alguien reescribe un test así —el test vuelve a salir bajo su manifestación de siempre, sin
// romper nada—, pero conviene saberlo, y por eso está escrito aquí.
check('el nombre se reconoce con otras mayúsculas y espacios de sobra', grupoFuerza('  RUN-SPECIFIC   knee   ISO-PUSH ') === 'Knee', String(grupoFuerza('  RUN-SPECIFIC   knee   ISO-PUSH ')));
check('la forma larga y la corta son el mismo test', grupoFuerza('Single-Leg Leg Press 45° 8RM') === 'Knee' && grupoFuerza('SL Leg Press 45° 8RM') === 'Knee', String(grupoFuerza('SL Leg Press 45° 8RM')));
check('un nombre que no se reconoce NO se asigna a una articulación al azar', grupoFuerza('run specific knee iso push') === null, String(grupoFuerza('run specific knee iso push')));
check('un test que no es de fuerza no tiene articulación', grupoFuerza('CMJ') === null && grupoFuerza('Jurdan Test') === null);

// --- cómo queda el bloque dibujado ---
const items = cat.tests.filter((t) => !t.archived && (LAS_DOS.includes(mName(t)) || ['Fast Dynamic Strength', 'Reactive Strength'].includes(mName(t)))).map((t) => ({ t }));
const grupos = agrupaPorSub(items, (x) => x.t, { key: 'fuerza', mName, rank: (t) => t.id });
const nombres = grupos.map((g) => g.g);
check('el bloque ya NO enseña «Max Isometric Strength» ni «Heavy Dynamic Strength»', !nombres.some((n) => LAS_DOS.includes(n)), nombres.join(' · '));
check('enseña las cuatro articulaciones', ORDEN_GRUPOS_FUERZA.every((g) => nombres.includes(g)), nombres.join(' · '));
check('y en el orden pedido', nombres.filter((n) => ORDEN_GRUPOS_FUERZA.includes(n)).join(' · ') === 'Ankle · Knee · Hip · Groin', nombres.join(' · '));
// 10/12/2026 (corregido por el usuario): lo que queda de las dos manifestaciones unidas —el «ratio knee ÷ ankle», que es un pseudo-test sin
// articulación— va PEGADO a las articulaciones, entre Groin y Fast Dynamic Strength, no al final del bloque.
{
  const conRatio = [...items, { t: { id: 9999, name: 'ratio knee ÷ ankle', manifestationId: cat.tests.find((t) => t.name === 'Run-Specific Knee Iso-Push').manifestationId } }];
  const n2 = agrupaPorSub(conRatio, (x) => x.t, { key: 'fuerza', mName, rank: (t) => t.id }).map((g) => g.g);
  const iGroin = n2.indexOf('Groin'), iMax = n2.indexOf('Max Isometric Strength'), iFast = n2.indexOf('Fast Dynamic Strength');
  check('un test sin articulación conserva el nombre de su manifestación', iMax >= 0, n2.join(' · '));
  check('y sale entre Groin y Fast Dynamic Strength', iGroin >= 0 && iFast >= 0 && iGroin < iMax && iMax < iFast, n2.join(' · '));
  check('las cuatro articulaciones siguen delante de todo', n2.slice(0, 4).join(' · ') === 'Ankle · Knee · Hip · Groin', n2.join(' · '));
}
check('las demás manifestaciones del bloque siguen intactas', nombres.includes('Fast Dynamic Strength') && nombres.includes('Reactive Strength'), nombres.join(' · '));
check('ningún test se pierde ni se duplica al agrupar', grupos.reduce((a, g) => a + g.tests.length, 0) === items.length && new Set(grupos.flatMap((g) => g.tests.map((x) => x.t.id))).size === items.length);
const knee = grupos.find((g) => g.g === 'Knee').tests.map((x) => x.t.name);
check('dentro de una articulación manda el orden de la lista, no el del catálogo', knee.join('|') === GRUPOS_FUERZA.find(([g]) => g === 'Knee')[1].join('|'), knee.join('|'));
// Las otras dos pantallas no deben verse afectadas: la agrupación de NME y la normal siguen como estaban.
const nme = agrupaPorSub(cat.tests.filter((t) => ['Jurdan Test', 'Hip'].includes(mName(t))).map((t) => ({ t })), (x) => x.t, { key: 'nme', mName, rank: (t) => t.id });
check('el bloque NME no cambia: sigue agrupando por Flexibility / Range of Motion', nme.map((g) => g.g).every((g) => ['Flexibility', 'Range of Motion'].includes(g)), nme.map((g) => g.g).join(' · '));
const perim = agrupaPorSub(cat.tests.filter((t) => mName(t) === '').map((t) => ({ t })), (x) => x.t, { key: 'perimetros', mName, rank: (t) => t.id });
check('un bloque sin articulaciones se agrupa como siempre', perim.length <= 1);

console.log(failed ? `\n${failed} FALLO(S)` : '\nTodo correcto');
process.exit(failed ? 1 : 0);
