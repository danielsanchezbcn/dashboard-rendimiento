// Paleta de los informes del usuario e iconos incrustados.
import { PAL, colorLado, conAlfa, colorLadoSuave, ALFA_RELLENO } from './colores.js';
import * as I from './iconos.js';
let fails = 0; const check = (n, ok) => { console.log(`${ok ? 'OK  ' : 'FAIL'} ${n}`); if (!ok) fails++; };
check('paleta: hex de 6 cifras', ['fondo', 'texto', 'izq', 'der', 'laLiga', 'premier', 'jugador', 'lila'].every((k) => /^#[0-9A-F]{6}$/i.test(PAL[k])));
check('lados: azul a la izquierda, naranja a la derecha', colorLado('L') === '#31B3FE' && colorLado('R') === '#FC912F' && colorLado('S') === PAL.jugador);
for (const k of ['ICONO_LALIGA', 'ICONO_PREMIER']) { // 26/11/2026: la bandera de Target se retira con los targets
  const b = Buffer.from(I[k].split(',')[1], 'base64');
  check(`${k}: PNG válido incrustado`, I[k].startsWith('data:image/png;base64,') && b.subarray(0, 8).toString('hex') === '89504e470d0a1a0a' && b.length > 500);
}
import { quantile, perfQuantile, median } from './percentiles.js';
check('cuantil: interpolación lineal y mediana coincidente', quantile([1, 2, 3, 4, 5], 0.75) === 4 && quantile([1, 2, 3, 4], 0.5) === median([1, 2, 3, 4]) && quantile([], 0.5) === null && quantile([7], 0.75) === 7);
check('P75 de rendimiento: con «más bajo es mejor» es el cuantil estadístico P25', perfQuantile([1, 2, 3, 4, 5], 0.75, 'lower') === 2 && perfQuantile([1, 2, 3, 4, 5], 0.75, 'higher') === 4);
import { orderVars } from './relativos.js';
const vs = [{ id: 1, kind: 'raw', name: 'Peak Force' }, { id: 2, kind: 'derived', formula: { op: 'REL_BW', operands: [1] }, name: 'Peak Force relativo (BW)' }, { id: 3, kind: 'raw', name: 'RFD at 100 ms' }];
check('isométricos: la medida relativa va antes que su valor absoluto (y es la de por defecto)', orderVars(vs).map((v) => v.id).join() === '2,1,3' && orderVars([vs[0], vs[2]]).map((v) => v.id).join() === '1,3');
const e = 2762 / (77 * 9.80665);
check('ejemplo del usuario: 77 kg y 2762 N = 3,66 BW', Math.round(e * 100) / 100 === 3.66);
import { estimateRelative, findPremier } from './premier.js';
const er = estimateRelative(findPremier({ name: 'Run-Specific Knee Iso-Push' }, { name: 'Peak Force' }), 1);
check('Premier relativa: mediana = 2667 N ÷ 81,8 kg ÷ g ≈ 3,32 BW, igual en ambos límites', Math.abs(er.cuts[2] - 2667 / (81.8 * 9.80665)) < 1e-4 && Math.abs(er.range.lo[2] - er.range.hi[2]) < 1e-9);
check('Premier relativa: cortes ascendentes y rango lo<=central<=hi', er.cuts.every((c, i) => i === 0 || c > er.cuts[i - 1]) && er.cuts.every((c, i) => er.range.lo[i] <= c + 1e-5 && c <= er.range.hi[i] + 1e-5));
check('Premier: enlace tolerante («Hop Test», mayúsculas y espacios en el nombre)', !!findPremier({ name: 'Hop Test' }, { name: 'mean rsi (flight time / contact time)' }) && !!findPremier({ name: 'drop jump 30 cm' }, { name: 'RSI (FLIGHT TIME / CONTACT TIME)' }) && !findPremier({ name: 'CMJ' }, { name: 'SL CMJ' }));
check('código de color: jugador blanco, Premier morado, La Liga amarillo, grises sin color', PAL.jugador === '#FFFFFF' && PAL.premier === '#B8A2C9' && PAL.laLiga === '#FEC900' && [PAL.gris1, PAL.gris2, PAL.gris3].every((h) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); return r === g && g === b; }));
import { defaultVar } from './relativos.js';
check('variable por defecto: la relativa si tiene valores; la absoluta si no hay masa', defaultVar([vs[1], vs[0]], [{ values: { 2: { L: 3 } } }])?.id === 2 && defaultVar([vs[1], vs[0]], [{ values: { 1: { L: 2762 } } }])?.id === 1);
import { prefiereRsi, variableDefectoDe } from './relativos.js';
{
  const vr = [{ id: 1, name: 'JH (imp-mom)' }, { id: 2, name: 'RSI MOD' }, { id: 3, name: 'RSI ASYM' }];
  const ses = [{ values: { 1: { S: 30 }, 2: { S: 0.5 }, 3: { S: 2 } } }];
  check('RSI por defecto en Fast Dynamic / Reactive Strength (no la asimetría)', defaultVar(vr, ses, true)?.id === 2 && defaultVar(vr, ses, false)?.id === 1);
  check('sin RSI con datos: cae a la variable de siempre', defaultVar([vr[0]], ses, true)?.id === 1 && defaultVar(vr, [{ values: { 1: { S: 3 } } }], true)?.id === 1);
  const cat = { manifestations: [{ id: 1, name: 'Fast Dynamic Strength' }, { id: 2, name: 'Reactive Strength' }, { id: 3, name: 'Max Isometric Strength' }] };
  check('prefiereRsi según la manifestación del test', prefiereRsi({ manifestationId: 1 }, cat) && prefiereRsi({ manifestationId: 2 }, cat) && !prefiereRsi({ manifestationId: 3 }, cat) && !prefiereRsi({ manifestationId: null }, cat));
  // 10/12/2026 — EXCEPCIÓN POR TEST. El Squat Jump está en Fast Dynamic Strength, así que la regla general le ponía el RSI delante; el usuario
  // quiere ver el Jump Height. La excepción manda sobre el RSI, pero NO deja la pantalla vacía si esa variable no tiene datos.
  const vSj = [{ id: 10, name: 'JH (imp-mom)' }, { id: 11, name: 'RSI MOD' }];
  const conJh = [{ values: { 10: { S: 30 }, 11: { S: 1 } } }];
  check('Squat Jump: el Jump Height manda sobre el RSI', defaultVar(vSj, conJh, true, variableDefectoDe({ name: 'Squat Jump' }))?.id === 10);
  check('el nombre del test se compara sin importar mayúsculas ni espacios', variableDefectoDe({ name: '  SQUAT   jump ' }) === 'jh (imp-mom)', String(variableDefectoDe({ name: '  SQUAT   jump ' })));
  check('sin datos de Jump Height se vuelve a la regla del RSI, no a una pantalla vacía', defaultVar(vSj, [{ values: { 11: { S: 1 } } }], true, 'jh (imp-mom)')?.id === 11);
  check('la excepción NO afecta al CMJ ni al SL CMJ: allí sigue mandando el RSI', variableDefectoDe({ name: 'CMJ' }) === null && variableDefectoDe({ name: 'SL CMJ' }) === null && defaultVar(vSj, conJh, true, variableDefectoDe({ name: 'CMJ' }))?.id === 11);
}
// Relleno del gráfico longitudinal (29/11/2026): el MISMO color de la pierna, translúcido. Tiene que ser translúcido y no un color sólido más claro:
// la rejilla y la línea de la otra pierna se ven a través, y con un relleno opaco el gráfico se convierte en un mosaico.
check('el tono suave es el mismo color de la pierna, con transparencia', colorLadoSuave('L') === 'rgba(49,179,254,0.18)' && colorLadoSuave('R') === 'rgba(252,145,47,0.18)');
check('la transparencia del relleno está en un solo sitio', ALFA_RELLENO === 0.18 && colorLadoSuave('L', 0.5) === 'rgba(49,179,254,0.5)');
check('conAlfa entiende el hex con y sin almohadilla', conAlfa('#000000', 0.2) === 'rgba(0,0,0,0.2)' && conAlfa('FFFFFF', 1) === 'rgba(255,255,255,1)');
check('lo que no es un hex de seis cifras se devuelve tal cual, sin inventar un color', conAlfa('rgba(1,2,3,0.5)', 0.2) === 'rgba(1,2,3,0.5)' && conAlfa(null, 0.2) === null);

if (fails) { console.log(`${fails} fallo(s)`); process.exit(1); }
console.log('Todas las pruebas de paleta e iconos pasan');
