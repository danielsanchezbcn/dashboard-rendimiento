// prueba-asimetria-contexto.test.mjs (23/12/2026) — el contexto de una asimetría.
//
// Lo que hay que proteger aquí, porque todo falla EN SILENCIO y con buena pinta:
//   · que una banda no se dibuje nunca con menos jugadores de los que el usuario fijó (una banda de seis parece un dato y no lo es);
//   · que la referencia sea la del usuario cuando se puede y la de la Premier solo cuando no se puede, nunca las dos mezcladas;
//   · que la intensidad del color salga de la banda de Cohen y no de un umbral propio, para que el gráfico y la tabla no se contradigan;
//   · que «dentro del ruido» gane a todo lo demás: si la cifra no se distingue del error de medición, no se pinta como si fuera grande.
import { cortesPlantilla, referenciaDe, nivelDe, claseNivel, asimetriaDeSesion, MIN_JUGADORES } from './asimetria-contexto.js';

let fails = 0;
const check = (n, ok, extra = '') => { console.log(`${ok ? 'OK  ' : 'FAIL'} ${n}${extra ? ' ' + extra : ''}`); if (!ok) fails++; };

const VAR_LR = { id: 7, name: 'ECC DECEL RFD', testId: 1, sides: 'LR' };
const VAR_ASYM = { id: 8, name: 'ECC DECEL RFD ASYM', testId: 1 };

{
  const pocos = cortesPlantilla([1, -2, 3, 4, -5], MIN_JUGADORES);
  check('con menos jugadores del mínimo no hay cortes', pocos.cortes === null && pocos.suficiente === false);
  check('y dice cuántos hay, no solo que faltan', /5/.test(pocos.razonEn ?? ''), pocos.razonEn);
  const xs = Array.from({ length: 21 }, (_, i) => i - 10);   // -10..10
  const c = cortesPlantilla(xs, MIN_JUGADORES);
  check('con muestra suficiente salen los cinco cortes', c.suficiente && c.cortes.length === 5, JSON.stringify(c.cortes));
  check('la mediana de -10..10 es 0', Math.abs(c.cortes[2]) < 1e-9);
  check('los cortes van en orden', c.cortes.every((v, i, a) => i === 0 || v >= a[i - 1]));
  check('el signo se conserva: hay cortes negativos y positivos', c.cortes[0] < 0 && c.cortes[4] > 0);
}

{
  const buena = { suficiente: true, cortes: [-9, -3, 0, 3, 9], n: 30, razonEn: null };
  const mala = { suficiente: false, cortes: null, n: 6, razonEn: 'it needs 10 players and there are 6.' };
  const PL = [-13, -5, 1, 6, 14];
  check('con plantilla suficiente manda la plantilla', referenciaDe(buena, PL).fuente === 'plantilla');
  check('y la Premier no se mezcla en la misma fila', referenciaDe(buena, PL).cortes === buena.cortes);
  check('sin plantilla suficiente entra la Premier', referenciaDe(mala, PL).fuente === 'premier');
  const sin = referenciaDe(mala, null);
  check('sin ninguna de las dos no se inventa una banda', sin.cortes === null && sin.fuente === null);
  check('y arrastra el motivo para poder decirlo', /6/.test(sin.razonEn ?? ''), sin.razonEn);
}

{
  const ruido = { mdc95: 6, n: 14 };
  const alta = { banda: 'alta' }, modAlta = { banda: 'mod-alta' }, normal = { banda: 'normal' };
  check('a la izquierda del cero el lado es L', nivelDe(-12, { ruido, cohen: alta }).lado === 'L');
  check('a la derecha es R', nivelDe(12, { ruido, cohen: alta }).lado === 'R');
  check('dentro del suelo de ruido manda el ruido, aunque Cohen diga ALTA',
    nivelDe(4, { ruido, cohen: alta }).nivel === 'ruido', JSON.stringify(nivelDe(4, { ruido, cohen: alta })));
  check('justo en el borde del ruido todavía es ruido', nivelDe(6, { ruido, cohen: alta }).nivel === 'ruido');
  check('pasado el borde ya manda Cohen', nivelDe(6.1, { ruido, cohen: alta }).nivel === 'alta');
  check('la intensidad es la banda de Cohen y nada más', nivelDe(20, { ruido, cohen: modAlta }).i === 2 && nivelDe(20, { ruido, cohen: normal }).i === 1);
  check('sin suelo de ruido medido, no se inventa: se gradúa solo con Cohen', nivelDe(2, { ruido: null, cohen: normal }).nivel === 'normal');
  check('sin grado de plantilla tampoco se inventa un grado alto', nivelDe(2, { ruido: null, cohen: { banda: null, razon: 'x' } }).i === 1);
  check('la clase CSS lleva lado e intensidad', claseNivel(nivelDe(-20, { ruido, cohen: alta })) === 'asim-izq-3');
  check('sin valor no hay nivel ni clase', nivelDe(NaN, {}) === null && claseNivel(null) === 'asim-sin');
}

{
  const ses = (values, status = 'valid') => ({ id: 1, testId: 1, status, values });
  check('asimetría calculada a partir de las dos piernas', Number.isFinite(asimetriaDeSesion(VAR_LR, ses({ 7: { L: 100, R: 120 } }))));
  check('las ASYM que ya vienen de VALD se leen del lado S', asimetriaDeSesion(VAR_ASYM, ses({ 8: { S: -7.5 } })) === -7.5);
  check('una sesión excluida no entra', asimetriaDeSesion(VAR_LR, ses({ 7: { L: 100, R: 120 } }, 'excluded')) === null);
  check('una pierna sin medir no da asimetría', asimetriaDeSesion(VAR_LR, ses({ 7: { L: 100 } })) === null);
}

console.log(fails ? `\n${fails} fallo(s)` : '\nTodo correcto');
process.exit(fails ? 1 : 0);
