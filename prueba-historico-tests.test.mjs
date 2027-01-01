// prueba-historico-tests.test.mjs — las reglas de calendario de «Testing timeline» (29/12/2026).
//
// Lo que se prueba aquí es lo que no se ve a simple vista en la pantalla: que la ventana de doce meses rueda bien, que el año que queda partido
// se rotula para que no se confunda con los meses sueltos del mismo año, y que cada test cae en un solo periodo —el de su ÚLTIMA medición— y no
// en todos los que tocó. Datos sintéticos: la base real de Dani no se toca.

import { historicoDe, periodosDe, ultimaFechaPorTest, resumenSesiones, MESES_DETALLE } from './historico-tests.js';

let failed = 0;
const check = (n, ok, d = '') => { console.log(`${ok ? 'OK  ' : 'FAIL'} ${n}${ok || !d ? '' : ` → ${d}`}`); if (!ok) failed++; };

const catalogo = (tests, manifestations = []) => ({ tests, manifestations });
const T = (id, name, manifestationId = null, extra = {}) => ({ id, name, manifestationId, order: id, archived: false, ...extra });
const S = (testId, date, extra = {}) => ({ testId, date, status: 'valid', ...extra });

// ---------- los periodos ----------
{
  const p = periodosDe('2026-12-29', 2024);
  const meses = p.filter((x) => x.tipo === 'mes');
  check('salen exactamente doce meses', meses.length === MESES_DETALLE, `salen ${meses.length}`);
  check('el último mes es el mes en curso', meses[meses.length - 1].clave === '2026-12', meses[meses.length - 1].clave);
  check('el primer mes es once meses antes', meses[0].clave === '2026-01', meses[0].clave);
  check('lo más antiguo va arriba', p[0].clave === '2024' && p[p.length - 1].clave === '2026-12', `${p[0].clave} → ${p[p.length - 1].clave}`);
  check('si la ventana empieza en enero, ese año no repite fila', !p.some((x) => x.tipo === 'ano' && x.ano === 2026), p.filter((x) => x.tipo === 'ano').map((x) => x.clave).join(','));
  check('hay una fila por cada año anterior, vacío o no', p.filter((x) => x.tipo === 'ano').map((x) => x.clave).join(',') === '2024,2025');
}
{
  // El caso que hoy no se ve y mañana sí: la ventana arranca en mitad de año.
  const p = periodosDe('2027-03-15', 2024);
  const partido = p.find((x) => x.tipo === 'ano' && x.ano === 2026);
  check('el año partido existe', !!partido);
  check('el año partido dice qué meses abarca', partido?.etiqueta === '2026 (Jan–Mar)', partido?.etiqueta);
  check('el año partido va antes de los meses de ese mismo año', p.indexOf(partido) < p.findIndex((x) => x.clave === '2026-04'));
  check('el año partido solo llega hasta el mes anterior a la ventana', partido?.hastaMes === 3, String(partido?.hastaMes));
  check('la ventana cruza el cambio de año', p.some((x) => x.clave === '2026-04') && p.some((x) => x.clave === '2027-03'));
}
{
  const p = periodosDe('2026-12-29', null);
  check('sin registros no se inventan años', p.every((x) => x.tipo === 'mes'), p.map((x) => x.clave).join(','));
  check('una fecha mal formada no rompe nada', periodosDe('no-es-fecha', 2024).length === 0);
  check('un mes imposible no rompe nada', periodosDe('2026-13-01', 2024).length === 0);
}
{
  // Un jugador cuyo registro más antiguo es posterior al año que se le pase: la línea no puede empezar después de sus propios datos.
  const p = periodosDe('2026-12-29', 2019);
  check('la línea arranca en el año más antiguo que se le dé', p[0].clave === '2019', p[0].clave);
}

