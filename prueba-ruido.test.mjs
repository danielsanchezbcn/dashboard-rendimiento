// prueba-ruido.test.mjs — el suelo de ruido (5/12/2026).
// Las cuentas se comprueban contra números calculados A MANO, no contra lo que devuelve el propio código: una prueba que solo dice «sigue dando
// lo mismo que ayer» no detecta que la fórmula esté mal desde el principio, que es justo el riesgo aquí.
import * as R from './ruido.js';

let failed = 0;
const check = (name, cond, extra = '') => { console.log(`${cond ? 'OK  ' : 'FAIL'} ${name} ${extra}`); if (!cond) failed++; };
const cerca = (a, b, tol = 1e-9) => Number.isFinite(a) && Math.abs(a - b) <= tol;

// ---------- Desviación típica (muestral, n−1) ----------
check('desviación típica de [2,4,4,4,5,5,7,9] = 2.1380899...', cerca(R.desviacion([2, 4, 4, 4, 5, 5, 7, 9]), 2.138089935299395, 1e-12), String(R.desviacion([2, 4, 4, 4, 5, 5, 7, 9])));
check('con menos de dos valores no hay desviación', R.desviacion([5]) === null && R.desviacion([]) === null);

// ---------- Error típico ----------
{
  // Diferencias: +2, −2, +2, −2 → media 0, desviación muestral = sqrt(16/3) = 2.3094...; te = eso / √2 = 1.63299...
  const pares = [[10, 12], [10, 8], [20, 22], [20, 18]];
  const e = R.errorTipico(pares);
  check('error típico = desviación de las diferencias ÷ √2', cerca(e.te, Math.sqrt(16 / 3) / Math.SQRT2, 1e-12), String(e.te));
  check('la media es la de los puntos medios de cada pareja', cerca(e.media, 15, 1e-12), String(e.media));
  check('n cuenta las parejas completas', e.n === 4);
}
{
  // Si no cambia nada entre las dos medidas, el aparato no baila.
  const e = R.errorTipico([[10, 10], [20, 20], [30, 30]]);
  check('sin variación, error típico cero', e.te === 0, String(e.te));
  check('sin variación, CV cero', cerca(e.cv, 0, 1e-12), String(e.cv));
}
{
  // El CV se calcula sobre logaritmos: un error que crece con el valor da el MISMO CV en escalas distintas.
  const chico = R.errorTipico([[10, 11], [10, 9.09090909090909], [20, 22], [20, 18.1818181818182]]);
  const grande = R.errorTipico([[100, 110], [100, 90.9090909090909], [200, 220], [200, 181.818181818182]]);
  check('el CV no depende de la escala (por eso va en logaritmos)', cerca(chico.cv, grande.cv, 1e-6), `${chico.cv} vs ${grande.cv}`);
  check('el error típico en unidades SÍ depende de la escala', grande.te > chico.te * 5, `${chico.te} vs ${grande.te}`);
}
{
  // Con valores negativos (una asimetría con signo) el CV no tiene sentido y no se inventa.
  const e = R.errorTipico([[-5, 3], [2, -4], [8, 1], [-1, -6]]);
  check('con valores negativos no se devuelve CV', e.cv === null && Number.isFinite(e.te), JSON.stringify({ cv: e.cv, te: e.te }));
}
check('con una sola pareja no hay error típico', R.errorTipico([[1, 2]]).te === null);
check('las parejas incompletas no cuentan', R.errorTipico([[1, 2], [3, null], [5, 6], [NaN, 8]]).n === 2);

// ---------- Los derivados ----------
check('MDC95 = error típico × 1,96 × √2', cerca(R.mdc95(10), 10 * 1.96 * Math.SQRT2, 1e-12), String(R.mdc95(10)));
check('margen de una medida suelta = error típico × 1,96', cerca(R.margen(10), 19.6, 1e-12), String(R.margen(10)));
check('el MDC95 es mayor que el margen de una medida (dos medidas, dos errores)', R.mdc95(10) > R.margen(10));
check('SWC = 0,2 × desviación entre jugadores', cerca(R.swcDe([10, 12, 14, 16, 18, 20, 22, 24]), 0.2 * R.desviacion([10, 12, 14, 16, 18, 20, 22, 24]), 1e-12));
check('con pocos jugadores no se calcula el SWC', R.swcDe([10, 12, 14]) === null);

