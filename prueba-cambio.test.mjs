// Cambio respecto a la sesión anterior en la escala del test (20/12/2026).
// Lo que hay que proteger: que no se llame «mejora» a un movimiento que el test no es capaz de detectar, y que «mejor» dependa de la dirección de
// la variable y no del signo del número (en tiempo de contacto, bajar es mejorar).
import { clasificarCambio, mdcDe, resumenCambios, CLAVE_RUIDO } from './cambio.js';
import { compareTest } from './comparativa.js';
import { ruidoPorColumna } from './ruido.js';

let failed = 0;
const check = (n, c, e = '') => { console.log(`${c ? 'OK  ' : 'FAIL'} ${n} ${e}`); if (!c) failed++; };

{
  // Dirección: «más es mejor» frente a «menos es mejor», con el mismo número.
  const sube = { previo: 30, actual: 36, mdc: 2 };
  check('con «más es mejor», subir es mejorar', clasificarCambio({ ...sube, direction: 'higher' }).estado === 'mejora');
  check('con «menos es mejor», ese mismo aumento es empeorar', clasificarCambio({ ...sube, direction: 'lower' }).estado === 'empeora');
  check('bajar con «menos es mejor» es mejorar', clasificarCambio({ previo: 36, actual: 30, direction: 'lower', mdc: 2 }).estado === 'mejora');
  check('sin dirección no se afirma ni mejora ni empeora', clasificarCambio({ ...sube, direction: null }).estado === 'sin-direccion');
}

{
  // El umbral: por debajo del mínimo detectable no se afirma nada, aunque el número se haya movido y la dirección se conozca.
  const c = clasificarCambio({ previo: 30, actual: 31, direction: 'higher', mdc: 3 });
  check('un cambio por debajo del mínimo detectable queda en «ruido»', c.estado === 'ruido', c.estado);
  check('…pero el número del cambio se conserva para el texto', c.delta === 1 && Math.abs(c.pct - 3.333) < 0.01, `${c.delta} / ${c.pct}`);
  check('justo en el umbral ya cuenta como mejora', clasificarCambio({ previo: 30, actual: 33, direction: 'higher', mdc: 3 }).estado === 'mejora');
  check('un cambio por encima del umbral sí cuenta', clasificarCambio({ previo: 30, actual: 34, direction: 'higher', mdc: 3 }).estado === 'mejora');
  check('dos valores idénticos nunca son mejora', clasificarCambio({ previo: 30, actual: 30, direction: 'higher', mdc: null }).estado === 'ruido');
}

{
  // Sin estimación de ruido el cambio se enseña, pero marcado como no comprobado: es la diferencia entre «no ha mejorado» y «no lo sabemos».
  const c = clasificarCambio({ previo: 30, actual: 30.1, direction: 'higher', mdc: null });
  check('sin margen conocido, el cambio se clasifica igualmente', c.estado === 'mejora', c.estado);
  check('…y queda marcado como no verificado', c.verificado === false && c.mdc === null);
  check('con margen conocido queda marcado como verificado', clasificarCambio({ previo: 30, actual: 40, direction: 'higher', mdc: 3 }).verificado === true);
  check('sin valor previo no hay clasificación', clasificarCambio({ previo: null, actual: 30, direction: 'higher' }) === null);
  check('sin valor actual tampoco', clasificarCambio({ previo: 30, actual: undefined, direction: 'higher' }) === null);
}

{
  // La sesión anterior sale de `compareTest` en modo «Latest», con los mismos filtros que el valor que se enseña: si se buscara aparte, sería «la
  // anterior» de otro conjunto de sesiones.
  const variable = { id: 7, sides: 'S', direction: 'higher' };
  const players = { 1: { id: 1, name: 'A', dorsal: 1 }, 2: { id: 2, name: 'B', dorsal: 2 } };
  const ses = (id, playerId, date, v) => ({ id, playerId, testId: 3, date, status: 'valid', values: { 7: { S: v } } });
  const sessions = [ses(1, 1, '2026-01-10', 30), ses(2, 1, '2026-03-10', 34), ses(3, 1, '2026-06-10', 40), ses(4, 2, '2026-05-01', 25)];
  const res = compareTest({ sessions, variable, players, histories: {}, positions: [], mode: 'last', agrupar: false });
  const filas = res.groups.flatMap((g) => g.rows);
  const f1 = filas.find((r) => r.playerId === 1), f2 = filas.find((r) => r.playerId === 2);
  check('se enseña la última sesión', f1.cells.S.value === 40 && f1.cells.S.date === '2026-06-10');
  check('y el previo es la sesión INMEDIATAMENTE anterior, no la primera', f1.prev.S.value === 34 && f1.prev.S.date === '2026-03-10', JSON.stringify(f1.prev));
  check('un jugador con una sola sesión no tiene previo', f2.prev === null, JSON.stringify(f2.prev));
  const fuera = compareTest({ sessions, variable, players, histories: {}, positions: [], mode: 'last', from: '2026-05-01', agrupar: false });
  check('el previo respeta el filtro de fechas de la pantalla',
    fuera.groups.flatMap((g) => g.rows).find((r) => r.playerId === 1).prev === null);
  for (const m of ['pa', 'pb']) {
    const r = compareTest({ sessions, variable, players, histories: {}, positions: [], mode: m, agrupar: false }).groups.flatMap((g) => g.rows)[0];
    check(`en modo «${m}» no se inventa un previo`, r.prev === undefined, JSON.stringify(r.prev));
  }
}

{
  // El umbral se lee del mapa de ruido por test, variable y lado: un lado puede tener margen y el otro no.
  const ruido = new Map([[CLAVE_RUIDO(3, 7, 'L'), { mdc95: 2.5 }], [CLAVE_RUIDO(3, 7, 'R'), { mdc95: null }]]);
  check('se lee el mínimo detectable de ese lado', mdcDe(ruido, 3, 7, 'L') === 2.5);
  check('un lado sin estimación devuelve null', mdcDe(ruido, 3, 7, 'R') === null);
  check('una variable que no está en el mapa devuelve null', mdcDe(ruido, 3, 99, 'L') === null);
  check('sin mapa no revienta', mdcDe(null, 3, 7, 'L') === null);
}

{
  // El ruido se calcula sobre las sesiones de la plantilla; con pocas parejas no hay estimación, y entonces no se afirma que nada esté comprobado.
  const pocas = [{ id: 1, playerId: 1, testId: 3, date: '2026-01-10', status: 'valid', values: { 7: { S: 30 } } },
    { id: 2, playerId: 1, testId: 3, date: '2026-01-12', status: 'valid', values: { 7: { S: 31 } } }];
  check('con dos sesiones no hay suelo de ruido que valga', mdcDe(ruidoPorColumna(pocas, {}), 3, 7, 'S') === null);
}

{
  const cs = [{ estado: 'mejora', verificado: true }, { estado: 'mejora', verificado: false }, { estado: 'empeora', verificado: true },
    { estado: 'ruido', verificado: true }, { estado: 'sin-direccion', verificado: false }];
  const r = resumenCambios(cs, 4);
  check('el recuento del pie separa cada caso', r.mejora === 2 && r.empeora === 1 && r.ruido === 1 && r['sin-direccion'] === 1 && r.sinAnterior === 4, JSON.stringify(r));
  check('y cuenta aparte los cambios sin margen conocido', r.sinMargen === 2, String(r.sinMargen));
}

console.log(failed ? `\n${failed} comprobaciones han fallado` : '\nTodas las comprobaciones han pasado');
process.exit(failed ? 1 : 0);
