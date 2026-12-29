// asimetrias.js (22/12/2026) — CÁLCULO de las filas de asimetría de un test. Una sola definición para las pantallas que la usan.
//
// Por qué existe este fichero. `filasAsimetria` vivía dentro de `pages-asimetrias.js` y ya la usaban tres pantallas; al necesitarla una
// cuarta (Normative Benchmarking, para el cuadro de asimetría frente a la Premier) se habría quedado una pantalla importando de otra, que
// es lo que la prueba de arquitectura prohíbe y con razón: un módulo de cálculo no debe arrastrar media interfaz detrás. Aquí no hay nada
// que pinte; solo el cálculo, con sus reglas, que son las mismas de siempre y no cambian al mudarse.
import { orderVars, isViewable, hasData, isRelative } from './relativos.js';
import { isAsymVariable, esDiferenciaAbsoluta, unidadAsimetria, testExcluidoDeAsimetrias, variableExcluidaDeAsimetrias } from './catalogo.js';
import { valorBase, valorPrevio, variacionBase, asimetriaDeBases } from './evolucion.js';
import { pctDominancia, dominanciaInvertida } from './dominancia.js';
import { esTestDeCarga, esPorcentajeBW } from './isohold.js';


// Valor y fecha de un jugador en una variable y lado, según la base (definición única: valorBase en evolucion.js).
export const own = (sessions, v, side, base) => { const x = valorBase(sessions, v, side, base, {}); return x ? { value: x.value, date: x.date, from: x.from ?? x.date } : null; };
// Cambio en PUNTOS porcentuales de una magnitud que ya es un porcentaje (variables «ASYM» de VALD): se compara la MAGNITUD de la asimetría,
// no el valor con signo, porque pasar de −8 % a +6 % es menos asimetría aunque cambie de lado.
export const puntosBase = (sessions, v, side, base) => {
  const act = valorBase(sessions, v, side, 'last', {});
  const ref = base === 'last' ? valorPrevio(sessions, v, side, {}) : valorBase(sessions, v, side, base, {});
  return act && ref && Number.isFinite(act.value) && Number.isFinite(ref.value) ? Math.abs(act.value) - Math.abs(ref.value) : null;
};

// Exclusiones (pedidas el 10/11/2026) como propiedades editables en el catálogo (test: «excluir de Asimetrías»; variable: ídem). Por defecto: el test Nordic Hamstring Exercise completo
// y las variables Torque, Force at 100 ms y RFD at 100 ms. Solo afecta a esta pestaña.
export const candidatas = (test, catalog) => (testExcluidoDeAsimetrias(test) ? [] : catalog.variables.filter((v) => v.testId === test.id && !v.archived && !variableExcluidaDeAsimetrias(v) && (v.sides === 'LR' || isAsymVariable(v))));

export function filasAsimetria(test, catalog, tsess, base) {
  const sinAsimetria = [];
  const conDatos = candidatas(test, catalog).filter((v) => isViewable(v) && hasData(v, tsess));
  // 26/11/2026 (pedido del usuario, igual que en Déficits): en los tests cuya medida es una carga externa —los iso-hold y todos los RM— solo se lista
  // el %BW. La carga en kilos, el 1RM estimado y el %PIMA se calculan desde esa misma carga, así que su asimetría es EXACTAMENTE la misma y la tabla
  // repetía la misma fila con tres nombres. En el resto de tests se sigue dejando fuera lo relativo al peso por ese mismo motivo.
  // 28/12/2026 — AQUÍ NO SE DECIDE NADA: SE MUESTRA LO QUE EL USUARIO CONFIGURÓ.
  //
  // Hubo dos reglas seguidas en este sitio, y las dos estaban mal por el mismo motivo. La primera descartaba toda variable relativa por duplicada;
  // la segunda, la contraria, hacía ganar siempre a la relativa. Las dos decidían algo que el usuario YA decide en el catálogo, marcando «excluir
  // de Asimetrías» en la variable que no quiere ver. Dos sitios donde se decide lo mismo es como nacen las contradicciones.
  //
  // Él lo dijo así: «si yo he seleccionado manualmente las que quiero que aparezcan, ¿es realmente necesario estar creando leyes y dando
  // complejidad al dashboard? ¿No sería mejor que simplemente revises lo que he configurado en busca de incoherencias y aplicar esa
  // configuración?». Tenía razón, así que la ley desaparece y en su lugar hay un AVISO: `paresDuplicados`, en `salud-datos.js`, le dice dónde su
  // configuración deja dos variables que darán exactamente el mismo número, para que decida él cuál quitar.
  //
  // Lo que sí se mantiene es la regla de los tests de carga externa (solo el %BW), porque esa la pidió él el 26/11/2026 con esas palabras.
  const vars = esTestDeCarga(test.id, catalog.variables)
    ? orderVars(conDatos.filter(esPorcentajeBW))
    : orderVars(conDatos);

  const rows = [];
  for (const v of vars) {
    if (v.sides === 'LR') {
      const L = own(tsess, v, 'L', base), R = own(tsess, v, 'R', base);
      if (!L || !R) continue;
      const deg = esDiferenciaAbsoluta(v); // «deg» quiere decir, desde el 29/11/2026, «se mide en diferencia absoluta», no solo grados
      // 20/12/2026: la MISMA regla que Normative Benchmarking y que la referencia de plantilla. Si los dos lados no son de la misma medición no hay
      // asimetría que calcular; la variable no desaparece sin más, se recoge en `sinAsimetria` para decirlo al pie de la pantalla.
      const { pct, reason } = asimetriaDeBases(v, L, R, base);
      if (reason) { sinAsimetria.push({ v, reason }); continue; }
      if (pct === null || !Number.isFinite(pct)) continue;
      // Comparación de la última sesión con la base mostrada, por lado (misma definición que Normative Benchmarking).
      rows.push({ v, deg, uni: unidadAsimetria(v), pct, dom: pctDominancia(v, pct), invertida: dominanciaInvertida(v), L: L.value, R: R.value, date: [L.date, R.date].sort().at(-1), from: [L.from, R.from].sort()[0], variL: variacionBase(tsess, v, 'L', base), variR: variacionBase(tsess, v, 'R', base) });
    } else {
      const S = own(tsess, v, 'S', base);
      // Variable «ASYM» de VALD: es un porcentaje en sí misma, así que su cambio va en puntos porcentuales.
      if (S && Number.isFinite(S.value)) rows.push({ v, deg: false, pct: S.value, dom: S.value, invertida: false, L: null, R: null, date: S.date, from: S.from ?? S.date, vald: true, variPuntos: puntosBase(tsess, v, 'S', base) });
    }
  }
  rows.sinAsimetria = sinAsimetria; // va pegado a las filas para no cambiar la firma de una función que usan tres pantallas
  return rows;
}