// ---------- Las lecturas ----------
check('una asimetría más pequeña que el margen queda dentro del ruido', R.dentroDelRuido(11, 9.5) === true, `margen ${R.margen(9.5)}`);
check('una asimetría mayor que el margen se distingue de cero', R.dentroDelRuido(25, 9.5) === false);
check('el signo da igual: lo que cuenta es el tamaño', R.dentroDelRuido(-11, 9.5) === true && R.dentroDelRuido(-25, 9.5) === false);
// Esto importa: «no se sabe» NO es «no hay problema». Sin error típico medido no se puede afirmar nada.
check('sin error típico medido devuelve «no se sabe», no «no»', R.dentroDelRuido(11, null) === null && R.dentroDelRuido(11, undefined) === null);
check('un cambio mayor que el MDC95 es real', R.cambioReal(10, 50, 10) === true, String(R.mdc95(10)));
check('un cambio menor que el MDC95 no se distingue del baile', R.cambioReal(10, 15, 10) === false);
check('sin error típico, un cambio no se puede juzgar', R.cambioReal(10, 50, null) === null);

// ---------- Calidad del test ----------
{
  const buena = R.calidad(1, 2), justa = R.calidad(3, 2), mala = R.calidad(10, 2);
  check('si baila menos que el cambio que importa, sirve para seguir a un jugador', buena.clave === 'buena', JSON.stringify(buena));
  check('si baila algo más, es justa', justa.clave === 'justa', JSON.stringify(justa));
  check('si baila mucho más, solo sirve para comparar entre jugadores', mala.clave === 'mala', JSON.stringify(mala));
  // El límite exacto cae del lado MEJOR: razón 1 es «buena», razón 2 es «justa». Es el mismo criterio que ya usan las bandas de Cohen.
  check('el límite exacto cae del lado bueno',
    R.calidad(2, 2).clave === 'buena' && R.calidad(4, 2).clave === 'justa' && R.calidad(4.001, 2).clave === 'mala',
    JSON.stringify([R.calidad(2, 2).clave, R.calidad(4, 2).clave, R.calidad(4.001, 2).clave]));
  check('sin SWC no se juzga la calidad', R.calidad(1, null) === null && R.calidad(1, 0) === null);
}

// ---------- Las parejas ----------
{
  const s = (playerId, testId, date, values, status = 'valid') => ({ playerId, testId, date, values, status });
  const ses = [
    s(1, 7, '2026-01-01', { 10: { S: 100 } }),
    s(1, 7, '2026-01-05', { 10: { S: 104 } }),   // 4 días: entra
    s(1, 7, '2026-02-20', { 10: { S: 110 } }),   // 46 días: fuera
    s(2, 7, '2026-01-01', { 10: { S: 200 } }),
    s(2, 7, '2026-01-03', { 10: { S: 196 } }),   // 2 días: entra
    s(2, 9, '2026-01-01', { 10: { S: 50 } }),    // otro test
    s(2, 9, '2026-01-02', { 10: { S: 52 } }),
    s(3, 7, '2026-01-01', { 10: { S: 300 } }, 'excluded'),
    s(3, 7, '2026-01-02', { 10: { S: 999 } }),   // la pareja arranca de una excluida: no cuenta
  ];
  const p7 = R.parejasCercanas(ses, { ventana: 7 });
  check('empareja solo sesiones cercanas del mismo jugador y el mismo test', p7.length === 3, JSON.stringify(p7.map((x) => x.dias)));
  check('una sesión excluida no entra en el cálculo del ruido', !p7.some((x) => x.antes.playerId === 3 || x.despues.playerId === 3));
  check('la ventana se respeta', R.parejasCercanas(ses, { ventana: 60 }).length === 4, String(R.parejasCercanas(ses, { ventana: 60 }).length));
  check('se puede acotar a un test', R.parejasCercanas(ses, { ventana: 7, testId: 9 }).length === 1);
}

