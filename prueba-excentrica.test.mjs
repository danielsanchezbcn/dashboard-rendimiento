// prueba-excentrica.test.mjs (23/12/2026) — la puerta de validez de la fase excéntrica.
//
// Lo que hay que proteger aquí son las garantías que hacen que esto sea seguro de encender, porque todas fallan EN SILENCIO:
//   · que no se borre ni se altere ninguna sesión;
//   · que una repetición sin la medida de la puerta NUNCA se descarte (un dato que falta no es un dato malo);
//   · que el filtro sea por pierna, no por sesión: un salto puede clasificar por una y no por la otra;
//   · que solo caigan las variables de la fase excéntrica, y que la altura y lo concéntrico viajen intactos.
import * as EX from './excentrica.js';

let fails = 0;
const check = (n, ok, extra = '') => { console.log(`${ok ? 'OK  ' : 'FAIL'} ${n}${extra ? ' ' + extra : ''}`); if (!fails && !ok) {} if (!ok) fails++; };

const v = (id, name) => ({ id, name, testId: 1 });
const EPV = v(1, 'ECC PEAK VELOCITY');
const RFD = v(2, 'ECC DECEL RFD');
const IMP = v(3, 'ECC DECELERATION IMPULSE');
const JH = v(4, 'JH (imp-mom)');
const CON = v(5, 'CON IMPULSE');
const ASIM = v(6, 'ECC DECEL RFD ASYM');
const VARS = [EPV, RFD, IMP, JH, CON, ASIM];

{
  check('la velocidad pico excéntrica no se juzga a sí misma', !EX.esVariableExcentrica(EPV));
  check('el RFD de deceleración y el impulso excéntrico sí son de la fase excéntrica', EX.esVariableExcentrica(RFD) && EX.esVariableExcentrica(IMP));
  check('la altura y el impulso concéntrico no lo son', !EX.esVariableExcentrica(JH) && !EX.esVariableExcentrica(CON));
  check('una asimetría no entra: se calcula con las dos piernas y se trata aparte', !EX.esVariableExcentrica(ASIM));
  // 24/12/2026: el CMJ bilateral SÍ tiene puerta. La prueba anterior daba por buena una afirmación mía que era falsa —que ForceDecks ya no exportaba
  // su velocidad excéntrica—: la exportación del usuario la trae en las 481 sesiones. Cada objetivo es el que propone el artículo para su prueba.
  check('las dos pruebas tienen puerta, cada una con el objetivo que propone el artículo',
    EX.puertaDe({ name: 'SL CMJ' })?.sugeridoVel === 0.6 && EX.puertaDe({ name: 'CMJ' })?.sugeridoVel === 1.2);
  check('y un test cualquiera no tiene puerta', !EX.puertaDe({ name: 'Squat Jump' }));
}

const ses = (id, epv, extra = {}) => ({ id, testId: 1, values: { [EPV.id]: epv, [RFD.id]: { L: 100, R: 110 }, [JH.id]: { L: 20, R: 22 }, ...extra } });

{
  const s = ses(1, { L: 0.4, R: 0.8 });
  check('con el umbral apagado no se juzga nada', EX.clasifica(s, EPV, 'L', 0) && EX.clasifica(s, EPV, 'L', null));
  check('por debajo del umbral no clasifica', EX.clasifica(s, EPV, 'L', 0.6) === false);
  check('por encima sí', EX.clasifica(s, EPV, 'R', 0.6) === true);
  check('justo en el umbral clasifica, igual que en la regla de cambio real', EX.clasifica(ses(2, { L: 0.6 }), EPV, 'L', 0.6) === true);
  check('sin medida de la puerta, clasifica: un dato que falta no es un dato malo', EX.clasifica(ses(3, {}), EPV, 'L', 0.6) === true);
}

