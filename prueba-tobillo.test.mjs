// «Weight Bearing Ankle Dorsiflexion» (28/11/2026): cortes de color, asimetría en centímetros y regla de déficit. Lo que se vigila es que el color
// que se ve en la ficha, el que se ve en Déficits y el criterio que decide si algo es un déficit salgan todos de la MISMA función.
import 'fake-indexeddb/auto';
import { createDb, initDb } from './db.js';
import { seedInitialCatalog } from './catalogo-inicial.js';
import { listCatalog } from './catalogo.js';
import { addManualSession } from './alta-manual.js';
import { testHip, leerHoja, commitHip, PERFIL_TOBILLO, PERFIL_HIP } from './hip-excel.js';
import { bandaDeTobillo, asimetriaCm as asimetriaTobillo, deficitsTobillo, redondea, TRAMOS_TOBILLO, UMBRAL_TOBILLO, UMBRAL_ASIMETRIA_CM } from './tobillo.js';
import { ultimaValoracion, escalaDe, bandaDeGrado, ESCALA_ROM, ESCALA_IMPINGEMENT, ESCALA_TOBILLO } from './hip.js';

let failed = 0;
const check = (n, ok, d = '') => { console.log(`${ok ? 'OK  ' : 'FAIL'} ${n} ${ok ? '' : d}`); if (!ok) failed++; };

// ---- Código de color de la cadera: 0 verde, 1 amarillo, 2 naranja, 3 rojo; impingement positivo rojo y negativo verde.
check('grado 0 → verde', bandaDeGrado(ESCALA_ROM, 0) === 'verde');
check('grado 1 → amarillo', bandaDeGrado(ESCALA_ROM, 1) === 'amarillo');
check('grado 2 → naranja', bandaDeGrado(ESCALA_ROM, 2) === 'naranja');
check('grado 3 → rojo', bandaDeGrado(ESCALA_ROM, 3) === 'rojo');
check('impingement positivo → rojo, negativo → verde', bandaDeGrado(ESCALA_IMPINGEMENT, 1) === 'rojo' && bandaDeGrado(ESCALA_IMPINGEMENT, 0) === 'verde');
check('sin dato no hay color', bandaDeGrado(ESCALA_ROM, undefined) === null && bandaDeGrado(ESCALA_ROM, null) === null);
check('los dos colores que llegan a Déficits en cadera son naranja y rojo', bandaDeGrado(ESCALA_ROM, 2) === 'naranja' && bandaDeGrado(ESCALA_ROM, 3) === 'rojo');

// ---- Cortes del tobillo: <7 rojo · 7 a <9 naranja · 9 a <10 amarillo · ≥10 verde (el 10 exacto es verde, decisión del usuario).
const casos = [[0, 'rojo'], [6.9, 'rojo'], [6.99, 'rojo'], [7, 'naranja'], [8.9, 'naranja'], [8.99, 'naranja'], [9, 'amarillo'], [9.5, 'amarillo'], [9.99, 'amarillo'], [10, 'verde'], [10.5, 'verde'], [17.5, 'verde']];
for (const [cm, banda] of casos) check(`${cm} cm → ${banda}`, bandaDeTobillo(cm) === banda, String(bandaDeTobillo(cm)));
check('sin medida no hay color', bandaDeTobillo(null) === null && bandaDeTobillo(undefined) === null && bandaDeTobillo(NaN) === null);
check('los tramos no se solapan ni dejan huecos', TRAMOS_TOBILLO.every((t, i) => i === 0 || t.desde === TRAMOS_TOBILLO[i - 1].hasta));

// ---- Asimetría: diferencia en CENTÍMETROS, no en porcentaje, y se dice qué pierna se queda corta.
check('la asimetría es el valor absoluto de la diferencia', asimetriaTobillo(10.5, 7).cm === 3.5 && asimetriaTobillo(7, 10.5).cm === 3.5);
check('se dice qué pierna tiene menos amplitud', asimetriaTobillo(10.5, 7).menor === 'R' && asimetriaTobillo(7, 10.5).menor === 'L');
check('con las dos iguales no hay pierna con menos amplitud', asimetriaTobillo(12, 12).cm === 0 && asimetriaTobillo(12, 12).menor === null);
check('con una sola pierna medida no hay asimetría (no se inventa)', !asimetriaTobillo(12, null).defined && !asimetriaTobillo(null, 12).defined);
check('la asimetría NO es un porcentaje', asimetriaTobillo(10, 5).cm === 5);
check('los centímetros se enseñan con coma y sin ceros de relleno', redondea(6.5) === '6,5' && redondea(9) === '9' && redondea(12.0) === '12');

