// prueba-salud-datos.test.mjs — qué datos están moviendo el listón de todos (28/12/2026).
//
// El grado de asimetría sale de la media + SD de la plantilla, que es la convención de Daniel Cohen. Esa convención es sensible a un valor
// extremo por construcción, y en la base real del 27/12/2026 ya lo estaba: un único registro de 3.232.000 en `MEAN ACTIVE STIFFNESS` subía el
// umbral HIGH de esa variable de 101.599 a 370.211, con lo que ningún jugador podía salir marcado nunca en ella.
//
// Lo que más se protege aquí es lo que el módulo NO debe hacer: señalar asimetrías. Una asimetría real y grande está lejísimos de su mediana por
// definición, así que un detector ingenuo pediría borrar el mejor hallazgo de la base.
import { valoresSospechosos, sesionesDuplicadas, variablesSinCriterio, paresDuplicados, sesionesIncompletas, esMagnitud, FACTOR_SOSPECHA, MIN_DATOS, HABITUAL } from './salud-datos.js';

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

// ---------- Dos variables que darán la misma asimetría ----------
//
// Sustituye a las dos reglas que el código llegó a tener para elegir entre la absoluta y la relativa. No elige: avisa. La decisión es del usuario,
// en el catálogo, y esta comprobación solo le enseña dónde su configuración produce la misma cifra dos veces.
{
  const t2 = [{ id: 7, name: 'Knee Iso-Push' }];
  const absV = { id: 70, testId: 7, name: 'Peak Force', sides: 'LR', archived: false };
  const relV = { id: 71, testId: 7, name: 'Relative Peak Force (BW)', sides: 'LR', archived: false, kind: 'derived', formula: { op: 'REL_BW', operands: [70] } };

  const r = paresDuplicados({ variables: [absV, relV], tests: t2 });
  check('con las dos activas, avisa del par', r.length === 1 && r[0].absoluta === 'Peak Force' && r[0].relativa.startsWith('Relative'), JSON.stringify(r));

  check('si el usuario excluye la absoluta, no hay duplicado y no avisa',
    paresDuplicados({ variables: [{ ...absV, excluirAsimetrias: true }, relV], tests: t2 }).length === 0);
  check('si excluye la relativa, tampoco',
    paresDuplicados({ variables: [absV, { ...relV, excluirAsimetrias: true }], tests: t2 }).length === 0);
  check('una variable archivada no cuenta', paresDuplicados({ variables: [{ ...absV, archived: true }, relV], tests: t2 }).length === 0);
  // Una relativa suelta, sin la absoluta de la que sale, no es un duplicado de nada.
  check('una relativa sin su absoluta no avisa', paresDuplicados({ variables: [relV], tests: t2 }).length === 0);
  // Los tests de carga externa quedan fuera: ahí solo se lista el %BW por decisión del usuario, así que no puede haber duplicado.
  const carga = [{ id: 8, name: 'Leg Press 8RM' }];
  const kg = { id: 80, testId: 8, name: 'Carga máxima (kg)', sides: 'LR', archived: false };
  const bw = { id: 81, testId: 8, name: '%BW', sides: 'LR', archived: false, kind: 'derived', formula: { op: 'REL_BW', operands: [80] } };
  check('en un test de carga externa no avisa: ahí solo se lista el %BW', paresDuplicados({ variables: [kg, bw], tests: carga }).length === 0);
}

// ---------- sesiones a las que les falta una variable que el resto de ese test sí trae (29/12/2026) ----------
{
  const vs = [{ id: 1, name: 'A', archived: false }, { id: 2, name: 'B', archived: false }, { id: 3, name: 'C', archived: false }];
  const ts = [{ id: 7, name: 'SL CMJ' }];
  // 25 sesiones: todas con A y B; la del 2026-12-02 sin B.
  const ss = [];
  for (let i = 0; i < 25; i++) {
    const vals = { 1: { L: 1, R: 1 }, 2: { L: 2, R: 2 } };
    const fecha = `2026-11-${String((i % 28) + 1).padStart(2, '0')}`;
    ss.push({ id: 100 + i, playerId: i, testId: 7, date: fecha, status: 'valid', values: vals });
  }
  const mala = { id: 999, playerId: 36, testId: 7, date: '2026-12-02', status: 'valid', values: { 1: { L: 1, R: 1 } } };
  const r = sesionesIncompletas({ tests: ts, variables: vs, sessions: [...ss, mala] });
  check('salta la sesión a la que le falta una variable que casi todas traen', r.length === 1 && r[0].id === 999, `${r.length} marcadas`);
  check('dice qué variable falta, por su nombre', r[0]?.faltan.length === 1 && r[0].faltan[0].nombre === 'B', JSON.stringify(r[0]?.faltan));
  check('no marca las sesiones completas', !r.some((x) => x.id !== 999));

  // Una variable que se añadió tarde: solo está en 3 de 26, así que no se le puede reprochar a las otras 23 que no la traigan.
  const tarde = [...ss, mala].map((x, i) => (i < 3 ? { ...x, values: { ...x.values, 3: { L: 3, R: 3 } } } : x));
  const r2 = sesionesIncompletas({ tests: ts, variables: vs, sessions: tarde });
  check('una variable añadida a mitad de temporada no convierte en incompletas a las sesiones viejas',
    r2.every((x) => !x.faltan.some((f) => f.nombre === 'C')), JSON.stringify(r2.map((x) => x.faltan.map((f) => f.nombre))));

  check('un test con pocas sesiones no se juzga', sesionesIncompletas({ tests: ts, variables: vs, sessions: [...ss.slice(0, 5), mala] }).length === 0, `el mínimo son ${MIN_DATOS}`);
  check('una sesión excluida no se marca ni cuenta para el umbral', sesionesIncompletas({ tests: ts, variables: vs, sessions: [...ss, { ...mala, status: 'excluded' }] }).length === 0);
  const arch = vs.map((v) => (v.id === 2 ? { ...v, archived: true } : v));
  check('una variable archivada no se echa de menos', sesionesIncompletas({ tests: ts, variables: arch, sessions: [...ss, mala] }).length === 0);
  check(`el umbral de «variable habitual» está declarado y es ${Math.round(HABITUAL * 100)} %`, HABITUAL === 0.9);
}

check(`el factor de sospecha es ${FACTOR_SOSPECHA}× la mediana y está declarado, no escondido en el código`, FACTOR_SOSPECHA === 5);

console.log(failed ? `\n${failed} comprobaciones han fallado` : '\nTodas las comprobaciones han pasado');
process.exit(failed ? 1 : 0);
