// Pruebas de estadistica.js (3/12/2026). Lo que se comprueba NO es que mi aritmética sea coherente consigo misma, sino que **coincide con SciPy**:
// todos los números esperados de este fichero los generó SciPy 1.18 y están copiados aquí tal cual. Si alguna función se tuerce, esto lo dice.
//
// Por qué tanto cuidado: un intervalo de confianza mal calculado no avisa de que está mal. Sale un número con buena letra, con su «IC95 %» al lado,
// y se toman decisiones con él. Estas funciones alimentan «Evolución del grupo», que es un informe que el usuario va a enseñar.
import * as S from './contrastes.js';

let failed = 0;
const check = (name, cond, extra = '') => { console.log(`${cond ? 'OK  ' : 'FAIL'} ${name} ${extra}`); if (!cond) failed++; };
const cerca = (a, b, tol) => Number.isFinite(a) && Math.abs(a - b) <= tol;
const peor = (xs) => xs.reduce((a, b) => Math.max(a, b), 0);

// ---------- Distribución t: la base de todo contraste apareado
{
  const ref = [[-4.2, 1, 0.07440276529861722], [-4.2, 4, 0.0068479051525482245], [-4.2, 9, 0.001153346253270119], [-4.2, 29, 0.00011592341819507421], [-4.2, 46, 6.0577865975809886e-05], [-4.2, 200, 2.0087757452116033e-05], [-1.0, 1, 0.25000000000000006], [-1.0, 4, 0.18695048315002943], [-1.0, 9, 0.1717181980689568], [-1.0, 29, 0.16279099400809682], [-1.0, 46, 0.16127102493949505], [-1.0, 200, 0.15925942395487336], [-0.25, 1, 0.42202086962263063], [-0.25, 4, 0.40745100572959064], [-0.25, 9, 0.40410018485245147], [-0.25, 29, 0.4021749415405586], [-0.25, 46, 0.4018502459275505], [-0.25, 200, 0.40142197568103216], [0.0, 1, 0.5], [0.0, 4, 0.5], [0.0, 9, 0.5], [0.0, 29, 0.5], [0.0, 46, 0.5], [0.0, 200, 0.5], [0.5, 1, 0.6475836176504333], [0.5, 4, 0.6783350184090684], [0.5, 9, 0.6854643500869868], [0.5, 29, 0.6895759579031093], [0.5, 46, 0.6902706797014766], [0.5, 200, 0.6911876238417696], [1.96, 1, 0.8498285541119834], [1.96, 4, 0.9392226800749082], [1.96, 9, 0.9591777972697917], [1.96, 29, 0.9701661022402044], [1.96, 46, 0.9719650349545536], [1.96, 200, 0.9743075795770934], [3.7, 1, 0.9159777371760525], [3.7, 4, 0.9895822852547751], [3.7, 9, 0.9975397189053352], [3.7, 29, 0.9995512634478119], [3.7, 46, 0.999712827654021], [3.7, 200, 0.9998606900339883]];
  const errores = ref.map(([t, df, v]) => Math.abs(S.tCdf(t, df) - v));
  check('tCdf coincide con SciPy en 42 combinaciones de t y grados de libertad', peor(errores) < 1e-11, `peor error ${peor(errores).toExponential(2)}`);
  check('tCdf con 1 grado de libertad (la Cauchy, el caso duro)', cerca(S.tCdf(0, 1), 0.5, 1e-12) && cerca(S.tCdf(1, 1), 0.75, 1e-12));
  check('tCdf es simétrica alrededor de cero', [0.3, 1.7, 4.4].every((t) => [2, 9, 40].every((df) => cerca(S.tCdf(-t, df), 1 - S.tCdf(t, df), 1e-13))));
  check('tCdf con datos imposibles no inventa un número', Number.isNaN(S.tCdf(1, 0)) && Number.isNaN(S.tCdf(NaN, 5)));
}