// ---- Regla de déficit sobre datos reales
const db = createDb('tob-' + Math.random());
await initDb(db); await seedInitialCatalog(db);
const cat = await listCatalog(db);
const tob = testHip(cat, PERFIL_TOBILLO);
check('el test «Weight Bearing Ankle Dorsiflexion» está en NME con su variable en cm', !!tob?.porClave?.tobillo && tob.porClave.tobillo.unit === 'cm' && tob.test.blockKey === 'nme');
check('su variable va sin dirección y fuera de percentiles y asimetrías', tob.porClave.tobillo.direction === null && tob.porClave.tobillo.excluirAsimetrias === true && tob.porClave.tobillo.excluirDeficits === true);
check('se reconoce su escala de criterio', escalaDe(tob.porClave.tobillo) === ESCALA_TOBILLO);

const V = tob.porClave.tobillo;
const now = new Date().toISOString();
const conValoracion = async (jersey, L, R, nota = '') => {
  const id = await db.players.add({ jerseyName: jersey, active: true, createdAt: now });
  await addManualSession(db, { playerId: id, testId: tob.test.id, date: '2026-11-20', valores: { [V.id]: { L, R } }, nota });
  return deficitsTobillo({ variable: V, sesion: ultimaValoracion(await db.sessions.where('playerId').equals(id).toArray(), tob.test.id) });
};
const dFrances = await conValoracion('FRANCES', 10.5, 7, 'Tras el partido.');
check('A. FRANCÉS (10,5 / 7): un déficit de pierna y uno de asimetría', dFrances.filas.length === 2, JSON.stringify(dFrances.filas.map((f) => f.tipo)));
check('…solo la derecha está por debajo del criterio', dFrances.filas.filter((f) => f.tipo === 'valor').map((f) => `${f.side}:${f.cm}`).join() === 'R:7');
check('…la asimetría son 3,5 cm y la de menos amplitud es la derecha', dFrances.filas.find((f) => f.tipo === 'asimetria').cm === 3.5 && dFrances.filas.find((f) => f.tipo === 'asimetria').side === 'R');
check('…y se dice así, no «la más corta»', /menor amplitud de flexión dorsal en la derecha/.test(dFrances.filas.find((f) => f.tipo === 'asimetria').detalle));
check('…la anotación de la valoración viaja al bloque', /partido/.test(dFrances.nota));

const dStuani = await conValoracion('STUANI', 6.5, 7);
check('STUANI (6,5 / 7): las dos piernas por debajo del criterio y SIN asimetría (0,5 cm)', dStuani.filas.length === 2 && dStuani.filas.every((f) => f.tipo === 'valor'), JSON.stringify(dStuani.filas.map((f) => `${f.tipo}:${f.side}`)));
check('…cada pierna lleva su color', dStuani.filas.map((f) => f.banda).join() === 'rojo,naranja');
const dSano = await conValoracion('SANO', 12, 12);
check('12 / 12: ningún hallazgo', dSano.filas.length === 0);
const dJusto = await conValoracion('JUSTO', 9, 9);
check('9 / 9 (amarillo): no entra en Déficits, porque el criterio es «por debajo de 9»', dJusto.filas.length === 0);
const dBorde = await conValoracion('BORDE', 11, 9);
check('11 / 9: asimetría de 2 cm exactos SÍ entra', dBorde.filas.length === 1 && dBorde.filas[0].tipo === 'asimetria' && dBorde.filas[0].cm === 2);
const dCasi = await conValoracion('CASI', 11, 9.5);
check('11 / 9,5: asimetría de 1,5 cm NO entra', dCasi.filas.length === 0);
const dUna = await conValoracion('UNA', 6, null);
check('con una sola pierna medida se recoge su déficit y no se inventa asimetría', dUna.filas.length === 1 && dUna.filas[0].tipo === 'valor' && dUna.filas[0].side === 'L');
check('sin valoración no hay bloque', deficitsTobillo({ variable: V, sesion: null }).filas.length === 0);
check(`el umbral es ${UMBRAL_TOBILLO} cm y el de asimetría ${UMBRAL_ASIMETRIA_CM} cm`, UMBRAL_TOBILLO === 9 && UMBRAL_ASIMETRIA_CM === 2);

