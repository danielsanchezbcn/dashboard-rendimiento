// Una asimetría compara las dos piernas DE LA MISMA MEDICIÓN (20/12/2026).
// Hasta hoy, «Latest» cogía el último dato válido de cada lado por separado. Si la última sesión medía solo una pierna, se comparaba una pierna de
// junio con la otra de enero y el resultado se graduaba con Cohen como si fuera una asimetría del jugador. No lo es: es la diferencia entre dos días.
import { asimetriaDeBases, BASES_UNA_SESION, valorBase } from './evolucion.js';
import { buildReference } from './percentiles.js';

let failed = 0;
const check = (n, c, e = '') => { console.log(`${c ? 'OK  ' : 'FAIL'} ${n} ${e}`); if (!c) failed++; };

const v = { id: 7, name: 'JH', sides: 'LR', direction: 'higher', testId: 3, unit: 'cm' };
const base = (value, date, sessionId) => ({ value, date, sessionId });

{
  check('con los dos lados de la misma sesión hay asimetría',
    asimetriaDeBases(v, base(36, '2026-06-10', 2), base(33, '2026-06-10', 2), 'last').pct !== null);
  const d = asimetriaDeBases(v, base(36, '2026-06-10', 2), base(31, '2026-01-10', 1), 'last');
  check('con los lados de sesiones distintas NO se calcula asimetría', d.pct === null, JSON.stringify(d.pct));
  check('…y se dice por qué, con las dos fechas', /different sessions \(2026-06-10 \/ 2026-01-10\)/.test(d.reason ?? ''), d.reason ?? '');
  check('la regla se aplica a todas las bases de una sola medición', BASES_UNA_SESION.includes('last') && BASES_UNA_SESION.includes('first'));
  for (const b of ['pa', 'pb']) {
    check(`en «${b}» los dos lados son agregados de varias sesiones y la comparación se deja como estaba`,
      asimetriaDeBases(v, base(36, '2026-06-10', 2), base(31, '2026-01-10', 1), b).pct !== null);
  }
  check('sin uno de los dos lados no hay asimetría ni motivo que dar',
    asimetriaDeBases(v, base(36, '2026-06-10', 2), null, 'last').pct === null && asimetriaDeBases(v, base(36, '2026-06-10', 2), null, 'last').reason === null);
}

{
  // La referencia de plantilla tiene que estar hecha de asimetrías, no de diferencias entre dos días: el valor de cada jugador viaja con su sesión.
  const s = (id, playerId, date, vals) => ({ id, playerId, testId: 3, date, status: 'valid', values: { 7: vals } });
  const sessions = [s(1, 1, '2026-01-10', { L: 30, R: 31 }), s(2, 1, '2026-06-10', { L: 36 }), s(3, 2, '2026-06-10', { L: 40, R: 38 })];
  const players = { 1: { id: 1, name: 'A' }, 2: { id: 2, name: 'B' } };
  const ref = (sd) => buildReference({ sessions, variable: v, side: sd, players, basis: 'last' });
  const porLado = Object.fromEntries(['L', 'R'].map((sd) => [sd, new Map(ref(sd).map((e) => [e.playerId, e]))]));
  check('cada valor de la referencia lleva su sesión', ref('L').every((e) => e.sessionId !== undefined), JSON.stringify(ref('L')));
  check('el jugador cuya última sesión midió una sola pierna queda fuera de la referencia de asimetría',
    asimetriaDeBases(v, porLado.L.get(1), porLado.R.get(1), 'last').pct === null);
  check('y el que tiene las dos piernas del mismo día entra',
    Number.isFinite(asimetriaDeBases(v, porLado.L.get(2), porLado.R.get(2), 'last').pct));
  check('valorBase sigue devolviendo la sesión de la que sale el dato', Number.isFinite(valorBase(sessions.filter((x) => x.playerId === 1), v, 'L', 'last')?.sessionId));
}

console.log(failed ? `\n${failed} comprobaciones han fallado` : '\nTodas las comprobaciones han pasado');
process.exit(failed ? 1 : 0);