// ---------- El cuadro por columnas ----------
{
  // 12 jugadores, dos sesiones cada uno a 3 días, con un baile conocido de ±3 alrededor de valores distintos.
  const ses = [];
  for (let p = 1; p <= 12; p++) {
    ses.push({ playerId: p, testId: 7, date: '2026-01-01', status: 'valid', values: { 10: { S: 100 + p * 5 }, 11: { S: 2 } } });
    ses.push({ playerId: p, testId: 7, date: '2026-01-04', status: 'valid', values: { 10: { S: 100 + p * 5 + (p % 2 ? 3 : -3) }, 11: { S: 2 } } });
  }
  const r = R.ruidoPorColumna(ses, { ventana: 7 });
  const c = r.get(R.claveRuido(7, 10, 'S'));
  check('el cuadro trae una entrada por columna, con sus parejas', !!c && c.n === 12, JSON.stringify(c && { n: c.n, te: c.te }));
  check('el error típico sale del baile sembrado', cerca(c.te, R.desviacion(Array.from({ length: 12 }, (_, i) => (i % 2 ? 3 : -3))) / Math.SQRT2, 1e-9), String(c.te));
  check('el SWC sale de la dispersión entre jugadores', Number.isFinite(c.swc) && c.nEntre === 12, JSON.stringify({ swc: c.swc, nEntre: c.nEntre }));
  check('una columna que no se mueve tiene error típico cero', r.get(R.claveRuido(7, 11, 'S'))?.te === 0);
  // Y la salvaguarda que de verdad importa: con pocas parejas NO se publica un suelo de ruido.
  const pocas = R.ruidoPorColumna(ses.slice(0, 8), { ventana: 7 });
  check('con menos de 10 parejas no se publica ningún suelo de ruido', pocas.size === 0, String(pocas.size));
}

// ---------- Valores calculados, no guardados ----------
{
  // Doce jugadores, dos sesiones a 3 días. La pierna izquierda baila ±4 y la derecha baila LO MISMO Y EN EL MISMO SENTIDO (un día malo lo es para
  // las dos). La asimetría, por tanto, NO se mueve: su error típico tiene que salir ~0. Es exactamente el caso que demuestra por qué no se puede
  // deducir el ruido de la asimetría a partir del de cada pierna por separado.
  const ses = [];
  for (let p = 1; p <= 12; p++) {
    const d = p % 2 ? 4 : -4;
    ses.push({ playerId: p, testId: 7, date: '2026-01-01', status: 'valid', values: { 10: { L: 100, R: 110 } } });
    ses.push({ playerId: p, testId: 7, date: '2026-01-04', status: 'valid', values: { 10: { L: 100 + d, R: 110 * (1 + d / 100) } } });
  }
  const asim = (s) => { const c = s.values?.[10]; if (!c) return null; const { L, R } = c; return Math.max(L, R) ? ((R - L) / Math.max(L, R)) * 100 : null; };
  const r = R.ruidoDerivado(ses, { valorDe: asim, ventana: 7 });
  check('se puede medir el ruido de un valor CALCULADO, no guardado', !!r && r.n === 12, JSON.stringify(r && { n: r.n, te: r.te }));
  check('si las dos piernas bailan a la vez, la asimetría casi no baila', r.te < 0.5, `te de la asimetría = ${r.te}`);
  // Y el contraste: si bailan en sentidos opuestos, la asimetría baila MUCHO.
  const ses2 = [];
  for (let p = 1; p <= 12; p++) {
    const d = p % 2 ? 4 : -4;
    ses2.push({ playerId: p, testId: 7, date: '2026-01-01', status: 'valid', values: { 10: { L: 100, R: 110 } } });
    ses2.push({ playerId: p, testId: 7, date: '2026-01-04', status: 'valid', values: { 10: { L: 100 + d, R: 110 - d } } });
  }
  const r2 = R.ruidoDerivado(ses2, { valorDe: asim, ventana: 7 });
  check('si bailan en sentidos opuestos, la asimetría baila mucho más', r2.te > r.te * 5, `${r.te} frente a ${r2.te}`);
  check('con pocas parejas tampoco se publica un valor derivado', R.ruidoDerivado(ses.slice(0, 10), { valorDe: asim, ventana: 7 }) === null);
}