// ---------- la última fecha ----------
{
  const u = ultimaFechaPorTest([S(1, '2024-05-02'), S(1, '2026-03-11'), S(1, '2025-01-01'), S(2, '2026-07-20')]);
  check('se queda con la fecha más reciente de cada test', u.get(1) === '2026-03-11', u.get(1));
  check('cada test lleva la suya', u.get(2) === '2026-07-20', u.get(2));
  const ex = ultimaFechaPorTest([S(1, '2024-05-02'), S(1, '2026-03-11', { status: 'excluded' })]);
  check('una sesión excluida no cuenta como última medición', ex.get(1) === '2024-05-02', ex.get(1));
  const sinEstado = ultimaFechaPorTest([{ testId: 1, date: '2026-02-02' }]);
  check('una sesión sin estado cuenta como válida', sinEstado.get(1) === '2026-02-02', 'mismo criterio que el resto del dashboard');
  const mala = ultimaFechaPorTest([S(1, ''), S(1, '7 de marzo'), S(1, '2025-04-04')]);
  check('una fecha que no es ISO se ignora', mala.get(1) === '2025-04-04', mala.get(1));
}

// ---------- resumenSesiones: el mismo hecho agrupado por lo que haga falta (31/12/2026) ----------
//
// «Testing timeline» agrupa por test y Team-Wide por jugador. Es un solo recorrido: si fueran dos, un día uno filtraría las sesiones excluidas
// y el otro no, y las dos pantallas dirían cosas distintas del mismo dato.
{
  // Las sesiones NO llegan ordenadas, y la más antigua va en medio a propósito: si `primera` solo se fijara con la primera que se ve, esto pasaría
  // igual y la prueba no valdría de nada. Lo descubrí rompiendo el código y viendo que no saltaba.
  const ss = [
    S(7, '2026-07-04', { playerId: 1 }), S(7, '2026-11-20', { playerId: 1 }), S(7, '2026-03-01', { playerId: 1 }),
    S(7, '2026-05-05', { playerId: 2 }),
    S(9, '2026-09-09', { playerId: 1 }),
  ];
  const porJug = resumenSesiones(ss, (x) => x.playerId);
  check('agrupa por jugador y cuenta las veces', porJug.get(1)?.veces === 4 && porJug.get(2)?.veces === 1, JSON.stringify([...porJug]));
  check('da la última y la primera de cada grupo', porJug.get(1)?.ultima === '2026-11-20' && porJug.get(1)?.primera === '2026-03-01', JSON.stringify(porJug.get(1)));
  const porTest = resumenSesiones(ss, (x) => x.testId);
  check('la misma función agrupa por test sin tocarla', porTest.get(7)?.veces === 4 && porTest.get(9)?.veces === 1, JSON.stringify([...porTest]));
  check('y «ultimaFechaPorTest» sale de ella, no de un recorrido propio', ultimaFechaPorTest(ss).get(7) === '2026-11-20');

  const conExcluida = [...ss, S(7, '2026-12-31', { playerId: 1, status: 'excluded' })];
  check('una sesión excluida no cuenta ni como última ni en el recuento',
    resumenSesiones(conExcluida, (x) => x.playerId).get(1)?.veces === 4 && resumenSesiones(conExcluida, (x) => x.playerId).get(1)?.ultima === '2026-11-20');
  check('una fecha que no es ISO se ignora', resumenSesiones([...ss, S(7, 'ayer', { playerId: 1 })], (x) => x.playerId).get(1)?.veces === 4);
  check('una clave indefinida no crea un grupo fantasma', resumenSesiones(ss, (x) => x.noExiste).size === 0);
  check('sin sesiones devuelve un mapa vacío', resumenSesiones([], (x) => x.playerId).size === 0);
}