{
  const entrada = [ses(1, { L: 0.4, R: 0.8 }), ses(2, { L: 0.9, R: 0.9 })];
  const copiaOriginal = JSON.stringify(entrada);
  const out = EX.sesionesFiltradas(entrada, { variablePuerta: EPV, variables: VARS, umbral: 0.6 });
  check('NO se toca ni una sesión de la entrada', JSON.stringify(entrada) === copiaOriginal);
  check('no se pierde ninguna sesión: se filtran lecturas, no saltos', out.length === entrada.length);
  check('cae la lectura excéntrica de la pierna que no clasifica', out[0].values[RFD.id].L === undefined);
  check('la otra pierna del mismo salto se queda', out[0].values[RFD.id].R === 110);
  check('la altura del salto que no clasificó viaja intacta', out[0].values[JH.id].L === 20);
  check('el salto que clasifica entero no se toca', out[1] === entrada[1]);
}

{
  const sesiones = [ses(1, { L: 0.4, R: 0.8 }), ses(2, { L: 0.9, R: 0.3 }), ses(3, {})];
  const r = EX.recuento(sesiones, { variablePuerta: EPV, variables: VARS, umbral: 0.6 });
  check('el recuento cuenta lecturas por pierna, no sesiones', r.total === 6, JSON.stringify(r));
  check('cuenta las que se caerían', r.fuera === 2, JSON.stringify(r));
  check('cuenta aparte las que no tienen medida de la puerta', r.sinMedida === 2, JSON.stringify(r));
  check('dentro + fuera = total', r.dentro + r.fuera === r.total);
  const apagado = EX.recuento(sesiones, { variablePuerta: EPV, variables: VARS, umbral: 0 });
  check('con el umbral apagado no se cae ninguna', apagado.fuera === 0);
}

// La garantía que de verdad importa: la puerta solo puede mover las bandas de Cohen
// de las variables excéntricas, y con el umbral apagado no puede mover ninguna.
{
  const { asimetriaCohen } = await import('./percentiles.js');
  // `players` va indexado por id, como lo pasan las pantallas (Object.fromEntries), no como lista
  const ids = [1, 2, 3, 4, 5, 6];
  const jugadores = Object.fromEntries(ids.map((id) => [id, { id }]));
  // una sesión válida de verdad: jugador, fecha y estado, que es lo que mira la referencia de plantilla
  const sesion = (playerId, epv, rfd) => ({ id: playerId, playerId, testId: 1, date: '2026-11-0' + playerId, status: 'valid',
    values: { [EPV.id]: epv, [RFD.id]: rfd, [JH.id]: { L: 20, R: 22 } } });
  const sesiones = [
    sesion(1, { L: 0.30, R: 0.90 }, { L: 40, R: 110 }),   // bajó despacio con la izquierda: su asimetría enorme no es capacidad
    ...ids.slice(1).map((id) => sesion(id, { L: 0.90, R: 0.92 }, { L: 100, R: 100 + id * 3 })),
  ];
  const comun = { sessions: sesiones, players: jugadores, basis: 'pa', minN: 2 };
  const puerta = { variablePuerta: EPV, variables: VARS, umbral: 0.6 };
  const sin = asimetriaCohen({ ...comun, variable: RFD });
  const apagada = asimetriaCohen({ ...comun, variable: RFD, puerta: { ...puerta, umbral: 0 } });
  const abierta = asimetriaCohen({ ...comun, variable: RFD, puerta });
  check('la muestra sin puerta tiene a todos los jugadores', sin.n === ids.length, JSON.stringify({ n: sin.n }));
  check('con el umbral apagado las bandas no se mueven', JSON.stringify(sin) === JSON.stringify(apagada));
  check('con el umbral encendido cae de la muestra el jugador que no frenó', abierta.n === ids.length - 1, JSON.stringify({ sin: sin.n, abierta: abierta.n }));
  check('y al caer, la dispersión de la plantilla se estrecha', abierta.bandas.sd < sin.bandas.sd,
    JSON.stringify({ sin: sin.bandas.sd, abierta: abierta.bandas.sd }));
  const alturaSin = asimetriaCohen({ ...comun, variable: JH });
  const alturaCon = asimetriaCohen({ ...comun, variable: JH, puerta });
  check('la altura del salto no es excéntrica: la puerta no la toca', JSON.stringify(alturaSin) === JSON.stringify(alturaCon));
}

console.log(fails ? `\n${fails} fallo(s)` : '\nTodo correcto');
process.exit(fails ? 1 : 0);