// ---------- Cuantil de la t: lo que fija el ancho del intervalo de confianza
{
  const ref = [[0.025, 1, -12.706204736174705], [0.025, 4, -2.7764451051977943], [0.025, 9, -2.2621571627982053], [0.025, 29, -2.045229642132704], [0.025, 46, -2.012895598919429], [0.025, 200, -1.9718962236339093], [0.5, 1, 0.0], [0.5, 4, 0.0], [0.5, 9, 0.0], [0.5, 29, 0.0], [0.5, 46, 0.0], [0.5, 200, 0.0], [0.95, 1, 6.313751514675037], [0.95, 4, 2.1318467863266495], [0.95, 9, 1.833112932656237], [0.95, 29, 1.6991270265334972], [0.95, 46, 1.678660413556865], [0.95, 200, 1.6525081009108769], [0.975, 1, 12.706204736174694], [0.975, 4, 2.7764451051977934], [0.975, 9, 2.262157162798205], [0.975, 29, 2.045229642132703], [0.975, 46, 2.012895598919429], [0.975, 200, 1.9718962236339088], [0.995, 1, 63.656741162871526], [0.995, 4, 4.604094871349992], [0.995, 9, 3.249835541592126], [0.995, 29, 2.756385903670605], [0.995, 46, 2.6870134922422158], [0.995, 200, 2.600634436191558]];
  const errores = ref.map(([p, df, v]) => Math.abs(S.tInv(p, df) - v));
  check('tInv coincide con SciPy en 30 combinaciones', peor(errores) < 1e-6, `peor error ${peor(errores).toExponential(2)}`);
  check('tInv es la inversa de tCdf', [0.05, 0.5, 0.9, 0.975].every((p) => [3, 12, 46].every((df) => cerca(S.tCdf(S.tInv(p, df), df), p, 1e-9))));
  check('el valor de libro: t(0,975; 46) ≈ 2,013', cerca(S.tInv(0.975, 46), 2.0128955, 1e-5), String(S.tInv(0.975, 46)));
  check('tInv fuera de rango no devuelve un número', Number.isNaN(S.tInv(0, 5)) && Number.isNaN(S.tInv(1, 5)) && Number.isNaN(S.tInv(0.5, 0)));
}

// ---------- Normal: la usa el Wilcoxon
{
  const ref = [[-5, 2.866515718791933e-07], [-3.1, 0.0009676032132183563], [-1.96, 0.024997895148220435], [-0.5, 0.3085375387259869], [0, 0.5], [0.5, 0.6914624612740131], [1.644853626951, 0.9499999999999512], [2.5, 0.9937903346742238], [4.7, 0.9999986991925461]];
  const errores = ref.map(([z, v]) => Math.abs(S.normCdf(z) - v));
  check('normCdf coincide con SciPy, incluso en las colas', peor(errores) < 1e-12, `peor error ${peor(errores).toExponential(2)}`);
  check('normCdf: los valores que uno se sabe de memoria', cerca(S.normCdf(0), 0.5, 1e-15) && cerca(S.normCdf(1.959963985), 0.975, 1e-9));
}

// ---------- Contraste apareado: el apartado 1 del informe
{
  const antes = [55.507, 57.292, 53.855, 50.156, 52.772, 49.55, 55.861, 63.541, 52.547, 51.777, 58.439, 57.641, 56.132, 49.917, 55.324, 59.672, 47.435, 52.754, 44.093, 47.763, 44.45, 54.089, 47.895, 57.128, 56.441, 54.378, 40.399, 52.268, 55.209, 56.18, 46.319, 52.633, 49.629, 50.647, 61.865, 50.655, 55.305, 60.806, 51.998, 54.83, 56.163, 55.883, 48.15, 55.957, 63.653, 46.217, 60.656];
  const despues = [59.466, 55.773, 71.358, 58.744, 47.237, 53.187, 63.113, 65.282, 60.564, 54.398, 66.343, 71.098, 54.367, 54.48, 55.088, 63.688, 41.987, 51.683, 45.78, 57.334, 55.796, 47.66, 45.274, 64.886, 45.196, 54.143, 42.799, 64.419, 63.273, 56.924, 46.765, 53.932, 63.698, 50.665, 62.779, 56.294, 57.535, 62.486, 47.077, 57.847, 56.069, 67.379, 55.952, 58.883, 71.565, 46.87, 71.331];
  const r = S.contrasteApareado(antes.map((x, i) => ({ antes: x, despues: despues[i] })));
  check('apareado: n y cambio medio', r.n === 47 && cerca(r.cambio, 3.545446808510639, 1e-12), `${r.n} / ${r.cambio}`);
  check('apareado: la t coincide con la de SciPy (ttest_rel)', cerca(r.t, 4.093743654195253, 1e-12), `${r.t}`);
  check('apareado: el p coincide con el de SciPy', cerca(r.p, 0.000169720609589252, 1e-14), `${r.p}`);
  check('apareado: la desviación de las diferencias va con n − 1', cerca(r.sd, 5.937440342248614, 1e-12), `${r.sd}`);
  check('apareado: el intervalo de confianza del 95 % coincide con el de SciPy', cerca(r.ic[0], 1.8021490156113635, 1e-11) && cerca(r.ic[1], 5.288744601409914, 1e-11), JSON.stringify(r.ic));
  check('apareado: el intervalo está centrado en el cambio medio', cerca((r.ic[0] + r.ic[1]) / 2, r.cambio, 1e-12));
  check('apareado: cuenta cuántos suben y cuántos bajan', r.suben + r.bajan <= r.n && r.suben > 0 && r.bajan > 0, `${r.suben} suben, ${r.bajan} bajan`);
}