// ---------- el reparto ----------
{
  const cat = catalogo([T(1, 'CMJ', 10), T(2, 'Nordic', 20), T(3, 'Hop', 10), T(4, 'Sin estrenar', 20), T(5, 'Archivado', 10, { archived: true })],
    [{ id: 10, name: 'Fast Dynamic Strength', order: 1 }, { id: 20, name: 'Heavy Dynamic Strength', order: 2 }]);
  const h = historicoDe({ catalog: cat, sessions: [S(1, '2026-11-09'), S(1, '2024-01-05'), S(2, '2024-06-01'), S(3, '2026-11-30')], hoy: '2026-12-29' });

  check('un test archivado no cuenta en el total', h.total === 4, `total ${h.total}`);
  check('un test archivado no sale como pendiente', !h.nunca.some((g) => g.tests.some((t) => t.id === 5)));
  check('los hechos y los nunca suman el total', h.hechos.length + h.nuncaTotal === h.total, `${h.hechos.length}+${h.nuncaTotal} vs ${h.total}`);

  const nov = h.periodos.find((p) => p.clave === '2026-11');
  const y24 = h.periodos.find((p) => p.clave === '2024');
  check('el test va a su última medición, no a todas', nov.tests.some((x) => x.test.id === 1) && !y24.tests.some((x) => x.test.id === 1), 'CMJ solo en Nov 2026');
  check('cada test aparece una sola vez en toda la línea',
    h.periodos.flatMap((p) => p.tests.map((x) => x.test.id)).length === new Set(h.periodos.flatMap((p) => p.tests.map((x) => x.test.id))).size);
  check('un test antiguo se queda en su año', y24.tests.length === 1 && y24.tests[0].test.id === 2, y24.tests.map((x) => x.test.name).join(','));
  check('dentro de un periodo manda la fecha, de más nueva a más vieja', nov.tests[0].fecha === '2026-11-30', nov.tests.map((x) => x.fecha).join(','));
  check('los meses sin nada siguen saliendo', h.periodos.filter((p) => p.tipo === 'mes' && !p.tests.length).length > 0, 'un mes vacío también informa');

  check('el grupo «nunca» va por manifestación', h.nunca.length === 1 && h.nunca[0].nombre === 'Heavy Dynamic Strength', h.nunca.map((g) => g.nombre).join(','));
  check('un test sin estrenar en ningún jugador cuenta como pendiente', h.nunca[0].tests.some((t) => t.id === 4), 'decisión de Dani del 29/12/2026');
  check('los grupos siguen el orden del catálogo, no el alfabético',
    historicoDe({ catalog: cat, sessions: [], hoy: '2026-12-29' }).nunca.map((g) => g.nombre).join('|') === 'Fast Dynamic Strength|Heavy Dynamic Strength');
}
{
  const cat = catalogo([T(1, 'Suelto', null)], []);
  const h = historicoDe({ catalog: cat, sessions: [], hoy: '2026-12-29' });
  check('un test sin manifestación no se pierde', h.nunca.length === 1 && h.nunca[0].tests[0].id === 1, h.nunca.map((g) => g.nombre).join(','));
  check('y se agrupa con un nombre legible', h.nunca[0].nombre === 'No manifestation', h.nunca[0].nombre);
}
{
  const h = historicoDe({ catalog: catalogo([], []), sessions: [], hoy: '2026-12-29' });
  check('un catálogo vacío no rompe nada', h.total === 0 && h.nunca.length === 0 && h.hechos.length === 0);
}
{
  // Una medición anterior al primer periodo no debería existir —la línea arranca en la fecha más antigua del propio jugador—, pero si llegara
  // no puede desaparecer: la red del cálculo la mete en el periodo más antiguo.
  const cat = catalogo([T(1, 'Antiguo', 10)], [{ id: 10, name: 'X', order: 1 }]);
  const h = historicoDe({ catalog: cat, sessions: [S(1, '2019-08-01')], hoy: '2026-12-29' });
  check('ninguna medición se pierde por quedar fuera de la línea',
    h.periodos.flatMap((p) => p.tests).length === 1, `aparece ${h.periodos.flatMap((p) => p.tests).length} vez/veces`);
  check('la línea empieza en el año de esa medición', h.periodos[0].clave === '2019', h.periodos[0].clave);
}

console.log(failed ? `\n${failed} comprobaciones han fallado` : '\nTodas las comprobaciones han pasado');
process.exit(failed ? 1 : 0);