// ---------- La ventana manda sobre el cálculo ----------
{
  // Mismo jugador, tres sesiones: a 2 días (baile pequeño) y a 20 (cambio grande). Con ventana corta solo entra la primera pareja.
  const ses = [];
  for (let p = 1; p <= 12; p++) {
    ses.push({ playerId: p, testId: 7, date: '2026-03-01', status: 'valid', values: { 10: { S: 100 } } });
    ses.push({ playerId: p, testId: 7, date: '2026-03-03', status: 'valid', values: { 10: { S: 100 + (p % 2 ? 1 : -1) } } });
    ses.push({ playerId: p, testId: 7, date: '2026-03-23', status: 'valid', values: { 10: { S: 100 + (p % 2 ? 20 : -20) } } });
  }
  const corta = R.ruidoPorColumna(ses, { ventana: 3 }).get(R.claveRuido(7, 10, 'S'));
  const larga = R.ruidoPorColumna(ses, { ventana: 30 }).get(R.claveRuido(7, 10, 'S'));
  check('con ventana corta entran menos parejas', corta.n === 12 && larga.n === 24, JSON.stringify({ corta: corta.n, larga: larga.n }));
  check('ampliar la ventana infla el baile, porque se cuela cambio real', larga.te > corta.te * 5, `${corta.te} frente a ${larga.te}`);
  check('ampliar la ventana nunca da menos parejas', larga.n >= corta.n);
}

// ---------- El suelo de ruido llegando a las pantallas (16/12/2026, pedido del usuario) ----------
// Lo que se protege no son las cuentas (ya estaban probadas) sino las dos reglas de uso: el margen sale de las parejas de TODA la plantilla, y
// cuando no hay parejas suficientes NO se dice nada —ni «ruido» ni «cambio real»—, porque un hueco es honesto y una etiqueta inventada no.
{
  const ses = (id, playerId, fecha, l, r) => ({ id, playerId, testId: 1, date: fecha, status: 'valid', values: { 7: { L: l, R: r } } });
  // Seis jugadores con dos sesiones próximas cada uno: 6 parejas, por debajo del mínimo de 10.
  const pocas = [];
  for (let p = 1; p <= 6; p++) pocas.push(ses(p * 2 - 1, p, '2026-03-02', 100 + p, 90 + p), ses(p * 2, p, '2026-03-05', 102 + p, 89 + p));
  check('con pocas parejas no hay margen para esa columna', R.ruidoPorColumna(pocas, {}).size === 0, String(R.ruidoPorColumna(pocas, {}).size));

  const muchas = [];
  // Las diferencias tienen que variar entre jugadores: si todas fueran idénticas el error típico sería 0 y no habría nada que medir.
  const salto = [1.4, -0.8, 2.3, 0.2, -1.7, 3.1, -0.4, 1.9, -2.2, 0.9, 2.6, -1.1, 0.5, -0.3];
  for (let p = 1; p <= 14; p++) muchas.push(ses(p * 2 - 1, p, '2026-03-02', 100 + p, 90 + p), ses(p * 2, p, '2026-03-05', 100 + p + salto[p - 1], 90 + p - salto[p - 1] / 2));
  const mapa = R.ruidoPorColumna(muchas, {});
  check('con parejas de toda la plantilla sí lo hay', mapa.size === 2, String(mapa.size));
  const izq = mapa.get('1.7.L');
  check('la clave es test.variable.lado', !!izq, [...mapa.keys()].join(', '));
  check('el margen es 1,96 veces el error típico', Math.abs(izq.margen - izq.te * 1.96) < 1e-9, String(izq.margen));
  check('y junta a los 14 jugadores, no solo a uno', izq.n === 14, String(izq.n));

  // El ruido de la asimetría se mide sobre la propia asimetría, no sobre un lado.
  const asim = R.ruidoDerivado(muchas, { testId: 1,
    valorDe: (s) => { const c = s.values[7]; return ((c.R - c.L) / Math.max(c.L, c.R)) * 100; } });
  check('la asimetría tiene su propio margen', !!asim && Number.isFinite(asim.margen), JSON.stringify(asim && { n: asim.n, margen: asim.margen }));
  check('…y no es el mismo que el de un lado', Math.abs(asim.margen - izq.margen) > 1e-9, `${asim.margen} vs ${izq.margen}`);

  // Las dos lecturas que se enseñan.
  check('un cambio menor que el MDC95 no es un cambio real', R.cambioReal(100, 100 + R.mdc95(izq.te) * 0.5, izq.te) === false);
  check('uno mayor sí lo es', R.cambioReal(100, 100 + R.mdc95(izq.te) * 1.5, izq.te) === true);
  check('sin error típico no se opina', R.cambioReal(100, 140, null) === null && R.dentroDelRuido(3, null) === null);
  check('una asimetría menor que el margen queda dentro del ruido', R.dentroDelRuido(izq.margen * 0.5, izq.te) === true);
  check('y una mayor, fuera', R.dentroDelRuido(izq.margen * 1.5, izq.te) === false);
}

