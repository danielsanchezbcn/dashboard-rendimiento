// prueba-salud-datos.test.mjs — qué datos están moviendo el listón de todos (28/12/2026).
//
// El grado de asimetría sale de la media + SD de la plantilla, que es la convención de Daniel Cohen. Esa convención es sensible a un valor
// extremo por construcción, y en la base real del 27/12/2026 ya lo estaba: un único registro de 3.232.000 en `MEAN ACTIVE STIFFNESS` subía el
// umbral HIGH de esa variable de 101.599 a 370.211, con lo que ningún jugador podía salir marcado nunca en ella.
//
// Lo que más se protege aquí es lo que el módulo NO debe hacer: señalar asimetrías. Una asimetría real y grande está lejísimos de su mediana por
// definición, así que un detector ingenuo pediría borrar el mejor hallazgo de la base.
import { valoresSospechosos, sesionesDuplicadas, variablesSinCriterio, esMagnitud, FACTOR_SOSPECHA, MIN_DATOS } from './salud-datos.js';

let failed = 0;
const check = (n, ok, d = '') => { console.log(`${ok ? 'OK  ' : 'FAIL'} ${n}${ok || !d ? '' : ` → ${d}`}`); if (!ok) failed++; };

const tests = [{ id: 1, name: 'DL Hop Test' }, { id: 2, name: 'CMJ' }];
const V = (id, name, extra = {}) => ({ id, testId: 1, name, unit: 'N/m', sides: 'single', direction: 'higher', archived: false, ...extra });
const stiff = V(10, 'MEAN ACTIVE STIFFNESS');
const asim = V(11, 'CON IMPULSE ASYMMETRY', { unit: '%', direction: null });
const sinDir = V(12, 'DROP LANDING', { direction: null, escala: null });
const variables = [stiff, asim, sinDir];
const ses = (id, playerId, testId, vals, extra = {}) => ({ id, playerId, testId, date: '2026-11-01', values: vals, status: 'valid', ...extra });

// 30 jugadores alrededor de 50.000 y UNO con 3.000.000: el caso real, en pequeño.
const base = Array.from({ length: 30 }, (_, i) => ses(i + 1, i + 1, 1, { 10: { S: 48000 + i * 200 } }));
const conRaro = [...base, ses(99, 99, 1, { 10: { S: 3000000 } })];

// ---------- Encuentra el valor que mueve el listón ----------
{
  const r = valoresSospechosos({ variables, tests, sessions: conRaro });
  check('encuentra el valor extremo', r.length === 1 && r[0].valor === 3000000, JSON.stringify(r.map((x) => x.valor)));
  check('dice cuántas veces la mediana es', r[0].veces > 50, String(r[0]?.veces));
  check('y dice a cuánto quedaría el umbral HIGH sin él, que es la frase con la que se decide',
    r[0].umbrales.alta > r[0].umbrales.altaSin * 2, `${r[0]?.umbrales.alta} vs ${r[0]?.umbrales.altaSin}`);
  check('nombra al jugador y la fecha, para poder ir a la sesión', r[0].playerId === 99 && r[0].fecha === '2026-11-01');
  check('sin el valor extremo no señala nada', valoresSospechosos({ variables, tests, sessions: base }).length === 0);
}

// ---------- LO QUE NO DEBE HACER: señalar una asimetría ----------
//
// Una asimetría tiene la mediana cerca de cero, así que una real de 50 % aparece a decenas de veces la mediana. Si este módulo la listara, estaría
// sugiriendo excluir exactamente lo que el dashboard existe para encontrar.
{
  const conAsim = [
    ...Array.from({ length: 30 }, (_, i) => ses(i + 1, i + 1, 1, { 11: { S: 1 + (i % 3) } })),
    ses(99, 99, 1, { 11: { S: 57 } }),      // una asimetría enorme, y REAL
  ];
  const r = valoresSospechosos({ variables, tests, sessions: conAsim });
  check('NUNCA señala una asimetría, por lejos que esté de su mediana', r.length === 0, JSON.stringify(r.map((x) => `${x.variable}=${x.valor}`)));
  check('y la regla que lo impide es explícita', !esMagnitud(asim) && esMagnitud(stiff));
  check('una variable en % tampoco entra', !esMagnitud(V(13, 'ALGO', { unit: '%' })));
  check('ni una archivada', !esMagnitud(V(14, 'ALGO', { archived: true })));
}