// ---------- Contraste apareado: los casos que rompen las implementaciones descuidadas
{
  const uno = S.contrasteApareado([{ antes: 1, despues: 2 }]);
  check('apareado con un solo jugador: no hay contraste y se explica', uno.p === null && uno.n === 1 && /al menos 2/.test(uno.razon));
  const iguales = S.contrasteApareado([1, 2, 3, 4].map((x) => ({ antes: x, despues: x + 5 })));
  check('apareado con todos los cambios idénticos: no se inventa un p infinito', iguales.p === null && iguales.sd === 0 && /no hay variabilidad/.test(iguales.razon), JSON.stringify({ p: iguales.p, sd: iguales.sd }));
  const sinCambio = S.contrasteApareado([{ antes: 5, despues: 5 }, { antes: 6, despues: 7 }, { antes: 8, despues: 7 }]);
  check('apareado sin cambio neto: t ≈ 0 y p ≈ 1', cerca(sinCambio.cambio, 0, 1e-12) && cerca(sinCambio.p, 1, 1e-12), JSON.stringify({ cambio: sinCambio.cambio, p: sinCambio.p }));
  const huecos = S.contrasteApareado([{ antes: 1, despues: 3 }, { antes: null, despues: 4 }, { antes: 2, despues: NaN }, { antes: 5, despues: 9 }]);
  check('apareado: los jugadores sin una de las dos medidas no cuentan', huecos.n === 2, String(huecos.n));
}

// ---------- Wilcoxon: la comprobación no paramétrica
{
  const dif = [3.959, -1.519, 17.503, 8.588, -5.535, 3.637, 7.252, 1.741, 8.017, 2.621, 7.904, 13.457, -1.765, 4.563, -0.236, 4.016, -5.448, -1.071, 1.687, 9.571, 11.346, -6.429, -2.621, 7.758, -11.245, -0.235, 2.4, 12.151, 8.064, 0.744, 0.446, 1.299, 14.069, 0.018, 0.914, 5.639, 2.23, 1.68, -4.921, 3.017, -0.094, 11.496, 7.802, 2.926, 7.912, 0.653, 10.675];
  const w = S.wilcoxon(dif);
  check('wilcoxon: el estadístico W coincide con el de SciPy', w.W === 214.5, `${w.W}`);
  check('wilcoxon: el p coincide con el de SciPy (aproximación normal con corrección)', cerca(w.p, 0.0002214503865393738, 1e-12), `${w.p}`);
  const dif2 = [0.5, -0.5, 0.5, 1.2, -1.2, 0.0, 0.0, 2.0, 2.0, -0.3, 0.75, -2.0, 1.2, 0.5];
  const w2 = S.wilcoxon(dif2);
  check('wilcoxon con EMPATES y CEROS: W coincide con SciPy', w2.W === 23.5, `${w2.W}`);
  check('wilcoxon con empates y ceros: el p coincide (corrección por empates incluida)', cerca(w2.p, 0.23604561575528726, 1e-12), `${w2.p}`);
  check('wilcoxon descarta los ceros, como manda el método', w2.n === dif2.filter((x) => x !== 0).length, `${w2.n} de ${dif2.length}`);
  check('wilcoxon sin diferencias no inventa un p', S.wilcoxon([0, 0, 0]).p === null && /distinta de cero/.test(S.wilcoxon([0, 0]).razon));
  check('wilcoxon avisa de que con pocos datos la aproximación es orientativa', /orientativa/.test(S.wilcoxon([1, -2, 3]).razon ?? ''));
}