{
  // 20/12/2026: dos formas de hacer el mismo test no son repeticiones de la misma medición. Si se emparejan, la diferencia entre protocolos se
  // cuenta como error de medición, el margen sale inflado y el dashboard deja de llamar «mejora» a cambios que sí lo eran.
  const s = (id, date, protocolId, v) => ({ id, playerId: 1, testId: 3, protocolId, date, status: 'valid', values: { 7: { S: v } } });
  const mezcla = [s(1, '2026-01-10', 1, 30), s(2, '2026-01-12', 2, 42), s(3, '2026-01-14', 1, 31)];
  const parejas = R.parejasCercanas(mezcla, {});
  check('las sesiones de protocolos distintos no se emparejan',
    parejas.every((x) => (x.antes.protocolId ?? null) === (x.despues.protocolId ?? null)),
    JSON.stringify(parejas.map((x) => [x.antes.protocolId, x.despues.protocolId])));
  check('dentro de un protocolo sí se emparejan, aunque haya otra sesión en medio',
    parejas.length === 1 && parejas[0].antes.id === 1 && parejas[0].despues.id === 3, JSON.stringify(parejas.map((x) => [x.antes.id, x.despues.id])));
  const sinProt = [s(1, '2026-01-10', null, 30), s(2, '2026-01-12', null, 31)];
  check('sin protocolos declarados todo sigue como antes', R.parejasCercanas(sinProt, {}).length === 1);
}

{
  // 20/12/2026 (decisión del usuario): alcanzar el mínimo detectable YA cuenta como cambio real. Antes había que superarlo, y la escala del test
  // —que llevaba su propia cuenta— decía lo contrario justo en ese valor. Una sola regla, y el borde decidido.
  const te = 1;
  const d = R.mdc95(te);
  check('justo en el mínimo detectable, el cambio cuenta como real', R.cambioReal(0, d, te) === true, String(d));
  check('un pelo por debajo, no', R.cambioReal(0, d * 0.999, te) === false);
  check('da igual el signo del cambio', R.cambioReal(0, -d, te) === true);
  check('sin error típico la respuesta es «no se sabe», que no es «no»', R.cambioReal(10, 99, null) === null);
}


console.log(failed ? `FALLOS: ${failed}` : 'TODO OK');
process.exit(failed ? 1 : 0);