// ---------- Prudencia: con pocos datos no se opina ----------
{
  const pocos = [...Array.from({ length: MIN_DATOS - 2 }, (_, i) => ses(i + 1, i + 1, 1, { 10: { S: 48000 } })), ses(99, 99, 1, { 10: { S: 3000000 } })];
  check(`con menos de ${MIN_DATOS} datos no se señala nada: la mediana aún no es un punto de comparación`,
    valoresSospechosos({ variables, tests, sessions: pocos }).length === 0);
  // Las sesiones excluidas o sintéticas no cuentan: el usuario ya dijo que esa no vale, y marcarla otra vez sería ruido.
  check('una sesión ya excluida no se vuelve a señalar',
    valoresSospechosos({ variables, tests, sessions: [...base, ses(99, 99, 1, { 10: { S: 3000000 } }, { status: 'excluded' })] }).length === 0);
  check('ni una sintética, que no es un dato del usuario',
    valoresSospechosos({ variables, tests, sessions: [...base, ses(99, 99, 1, { 10: { S: 3000000 } }, { synthetic: 1 })] }).length === 0);
}

// ---------- Orden: primero lo que más mueve el listón ----------
{
  const dos = [...base, ses(98, 98, 1, { 10: { S: 300000 } }), ses(99, 99, 1, { 10: { S: 3000000 } })];
  const r = valoresSospechosos({ variables, tests, sessions: dos });
  check('el que más mueve el umbral va primero, que es lo que más urge mirar', r[0].valor === 3000000, JSON.stringify(r.map((x) => x.valor)));
}

// ---------- Sesiones duplicadas ----------
{
  const d = sesionesDuplicadas({ tests, sessions: [ses(1, 7, 1, {}), ses(2, 7, 1, {}), ses(3, 8, 1, {})] });
  check('encuentra el mismo jugador, test y día repetido', d.length === 1 && d[0].playerId === 7 && d[0].n === 2, JSON.stringify(d));
  check('y no confunde a dos jugadores distintos del mismo día', d.every((x) => x.playerId === 7));
  check('ni dos tests distintos del mismo jugador y día',
    sesionesDuplicadas({ tests, sessions: [ses(1, 7, 1, {}), ses(2, 7, 2, {})] }).length === 0);
}

// ---------- Variables con datos que no se pueden graduar ----------
{
  const s = [ses(1, 1, 1, { 12: { L: 3, R: 4 } })];
  const r = variablesSinCriterio({ variables, tests, sessions: s });
  check('señala la variable sin dirección ni escala que SÍ tiene datos', r.length === 1 && r[0].variableId === 12, JSON.stringify(r));
  check('una sin datos no se señala: no estorba a nadie', variablesSinCriterio({ variables, tests, sessions: [] }).length === 0);
  // D50 (7/11/2026): en una asimetría con signo un «mejor» no tiene sentido, así que no llevar dirección es lo correcto.
  check('una asimetría sin dirección NO se señala: es lo correcto por decisión del usuario',
    variablesSinCriterio({ variables, tests, sessions: [ses(1, 1, 1, { 11: { S: 5 } })] }).length === 0);
  // Las de escala propia (rango articular 0-3, impingement, dorsiflexión) se juzgan con su criterio clínico.
  check('una con escala propia tampoco: tiene su propio criterio',
    variablesSinCriterio({ variables: [...variables, V(15, 'HIP FLEXION', { direction: null, escala: 'rom03' })], tests, sessions: [ses(1, 1, 1, { 15: { L: 2, R: 1 } })] }).length === 0);
}

check(`el factor de sospecha es ${FACTOR_SOSPECHA}× la mediana y está declarado, no escondido en el código`, FACTOR_SOSPECHA === 5);

console.log(failed ? `\n${failed} comprobaciones han fallado` : '\nTodas las comprobaciones han pasado');
process.exit(failed ? 1 : 0);