// ---------- Corrección por comparaciones múltiples
{
  const ps = [0.0001, 0.008, 0.015, 0.04, 0.12, 0.33, 0.5, 0.9];
  const q = S.fdrBH(ps);
  const errores = q.map((x, i) => Math.abs(x - [0.0008, 0.032, 0.039999999999999994, 0.08, 0.192, 0.44, 0.5714285714285714, 0.9][i]));
  check('FDR de Benjamini-Hochberg coincide con SciPy', peor(errores) < 1e-15, `peor error ${peor(errores).toExponential(2)}`);
  check('FDR: el q nunca es menor que su p', q.every((x, i) => x >= ps[i] - 1e-15));
  check('FDR: los q no decrecen al ordenar por p (es monótono por construcción)', (() => { const pares = ps.map((p, i) => [p, q[i]]).sort((a, b) => a[0] - b[0]); return pares.every((x, i) => i === 0 || x[1] >= pares[i - 1][1] - 1e-15); })());
  check('FDR: con un solo contraste el q es el p', cerca(S.fdrBH([0.03])[0], 0.03, 1e-15));
  check('FDR: los huecos se respetan y no desplazan a los demás', (() => { const r = S.fdrBH([0.01, null, 0.5]); return r[1] === null && Number.isFinite(r[0]) && Number.isFinite(r[2]); })(), JSON.stringify(S.fdrBH([0.01, null, 0.5])));
  check('FDR: ningún q pasa de 1', S.fdrBH([0.9, 0.95, 0.99]).every((x) => x <= 1));
}

// ---------- Pendiente individual: el apartado 2 del informe
{
  const x = [0.0, 0.42, 0.91, 1.55, 2.1], y = [55.1, 56.4, 57.0, 58.9, 59.2];
  const r = S.pendiente(x.map((v, i) => ({ x: v, y: y[i] })));
  check('pendiente: coincide con linregress de SciPy', cerca(r.pendiente, 2.001946151799841, 1e-12) && cerca(r.intercepto, 55.32606163280737, 1e-12), `${r.pendiente}`);
  check('pendiente: el r² coincide', cerca(r.r2, 0.9615326520493794, 1e-12), `${r.r2}`);
  check('pendiente con un solo punto: no hay pendiente', S.pendiente([{ x: 1, y: 2 }]).pendiente === null);
  check('pendiente con todas las fechas iguales: no hay pendiente (no se divide por cero)', S.pendiente([{ x: 2, y: 1 }, { x: 2, y: 9 }]).pendiente === null);
  check('pendiente de una recta exacta: r² = 1', cerca(S.pendiente([0, 1, 2, 3].map((v) => ({ x: v, y: 3 + 2 * v }))).r2, 1, 1e-12));
}

// ---------- Resúmenes básicos
{
  check('media y desviación con n − 1', cerca(S.media([10, 12, 14]), 12, 1e-12) && cerca(S.sd([10, 12, 14]), 2, 1e-12));
  check('mediana con número par e impar de datos', S.mediana([3, 1, 2]) === 2 && S.mediana([4, 1, 2, 3]) === 2.5);
  check('cuantil por interpolación (el método habitual)', cerca(S.cuantil([1, 2, 3, 4], 0.25), 1.75, 1e-12) && cerca(S.cuantil([1, 2, 3, 4], 0.5), 2.5, 1e-12));
  check('los valores no numéricos se ignoran en todas', S.media([1, null, 3, NaN]) === 2 && S.mediana([1, undefined, 3]) === 2);
  check('sin datos devuelven null en lugar de NaN', S.media([]) === null && S.sd([1]) === null && S.mediana([]) === null);
  check('hay texto de aviso sobre la falta de grupo control y sobre el FDR', /grupo de control/i.test(S.NOTA_SIN_CONTROL) && /Benjamini/i.test(S.NOTA_FDR));
  check('un año son 365,25 días', S.DIAS_POR_ANIO === 365.25);
}

console.log(failed ? `\n${failed} prueba(s) fallan` : '\nTodo correcto');
process.exit(failed ? 1 : 0);

