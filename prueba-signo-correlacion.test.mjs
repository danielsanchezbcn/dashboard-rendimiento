// El signo de una correlación, en términos de rendimiento (21/12/2026, a petición del usuario).
// El caso que lo destapó: RSI y tiempo de contracción salían con correlación NEGATIVA. Es cierto mirando los números en bruto —más tiempo de
// contracción, menos RSI— pero no es lo que esa matriz tiene que contestar, que es si quien está bien en una suele estarlo en la otra. En una
// variable donde menos es mejor hay que invertir el signo. Spearman trabaja con rangos, así que eso es EXACTAMENTE lo mismo que correlacionar los
// percentiles de rendimiento: la magnitud no cambia, solo el signo.
import { matrizCorrelaciones, signoRendimiento, tieneDireccion } from './teamwide.js';
import { crossSectional } from './asociaciones.js';

let failed = 0;
const check = (n, c, e = '') => { console.log(`${c ? 'OK  ' : 'FAIL'} ${n} ${e}`); if (!c) failed++; };

const vAlto = { id: 1, name: 'rsi mod', direction: 'higher', sides: 'S', testId: 3 };
const vBajo = { id: 2, name: 'contraction time', direction: 'lower', sides: 'S', testId: 3 };
const vSin = { id: 3, name: 'depth', direction: null, sides: 'S', testId: 3 };
const col = (v) => ({ key: `3.${v.id}.S`, test: { id: 3, name: 'cmj' }, variable: v, side: 'S' });

{
  check('en «más es mejor» el signo no se toca', signoRendimiento(col(vAlto)) === 1);
  check('en «menos es mejor» el signo se invierte', signoRendimiento(col(vBajo)) === -1);
  check('sin dirección no se puede girar', !tieneDireccion(col(vSin)) && signoRendimiento(col(vSin)) === 1);
}

{
  // Doce jugadores: cuanto más RSI, menos tiempo de contracción. En bruto es una relación negativa perfecta; en rendimiento es positiva perfecta.
  const n = 12;
  const players = {}; const histories = {}; const sessions = [];
  for (let i = 1; i <= n; i++) {
    players[i] = { id: i, name: `J${i}`, dorsal: i, status: 'active' };
    sessions.push({ id: i, playerId: i, testId: 3, date: '2026-05-10', status: 'valid',
      values: { 1: { S: 0.3 + i * 0.02 }, 2: { S: 900 - i * 10 }, 3: { S: -30 - i } } });
  }
  const m = (a, b) => matrizCorrelaciones({ sessions, players, histories, filas: [col(a)], columnas: [col(b)], basis: 'last', minN: 5 }).celdas[0][0];

  const rsiVsTiempo = m(vAlto, vBajo);
  check('RSI con tiempo de contracción sale POSITIVO: quien es bueno en uno lo es en el otro',
    rsiVsTiempo.r > 0.99, String(rsiVsTiempo.r));
  check('…y el intervalo de confianza se gira con él, no se queda al revés',
    !rsiVsTiempo.ci || (rsiVsTiempo.ci[0] <= rsiVsTiempo.r && rsiVsTiempo.r <= rsiVsTiempo.ci[1]), JSON.stringify(rsiVsTiempo.ci));
  check('la magnitud es la misma que en bruto: solo cambia el signo', Math.abs(Math.abs(rsiVsTiempo.r) - 1) < 1e-9);

  // Con ruido hay intervalo de confianza, y también tiene que salir girado.
  const t2 = sessions[1].values[2].S; sessions[1].values[2].S = sessions[8].values[2].S; sessions[8].values[2].S = t2;
  const conRuido = m(vAlto, vBajo);
  check('con relación imperfecta el intervalo existe y queda del lado del signo girado',
    conRuido.r > 0 && Array.isArray(conRuido.ci) && conRuido.ci[0] <= conRuido.r && conRuido.r <= conRuido.ci[1],
    JSON.stringify({ r: conRuido.r, ci: conRuido.ci }));

  const dosBajos = m(vBajo, { ...vBajo, id: 2 });
  check('dos variables donde menos es mejor se leen entre ellas sin girar nada (dos signos menos)', dosBajos.misma === true || dosBajos.r > 0);

  const conSinDir = m(vAlto, vSin);
  check('con una variable sin dirección, la celda queda marcada para que la pantalla lo diga', conSinDir.sinDireccion === true, JSON.stringify(conSinDir.sinDireccion));
  check('y entre dos con dirección, no se marca nada', rsiVsTiempo.sinDireccion === false);
}

{
  // El gráfico de dispersión usa el MISMO criterio que la matriz (21/12/2026): el coeficiente se calcula sobre los valores y después se le aplica el
  // signo del rendimiento. Y, para que el número no contradiga al dibujo, los ejes de las variables donde menos es mejor se invierten.
  const n = 12;
  const players = {}, histories = {}, sessions = [];
  for (let i = 1; i <= n; i++) {
    players[i] = { id: i, name: `J${i}`, dorsal: i, status: 'active' };
    sessions.push({ id: i, playerId: i, testId: 3, date: '2026-05-10', status: 'valid', values: { 1: { S: 0.3 + i * 0.02 }, 2: { S: 900 - i * 10 } } });
  }
  const t = sessions[1].values[2].S; sessions[1].values[2].S = sessions[8].values[2].S; sessions[8].values[2].S = t;
  const comun = { sessions, players, histories, basis: 'last', minN: 5 };
  const alto = col(vAlto), bajo = col(vBajo);

  const r1 = crossSectional({ ...comun, x: alto, y: bajo });
  check('dispersión: RSI contra tiempo de contracción sale con signo positivo', r1.spearman.r > 0, String(r1.spearman.r));
  check('dispersión: el eje de la variable donde menos es mejor se marca para invertirlo', r1.invY === true && r1.invX === false, JSON.stringify({ x: r1.invX, y: r1.invY }));
  check('dispersión: el intervalo acompaña al signo', r1.spearman.ci[0] <= r1.spearman.r && r1.spearman.r <= r1.spearman.ci[1], JSON.stringify(r1.spearman.ci));
  check('dispersión: Pearson lleva el mismo criterio que Spearman', r1.pearson.r > 0, String(r1.pearson.r));

  const r2 = crossSectional({ ...comun, x: alto, y: col({ ...vAlto, id: 1 }) });
  check('con las dos variables en la misma dirección no se gira nada', r2.invX === false && r2.invY === false);

  const r3 = crossSectional({ ...comun, x: bajo, y: bajo });
  check('dos variables donde menos es mejor: los dos ejes invertidos y el signo sin girar', r3.invX === true && r3.invY === true && r3.spearman.r > 0, String(r3.spearman.r));

  const r4 = crossSectional({ ...comun, x: alto, y: col(vSin) });
  check('una variable sin dirección no se invierte ni gira el signo', r4.invY === false, JSON.stringify({ y: r4.invY }));
}

console.log(failed ? `\n${failed} comprobaciones han fallado` : '\nTodas las comprobaciones han pasado');
process.exit(failed ? 1 : 0);
