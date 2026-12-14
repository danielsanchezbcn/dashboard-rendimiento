// Rejilla «All variables» del bloque longitudinal (14/12/2026). Lo que se protege aquí no es el dibujo, sino el contrato que lo hace fiable:
// el gráfico grande y cada miniatura salen de la MISMA función, `calculoVariable`, así que no pueden contar cosas distintas de la misma variable.
// Antes el cálculo vivía suelto dentro del componente; con la rejilla habría que ejecutarlo N veces, y escribirlo dos veces es el error que este
// proyecto ya ha pagado otras veces. Estas comprobaciones fijan: misma entrada → mismo resultado, los filtros mandan en todas, y los lados.
import { calculoVariable } from './pages-evolucion.js';

let failed = 0;
const check = (name, cond, extra = '') => { console.log(`${cond ? 'OK  ' : 'FAIL'} ${name} ${extra}`); if (!cond) failed++; };

const test = { id: 1, name: 'CMJ' };
const vJh = { id: 10, testId: 1, name: 'JH (imp-mom)', unit: 'cm', sides: 'S', direction: 'higher' };
const vImp = { id: 11, testId: 1, name: 'CON IMPULSE 100ms PER LIMB', unit: 'N s', sides: 'LR', direction: 'higher' };
const catalog = { variables: [vJh, vImp], tests: [test] };
const ses = (id, date, jh, l, r, extra = {}) => ({ id, testId: 1, playerId: 7, date, time: '10:00', status: 'ok', protocolId: null,
  values: { 10: { S: jh }, 11: { L: l, R: r } }, ...extra });
const sessions = [ses(1, '2026-01-10', 30, 95, 101), ses(2, '2026-02-10', 32, 97, 99), ses(3, '2026-03-10', 29, 92, 104), ses(4, '2026-04-10', 34, 99, 100)];
const base = { sessions, catalog, test, refData: null, playerId: 7, positionId: null, posNombre: undefined, chosen: ['p50'] };
const f = { from: null, to: null, protocolId: undefined };

const a = calculoVariable({ ...base, variable: vJh, f });
const b = calculoVariable({ ...base, variable: vJh, f });
check('la misma variable con las mismas entradas da el mismo eje', a.yMin === b.yMin && a.yMax === b.yMax, `${a.yMin}..${a.yMax}`);
check('y la misma serie', JSON.stringify(a.series) === JSON.stringify(b.series));
check('devuelve lo que la pantalla desempaqueta', ['sides', 'series', 'stats', 'srcVar', 'ctx', 'opts', 'refLines', 'yMin', 'yMax'].every((k) => k in a), Object.keys(a).join(','));

check('una variable de un solo valor tiene un lado', a.sides.join() === 'S', a.sides.join());
check('y lee sus cuatro sesiones', a.series.S.valid.length === 4, String(a.series.S.valid.length));

const lr = calculoVariable({ ...base, variable: vImp, f });
check('una variable por piernas tiene dos lados', lr.sides.join() === 'L,R', lr.sides.join());
check('con sus dos series completas', lr.series.L.valid.length === 4 && lr.series.R.valid.length === 4);

// El filtro de fechas es el MISMO objeto `f` para todas las miniaturas: cambiarlo tiene que mover todos los paneles, no solo el grande.
const corto = { from: '2026-02-01', to: null, protocolId: undefined };
const aCorto = calculoVariable({ ...base, variable: vJh, f: corto });
const lrCorto = calculoVariable({ ...base, variable: vImp, f: corto });
check('un filtro de fechas recorta la variable de un valor', aCorto.series.S.valid.length === 3, String(aCorto.series.S.valid.length));
check('y recorta igual la de dos piernas', lrCorto.series.L.valid.length === 3, String(lrCorto.series.L.valid.length));

// Las referencias marcadas mandan en todas las miniaturas por igual: sin Personal Average marcado no se dibuja esa línea.
const conPa = calculoVariable({ ...base, variable: vJh, f, chosen: ['p50', 'paS'] });
check('sin marcar Personal Average no sale su línea', !a.refLines.some((r) => r.k === 'paS'), a.refLines.map((r) => r.k).join());
check('al marcarlo, sale', conPa.refLines.some((r) => r.k === 'paS'), conPa.refLines.map((r) => r.k).join());
check('y su valor es el promedio personal del periodo', Math.abs(conPa.refLines.find((r) => r.k === 'paS').value - 31.25) < 1e-9,
  String(conPa.refLines.find((r) => r.k === 'paS').value));

// Sin referencias de plantilla (refData nulo) el eje sigue definido: una miniatura nunca se queda sin escala.
check('el eje está definido aunque no haya datos de plantilla', Number.isFinite(a.yMin) && Number.isFinite(a.yMax) && a.yMax > a.yMin, `${a.yMin}..${a.yMax}`);
check('y el eje abarca los valores del jugador', a.yMin <= 29 && a.yMax >= 34, `${a.yMin}..${a.yMax}`);

// Con datos de plantilla (`refData`) se recorre la rama que calcula las referencias de La Liga: la que se saltaba la prueba cuando refData era nulo,
// y por la que se coló un `player.id` en una función que ya no tiene `player` (14/12/2026). Basta con que no reviente y devuelva el eje.
{
  const otros = [8, 9, 10].flatMap((pid) => sessions.map((x, i) => ({ ...x, id: x.id + pid * 10 + i, playerId: pid })));
  const refData = { sessions: [...sessions, ...otros], players: [7, 8, 9, 10].map((id) => ({ id, name: 'J' + id })), records: [], positions: [], minN: 2 };
  let err = null, out = null;
  try { out = calculoVariable({ ...base, variable: vJh, f, refData }); } catch (e) { err = e.message; }
  check('con datos de plantilla el cálculo no revienta', err === null, String(err));
  check('y sigue devolviendo eje y series', !!out && Number.isFinite(out.yMin) && out.series.S.valid.length === 4, err ? '' : `${out?.yMin}..${out?.yMax}`);
}

console.log(failed ? `\n${failed} comprobaciones han fallado` : '\nTodas las comprobaciones han pasado');
process.exit(failed ? 1 : 0);