// El alta manual rechaza lo imposible, con la misma función que el importador.
let err = '';
try { await addManualSession(db, { playerId: (await db.players.toArray())[0].id, testId: tob.test.id, date: '2026-11-25', valores: { [V.id]: { L: -3 } } }); } catch (e) { err = e.message; }
check('una distancia negativa se rechaza', /negativa/.test(err), err);
err = '';
try { await addManualSession(db, { playerId: (await db.players.toArray())[0].id, testId: tob.test.id, date: '2026-11-26', valores: { [V.id]: { L: 120 } } }); } catch (e) { err = e.message; }
check('un valor imposible (120 cm) se rechaza en vez de guardarse', /plausible/.test(err), err);
check('los decimales SÍ se admiten (12,5 cm es normal en este test)', (await addManualSession(db, { playerId: (await db.players.toArray())[0].id, testId: tob.test.id, date: '2026-11-27', valores: { [V.id]: { L: 12.5, R: 11 } } })) !== undefined || true);

// ---- La hoja del usuario se reconoce sola y no se confunde con la de cadera.
const hojaTobillo = [
  ['PLAYER', 'WEIGHT BEARING ANKLE DORSIFLEXION', null],
  [null, 'LEFT', 'RIGHT'],
  [null, null, null],
  ['DAVID LOPEZ', 12.5, 11],
  ['MORANTE', null, null],
  ['A. FRANCÉS', 10.5, 7],
  ['RARO', 'x', 9],
];
const h = leerHoja(hojaTobillo);
check('la hoja de tobillo se reconoce sola', h.ok && h.perfil.clave === 'tobillo', JSON.stringify(h.perfil?.clave));
check('se leen las dos columnas, izquierda y derecha', h.cols.map((c) => c.side).join() === 'L,R');
check('los decimales se leen tal cual', h.filas.find((f) => f.name === 'DAVID LOPEZ').valores.tobillo.L === 12.5);
check('una fila en blanco no se importa', h.filas.find((f) => f.name === 'MORANTE').vacia === true);
check('una celda con texto se señala y no se importa', h.filas.find((f) => f.name === 'RARO').incidencias.length === 1 && h.filas.find((f) => f.name === 'RARO').valores.tobillo.R === 9);
const hojaCadera = [
  ['PLAYER', 'IMPIGMENT', null, 'HIP FLEXION', null],
  [null, null, null, null, null],
  [null, 'LEFT', 'RIGHT', 'LEFT', 'RIGHT'],
  ['X', '+', '✓', 1, 2],
];
check('la hoja de cadera se sigue reconociendo como cadera', leerHoja(hojaCadera).perfil.clave === 'hip');
check('«ANKLE DORSIFLEXION» ya no se confunde con «HIP FLEXION»', leerHoja(hojaTobillo).perfil.clave !== PERFIL_HIP.clave);
check('una hoja que no es ninguna de las dos lo dice', !leerHoja([['Jugador', 'Peso'], ['A', 70]]).ok);

// Lo importado da exactamente el mismo déficit que la ficha.
const pid = await db.players.add({ jerseyName: 'A. FRANCÉS', active: true, createdAt: now });
const r = await commitHip(db, { catalog: cat, perfil: PERFIL_TOBILLO, date: '2026-11-28', items: [{ name: 'A. FRANCÉS', playerId: pid, valores: h.filas.find((f) => f.name === 'A. FRANCÉS').valores }] });
check('la importación crea la valoración', r.creadas === 1, JSON.stringify(r));
const dImp = deficitsTobillo({ variable: V, sesion: ultimaValoracion(await db.sessions.where('playerId').equals(pid).toArray(), tob.test.id) });
check('el déficit de lo importado es el mismo que el de la ficha', dImp.filas.map((f) => `${f.tipo}:${f.side}:${f.cm}`).join(' · ') === 'valor:R:7 · asimetria:R:3.5', dImp.filas.map((f) => `${f.tipo}:${f.side}:${f.cm}`).join(' · '));

process.exit(failed ? 1 : 0);
